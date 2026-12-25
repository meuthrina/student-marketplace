/**
 * File ini berfungsi sebagai Data Access Layer (DAL) untuk modul Verifikasi Mahasiswa:
 * menangani permintaan & pengecekan kode OTP 6-digit via email kampus (*.ac.id) dengan
 * batas maksimal percobaan salah, serta pengunggahan dokumen KTM yang divalidasi
 * magic bytes-nya dan dienkripsi dengan AES-256-GCM sebelum disimpan ke penyimpanan privat.
 */

// Memastikan operasi verifikasi, enkripsi KTM, dan penyimpanan berkas hanya berjalan di sisi server
import 'server-only';
import { createHash } from 'node:crypto';
import { db } from '@/lib/db';
import { requireSession } from '@/lib/auth/guards';
import {
  ktmMetaSchema,
  otpRequestSchema,
  otpVerifySchema,
  type KtmMetaInput,
  type OtpRequestInput,
  type OtpVerifyInput,
} from '@/lib/validations/verifikasi';
import { generateOtp, verifyOtp } from '@/lib/crypto/otp';
import { buildKtmAad, sealData } from '@/lib/crypto/symmetric';
import { validateUploadedFile } from '@/security/runtime/file-validator';
import { logSecurityEvent, maskEmail } from '@/security/runtime/audit-logger';
import { writePrivateFile } from './storage';
import { DalError } from './errors';
import { sendCampusOtpEmail } from '@/lib/eksternal/email';

// Batas maksimal percobaan salah memasukkan kode OTP sebelum kode dikunci (cegah brute-force)
const MAX_OTP_ATTEMPTS = 5;

// Mengambil bagian domain kampus setelah tanda '@' (contoh: budi@student.ui.ac.id -> student.ui.ac.id)
function extractCampusDomain(campusEmail: string): string {
  const parts = campusEmail.toLowerCase().split('@');
  return parts[1] ?? '';
}

// Mencatat aktivitas OTP & unggah KTM ke log audit berantai + stdout dengan email yang disamarkan
function safeVerifAudit(
  event: 'otp.requested' | 'otp.verified' | 'otp.verification_failed' | 'ktm.uploaded',
  metadata: Record<string, string | number | boolean | null>,
  actorId: string
) {
  logSecurityEvent(event, metadata, { actorId });
}

// Membuat kode OTP 6-digit baru untuk email kampus pengguna dan menyimpan MAC-nya di database
export async function requestCampusOtp(
  rawInput: OtpRequestInput,
  requestHeaders?: Headers
) {
  const session = await requireSession(requestHeaders);
  const input = otpRequestSchema.parse(rawInput);

  // Hitung HMAC-SHA256 OTP (berlaku 15 menit) tanpa menyimpan kode OTP mentah ke database
  const campusDomain = extractCampusDomain(input.campusEmail);
  const { code, mac, expiresAt } = generateOtp(session.userId, input.campusEmail);

  await db.studentVerification.create({
    data: {
      userId: session.userId,
      method: 'CAMPUS_EMAIL_OTP',
      status: 'PENDING',
      campusEmail: input.campusEmail,
      campusDomain,
      otpMac: mac,
      otpExpiresAt: expiresAt,
      otpAttempts: 0,
    },
  });

  safeVerifAudit(
    'otp.requested',
    { campusEmail: maskEmail(input.campusEmail), campusDomain },
    session.userId
  );

  // Kirim kode OTP via adapter email eksternal (sandbox/transaksional) dengan fallback halus
  const emailResult = await sendCampusOtpEmail({
    to: input.campusEmail,
    otpCode: code,
    expiresInMinutes: 15,
  });

  // Susun metadata status pengiriman email yang ramah pengguna untuk UI/API
  const emailDelivery = {
    sent: emailResult.sent,
    fallback: emailResult.fallback,
    message: emailResult.sent
      ? 'Kode OTP telah dikirim ke email kampus Anda.'
      : 'Pengiriman email sedang terkendala. Silakan coba beberapa saat lagi atau gunakan jalur verifikasi KTM.',
  };

  // Pada lingkungan dev (tanpa SMTP), kembalikan kode OTP simulasi; di produksi JANGAN pernah diekspos.
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    console.info(
      `[DEV OTP SIMULASI] email=${maskEmail(input.campusEmail)} code=${code} expiresAt=${expiresAt.toISOString()}`
    );
  }

  return {
    status: 'OTP_SENT' as const,
    message: emailDelivery.message,
    expiresAt: expiresAt.toISOString(),
    emailDelivery,
    ...(!isProd ? { devOtpCode: code } : {}),
  };
}

