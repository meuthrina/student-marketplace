/* 
  File lib/db.ts pada gambar berfungsi sebagai pengelola koneksi database (database client) utama
  menggunakan Prisma ORM yang dirancang agar aman dari kebocoran koneksi saat proses pengembangan (development).
*/

// Mencegah file ini diimpor ke Client Component (hanya berjalan di server)
import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// Ambil dan pastikan URL database tersedia di environment variable
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is not defined");
}

// Inisialisasi adapter PostgreSQL untuk PrismaClient
const adapter = new PrismaPg({
  connectionString,
});

// Siapkan wadah global agar instance Prisma tidak dibuat berulang kali saat hot-reload
const globalForPrisma = globalThis as unknown as { studanceDb?: PrismaClient };

// Gunakan instance Prisma yang sudah ada di global, atau buat baru jika belum ada
export const db =
  globalForPrisma.studanceDb ??
  new PrismaClient({
    adapter,
    // Atur tingkat log: tampilkan query jika diaktifkan, error-only di prod, warn & error di dev
    log:
      process.env.PRISMA_LOG_QUERIES === "1"
        ? ["query", "warn", "error"]
        : process.env.NODE_ENV === "production"
          ? ["error"]
          : ["warn", "error"],
  });

// Alias kompatibilitas bagi modul lama yang masih mengimpor nama `prisma`
export const prisma = db;

// Simpan instance ke global saat mode development untuk mencegah kebocoran koneksi
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.studanceDb = db;
}
