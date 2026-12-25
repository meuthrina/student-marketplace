/**
 * Global Setup Playwright E2E: memastikan basis data uji (`studance_test`)
 * direset dari keadaan kosong, dimigrasikan, dan di-seed ulang secara bersih
 * sebelum seluruh pengujian dijalankan.
 * Acuan: docs/arsitektur.md & prisma/seed.ts
 */

import path from "node:path";
import { execSync } from "node:child_process";
import dotenv from "dotenv";

// Guard pengaman agar perintah reset TIDAK PERNAH menyentuh database non-test
function assertTestDatabaseUrl(databaseUrl: string | undefined): string {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL pada .env.test belum dikonfigurasi.");
  }

  let dbName = "";
  try {
    dbName = new URL(databaseUrl).pathname.toLowerCase();
  } catch {
    throw new Error("Format DATABASE_URL pada .env.test tidak valid.");
  }

  if (!dbName.includes("test")) {
    throw new Error(
      `DIBATALKAN: DATABASE_URL (${dbName}) tidak mengandung kata 'test'. Demi keamanan, reset ditolak.`
    );
  }

  return databaseUrl;
}

export default async function globalSetup() {
  // Muat ulang .env.test secara eksplisit agar menimpa env pengembangan
  dotenv.config({ path: path.resolve(process.cwd(), ".env.test"), override: true });
  const testDbUrl = assertTestDatabaseUrl(process.env.DATABASE_URL);

  const env = {
    ...process.env,
    DATABASE_URL: testDbUrl,
    EMAIL_API_KEY: "",
    EMAIL_PROVIDER: "disabled",
  };

  // Kosongkan & terapkan ulang seluruh migrasi pada studance_test
  execSync("npx prisma migrate reset --force", {
    stdio: "inherit",
    env,
  });

  // Isi data awal sintetis idempoten (admin, klien, mahasiswa terverifikasi, jasa, proyek, kunci Ed25519)
  execSync("npx prisma db seed", {
    stdio: "inherit",
    env,
  });
}
