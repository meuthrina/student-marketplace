/**
 * File ini berfungsi sebagai skema validasi Zod untuk proses verifikasi mahasiswa aktif,
 * mencakup permintaan dan pengecekan kode OTP 6-digit melalui email kampus (*.ac.id)
 * serta validasi metadata pengajuan Kartu Tanda Mahasiswa (KTM).
 */

import { z } from 'zod';

// Pola regex untuk memvalidasi alamat email kampus (*@*.ac.id) dan domain kampus (*.ac.id)
const CAMPUS_EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.ac\.id$/i;
const CAMPUS_DOMAIN_REGEX = /^[a-z0-9.-]+\.ac\.id$/;

// Skema validasi saat mahasiswa meminta pengiriman kode OTP ke email kampusnya
export const otpRequestSchema = z
  .object({
    action: z.literal('REQUEST'),
    campusEmail: z
      .string()
      .trim()
      .toLowerCase()
      .regex(CAMPUS_EMAIL_REGEX, {
        error: 'Email wajib menggunakan domain kampus resmi (*.ac.id).',
      }),
  })
  .strict();

// Skema validasi saat mahasiswa mengirimkan kode OTP 6-digit untuk diverifikasi
export const otpVerifySchema = z
  .object({
    action: z.literal('VERIFY'),
    campusEmail: z
      .string()
      .trim()
      .toLowerCase()
      .regex(CAMPUS_EMAIL_REGEX, {
        error: 'Email wajib menggunakan domain kampus resmi (*.ac.id).',
      }),
    otpCode: z
      .string()
      .trim()
      .regex(/^[0-9]{6}$/, {
        error: 'Kode OTP harus berupa 6 digit angka.',
      }),
  })
  .strict();

// Gabungan skema aksi OTP berdasarkan pembeda (discriminator) field `action` ('REQUEST' | 'VERIFY')
export const otpActionSchema = z.discriminatedUnion('action', [
  otpRequestSchema,
  otpVerifySchema,
]);

// Skema validasi metadata teks saat mahasiswa mengunggah foto/dokumen KTM untuk verifikasi manual
export const ktmMetaSchema = z
  .object({
    campusName: z
      .string()
      .trim()
      .min(3, { error: 'Nama kampus minimal 3 karakter.' })
      .max(120, { error: 'Nama kampus maksimal 120 karakter.' }),
    campusDomain: z
      .string()
      .trim()
      .toLowerCase()
      .regex(CAMPUS_DOMAIN_REGEX, {
        error: 'Domain kampus harus berformat *.ac.id yang valid.',
      }),
    nim: z
      .string()
      .trim()
      .min(5, { error: 'NIM minimal 5 karakter.' })
      .max(30, { error: 'NIM maksimal 30 karakter.' }),
  })
  .strict(); // Tolak properti asing di luar kontrak skema

// Ekspor tipe TypeScript hasil inferensi otomatis dari masing-masing skema Zod
export type OtpRequestInput = z.infer<typeof otpRequestSchema>;
export type OtpVerifyInput = z.infer<typeof otpVerifySchema>;
export type OtpActionInput = z.infer<typeof otpActionSchema>;
export type KtmMetaInput = z.infer<typeof ktmMetaSchema>;
