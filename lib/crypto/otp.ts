/**
 * File lib/crypto/otp.ts berfungsi sebagai modul pembuatan dan verifikasi kode OTP
 * 6-digit untuk verifikasi email kampus (.ac.id). Modul ini menggunakan CSPRNG bebas bias,
 * mengikat OTP ke konteks pengguna dan waktu kedaluwarsa (15 menit) dengan HMAC-SHA256,
 * serta memverifikasinya secara aman terhadap timing attack menggunakan timingSafeEqual.
 */

/**
 * Modul OTP Verifikasi Email Kampus (.ac.id)
 * Platform: Studance (Student Freelance Marketplace)
 * Acuan: KEPUTUSAN.md (ADR-02 — CSPRNG 6-digit + HMAC-SHA256 + TTL 15 menit)
 */

import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { deriveSubkey } from './key-manager';
import { normalizeNfcString } from './input-validator';

// Konstanta konfigurasi OTP: 6 digit, masa berlaku 15 menit, dan batas rejection sampling
export const OTP_LENGTH = 6;
export const OTP_MODULUS = 1_000_000;
export const OTP_TTL_MS = 15 * 60 * 1000;
// Kelipatan terbesar 1.000.000 di bawah batas uint32 (2^32) untuk menghilangkan modulo bias
const REJECTION_LIMIT = 4_294_000_000;

// Metadata konteks yang diikatkan ke dalam perhitungan HMAC OTP
export interface OtpContext {
  userId: string;
  email: string;
  expiresAt: Date;
}

// Hasil pembuatan OTP baru: kode mentah (untuk dikirim ke email), MAC (untuk disimpan di DB), dan waktu expired
export interface GeneratedOtp {
  code: string;
  mac: string;
  expiresAt: Date;
}

// Menghasilkan kode OTP 6-digit secara acak dan seragam menggunakan CSPRNG + rejection sampling
export function generateOtpCode(): string {
  while (true) {
    const value = randomBytes(4).readUInt32BE(0);
    // Tolak angka di atas REJECTION_LIMIT agar distribusi sisa bagi 1.000.000 merata sempurna
    if (value < REJECTION_LIMIT) {
      return String(value % OTP_MODULUS).padStart(OTP_LENGTH, '0');
    }
  }
}

// Menyusun string kanonis yang menggabungkan kode OTP dengan userId, email, dan waktu kedaluwarsa
function buildOtpMessage(code: string, context: OtpContext): string {
  const normCode = normalizeNfcString(code, 'OtpCode');
  const normUserId = normalizeNfcString(context.userId, 'UserId');
  const normEmail = normalizeNfcString(context.email, 'Email').toLowerCase();
  const expiresAtIso =
    context.expiresAt instanceof Date && !Number.isNaN(context.expiresAt.getTime())
      ? context.expiresAt.toISOString()
      : (() => {
          throw new Error('InvalidExpiresAt: Waktu kedaluwarsa OTP tidak valid.');
        })();

  return `otp|code:${normCode}|user:${normUserId}|email:${normEmail}|exp:${expiresAtIso}`;
}

// Menghitung digest HMAC-SHA256 atas pesan OTP menggunakan subkunci HKDF 'otp-verification'
export function computeOtpMac(
  code: string,
  context: OtpContext,
  masterKey?: Buffer
): string {
  const subkey = deriveSubkey('otp-verification', masterKey);
  const message = buildOtpMessage(code, context);
  return createHmac('sha256', subkey).update(message, 'utf-8').digest('hex');
}

// Membuat OTP baru lengkap dengan kode 6-digit, nilai MAC, dan waktu kedaluwarsa (+15 menit default)
export function generateOtp(
  userId: string,
  email: string,
  options?: { now?: Date; ttlMs?: number; masterKey?: Buffer }
): GeneratedOtp {
  const now = options?.now ?? new Date();
  const ttlMs = options?.ttlMs ?? OTP_TTL_MS;
  const expiresAt = new Date(now.getTime() + ttlMs);
  const code = generateOtpCode();
  const mac = computeOtpMac(code, { userId, email, expiresAt }, options?.masterKey);

  return { code, mac, expiresAt };
}

// Memverifikasi input OTP pengguna secara fail-closed (cek format, cek expired, lalu bandingkan MAC secara constant-time)
export function verifyOtp(
  code: string,
  context: OtpContext,
  storedMac: string,
  options?: { now?: Date; masterKey?: Buffer }
): boolean {
  // Validasi format kode harus tepat 6 digit angka dan MAC harus hex SHA-256 (64 karakter)
  if (typeof code !== 'string' || !/^\d{6}$/.test(code.trim())) {
    return false;
  }
  if (typeof storedMac !== 'string' || !/^[0-9a-fA-F]{64}$/.test(storedMac.trim())) {
    return false;
  }
  if (!(context.expiresAt instanceof Date) || Number.isNaN(context.expiresAt.getTime())) {
    return false;
  }

  // Tolak jika waktu saat ini sudah melewati batas kedaluwarsa OTP
  const now = options?.now ?? new Date();
  if (now.getTime() > context.expiresAt.getTime()) {
    return false;
  }

  // Hitung ulang MAC dari kode input dan bandingkan dengan MAC tersimpan menggunakan timingSafeEqual
  const expectedHex = computeOtpMac(code.trim(), context, options?.masterKey);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const storedBuf = Buffer.from(storedMac.trim().toLowerCase(), 'hex');

  if (expectedBuf.length !== storedBuf.length) {
    return false;
  }

  return timingSafeEqual(expectedBuf, storedBuf);
}