// Memverifikasi input OTP pengguna dan langsung mengaktifkan status VERIFIED jika valid
export async function verifyCampusOtp(
  rawInput: OtpVerifyInput,
  requestHeaders?: Headers
) {
  const session = await requireSession(requestHeaders);
  const input = otpVerifySchema.parse(rawInput);

  // Cari permintaan OTP terbaru milik pengguna yang masih PENDING dan belum dikonsumsi
  const record = await db.studentVerification.findFirst({
    where: {
      userId: session.userId,
      method: 'CAMPUS_EMAIL_OTP',
      status: 'PENDING',
      campusEmail: input.campusEmail,
      otpConsumedAt: null,
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!record || !record.otpMac || !record.otpExpiresAt) {
    safeVerifAudit(
      'otp.verification_failed',
      { reason: 'NO_ACTIVE_OTP', campusEmail: maskEmail(input.campusEmail), result: 'denied' },
      session.userId
    );
    throw new DalError(422, 'OTP_NOT_FOUND', 'Permintaan OTP aktif tidak ditemukan.');
  }

  // Tolak jika sudah gagal memasukkan OTP sebanyak 5 kali
  if (record.otpAttempts >= MAX_OTP_ATTEMPTS) {
    safeVerifAudit(
      'otp.verification_failed',
      { reason: 'MAX_ATTEMPTS_EXCEEDED', campusEmail: maskEmail(input.campusEmail), result: 'denied' },
      session.userId
    );
    throw new DalError(
      429,
      'OTP_MAX_ATTEMPTS',
      'Batas percobaan verifikasi OTP terlampaui. Silakan minta kode baru.'
    );
  }

  // Verifikasi kode OTP secara constant-time terhadap MAC dan waktu kedaluwarsa
  const isValid = verifyOtp(
    input.otpCode,
    {
      userId: session.userId,
      email: input.campusEmail,
      expiresAt: record.otpExpiresAt,
    },
    record.otpMac
  );

  // Jika salah atau kedaluwarsa, tambah penghitung percobaan gagal (otpAttempts)
  if (!isValid) {
    await db.studentVerification.update({
      where: { id: record.id },
      data: { otpAttempts: { increment: 1 } },
    });
    safeVerifAudit(
      'otp.verification_failed',
      { reason: 'INVALID_OR_EXPIRED_OTP', campusEmail: maskEmail(input.campusEmail), result: 'denied' },
      session.userId
    );
    throw new DalError(422, 'OTP_INVALID', 'Kode OTP tidak valid atau sudah kedaluwarsa.');
  }

  const campusDomain = record.campusDomain ?? extractCampusDomain(input.campusEmail);

  // Transaksi atomik: tandai OTP sudah dipakai (anti-replay) dan ubah status user jadi VERIFIED
  await db.$transaction(async (tx) => {
    await tx.studentVerification.update({
      where: { id: record.id },
      data: {
        status: 'APPROVED',
        otpConsumedAt: new Date(),
      },
    });

    await tx.user.update({
      where: { id: session.userId },
      data: {
        studentStatus: 'VERIFIED',
        campusDomain,
      },
    });
  });

  safeVerifAudit('otp.verified', { campusDomain }, session.userId);

  return {
    status: 'VERIFIED' as const,
    message: 'Verifikasi email kampus berhasil. Status Mahasiswa Terverifikasi aktif.',
    expiresAt: null,
  };
}

// Memproses unggahan KTM manual: validasi magic bytes, enkripsi AES-256-GCM, & simpan sebagai .bin privat
export async function submitKtmVerification(
  input: {
    meta: KtmMetaInput;
    fileName: string;
    fileBuffer: Buffer;
  },
  requestHeaders?: Headers
) {
  const session = await requireSession(requestHeaders);
  const meta = ktmMetaSchema.parse(input.meta);

  // Cegah pengajuan ganda apabila masih ada berkas KTM yang sedang menunggu tinjauan Admin
  const pendingExisting = await db.studentVerification.findFirst({
    where: {
      userId: session.userId,
      method: 'KTM_MANUAL',
      status: 'PENDING',
    },
    select: { id: true },
  });
  if (pendingExisting) {
    throw new DalError(
      409,
      'VERIFICATION_ALREADY_PENDING',
      'Pengajuan verifikasi KTM sebelumnya masih menunggu validasi Admin.'
    );
  }

  // Validasi ukuran berkas (maks 5 MiB) dan kecocokan magic bytes dengan ekstensi file
  const fileCheck = validateUploadedFile(input.fileName, input.fileBuffer);
  if (!fileCheck.valid || !fileCheck.detectedMimeType) {
    if (fileCheck.reason === 'FILE_TOO_LARGE') {
      throw new DalError(413, 'FILE_TOO_LARGE', 'Ukuran berkas KTM melebihi batas maksimum.');
    }
    throw new DalError(
      422,
      fileCheck.reason ?? 'INVALID_FILE',
      'Berkas KTM tidak valid atau magic bytes tidak cocok dengan ekstensi (.pdf/.png/.jpg).'
    );
  }

  const sha256Plain = createHash('sha256').update(input.fileBuffer).digest('hex');

  // Transaksi atomik: buat tiket verifikasi, enkripsi file KTM, simpan asset terenkripsi, & update status user
  const created = await db.$transaction(async (tx) => {
    const verification = await tx.studentVerification.create({
      data: {
        userId: session.userId,
        method: 'KTM_MANUAL',
        status: 'PENDING',
        campusName: meta.campusName,
        campusDomain: meta.campusDomain,
        nim: meta.nim,
      },
    });

    // Enkripsi biner KTM dengan AAD (userId + verificationId) dan simpan sebagai berkas .bin terenkripsi
    const aad = buildKtmAad(session.userId, verification.id);
    const sealed = sealData(input.fileBuffer, 'ktm-encryption', aad);
    const encryptedBytes = Buffer.from(sealed.ciphertext, 'base64');
    const storagePath = writePrivateFile('ktm', '.bin', encryptedBytes);

    const fileAsset = await tx.fileAsset.create({
      data: {
        ownerId: session.userId,
        category: 'KTM_DOCUMENT',
        storagePath,
        originalName: input.fileName.trim().normalize('NFC'),
        mimeType: fileCheck.detectedMimeType!,
        sizeBytes: input.fileBuffer.length,
        sha256: sha256Plain,
        isEncrypted: true,
        nonce: sealed.nonce,
        authTag: sealed.authTag,
        keyVersion: sealed.keyVersion,
      },
    });

    const updatedVerification = await tx.studentVerification.update({
      where: { id: verification.id },
      data: { ktmFileId: fileAsset.id },
      select: { id: true, status: true, createdAt: true },
    });

    await tx.user.update({
      where: { id: session.userId },
      data: {
        studentStatus: 'PENDING_VALIDATION',
        campusName: meta.campusName,
        campusDomain: meta.campusDomain,
        nim: meta.nim,
      },
    });

    return updatedVerification;
  });

  safeVerifAudit(
    'ktm.uploaded',
    { verificationId: created.id, campusDomain: meta.campusDomain },
    session.userId
  );

  return {
    verificationId: created.id,
    status: created.status,
    createdAt: created.createdAt,
  };
}
