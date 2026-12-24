/**
 * File lib/problem.ts berfungsi sebagai utilitas standar untuk menangani dan memformat
 * respons error API agar konsisten di seluruh endpoint sesuai standar RFC 9457
 * (Problem Details for HTTP APIs), sekaligus menyediakan helper aman untuk validasi
 * dan pembacaan input.
 */

import { z } from "zod";
import { resourceIdSchema } from "@/lib/validations/index";

// Daftar kode status HTTP error yang didukung oleh helper standar
export type ProblemStatus = 400 | 401 | 403 | 404 | 409 | 413 | 422 | 429 | 500;

// Tipe untuk properti tambahan opsional di dalam body error
export type ProblemExtra = Record<string, unknown>;

// Struktur standar respons error sesuai spesifikasi RFC 9457
export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  errors?: Record<string, string[] | undefined>;
  [key: string]: unknown;
}

// Pemetaan judul default untuk setiap kode status HTTP
const DEFAULT_TITLES: Record<ProblemStatus, string> = {
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  409: "Conflict",
  413: "Content Too Large",
  422: "Unprocessable Content",
  429: "Too Many Requests",
  500: "Internal Server Error",
};

// Pemetaan URI dokumentasi jenis error untuk masing-masing status
const PROBLEM_TYPE_URIS: Record<ProblemStatus, string> = {
  400: "https://studance.id",
  401: "https://studance.id",
  403: "https://studance.id",
  404: "https://studance.id",
  409: "https://studance.id",
  413: "https://studance.id",
  422: "https://studance.id",
  429: "https://studance.id",
  500: "https://studance.id",
};

// Fungsi inti untuk membangun Response berformat application/problem+json
export function problem(
  status: number,
  title: string,
  extra?: ProblemExtra,
  initHeaders?: HeadersInit
): Response {
  const knownStatus = (status in PROBLEM_TYPE_URIS ? status : undefined) as
    | ProblemStatus
    | undefined;
  const type =
    typeof extra?.type === "string"
      ? extra.type
      : knownStatus
        ? PROBLEM_TYPE_URIS[knownStatus]
        : "about:blank";

  const body: ProblemDetails = {
    type,
    title,
    status,
    ...extra,
  };

  // Hapus stack trace agar tidak bocor ke publik saat aplikasi berjalan di production
  if (process.env.NODE_ENV === "production") {
    delete body.stack;
  }

  const headers = new Headers(initHeaders);
  headers.set("Content-Type", "application/problem+json; charset=utf-8");

  return new Response(JSON.stringify(body), {
    status,
    headers,
  });
}

// Helper internal untuk mengisi title otomatis berdasarkan kode status
function makeProblem(
  status: ProblemStatus,
  detail?: string,
  extra?: ProblemExtra,
  headers?: HeadersInit
): Response {
  return problem(
    status,
    DEFAULT_TITLES[status],
    detail ? { detail, ...extra } : extra,
    headers
  );
}

// Kumpulan shortcut untuk membuat respons error HTTP yang umum digunakan
export const problemBadRequest = (detail = "Permintaan tidak valid.", extra?: ProblemExtra) =>
  makeProblem(400, detail, extra);

export const problemUnauthorized = (
  detail = "Autentikasi diperlukan untuk mengakses sumber daya ini.",
  extra?: ProblemExtra
) => makeProblem(401, detail, extra);

export const problemForbidden = (
  detail = "Anda tidak memiliki izin untuk melakukan tindakan ini.",
  extra?: ProblemExtra
) => makeProblem(403, detail, extra);

export const problemNotFound = (
  detail = "Sumber daya yang diminta tidak ditemukan.",
  extra?: ProblemExtra
) => makeProblem(404, detail, extra);

export const problemConflict = (
  detail = "Terjadi konflik dengan status sumber daya saat ini.",
  extra?: ProblemExtra
) => makeProblem(409, detail, extra);

export const problemPayloadTooLarge = (
  detail = "Ukuran payload atau berkas melebihi batas maksimum yang diizinkan.",
  extra?: ProblemExtra
) => makeProblem(413, detail, extra);

export const problemUnprocessable = (
  detail = "Data permintaan tidak memenuhi aturan validasi.",
  errors?: Record<string, string[] | undefined>,
  extra?: ProblemExtra
) => makeProblem(422, detail, errors ? { errors, ...extra } : extra);

// Shortcut 429 Rate Limit dengan opsi menyisipkan header Retry-After dalam detik
export const problemTooManyRequests = (
  detail = "Terlalu banyak permintaan. Silakan coba kembali beberapa saat lagi.",
  retryAfterSeconds?: number,
  extra?: ProblemExtra
) => {
  const headers: Record<string, string> = {};
  if (typeof retryAfterSeconds === "number" && retryAfterSeconds > 0) {
    headers["Retry-After"] = String(Math.ceil(retryAfterSeconds));
  }
  return makeProblem(429, detail, extra, headers);
};

// Menangani error server (500): catat di console, tapi sembunyikan pesan asli saat di production
export function problemInternal(error?: unknown, instance?: string): Response {
  const isProd = process.env.NODE_ENV === "production";
  if (error) {
    console.error("[API 500]", error);
  }

  return makeProblem(
    500,
    isProd
      ? "Terjadi kesalahan internal pada server."
      : error instanceof Error
        ? error.message
        : "Terjadi kesalahan internal pada server.",
    instance ? { instance } : undefined
  );
}

// Mengubah error validasi dari Zod menjadi respons 422 beserta rincian error per field
export function galatValidasi(error: z.ZodError): Response {
  const { formErrors, fieldErrors } = z.flattenError(error);
  return problemUnprocessable(
    formErrors[0] ?? "Data permintaan tidak memenuhi aturan validasi.",
    fieldErrors
  );
}

// Tipe hasil parsing JSON yang aman (berhasil dengan data, atau gagal dengan Response 400)
export type BacaJsonResult =
  | { ok: true; data: unknown }
  | { ok: false; res: Response };

// Membaca body request JSON dengan aman tanpa memicu unhandled exception jika JSON rusak
export async function bacaJson(request: Request): Promise<BacaJsonResult> {
  try {
    const data: unknown = await request.json();
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      res: problemBadRequest("Body permintaan harus berupa JSON yang valid."),
    };
  }
}

// Mengambil parameter `id` dari route dinamis Next.js dan memvalidasinya dengan resourceIdSchema
export async function bacaId(params: Promise<{ id: string }>): Promise<string | null> {
  const { id } = await params;
  const parsed = resourceIdSchema.safeParse(id);
  return parsed.success ? parsed.data : null;
}
