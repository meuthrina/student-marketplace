/**
 * File lib/crypto/key-manager.ts berfungsi sebagai pengelola kunci kriptografi utama
 * yang bertugas membuat, memuat, memvalidasi keamanan izin berkas kunci master 256-bit,
 * serta menurunkan subkunci terpisah untuk setiap fitur aplikasi menggunakan standar
 * HKDF-SHA256 (prinsip "Satu Kunci, Satu Tujuan").
 */

/**
 * Modul Manajemen Kunci Kriptografi & HKDF-SHA256 (RFC 5869)
 * Platform: Studance (Student Freelance Marketplace)
 * Acuan: KEPUTUSAN.md (Fondasi Manajemen Kunci DS4) & NIST SP 800-57 Part 1 §5.2
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { randomBytes, hkdfSync } from 'node:crypto';

// Konstanta konfigurasi nama env, lokasi default file kunci di luar repo, dan panjang kunci (32 byte = 256-bit)
export const MASTER_KEY_ENV = 'STUDANCE_MASTER_KEY';
export const DEFAULT_KEY_PATH = path.join(os.homedir(), '.studance', 'master.key');
export const KEY_LENGTH = 32;
export const HKDF_INFO_PREFIX = 'studance:v1:';

// Daftar resmi tujuan penggunaan subkunci yang diizinkan di aplikasi
export const ALLOWED_KEY_PURPOSES = [
  'proposal-encryption',
  'ktm-encryption',
  'otp-verification',
  'audit-log-chain',
] as const;

export type KeyPurpose = (typeof ALLOWED_KEY_PURPOSES)[number];

// Custom error khusus untuk menandai kegagalan pada proses manajemen kunci
export class KeyManagementError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'KeyManagementError';
  }
}

// Memastikan file kunci hanya bisa diakses oleh pemilik akun (izin 0o600, bukan group/other)
export function checkFilePermissions(mode: number): void {
  if ((mode & 0o077) !== 0) {
    throw new KeyManagementError(
      `InsecureKeyPermissions: Izin berkas kunci terlalu terbuka (mode: 0o${(mode & 0o777).toString(8)}). Izin wajib 0o600 (owner only).`
    );
  }
}

// Membuat kunci master acak baru dan menyimpannya ke file tanpa menimpa file yang sudah ada (flag 'wx')
export function generateAndSaveMasterKey(targetPath?: string): string {
  const destination = targetPath ?? DEFAULT_KEY_PATH;
  const dir = path.dirname(destination);

  // Buat folder penyimpanan dengan izin khusus pemilik (0o700) jika belum ada
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  }

  const masterKey = randomBytes(KEY_LENGTH);

  try {
    // Tulis kunci dalam format hex; gagal otomatis jika file sudah ada (EEXIST)
    fs.writeFileSync(destination, masterKey.toString('hex'), {
      encoding: 'ascii',
      mode: 0o600,
      flag: 'wx',
    });
  } catch (error: unknown) {
    if ((error as { code?: string })?.code === 'EEXIST') {
      throw new KeyManagementError(
        `FileExistsError: Berkas kunci sudah ada di '${destination}'. Operasi dibatalkan demi mencegah penimpaan kunci.`
      );
    }
    throw new KeyManagementError(
      `WriteKeyError: Gagal menyimpan berkas kunci master: ${(error as Error).message}`
    );
  }

  return destination;
}

// Memuat kunci master dari path khusus, environment variable, atau lokasi default secara aman (fail-closed)
export function loadMasterKey(
  keyPath?: string,
  options?: { simulatedMode?: number; forcePermissionCheck?: boolean }
): Buffer {
  let rawContent: string | null = null;

  // Prioritas 1: Muat dari path file kustom jika parameter keyPath diberikan
  if (keyPath) {
    if (!fs.existsSync(keyPath)) {
      throw new KeyManagementError(
        `KeyFileNotFound: Berkas kunci master tidak ditemukan di '${keyPath}'`
      );
    }

    if (options?.simulatedMode !== undefined) {
      checkFilePermissions(options.simulatedMode);
    } else if (process.platform !== 'win32' || options?.forcePermissionCheck) {
      const stat = fs.statSync(keyPath);
      checkFilePermissions(stat.mode);
    }

    try {
      rawContent = fs.readFileSync(keyPath, 'ascii').trim();
    } catch (err: unknown) {
      throw new KeyManagementError(
        `ReadError: Gagal membaca berkas kunci master: ${(err as Error).message}`
      );
    }
  // Prioritas 2: Muat dari environment variable STUDANCE_MASTER_KEY
  } else if (process.env[MASTER_KEY_ENV]?.trim()) {
    rawContent = process.env[MASTER_KEY_ENV]!.trim();
  // Prioritas 3: Muat dari file default ~/.studance/master.key
  } else if (fs.existsSync(DEFAULT_KEY_PATH)) {
    if (options?.simulatedMode !== undefined) {
      checkFilePermissions(options.simulatedMode);
    } else if (process.platform !== 'win32' || options?.forcePermissionCheck) {
      const stat = fs.statSync(DEFAULT_KEY_PATH);
      checkFilePermissions(stat.mode);
    }

    try {
      rawContent = fs.readFileSync(DEFAULT_KEY_PATH, 'ascii').trim();
    } catch (err: unknown) {
      throw new KeyManagementError(
        `ReadError: Gagal membaca berkas kunci master: ${(err as Error).message}`
      );
    }
  } else {
    throw new KeyManagementError(
      `KeyNotFound: Kunci master tidak ditemukan pada environment variable '${MASTER_KEY_ENV}' maupun path default (${DEFAULT_KEY_PATH})`
    );
  }

  // Konversi string kunci (format hex 64 karakter atau binary mentah 32 byte) menjadi Buffer
  let keyBuffer: Buffer;
  if (/^[0-9a-fA-F]+$/.test(rawContent) && rawContent.length % 2 === 0) {
    keyBuffer = Buffer.from(rawContent, 'hex');
  } else {
    keyBuffer = Buffer.from(rawContent, 'binary');
  }

  // Validasi akhir: pastikan ukuran buffer kunci tepat 32 byte (256-bit)
  if (keyBuffer.length !== KEY_LENGTH) {
    throw new KeyManagementError(
      `InvalidKeyLength: Panjang kunci master tidak valid (${keyBuffer.length} byte). Wajib tepat ${KEY_LENGTH} byte (256-bit).`
    );
  }

  return keyBuffer;
}

// Menurunkan subkunci unik 32 byte dari kunci master menggunakan algoritma HKDF-SHA256
export function deriveSubKey(masterKey: Buffer, contextPurpose: string): Buffer {
  if (!Buffer.isBuffer(masterKey) || masterKey.length !== KEY_LENGTH) {
    throw new KeyManagementError(
      `InvalidMasterKey: Kunci master wajib berupa Buffer ${KEY_LENGTH} byte`
    );
  }

  const normalizedPurpose =
    typeof contextPurpose === 'string' ? contextPurpose.trim().normalize('NFC') : '';
  if (!normalizedPurpose) {
    throw new KeyManagementError(
      'InvalidPurpose: Context purpose wajib berupa string non-kosong'
    );
  }

  // Gabungkan prefix versi dengan nama purpose sebagai konteks pemisah kunci
  const info = Buffer.from(`${HKDF_INFO_PREFIX}${normalizedPurpose}`, 'utf-8');
  const subKeyArrayBuffer = hkdfSync('sha256', masterKey, Buffer.alloc(0), info, KEY_LENGTH);

  return Buffer.from(subKeyArrayBuffer);
}

// Wrapper ketat yang hanya mengizinkan 4 label purpose resmi yang terdaftar di ALLOWED_KEY_PURPOSES
export function deriveSubkey(purpose: KeyPurpose, masterKey?: Buffer): Buffer {
  if (!ALLOWED_KEY_PURPOSES.includes(purpose)) {
    throw new KeyManagementError(
      `UnsupportedPurpose: Label purpose '${String(purpose)}' tidak diizinkan.`
    );
  }
  const key = masterKey ?? loadMasterKey();
  return deriveSubKey(key, purpose);
}
