/**
 * File lib/env.ts berfungsi sebagai validator environment variable sisi server
 * dengan pendekatan fail-fast berbasis Zod 4 (lazy-parsed & ter-cache) serta
 * jembatan pembacaan Docker secrets (/run/secrets/* dan *_FILE) untuk
 * memastikan konfigurasi penting database, autentikasi, kriptografi, dan layanan
 * email eksternal valid sebelum digunakan.
 * Acuan: docs/arsitektur.md, docs/keamanan.md, dan security/risk-register.md (R-04)
 */

import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { z } from "zod";

// Direktori default tempat Docker Compose memasang berkas secret runtime
const DOCKER_SECRETS_DIR = "/run/secrets";

// Mengubah string kosong atau spasi saja menjadi undefined agar field opsional tidak gagal validasi
function emptyToUndefined(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

// Membaca isi berkas secret jika tersedia dan mengembalikan nilai yang sudah di-trim
function readSecretFile(filePath: string | undefined): string | undefined {
  const normalizedPath = emptyToUndefined(filePath);
  if (!normalizedPath || !existsSync(normalizedPath)) {
    return undefined;
  }

  return emptyToUndefined(readFileSync(normalizedPath, "utf8"));
}

// Menyelesaikan nilai variabel sensitif dengan prioritas:
// 1. <NAMA>_FILE, 2. /run/secrets/<nama_lowercase>, 3. process.env.<NAMA>
export function readSecretEnv(envName: string, fallbackNames: string[] = []): string | undefined {
  // Prioritas 1: path eksplisit dari variabel <NAMA>_FILE
  const fromExplicitFile = readSecretFile(process.env[`${envName}_FILE`]);
  if (fromExplicitFile) {
    return fromExplicitFile;
  }

  // Prioritas 2: berkas Docker secret standar di /run/secrets/<nama_lowercase>
  const fromDockerSecret = readSecretFile(`${DOCKER_SECRETS_DIR}/${envName.toLowerCase()}`);
  if (fromDockerSecret) {
    return fromDockerSecret;
  }

  // Prioritas 3: fallback langsung ke environment variable utama atau alias yang diizinkan
  const fromProcessEnv = emptyToUndefined(process.env[envName]);
  if (fromProcessEnv) {
    return fromProcessEnv;
  }

  // Periksa nama variabel alias (mis. AUTH_SECRET untuk BETTER_AUTH_SECRET)
  for (const fallbackName of fallbackNames) {
    const fallbackValue = emptyToUndefined(process.env[fallbackName]);
    if (fallbackValue) {
      return fallbackValue;
    }
  }

  return undefined;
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

// Membaca nilai mentah environment server dengan dukungan Docker secrets dan normalisasi string kosong
function readRawServerEnv() {
  // Baca API key email melalui jembatan secret agar konsisten dengan variabel sensitif lain
  const emailApiKey = readSecretEnv("EMAIL_API_KEY");
  // Baca nama provider email non-sensitif dan normalisasi ke huruf kecil
  const rawProvider = emptyToUndefined(process.env.EMAIL_PROVIDER)?.toLowerCase();

  return {
    DATABASE_URL: readSecretEnv("DATABASE_URL") ?? "",
    BETTER_AUTH_SECRET: readSecretEnv("BETTER_AUTH_SECRET", ["AUTH_SECRET"]) ?? "",
    STUDANCE_MASTER_KEY: readSecretEnv("STUDANCE_MASTER_KEY"),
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
