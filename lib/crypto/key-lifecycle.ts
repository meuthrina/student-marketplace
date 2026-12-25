/**
 * File lib/crypto/key-lifecycle.ts mengelola siklus hidup kunci Ed25519
 * (Opsi 4A/4C Tugas 3 Kriptografi): pembuatan pasangan kunci terkelola di luar
 * database/Git, penghitungan sidik jari SPKI SHA-256 kanonis, pemuatan kunci
 * privat aman, evaluasi status audit bukti berbasis jam server (signedAt vs
 * revokedSince), dan ekspor registri kunci publik bersih.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  createHash,
  createPublicKey,
  generateKeyPairSync,
} from 'node:crypto';
import { checkFilePermissions, KeyManagementError } from './key-manager';

export type SigningKeyStatus = 'ACTIVE' | 'DEACTIVATED' | 'REVOKED';

export type ProofAuditStatus =
  | 'SAH'
  | 'SAH_SEBELUM_CABUT'
  | 'MENCURIGAKAN'
  | 'RUSAK'
  | 'TIDAK_DIKENAL';

export const DEFAULT_ED25519_KEYS_DIR = path.join(
  process.cwd(),
  'security',
  'keys'
);
export const ED25519_PRIVATE_KEY_ENV = 'STUDANCE_ED25519_PRIVATE_KEY_PEM';
export const ED25519_PRIVATE_KEY_LEGACY_ENV = 'STUDANCE_ED25519_PRIVATE_KEY';

const SAFE_KID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/;

export interface ManagedEd25519KeyResult {
  kid: string;
  publicKeyPem: string;
  fingerprintSha256: string;
  privateKeyPath: string;
}

export interface EvaluateProofAuditInput {
  signatureValid: boolean;
  keyRecord:
    | {
        status: SigningKeyStatus;
        revokedSince?: Date | string | null;
      }
    | null
    | undefined;
  signedAt: Date | string;
  failureReason?: string;
}

export interface ProofAuditEvaluation {
  valid: boolean;
  auditStatus: ProofAuditStatus;
  reason: string;
}

export interface SigningKeyRegistryRecord {
  keyId: string;
  status: SigningKeyStatus;
  fingerprintSha256: string;
  publicKeyPem: string;
  createdAt: Date | string;
  deactivatedAt?: Date | string | null;
  revokedSince?: Date | string | null;
  revokedAt?: Date | string | null;
}

export interface PublicKeyRegistryEntry {
  kid: string;
  algorithm: 'Ed25519';
  status: SigningKeyStatus;
  fingerprintSha256: string;
  publicKeyPem: string;
  createdAt: string;
  deactivatedAt: string | null;
  revokedSince: string | null;
  revokedAt: string | null;
}

// Memastikan kid aman digunakan sebagai nama berkas tanpa risiko path traversal.
function assertSafeKid(kid: string): string {
  const trimmed = typeof kid === 'string' ? kid.trim() : '';
  if (!SAFE_KID_PATTERN.test(trimmed) || trimmed.includes('..')) {
    throw new KeyManagementError(
      `InvalidKeyId: Key ID '${trimmed}' tidak valid. Gunakan hanya huruf, angka, titik, garis bawah, atau tanda hubung.`
    );
  }
  return trimmed;
}

function toValidDate(value: Date | string | null | undefined): Date | null {
  if (value === null || value === undefined) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toIsoOrNull(value: Date | string | null | undefined): string | null {
  const date = toValidDate(value);
  return date ? date.toISOString() : null;
}

/**
 * Menghitung SHA-256 hex (64 karakter lowercase) kanonis dari kunci publik
 * Ed25519 format SPKI DER/PEM agar tahan terhadap perbedaan whitespace/CRLF.
 */
export function computePublicKeyFingerprint(publicKeyPem: string): string {
  if (!publicKeyPem || typeof publicKeyPem !== 'string') {
    throw new KeyManagementError(
      'InvalidPublicKey: Kunci publik PEM wajib berupa string non-kosong.'
    );
  }

  const spkiDer = createPublicKey(publicKeyPem).export({
    type: 'spki',
    format: 'der',
  });

  return createHash('sha256').update(spkiDer).digest('hex');
}

/**
 * Membangkitkan pasangan kunci Ed25519 baru via CSPRNG OS, menyimpan kunci
 * privat ke `<keysDir>/<kid>.pem` dengan izin 0o600 (flag 'wx'), dan
 * mengembalikan metadata publik tanpa pernah mencetak kunci privat ke log.
 */
export function generateManagedEd25519KeyPair(
  kid: string,
  keysDir: string = DEFAULT_ED25519_KEYS_DIR
): ManagedEd25519KeyResult {
  const safeKid = assertSafeKid(kid);

  if (!fs.existsSync(keysDir)) {
    fs.mkdirSync(keysDir, { recursive: true, mode: 0o700 });
  }

  const privateKeyPath = path.join(keysDir, `${safeKid}.pem`);

  const { publicKey, privateKey } = generateKeyPairSync('ed25519', {
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });

  try {
    fs.writeFileSync(privateKeyPath, privateKey, {
      encoding: 'utf-8',
      mode: 0o600,
      flag: 'wx',
    });
  } catch (error: unknown) {
    if ((error as { code?: string })?.code === 'EEXIST') {
      throw new KeyManagementError(
        `FileExistsError: Kunci privat untuk '${safeKid}' sudah ada di '${privateKeyPath}'.`
      );
    }
    throw new KeyManagementError(
      `WriteKeyError: Gagal menyimpan kunci privat Ed25519: ${(error as Error).message}`
    );
  }

  const fingerprintSha256 = computePublicKeyFingerprint(publicKey);

  return {
    kid: safeKid,
    publicKeyPem: publicKey,
    fingerprintSha256,
    privateKeyPath,
  };
}

