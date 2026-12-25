/**
 * File lib/audit-logger.ts berfungsi sebagai pencatat log audit keamanan anti-manipulasi
 * (Tamper-Evident) berformat JSONL yang menghubungkan setiap entri menggunakan rantai hash
 * SHA-256 dan tanda tangan HMAC-SHA256, sehingga setiap perubahan, penghapusan, atau
 * penyisipan baris log dapat langsung terdeteksi.
 */

/**
 * Audit Logger Berantai Tamper-Evident (HMAC-SHA256 Hash Chain)
 * Platform: Studance (Student Freelance Marketplace)
 * Acuan: KEPUTUSAN.md (ADR-05 — Integritas Audit Log Keamanan DS2)
 */

import fs from 'node:fs';
import path from 'node:path';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { deriveSubkey } from '@/lib/crypto/key-manager';
import { canonicalizeJson } from '@/lib/crypto/signature';

// Penanda awal rantai untuk entri log pertama (indeks 0) dan lokasi default file audit.jsonl
export const GENESIS_HASH = 'GENESIS';
export const DEFAULT_AUDIT_LOG_DIR = path.join(process.cwd(), 'security', 'logs');
export const DEFAULT_AUDIT_LOG_FILE = path.join(DEFAULT_AUDIT_LOG_DIR, 'audit.jsonl');

// Daftar jenis aktivitas keamanan & transaksi yang diizinkan masuk ke log audit
export type AuditEventType =
  | 'auth.login_failed'
  | 'auth.login_success'
  | 'auth.register'
  | 'auth.access_denied'
  | 'otp.requested'
  | 'otp.verified'
  | 'otp.failed'
  | 'ktm.uploaded'
  | 'ktm.reviewed'
  | 'ledger.mutation'
  | 'dispute.opened'
  | 'dispute.resolved'
  | 'crypto.signature_issued'
  | 'crypto.signature_verified'
  | 'crypto.signature_rejected'
  | 'crypto.key_rotated'
  | 'crypto.key_revoked'
  | 'moderation.action';

export type AuditMetadataValue = string | number | boolean | null;

// Struktur satu baris catatan log audit yang tersimpan di file .jsonl
export interface AuditLogEntry {
  index: number;
  timestamp: string;
  event: AuditEventType;
  actorId?: string;
  metadata: Record<string, AuditMetadataValue>;
  prevHash: string;
  entryMac: string;
}

// Struktur hasil audit keutuhan file log (menunjukkan indeks baris jika rantai terputus)
export interface AuditChainVerificationResult {
  valid: boolean;
  totalEntries: number;
  brokenAtIndex?: number;
  reason?: string;
}

// Daftar nama properti rahasia yang dilarang keras tercatat ke dalam file log
const FORBIDDEN_KEYS = new Set([
  'password',
  'kataSandi',
  'token',
  'cookie',
  'secret',
  'privateKey',
  'otpCode',
  'authorization',
]);

// Membersihkan metadata: membuang field rahasia dan menghapus karakter newline (cegah Log Injection)
function sanitizeMetadata(
  input: Record<string, AuditMetadataValue>
): Record<string, AuditMetadataValue> {
  const safe: Record<string, AuditMetadataValue> = {};
  for (const [key, value] of Object.entries(input)) {
    if (FORBIDDEN_KEYS.has(key) || FORBIDDEN_KEYS.has(key.toLowerCase())) {
      continue;
    }
    if (typeof value === 'string') {
      safe[key] = value.replace(/[\r\n]+/g, ' ').normalize('NFC');
    } else if (
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      value === null
    ) {
      safe[key] = value;
    }
  }
  return safe;
}

// Menyamarkan alamat email sebelum dicatat ke log (contoh: budi@ugm.ac.id -> b***@ugm.ac.id)
export function maskEmail(email: string): string {
  return email.trim().replace(/^(.).*@/, '$1***@');
}

// Menghitung hash SHA-256 dari satu entri lengkap untuk dijadikan prevHash entri berikutnya
function computeEntryHash(entry: AuditLogEntry): string {
  return createHash('sha256').update(canonicalizeJson(entry), 'utf-8').digest('hex');
}

// Menghitung tanda tangan HMAC-SHA256 yang mengikat prevHash dengan seluruh isi entri baru
function computeEntryMac(
  subkey: Buffer,
  prevHash: string,
  payloadWithoutMac: Omit<AuditLogEntry, 'entryMac'>
): string {
  const material = `${prevHash}|${canonicalizeJson(payloadWithoutMac)}`;
  return createHmac('sha256', subkey).update(material, 'utf-8').digest('hex');
}

// Membaca baris terakhir dari file audit.jsonl untuk menyambung nomor indeks dan rantai hash
function getLastEntry(logFilePath: string): AuditLogEntry | null {
  if (!fs.existsSync(logFilePath)) {
    return null;
  }
  const raw = fs.readFileSync(logFilePath, 'utf-8').trim();
  if (!raw) {
    return null;
  }
  const lines = raw.split(/\r?\n/);
  const lastLine = lines[lines.length - 1];
  return JSON.parse(lastLine) as AuditLogEntry;
}

