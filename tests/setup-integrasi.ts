/**
 * Setup & Safety Guard untuk project pengujian integrasi Vitest (`integrasi`).
 * Memastikan variabel `.env.test` termuat sebelum eksekusi dan memblokir pengujian
 * apabila `DATABASE_URL` tidak mengarah ke basis data uji (`test` / `_uji`).
 * Acuan: docs/arsitektur.md & docs/keamanan.md
 */

import { config } from "dotenv";
import { afterAll, vi } from "vitest";

// Muat konfigurasi lingkungan uji dari `.env.test` sebelum validasi URL basis data
config({ path: ".env.test" });

// Ambil string koneksi basis data uji dari environment
const databaseUrl = process.env.DATABASE_URL ?? "";

// Validasi agar pengujian integrasi tidak pernah menyentuh basis data non-uji
if (!databaseUrl.includes("test") && !databaseUrl.includes("_uji")) {
  throw new Error(
    "SAFETY GUARD: DATABASE_URL pada pengujian integrasi wajib mengandung kata 'test' atau '_uji'."
  );
}

// Bypass penanda `server-only` agar modul DAL dapat diimpor langsung pada Vitest
vi.mock("server-only", () => ({}));

// Putuskan koneksi Prisma Client setelah seluruh suite pada file integrasi selesai
afterAll(async () => {
  // Impor lazy agar mock `server-only` sudah aktif terlebih dahulu
  const { db } = await import("@/lib/db");
  await db.$disconnect();
});
