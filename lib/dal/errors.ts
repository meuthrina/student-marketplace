/**
 * File ini berfungsi sebagai pusat penanganan dan pemetaan error lapisan backend
 * (DAL, AuthGuard, Ledger, dan Zod) menjadi respons HTTP standar RFC 9457
 * (application/problem+json) agar setiap Route Handler memiliki pola catch yang ringkas
 * dan konsisten.
 */

// Memastikan modul penanganan error server ini tidak terbawa ke bundle Client Component
import 'server-only';
import { AuthGuardError } from '@/lib/auth/guards';
import { LedgerError } from '@/lib/ledger';
import {
  problem,
  problemInternal,
  problemUnprocessable,
} from '@/lib/api/problem';
import { ZodError, flattenError } from 'zod';

// Daftar kode status HTTP yang valid digunakan oleh DalError
export type DalErrorStatus = 400 | 401 | 403 | 404 | 409 | 413 | 422 | 429 | 500;

// Custom error untuk logika bisnis & akses data (DAL) yang membawa status HTTP dan kode error spesifik
export class DalError extends Error {
  public readonly status: DalErrorStatus;
  public readonly code: string;

  constructor(status: DalErrorStatus, code: string, message: string) {
    super(message);
    this.name = 'DalError';
    this.status = status;
    this.code = code;
  }
}

// Pemetaan judul standar RFC 9457 berdasarkan kode status HTTP
const STATUS_TITLES: Record<DalErrorStatus, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  413: 'Content Too Large',
  422: 'Unprocessable Content',
  429: 'Too Many Requests',
  500: 'Internal Server Error',
};

/**
 * Memetakan error dari DAL, Guard, Ledger, atau Zod menjadi respons RFC 9457.
 * Digunakan di blok `catch` pada Route Handler (`app/api/.../route.ts`) agar
 * error terkelola dikembalikan dengan status HTTP yang tepat, sedangkan error
 * tak terduga otomatis ditangani sebagai 500 Internal Server Error yang aman.
 */
export function mapErrorToProblem(error: unknown, instance?: string): Response {
  // 1. Error validasi input skema Zod -> HTTP 422 beserta rincian fieldErrors
  if (error instanceof ZodError) {
    const { formErrors, fieldErrors } = flattenError(error);
    return problemUnprocessable(
      formErrors[0] ?? 'Data permintaan tidak memenuhi aturan validasi.',
      fieldErrors,
      instance ? { instance } : undefined
    );
  }

  // 2. Error aturan bisnis / kueri data dari DAL -> sesuai status & code DalError
  if (error instanceof DalError) {
    return problem(error.status, STATUS_TITLES[error.status], {
      detail: error.message,
      code: error.code,
      ...(instance ? { instance } : {}),
    });
  }

  // 3. Error sesi atau hak akses dari AuthGuard -> HTTP 401 atau 403
  if (error instanceof AuthGuardError) {
    return problem(error.status, STATUS_TITLES[error.status], {
      detail: error.message,
      ...(instance ? { instance } : {}),
    });
  }

  // 4. Error saldo / transaksi keuangan dari Ledger -> HTTP 409 atau 422
  if (error instanceof LedgerError) {
    return problem(error.status, STATUS_TITLES[error.status], {
      detail: error.message,
      code: error.code,
      ...(instance ? { instance } : {}),
    });
  }

  // 5. Fallback untuk error tak terduga (misal error database/jaringan) -> HTTP 500 aman
  return problemInternal(error, instance);
}