// Menambahkan satu baris log audit baru ke file JSONL dengan penomoran dan rantai HMAC otomatis
export function appendAuditLog(
  event: AuditEventType,
  metadata: Record<string, AuditMetadataValue> = {},
  options?: {
    actorId?: string;
    logFilePath?: string;
    masterKey?: Buffer;
    now?: Date;
  }
): AuditLogEntry {
  const logFilePath = options?.logFilePath ?? DEFAULT_AUDIT_LOG_FILE;
  const dir = path.dirname(logFilePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  }

  // Ambil subkunci audit dan sambungkan dengan entri terakhir (atau GENESIS jika file baru)
  const subkey = deriveSubkey('audit-log-chain', options?.masterKey);
  const lastEntry = getLastEntry(logFilePath);
  const index = lastEntry ? lastEntry.index + 1 : 0;
  const prevHash = lastEntry ? computeEntryHash(lastEntry) : GENESIS_HASH;
  const timestamp = (options?.now ?? new Date()).toISOString();

  const payloadWithoutMac: Omit<AuditLogEntry, 'entryMac'> = {
    index,
    timestamp,
    event,
    ...(options?.actorId ? { actorId: options.actorId.normalize('NFC') } : {}),
    metadata: sanitizeMetadata(metadata),
    prevHash,
  };

  // Hitung HMAC entri dan tulis sebagai satu baris JSON baru dengan izin file ketat (0o600)
  const entryMac = computeEntryMac(subkey, prevHash, payloadWithoutMac);
  const entry: AuditLogEntry = {
    ...payloadWithoutMac,
    entryMac,
  };

  fs.appendFileSync(logFilePath, `${JSON.stringify(entry)}\n`, {
    encoding: 'utf-8',
    mode: 0o600,
  });

  return entry;
}

// Memeriksa keutuhan seluruh isi file audit.jsonl baris demi baris untuk mendeteksi manipulasi
export function verifyAuditLogChain(options?: {
  logFilePath?: string;
  masterKey?: Buffer;
}): AuditChainVerificationResult {
  const logFilePath = options?.logFilePath ?? DEFAULT_AUDIT_LOG_FILE;
  if (!fs.existsSync(logFilePath)) {
    return { valid: true, totalEntries: 0 };
  }

  const raw = fs.readFileSync(logFilePath, 'utf-8').trim();
  if (!raw) {
    return { valid: true, totalEntries: 0 };
  }

  const subkey = deriveSubkey('audit-log-chain', options?.masterKey);
  const lines = raw.split(/\r?\n/);
  let expectedPrevHash = GENESIS_HASH;

  for (let i = 0; i < lines.length; i++) {
    // 1. Pastikan baris berupa JSON valid dan nomor urut indeks tidak melompat
    let entry: AuditLogEntry;
    try {
      entry = JSON.parse(lines[i]) as AuditLogEntry;
    } catch {
      return {
        valid: false,
        totalEntries: lines.length,
        brokenAtIndex: i,
        reason: 'INVALID_JSON_LINE',
      };
    }

    if (entry.index !== i) {
      return {
        valid: false,
        totalEntries: lines.length,
        brokenAtIndex: i,
        reason: 'SEQUENCE_INDEX_MISMATCH',
      };
    }

    // 2. Pastikan prevHash cocok dengan hash SHA-256 dari baris tepat di atasnya
    if (entry.prevHash !== expectedPrevHash) {
      return {
        valid: false,
        totalEntries: lines.length,
        brokenAtIndex: i,
        reason: 'PREV_HASH_MISMATCH',
      };
    }

    // 3. Hitung ulang HMAC baris ini dan cocokkan secara constant-time dengan entryMac
    const { entryMac, ...payloadWithoutMac } = entry;
    if (typeof entryMac !== 'string' || !/^[0-9a-f]{64}$/i.test(entryMac)) {
      return {
        valid: false,
        totalEntries: lines.length,
        brokenAtIndex: i,
        reason: 'INVALID_MAC_FORMAT',
      };
    }

    const expectedMacHex = computeEntryMac(subkey, entry.prevHash, payloadWithoutMac);
    const actualMacBuf = Buffer.from(entryMac.toLowerCase(), 'hex');
    const expectedMacBuf = Buffer.from(expectedMacHex, 'hex');

    if (
      actualMacBuf.length !== expectedMacBuf.length ||
      !timingSafeEqual(actualMacBuf, expectedMacBuf)
    ) {
      return {
        valid: false,
        totalEntries: lines.length,
        brokenAtIndex: i,
        reason: 'ENTRY_MAC_INVALID',
      };
    }

    // Perbarui hash acuan untuk memvalidasi baris berikutnya
    expectedPrevHash = computeEntryHash(entry);
  }

  return { valid: true, totalEntries: lines.length };
}
