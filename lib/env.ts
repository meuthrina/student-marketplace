/**
 * File lib/env.ts berfungsi sebagai validator environment variable sisi server
 * dengan pendekatan fail-fast berbasis Zod 4 (lazy-parsed & ter-cache) untuk
 * memastikan konfigurasi penting database, autentikasi, kriptografi, dan layanan
 * email eksternal valid sebelum digunakan.
 * Acuan: docs/arsitektur.md & docs/keamanan.md
 */

import "server-only";
import { z } from "zod";

// Mengubah string kosong atau spasi saja menjadi undefined agar field opsional tidak gagal validasi
function emptyToUndefined(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

// Skema provider email sandbox/transaksional yang didukung oleh Studance
const emailProviderSchema = z.enum(["mailtrap", "brevo", "resend", "disabled"]);

// Skema validasi environment variable sisi server menggunakan Zod 4
const serverEnvSchema = z.object({
  // URL koneksi database PostgreSQL wajib valid
  DATABASE_URL: z.string().url("DATABASE_URL harus berupa URL PostgreSQL yang valid."),
  // Secret autentikasi Better Auth wajib minimal 32 karakter
  BETTER_AUTH_SECRET: z
    .string()
    .min(32, "BETTER_AUTH_SECRET minimal harus 32 karakter."),
  // Master key kriptografi HKDF/AES-256-GCM (opsional saat build/test tertentu)
  STUDANCE_MASTER_KEY: z.string().optional(),
  // Provider email eksternal dengan default 'disabled' bila belum dikonfigurasi
  EMAIL_PROVIDER: emailProviderSchema.default("disabled"),
  // Endpoint HTTP kustom vendor email (opsional, harus URL valid jika diisi)
  EMAIL_API_URL: z.string().url("EMAIL_API_URL harus berupa URL yang valid.").optional(),
  // API key vendor email eksternal (opsional saat mode disabled)
  EMAIL_API_KEY: z.string().optional(),
  // Alamat email pengirim default untuk notifikasi Studance
  EMAIL_FROM: z
    .string()
    .email("EMAIL_FROM harus berupa alamat email yang valid.")
    .default("no-reply@studance.local"),
  // ID Inbox khusus untuk layanan Mailtrap Email Sandbox (opsional)
  MAILTRAP_INBOX_ID: z.string().optional(),
});

// Tipe objek environment server yang telah lolos validasi Zod
export type ServerEnv = z.infer<typeof serverEnvSchema>;

// Penyimpanan cache hasil parsing agar efisien di runtime sekaligus aman terhadap perubahan env di tes
let cachedEnvKey: string | null = null;
let cachedEnvValue: ServerEnv | null = null;

// Membaca nilai mentah environment server dengan normalisasi fallback dan string kosong
function readRawServerEnv() {
  const emailApiKey = emptyToUndefined(process.env.EMAIL_API_KEY);
  const rawProvider = emptyToUndefined(process.env.EMAIL_PROVIDER)?.toLowerCase();

  return {
    DATABASE_URL: emptyToUndefined(process.env.DATABASE_URL) ?? "",
    BETTER_AUTH_SECRET:
      emptyToUndefined(process.env.BETTER_AUTH_SECRET) ??
      emptyToUndefined(process.env.AUTH_SECRET) ??
      "",
    STUDANCE_MASTER_KEY: emptyToUndefined(process.env.STUDANCE_MASTER_KEY),
    // Jika API key kosong, otomatis arahkan provider ke 'disabled' agar aplikasi tetap aman berjalan
    EMAIL_PROVIDER: emailApiKey ? rawProvider ?? "disabled" : "disabled",
    EMAIL_API_URL: emptyToUndefined(process.env.EMAIL_API_URL),
    EMAIL_API_KEY: emailApiKey,
    EMAIL_FROM: emptyToUndefined(process.env.EMAIL_FROM),
    MAILTRAP_INBOX_ID: emptyToUndefined(process.env.MAILTRAP_INBOX_ID),
  };
}

// Mengambil environment server tervalidasi secara lazy (aman saat next build & vitest)
export function getServerEnv(): ServerEnv {
  const raw = readRawServerEnv();
  const envKey = JSON.stringify(raw);

  // Gunakan cache bila seluruh variabel terkait belum berubah sejak pembacaan terakhir
  if (cachedEnvValue && cachedEnvKey === envKey) {
    return cachedEnvValue;
  }

  const parsed = serverEnvSchema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Konfigurasi environment server tidak valid: ${details}`);
  }

  cachedEnvKey = envKey;
  cachedEnvValue = parsed.data;
  return cachedEnvValue;
}
