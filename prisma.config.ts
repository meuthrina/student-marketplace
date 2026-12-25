/**
 * File prisma.config.ts mengatur lokasi skema, direktori migrasi, skrip seed, serta
 * sumber URL koneksi database untuk Prisma 7 CLI (prioritas koneksi unpooled/direct).
 * Acuan: docs/arsitektur.md dan docs/keamanan.md
 */

import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Prioritaskan URL koneksi langsung (unpooled) untuk migrasi Prisma di Vercel/Neon sebelum fallback DATABASE_URL
const migrationDatabaseUrl =
  process.env.DATABASE_URL_UNPOOLED ?? process.env.DIRECT_URL ?? env("DATABASE_URL");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "npx tsx prisma/seed.ts",
  },
  datasource: {
    url: migrationDatabaseUrl,
  },
});
