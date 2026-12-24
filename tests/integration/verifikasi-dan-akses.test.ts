import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { db } from '@/lib/db';
import { auth } from '@/lib/auth/index';
import {
  requestCampusOtp,
  submitKtmVerification,
  verifyCampusOtp,
} from '@/lib/dal/verifikasi';
import { listPendingKtmVerifications } from '@/lib/dal/admin';
import { getAuthorizedFileForStreaming } from '@/lib/dal/berkas';
import { readPrivateFile } from '@/lib/dal/storage';

const PNG_MAGIC = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

describe('Integrasi: Verifikasi Hibrida (OTP/KTM), RBAC Admin & Anti-IDOR DS3', () => {
  const runId = randomUUID().slice(0, 8);
  const tmpStorage = fs.mkdtempSync(path.join(os.tmpdir(), 'studance-ktm-'));
  const prevMasterKey = process.env.STUDANCE_MASTER_KEY;
  const prevStorageDir = process.env.STUDANCE_STORAGE_DIR;

  let studentId = '';
  let otherUserId = '';
  let adminId = '';
  let ktmFileId = '';
  const campusEmail = `mhs.${runId}@student.universitaspertamina.ac.id`;

  function mockSessionAs(userId: string | null) {
    return vi.spyOn(auth.api, 'getSession').mockResolvedValue(
      userId
        ? ({
            session: { id: `sess-${userId}` },
            user: { id: userId },
          } as unknown as Awaited<ReturnType<typeof auth.api.getSession>>)
        : null
    );
  }

  beforeAll(async () => {
    process.env.STUDANCE_MASTER_KEY = randomBytes(32).toString('hex');
    process.env.STUDANCE_STORAGE_DIR = tmpStorage;

    const student = await db.user.create({
      data: {
        name: `Mhs Uji ${runId}`,
        email: `mhs-uji-${runId}@studance.test`,
        role: 'USER',
        studentStatus: 'UNVERIFIED',
      },
    });
    const other = await db.user.create({
      data: {
        name: `Other Uji ${runId}`,
        email: `other-uji-${runId}@studance.test`,
        role: 'USER',
        studentStatus: 'UNVERIFIED',
      },
    });
    const admin = await db.user.create({
      data: {
        name: `Admin Uji ${runId}`,
        email: `admin-uji-${runId}@studance.test`,
        role: 'ADMIN',
        studentStatus: 'UNVERIFIED',
      },
    });

    studentId = student.id;
    otherUserId = other.id;
    adminId = admin.id;
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    await db.studentVerification.deleteMany({
      where: { userId: { in: [studentId, otherUserId, adminId] } },
    });
    await db.fileAsset.deleteMany({
      where: { ownerId: { in: [studentId, otherUserId, adminId] } },
    });
    await db.user.deleteMany({
      where: { id: { in: [studentId, otherUserId, adminId] } },
    });

    fs.rmSync(tmpStorage, { recursive: true, force: true });
    if (prevMasterKey === undefined) delete process.env.STUDANCE_MASTER_KEY;
    else process.env.STUDANCE_MASTER_KEY = prevMasterKey;
    if (prevStorageDir === undefined) delete process.env.STUDANCE_STORAGE_DIR;
    else process.env.STUDANCE_STORAGE_DIR = prevStorageDir;
  });

  it('[OTP-POS-01] request & verify OTP .ac.id valid mengaktifkan status VERIFIED', async () => {
    const spy = mockSessionAs(studentId);
    const reqRes = await requestCampusOtp(
      { action: 'REQUEST', campusEmail },
      new Headers()
    );
    expect(reqRes.status).toBe('OTP_SENT');
    expect(reqRes.devOtpCode).toMatch(/^\d{6}$/);

    const verRes = await verifyCampusOtp(
      { action: 'VERIFY', campusEmail, otpCode: reqRes.devOtpCode! },
      new Headers()
    );
    expect(verRes.status).toBe('VERIFIED');

    const user = await db.user.findUniqueOrThrow({ where: { id: studentId } });
    expect(user.studentStatus).toBe('VERIFIED');
    expect(user.campusDomain).toBe('student.universitaspertamina.ac.id');
    spy.mockRestore();
  });

  it('[OTP-NEG-01] kode OTP salah ditolak (422)', async () => {
    const spy = mockSessionAs(otherUserId);
    const email = `neg.${runId}@student.universitaspertamina.ac.id`;
    const reqRes = await requestCampusOtp({ action: 'REQUEST', campusEmail: email }, new Headers());
    const wrongCode = reqRes.devOtpCode === '000000' ? '111111' : '000000';

    await expect(
      verifyCampusOtp({ action: 'VERIFY', campusEmail: email, otpCode: wrongCode }, new Headers())
    ).rejects.toMatchObject({ status: 422, code: 'OTP_INVALID' });
    spy.mockRestore();
  });

  it('[OTP-NEG-02] OTP kedaluwarsa (> 15 menit) ditolak (422)', async () => {
    const spy = mockSessionAs(otherUserId);
    const email = `exp.${runId}@student.universitaspertamina.ac.id`;
    const reqRes = await requestCampusOtp({ action: 'REQUEST', campusEmail: email }, new Headers());

    // Paksa otpExpiresAt mundur 20 menit ke belakang
    await db.studentVerification.updateMany({
      where: { userId: otherUserId, campusEmail: email, otpConsumedAt: null },
      data: { otpExpiresAt: new Date(Date.now() - 20 * 60_000) },
    });

    await expect(
      verifyCampusOtp(
        { action: 'VERIFY', campusEmail: email, otpCode: reqRes.devOtpCode! },
        new Headers()
      )
    ).rejects.toMatchObject({ status: 422, code: 'OTP_INVALID' });
    spy.mockRestore();
  });

  it('[OTP-NEG-03] replay OTP single-use yang sudah dipakai ditolak (422)', async () => {
    const spy = mockSessionAs(otherUserId);
    const email = `replay.${runId}@student.universitaspertamina.ac.id`;
    const reqRes = await requestCampusOtp({ action: 'REQUEST', campusEmail: email }, new Headers());

    await verifyCampusOtp(
      { action: 'VERIFY', campusEmail: email, otpCode: reqRes.devOtpCode! },
      new Headers()
    );

    await expect(
      verifyCampusOtp(
        { action: 'VERIFY', campusEmail: email, otpCode: reqRes.devOtpCode! },
        new Headers()
      )
    ).rejects.toMatchObject({ status: 422, code: 'OTP_NOT_FOUND' });
    spy.mockRestore();
  });

  it('[KTM-POS-01] unggah KTM PNG valid tersimpan terenkripsi AES-256-GCM di DS3', async () => {
    const spy = mockSessionAs(studentId);
    const res = await submitKtmVerification(
      {
        meta: {
          campusName: 'Universitas Pertamina',
          campusDomain: 'universitaspertamina.ac.id',
          nim: '105224999',
        },
        fileName: 'ktm-sintetis.png',
        fileBuffer: PNG_MAGIC,
      },
      new Headers()
    );

    expect(res.status).toBe('PENDING');

    const verification = await db.studentVerification.findUniqueOrThrow({
      where: { id: res.verificationId },
      include: { ktmFile: true },
    });
    expect(verification.ktmFile).not.toBeNull();
    expect(verification.ktmFile!.isEncrypted).toBe(true);
    ktmFileId = verification.ktmFile!.id;

    // Pastikan isi blob mentah di disk berbeda dari plaintext PNG magic bytes
    const rawBlob = readPrivateFile(verification.ktmFile!.storagePath);
    expect(rawBlob.equals(PNG_MAGIC)).toBe(false);
    spy.mockRestore();
  });

  it('[KTM-NEG-01] berkas magic bytes palsu (PNG berekstensi .pdf) ditolak (422)', async () => {
    const spy = mockSessionAs(otherUserId);
    await expect(
      submitKtmVerification(
        {
          meta: {
            campusName: 'Universitas Pertamina',
            campusDomain: 'universitaspertamina.ac.id',
            nim: '105224888',
          },
          fileName: 'palsu.pdf',
          fileBuffer: PNG_MAGIC,
        },
        new Headers()
      )
    ).rejects.toMatchObject({ status: 422 });
    spy.mockRestore();
  });

  it('[KTM-NEG-02] ekstensi terlarang (.exe) ditolak (422)', async () => {
    const spy = mockSessionAs(otherUserId);
    await expect(
      submitKtmVerification(
        {
          meta: {
            campusName: 'Universitas Pertamina',
            campusDomain: 'universitaspertamina.ac.id',
            nim: '105224777',
          },
          fileName: 'malware.exe',
          fileBuffer: PNG_MAGIC,
        },
        new Headers()
      )
    ).rejects.toMatchObject({ status: 422 });
    spy.mockRestore();
  });

  it('[RBAC-NEG-01] non-admin ditolak mengakses antrean KTM Admin (403)', async () => {
    const spy = mockSessionAs(studentId);
    await expect(listPendingKtmVerifications(new Headers())).rejects.toMatchObject({
      status: 403,
    });
    spy.mockRestore();
  });

  it('[RBAC-NEG-02] tamu tanpa sesi ditolak mengakses antrean KTM Admin (401)', async () => {
    const spy = mockSessionAs(null);
    await expect(listPendingKtmVerifications(new Headers())).rejects.toMatchObject({
      status: 401,
    });
    spy.mockRestore();
  });

  it('[IDOR-NEG-01] user lain tidak dapat membaca berkas KTM milik mahasiswa lain (403)', async () => {
    const spy = mockSessionAs(otherUserId);
    await expect(getAuthorizedFileForStreaming(ktmFileId, new Headers())).rejects.toMatchObject({
      status: 403,
    });
    spy.mockRestore();
  });

  it('[AUTH-POS-01] admin sah dapat melihat antrean & mendekripsi berkas KTM', async () => {
    const spy = mockSessionAs(adminId);
    const queue = await listPendingKtmVerifications(new Headers());
    expect(queue.some((q) => q.ktmFile?.id === ktmFileId)).toBe(true);

    const stream = await getAuthorizedFileForStreaming(ktmFileId, new Headers());
    expect(stream.mimeType).toBe('image/png');
    expect(stream.buffer.equals(PNG_MAGIC)).toBe(true);
    spy.mockRestore();
  });
});
