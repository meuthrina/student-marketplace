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
import {
  computePublicKeyFingerprint,
  evaluateProofAuditStatus,
  exportPublicKeyRegistry,
} from '@/lib/crypto/key-lifecycle';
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
        select: { isActive: true, isRevoked: true, status: true },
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

// Mengambil registri kunci publik Ed25519 bersih untuk verifikasi independen pihak ketiga
export async function getPublicSigningKeyRegistry() {
  const records = await db.signingKeyRecord.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      keyId: true,
      status: true,
      fingerprintSha256: true,
      publicKeyPem: true,
      isRevoked: true,
      createdAt: true,
      deactivatedAt: true,
      revokedSince: true,
      revokedAt: true,
    },
  });

  return exportPublicKeyRegistry(
    records.map((r) => ({
      ...r,
      status: r.isRevoked ? 'REVOKED' : r.status,
    }))
  );
}

// Memverifikasi keaslian bukti penyelesaian portofolio secara publik (termasuk evaluasi siklus hidup kunci & jam server)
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

  // 2. Verifikasi kriptografis payload kanonis, hash SHA-256, dan tanda tangan Ed25519
  const sigResult = verifyCompletionProof(
    {
      keyId: proof.keyId,
      canonicalPayload: proof.canonicalPayload,
      signature: proof.signature,
      expectedDeliverableSha256: input.deliverableSha256,
    },
    proof.signingKey.publicKeyPem,
    []
  );

  // 3. Evaluasi status audit terhadap siklus hidup kunci (ACTIVE / DEACTIVATED / REVOKED + revokedSince)
  const effectiveStatus = proof.signingKey.isRevoked
    ? 'REVOKED'
    : proof.signingKey.status;

  const evaluation = evaluateProofAuditStatus({
    signatureValid: sigResult.valid,
    keyRecord: {
      status: effectiveStatus,
      revokedSince: proof.signingKey.revokedSince,
    },
    signedAt: proof.signedAt,
    failureReason: sigResult.reason,
  });

  const fingerprintSha256 =
    proof.signingKey.fingerprintSha256 ||
    computePublicKeyFingerprint(proof.signingKey.publicKeyPem);

  // 4. Rekam jejak verifikasi tanda tangan (diterima atau ditolak) ke audit log berantai
  try {
    appendAuditLog(
      evaluation.valid ? 'crypto.signature_verified' : 'crypto.signature_rejected',
      {
        proofId: proof.id,
        keyId: proof.keyId,
        auditStatus: evaluation.auditStatus,
        reason: evaluation.reason,
      }
    );
  } catch {
    // Jangan gagalkan verifikasi publik bila audit log lokal belum dikonfigurasi.
  }

  return {
    valid: evaluation.valid,
    auditStatus: evaluation.auditStatus,
    keyId: proof.keyId,
    keyStatus: effectiveStatus,
    keyRevoked: effectiveStatus === 'REVOKED',
    fingerprintSha256,
    revokedSince: proof.signingKey.revokedSince
      ? proof.signingKey.revokedSince.toISOString()
      : null,
    reason: evaluation.reason,
    signedAt: proof.signedAt.toISOString(),
  };
}
