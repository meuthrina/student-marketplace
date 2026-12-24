/**
 * File ini berfungsi sebagai Data Access Layer (DAL) untuk pengunduhan/pengaliran
 * berkas privat (Authorized File Streaming): memvalidasi izin akses berdasarkan kategori
 * berkas dan relasi transaksi (Anti-IDOR), membaca file dari penyimpanan privat di luar
 * folder public, serta mendekripsi berkas KTM (AES-256-GCM) secara on-the-fly di memori.
 */

// Memastikan pembacaan file privat dan dekripsi KTM hanya dieksekusi di sisi server
import 'server-only';
import { db } from '@/lib/db';
import { requireSession } from '@/lib/auth/guards';
import { buildKtmAad, openData } from '@/lib/crypto/symmetric';
import { readPrivateFile } from './storage';
import { DalError } from './errors';

// Struktur hasil berkas siap kirim ke client (nama asli, tipe MIME, dan isi buffer biner)
export interface AuthorizedFileStream {
  fileId: string;
  originalName: string;
  mimeType: string;
  buffer: Buffer;
}

/**
 * Mengambil dan memvalidasi otorisasi baca berkas privat DS3 (`lib/dal/berkas.ts`).
 * Khusus `KTM_DOCUMENT`, berkas didekripsi `AES-256-GCM` secara on-the-fly hanya untuk
 * pemilik berkas atau ADMIN.
 */
export async function getAuthorizedFileForStreaming(
  fileId: string,
  requestHeaders?: Headers
): Promise<AuthorizedFileStream> {
  // 1. Pastikan pengguna memiliki sesi login aktif
  const session = await requireSession(requestHeaders);

  // 2. Ambil metadata FileAsset beserta relasi entitas terkait untuk pengecekan hak akses
  const fileAsset = await db.fileAsset.findUnique({
    where: { id: fileId },
    include: {
      ktmVerifications: { select: { id: true, userId: true }, take: 1 },
      chatAttachments: {
        select: {
          thread: { select: { clientId: true, providerId: true } },
        },
        take: 1,
      },
      proposalAttachments: {
        select: {
          studentId: true,
          project: { select: { clientId: true } },
        },
        take: 1,
      },
      orderDeliverables: {
        select: { clientId: true, providerId: true },
        take: 1,
      },
    },
  });

  if (!fileAsset) {
    throw new DalError(404, 'FILE_NOT_FOUND', 'Berkas tidak ditemukan.');
  }

  // 3. Evaluasi aturan otorisasi (Anti-IDOR): pemilik file atau ADMIN otomatis diizinkan
  let allowed = fileAsset.ownerId === session.userId || session.role === 'ADMIN';

  // Jika bukan pemilik langsung/Admin, cek izin berdasarkan kategori & pihak yang terlibat transaksi
  if (!allowed && fileAsset.category === 'CHAT_ATTACHMENT') {
    const thread = fileAsset.chatAttachments[0]?.thread;
    if (
      thread &&
      (thread.clientId === session.userId || thread.providerId === session.userId)
    ) {
      allowed = true;
    }
  } else if (!allowed && fileAsset.category === 'PROPOSAL_ATTACHMENT') {
    const prop = fileAsset.proposalAttachments[0];
    if (
      prop &&
      (prop.studentId === session.userId || prop.project.clientId === session.userId)
    ) {
      allowed = true;
    }
  } else if (!allowed && fileAsset.category === 'ORDER_DELIVERABLE') {
    const order = fileAsset.orderDeliverables[0];
    if (
      order &&
      (order.clientId === session.userId || order.providerId === session.userId)
    ) {
      allowed = true;
    }
  }

  if (!allowed) {
    throw new DalError(403, 'FORBIDDEN', 'Anda tidak memiliki izin mengakses berkas ini.');
  }

  // 4. Baca isi biner berkas mentah dari penyimpanan privat server
  const rawBlob = readPrivateFile(fileAsset.storagePath);

  // 5. Khusus berkas KTM terenkripsi, dekripsi AES-256-GCM langsung di memori sebelum dikirim
  if (fileAsset.category === 'KTM_DOCUMENT' && fileAsset.isEncrypted) {
    const verification = fileAsset.ktmVerifications[0];
    if (!verification || !fileAsset.nonce || !fileAsset.authTag) {
      throw new DalError(
        500,
        'KTM_METADATA_INCOMPLETE',
        'Metadata dekripsi berkas KTM tidak lengkap.'
      );
    }

    const aad = buildKtmAad(verification.userId, verification.id);
    const decrypted = openData(
      {
        ciphertext: rawBlob.toString('base64'),
        nonce: fileAsset.nonce,
        authTag: fileAsset.authTag,
        keyVersion: fileAsset.keyVersion ?? 'v1',
      },
      'ktm-encryption',
      aad
    );

    return {
      fileId: fileAsset.id,
      originalName: fileAsset.originalName,
      mimeType: fileAsset.mimeType,
      buffer: decrypted,
    };
  }

  // 6. Untuk berkas privat non-enkripsi (deliverables, lampiran chat/proposal), kembalikan buffer langsung
  return {
    fileId: fileAsset.id,
    originalName: fileAsset.originalName,
    mimeType: fileAsset.mimeType,
    buffer: rawBlob,
  };
}
