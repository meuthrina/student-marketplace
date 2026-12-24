/**
 * File ini berfungsi sebagai modul hashing dan verifikasi kata sandi pengguna
 * menggunakan algoritma Argon2id sesuai standar OWASP Password Storage Cheat Sheet,
 * lengkap dengan salt acak unik per pengguna dan normalisasi Unicode NFC.
 */

import { randomBytes } from 'node:crypto';
import { hash as argon2Hash, verify as argon2Verify, type Options } from '@node-rs/argon2';

/**
 * Konfigurasi Hashing Kata Sandi Argon2id (ADR-01)
 * Acuan: KEPUTUSAN.md & OWASP Password Storage Cheat Sheet
 * - Algoritma: Argon2id (RFC 9106, kode 2) -> tahan serangan side-channel & GPU cracking
 * - Salt: 16 byte acak CSPRNG per pengguna -> mencegah serangan rainbow table
 * - Memori: 19 MiB (19456 KiB)
 * - Iterasi: 2
 * - Paralelisme: 1
 * - Panjang keluaran: 32 byte
 */
export const ARGON2ID_OPTIONS = {
  algorithm: 2,   // Algorithm.Argon2id (aman untuk isolatedModules / esbuild)
  version: 1,     // Version.V0x13 (versi standar Argon2 terbaru)
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32,
} satisfies Options;

// Panjang salt acak dalam byte (16 byte = 128-bit)
export const ARGON2ID_SALT_LENGTH = 16;

/**
 * Menghasilkan hash Argon2id dengan salt acak 16 byte dari CSPRNG.
 * Kata sandi dinormalisasi ke Unicode NFC terlebih dahulu agar representasi
 * karakter khusus selalu konsisten saat registrasi maupun login.
 */
export async function hashPassword(password: string): Promise<string> {
  if (typeof password !== 'string' || password.length === 0) {
    throw new Error('Password wajib berupa string non-kosong.');
  }
  const salt = randomBytes(ARGON2ID_SALT_LENGTH);
  return argon2Hash(password.normalize('NFC'), {
    ...ARGON2ID_OPTIONS,
    salt,
  });
}

/**
 * Memverifikasi kata sandi terhadap hash PHC Argon2id secara fail-closed.
 * Langsung mengembalikan false jika tipe data salah, prefix bukan `$argon2id$`,
 * atau terjadi kegagalan saat proses verifikasi internal.
 */
export async function verifyPassword(hashedPassword: string, password: string): Promise<boolean> {
  if (typeof hashedPassword !== 'string' || typeof password !== 'string') {
    return false;
  }
  // Tolak hash yang tidak menggunakan algoritma Argon2id (mencegah downgrade algoritma)
  if (!hashedPassword.startsWith('$argon2id$')) {
    return false;
  }
  try {
    return await argon2Verify(hashedPassword, password.normalize('NFC'));
  } catch {
    return false;
  }
}
