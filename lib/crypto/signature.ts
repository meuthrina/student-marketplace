/**
 * File lib/crypto/signature.ts berfungsi sebagai modul tanda tangan digital Ed25519
 * untuk menerbitkan dan memverifikasi bukti penyelesaian pesanan (Completion Proof)
 * yang sah dari platform Studance, memastikan keaslian portofolio dan integritas
 * berkas hasil pekerjaan (deliverables) tidak dapat dipalsukan.
 */

/**
 * Modul Tanda Tangan Digital Ed25519 (Platform-Signed Attestation)
 * Platform: Studance (Student Freelance Marketplace)
 * Acuan: KEPUTUSAN.md (ADR-04 — Bukti Penyelesaian Pesanan & Portofolio Terverifikasi)
 */

import {
  createHash,
  generateKeyPairSync,
  sign as cryptoSign,
  verify as cryptoVerify,
} from 'node:crypto';
import { normalizeNfcString } from './input-validator';
export {
  computePublicKeyFingerprint,
  evaluateProofAuditStatus,
  exportPublicKeyRegistry,
  type EvaluateProofAuditInput,
  type ProofAuditEvaluation,
  type ProofAuditStatus,
  type PublicKeyRegistryEntry,
  type SigningKeyRegistryRecord,
  type SigningKeyStatus,
} from './key-lifecycle';

// Versi skema bukti penyelesaian pesanan
export const ATTESTATION_VERSION = 'v1';

// Struktur data lengkap transaksi yang akan ditandatangani secara digital
export interface CompletionProofPayload {
  version: string;
  keyId: string;
  orderId: string;
  orderType: 'SERVICE' | 'PROJECT';
  clientId: string;
  providerId: string;
  amountIdr: number;
  approvedAt: string;
  deliverableSha256: string;
}

// Struktur keluaran bukti penyelesaian yang sudah ditandatangani (siap disimpan/dibagikan)
export interface SignedCompletionProof {
  keyId: string;
  canonicalPayload: string;
  deliverableSha256: string;
  signature: string;
}

// Hasil pengecekan keaslian bukti penyelesaian beserta kode alasan jika ditolak
export interface VerificationResult {
  valid: boolean;
  reason?: string;
}

// Pasangan kunci publik dan privat Ed25519 dalam format teks PEM
export interface Ed25519KeyPair {
  publicKeyPem: string;
  privateKeyPem: string;
}

// Membuat pasangan kunci publik & privat Ed25519 baru dalam format PEM
export function generateEd25519KeyPair(): Ed25519KeyPair {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519', {
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  return { publicKeyPem: publicKey, privateKeyPem: privateKey };
}

// Menghitung sidik jari (hash) SHA-256 heksadesimal dari buffer berkas hasil pekerjaan
export function hashDeliverableBuffer(buffer: Buffer): string {
  if (!Buffer.isBuffer(buffer)) {
    throw new Error('InvalidBuffer: Deliverables wajib berupa Buffer biner.');
  }
  return createHash('sha256').update(buffer).digest('hex');
}

