/**
 * File ini berfungsi sebagai Data Access Layer (DAL) untuk modul Portofolio Terverifikasi:
 * mengambil daftar bukti penyelesaian transaksi (CompletionProof) milik mahasiswa dan
 * memverifikasi keaslian tanda tangan digital Ed25519 serta integritas berkas hasil kerja
 * secara publik dan fail-closed (termasuk pengecekan status pencabutan kunci/revocation).
 */

// Memastikan kueri database dan verifikasi kriptografi hanya berjalan di sisi server
import 'server-only';
import { db } from '@/lib/db';
import { verifyProofSchema, type VerifyProofInput } from '@/lib/validations/portofolio';
import { verifyCompletionProof } from '@/lib/crypto/signature';
import { appendAuditLog } from '@/security/runtime/audit-logger';
import { DalError } from './errors';

// Mengambil seluruh daftar bukti penyelesaian pesanan (portofolio terverifikasi) milik seorang mahasiswa
export async function listProviderProofs(providerId: string) {
  return db.completionProof.findMany({
    where: { providerId },
    orderBy: { signedAt: 'desc' },
    select: {
      id: true,
      orderId: true,
      keyId: true,
      deliverableSha256: true,
      signature: true,
      signedAt: true,
      signingKey: {
        select: { isActive: true, isRevoked: true },
      },
      order: {
        select: {
          orderType: true,
          amountIdr: true,
          service: { select: { title: true } },
          project: { select: { title: true } },
        },
      },
    },
  });
}

// Memverifikasi keaslian bukti penyelesaian portofolio secara publik (termasuk cek kunci dicabut & hash file)
export async function verifyPortfolioProof(rawInput: VerifyProofInput) {
  const input = verifyProofSchema.parse(rawInput);

  // 1. Cari data bukti penyelesaian beserta kunci publik Ed25519 yang digunakan saat penandatanganan
  const proof = await db.completionProof.findUnique({
    where: { id: input.proofId },
    include: { signingKey: true },
  });

  if (!proof) {
    throw new DalError(404, 'PROOF_NOT_FOUND', 'Bukti penyelesaian portofolio tidak ditemukan.');
  }

  // 2. Kumpulkan seluruh daftar keyId yang sudah dicabut (revoked) di database
  const revokedKeys = await db.signingKeyRecord.findMany({
    where: { isRevoked: true },
    select: { keyId: true },
  });
  const revokedKeyIds = new Set(revokedKeys.map((k) => k.keyId));

  // 3. Fail-closed: periksa pencabutan kunci terlebih dahulu, lalu validasi payload kanonis, hash SHA-256, & signature Ed25519
  const result = verifyCompletionProof(
    {
      keyId: proof.keyId,
      canonicalPayload: proof.canonicalPayload,
      signature: proof.signature,
      expectedDeliverableSha256: input.deliverableSha256,
    },
    proof.signingKey.publicKeyPem,
    revokedKeyIds
  );

  // 4. Rekam jejak verifikasi tanda tangan (diterima atau ditolak) ke audit log berantai
  try {
    appendAuditLog(
      result.valid ? 'crypto.signature_verified' : 'crypto.signature_rejected',
      {
        proofId: proof.id,
        keyId: proof.keyId,
        reason: result.reason ?? 'VALID',
      }
    );
  } catch {
    // Jangan gagalkan verifikasi publik bila audit log lokal belum dikonfigurasi.
  }

  return {
    valid: result.valid,
    keyId: proof.keyId,
    keyRevoked: proof.signingKey.isRevoked || revokedKeyIds.has(proof.keyId),
    reason: result.valid ? 'VALID' : result.reason ?? 'SIGNATURE_INVALID',
    signedAt: proof.signedAt.toISOString(),
  };
}
