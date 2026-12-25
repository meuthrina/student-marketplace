/**
 * File app/api/health/route.ts berfungsi sebagai endpoint healthcheck aplikasi dan
 * konektivitas basis data PostgreSQL untuk container orchestrator (Docker Compose),
 * reverse proxy, dan platform deployment.
 * Acuan: docs/arsitektur.md, docs/api/openapi.yaml, dan security/hardening-notes.md
 */

import { connection, NextResponse } from "next/server";
import { db } from "@/lib/db";

// Batas waktu maksimal probe database agar healthcheck tidak menggantung saat DB hang
const HEALTHCHECK_TIMEOUT_MS = 2500;

// Menjalankan kueri ringan SELECT 1 dengan timeout singkat menggunakan Promise.race
async function pingDatabase(): Promise<void> {
  // Menyimpan ID timer agar dapat dibersihkan segera setelah race selesai
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  // Promise timeout yang menolak jika database tidak merespons dalam 2,5 detik
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error("Database healthcheck timeout"));
    }, HEALTHCHECK_TIMEOUT_MS);
  });

  try {
    await Promise.race([db.$queryRaw`SELECT 1`, timeoutPromise]);
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

// Handler GET /api/health untuk memverifikasi kesiapan layanan dan koneksi PostgreSQL
export async function GET() {
  // Pastikan route selalu dievaluasi secara dinamis pada setiap permintaan (Next.js 16)
  await connection();

  try {
    await pingDatabase();
    return NextResponse.json(
      {
        status: "ok",
        waktu: new Date().toISOString(),
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    // Catat ringkasan kegagalan tanpa membocorkan kredensial atau detail internal koneksi
    const reason =
      error instanceof Error && error.message === "Database healthcheck timeout"
        ? "timeout"
        : "unreachable";
    console.error(`[health] Pemeriksaan database gagal (${reason}).`);

    return NextResponse.json(
      {
        status: "gagal",
        komponen: "database",
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }
}
