/**
 * File lib/db.ts berfungsi sebagai pengelola koneksi database utama (singleton)
 * menggunakan Prisma ORM 7 + adapter PostgreSQL. Pembacaan DATABASE_URL mendukung
 * Docker secrets (/run/secrets/database_url dan DATABASE_URL_FILE) serta
 * diinisialisasi secara lazy agar aman saat build kontainer tanpa secrets runtime.
 * Acuan: docs/arsitektur.md, docs/keamanan.md, dan security/risk-register.md (R-04)
 */

// Mencegah file ini diimpor ke Client Component (hanya berjalan di server)
import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { readSecretEnv } from "@/lib/env";

// Siapkan wadah global agar instance Prisma tidak dibuat berulang kali saat hot-reload
const globalForPrisma = globalThis as unknown as { studanceDb?: PrismaClient };

// Membuat atau mengembalikan instance PrismaClient secara lazy saat pertama kali diakses
function getPrismaClient(): PrismaClient {
  if (globalForPrisma.studanceDb) {
    return globalForPrisma.studanceDb;
  }

  // Ambil URL database dari DATABASE_URL_FILE, /run/secrets/database_url, atau process.env.DATABASE_URL
  const connectionString = readSecretEnv("DATABASE_URL");
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not defined");
  }

  // Inisialisasi adapter PostgreSQL untuk PrismaClient
  const adapter = new PrismaPg({
    connectionString,
  });

  // Tentukan tingkat log Prisma: aktifkan query log hanya saat PRISMA_LOG=query (diagnosis lokal)
  const prismaLogLevels: Array<"query" | "warn" | "error"> =
    process.env.PRISMA_LOG === "query"
      ? ["query", "warn", "error"]
      : ["warn", "error"];

  // Buat instance PrismaClient baru dengan tingkat log sesuai mode diagnosis
  const client = new PrismaClient({
    adapter,
    log: prismaLogLevels,
  });

  // Simpan instance ke global agar tetap singleton lintas hot-reload maupun permintaan runtime
  globalForPrisma.studanceDb = client;
  return client;
}

// Proxy singleton lazy agar impor modul saat `next build` tidak memicu error sebelum runtime
export const db: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrismaClient();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

// Alias kompatibilitas bagi modul lama yang masih mengimpor nama `prisma`
export const prisma = db;