/**
 * Membaca kunci privat Ed25519 dari `<keysDir>/<kid>.pem`, dengan fallback
 * ke environment variable `STUDANCE_ED25519_PRIVATE_KEY_PEM` (serta variabel
 * lama `STUDANCE_ED25519_PRIVATE_KEY` untuk kompatibilitas pengujian).
 */
export function loadManagedPrivateKey(
  kid: string,
  keysDir: string = DEFAULT_ED25519_KEYS_DIR
): string {
  const safeKid = assertSafeKid(kid);
  const privateKeyPath = path.join(keysDir, `${safeKid}.pem`);

  if (fs.existsSync(privateKeyPath)) {
    if (process.platform !== 'win32') {
      const stat = fs.statSync(privateKeyPath);
      checkFilePermissions(stat.mode);
    }
    return fs.readFileSync(privateKeyPath, 'utf-8').trim();
  }

  const envKey =
    process.env[ED25519_PRIVATE_KEY_ENV]?.trim() ||
    process.env[ED25519_PRIVATE_KEY_LEGACY_ENV]?.trim();

  if (envKey) {
    return envKey.replace(/\\n/g, '\n');
  }

  throw new KeyManagementError(
    `SigningKeyNotFound: Kunci privat Ed25519 untuk '${safeKid}' tidak ditemukan di '${privateKeyPath}' maupun env '${ED25519_PRIVATE_KEY_ENV}'.`
  );
}

/**
 * Fungsi murni untuk mengevaluasi status audit bukti penyelesaian berdasarkan
 * hasil verifikasi tanda tangan, status siklus hidup kunci, dan waktu server
 * (`signedAt`) dibandingkan waktu dugaan kebocoran (`revokedSince`).
 */
export function evaluateProofAuditStatus(
  input: EvaluateProofAuditInput
): ProofAuditEvaluation {
  if (!input.keyRecord) {
    return {
      valid: false,
      auditStatus: 'TIDAK_DIKENAL',
      reason: input.failureReason ?? 'KEY_NOT_FOUND',
    };
  }

  if (!input.signatureValid) {
    return {
      valid: false,
      auditStatus: 'RUSAK',
      reason: input.failureReason ?? 'SIGNATURE_INVALID',
    };
  }

  const { status, revokedSince } = input.keyRecord;

  if (status === 'ACTIVE') {
    return {
      valid: true,
      auditStatus: 'SAH',
      reason: 'VALID',
    };
  }

  if (status === 'DEACTIVATED') {
    return {
      valid: true,
      auditStatus: 'SAH',
      reason: 'VALID_ROTATED_KEY',
    };
  }

  if (status === 'REVOKED') {
    const signedAtDate = toValidDate(input.signedAt);
    const revokedSinceDate = toValidDate(revokedSince);

    if (
      signedAtDate !== null &&
      revokedSinceDate !== null &&
      signedAtDate.getTime() < revokedSinceDate.getTime()
    ) {
      return {
        valid: true,
        auditStatus: 'SAH_SEBELUM_CABUT',
        reason: 'VALID_BEFORE_REVOCATION',
      };
    }

    return {
      valid: false,
      auditStatus: 'MENCURIGAKAN',
      reason:
        revokedSinceDate === null
          ? 'KEY_REVOKED'
          : 'SIGNED_AT_OR_AFTER_REVOCATION',
    };
  }

  // Fail-closed untuk status kunci yang tidak dikenal.
  return {
    valid: false,
    auditStatus: 'TIDAK_DIKENAL',
    reason: 'UNKNOWN_KEY_STATUS',
  };
}

/**
 * Memformat daftar `SigningKeyRecord` ke JSON publik bersih untuk halaman
 * verifikasi/registri publik (tanpa pernah menyertakan rahasia apa pun).
 */
export function exportPublicKeyRegistry(
  records: ReadonlyArray<SigningKeyRegistryRecord>
): PublicKeyRegistryEntry[] {
  return records.map((record) => ({
    kid: record.keyId,
    algorithm: 'Ed25519',
    status: record.status,
    fingerprintSha256:
      record.fingerprintSha256 ||
      computePublicKeyFingerprint(record.publicKeyPem),
    publicKeyPem: record.publicKeyPem,
    createdAt: toIsoOrNull(record.createdAt) ?? new Date(0).toISOString(),
    deactivatedAt: toIsoOrNull(record.deactivatedAt),
    revokedSince: toIsoOrNull(record.revokedSince),
    revokedAt: toIsoOrNull(record.revokedAt),
  }));
}