// Helper rekursif untuk mengurutkan key objek secara alfabetis dan menormalisasi teks Unicode NFC
function canonicalizeValue(value: unknown): unknown {
  if (typeof value === 'string') {
    return value.normalize('NFC');
  }
  if (Array.isArray(value)) {
    return value.map(canonicalizeValue);
  }
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = canonicalizeValue((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

// Mengubah objek menjadi string JSON kanonis yang deterministik agar hasil tanda tangan selalu konsisten
export function canonicalizeJson(value: unknown): string {
  return JSON.stringify(canonicalizeValue(value));
}

// Menandatangani bukti penyelesaian pesanan memakai kunci privat Ed25519 milik platform
export function signCompletionProof(
  payload: Omit<CompletionProofPayload, 'version' | 'keyId'> & { version?: string },
  privateKeyPem: string,
  keyId: string
): SignedCompletionProof {
  const normKeyId = normalizeNfcString(keyId, 'KeyId');
  const normSha = normalizeNfcString(payload.deliverableSha256, 'DeliverableSha256').toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(normSha)) {
    throw new Error('InvalidDeliverableSha256: Hash SHA-256 wajib 64 karakter heksadesimal.');
  }

  // Susun dan normalisasi seluruh field bukti transaksi
  const fullPayload: CompletionProofPayload = {
    version: payload.version ?? ATTESTATION_VERSION,
    keyId: normKeyId,
    orderId: normalizeNfcString(payload.orderId, 'OrderId'),
    orderType: payload.orderType,
    clientId: normalizeNfcString(payload.clientId, 'ClientId'),
    providerId: normalizeNfcString(payload.providerId, 'ProviderId'),
    amountIdr: payload.amountIdr,
    approvedAt: normalizeNfcString(payload.approvedAt, 'ApprovedAt'),
    deliverableSha256: normSha,
  };

  // Ubah ke JSON kanonis lalu tanda tangani menggunakan algoritma Ed25519
  const canonicalPayload = canonicalizeJson(fullPayload);
  const signatureBuffer = cryptoSign(
    null,
    Buffer.from(canonicalPayload, 'utf-8'),
    privateKeyPem
  );

  return {
    keyId: normKeyId,
    canonicalPayload,
    deliverableSha256: normSha,
    signature: signatureBuffer.toString('base64'),
  };
}

// Memverifikasi keaslian bukti penyelesaian pesanan secara ketat (fail-closed)
export function verifyCompletionProof(
  proof: {
    keyId: string;
    canonicalPayload: string;
    signature: string;
    expectedDeliverableSha256?: string;
  },
  publicKeyPem: string,
  revokedKeyIds: ReadonlySet<string> | ReadonlyArray<string> = []
): VerificationResult {
  const revokedSet =
    revokedKeyIds instanceof Set ? revokedKeyIds : new Set(revokedKeyIds);

  if (!proof.keyId || typeof proof.keyId !== 'string') {
    return { valid: false, reason: 'KEY_ID_MISSING' };
  }

  // Langkah 1: Tolak segera jika ID kunci penandatangan masuk daftar kunci yang dicabut
  if (revokedSet.has(proof.keyId)) {
    return { valid: false, reason: 'KEY_REVOKED' };
  }

  // Langkah 2: Pastikan payload JSON valid, keyId cocok, dan formatnya sudah kanonis
  let parsed: Partial<CompletionProofPayload>;
  try {
    parsed = JSON.parse(proof.canonicalPayload) as Partial<CompletionProofPayload>;
  } catch {
    return { valid: false, reason: 'INVALID_CANONICAL_PAYLOAD' };
  }

  if (parsed.keyId !== proof.keyId) {
    return { valid: false, reason: 'KEY_ID_MISMATCH' };
  }

  if (canonicalizeJson(parsed) !== proof.canonicalPayload) {
    return { valid: false, reason: 'NON_CANONICAL_PAYLOAD' };
  }

  // Langkah 3: Jika hash berkas pembanding disertakan, pastikan identik dengan yang tercatat di bukti
  if (proof.expectedDeliverableSha256 !== undefined) {
    const expected = proof.expectedDeliverableSha256.trim().toLowerCase();
    const actual = typeof parsed.deliverableSha256 === 'string'
      ? parsed.deliverableSha256.trim().toLowerCase()
      : '';
    if (!expected || expected !== actual) {
      return { valid: false, reason: 'DELIVERABLE_HASH_MISMATCH' };
    }
  }

  // Langkah 4: Verifikasi tanda tangan digital Ed25519 (64 byte) menggunakan kunci publik platform
  try {
    const signatureBuf = Buffer.from(proof.signature, 'base64');
    if (signatureBuf.length !== 64) {
      return { valid: false, reason: 'INVALID_SIGNATURE_LENGTH' };
    }

    const ok = cryptoVerify(
      null,
      Buffer.from(proof.canonicalPayload, 'utf-8'),
      publicKeyPem,
      signatureBuf
    );
    return ok ? { valid: true } : { valid: false, reason: 'SIGNATURE_INVALID' };
  } catch {
    return { valid: false, reason: 'VERIFICATION_ERROR' };
  }
}
