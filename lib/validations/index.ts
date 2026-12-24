/**
 * File lib/validations/index.ts berfungsi sebagai barrel file (pusat ekspor) untuk seluruh
 * skema validasi Zod di aplikasi Studance, sekaligus menyediakan helper pemformat
 * pesan error per field dan skema validasi ID sumber daya (mendukung CUID & ID seed-*).
 */

import { z } from 'zod';

// Re-ekspor seluruh skema validasi dari setiap domain agar bisa diimpor dari '@/lib/skema'
export * from './jasa';
export * from './proyek';
export * from './proposal';
export * from './pesanan';
export * from './dompet';
export * from './chat';
export * from './verifikasi';
export * from './portofolio';
export * from './admin';

/**
 * Mengonversi ZodError menjadi map pesan galat per field yang seragam
 * (digunakan untuk mengisi properti `errors` pada respons 422 Problem Details).
 */
export function formatValidationErrors(
  error: z.ZodError
): Record<string, string[] | undefined> {
  return z.flattenError(error).fieldErrors;
}

/**
 * Helper validasi resource ID (mendukung CUID bawaan Prisma dan ID deterministik seed-*
 * dari prisma/seed.ts agar data produksi maupun data uji tetap lolos validasi format).
 */
export const resourceIdSchema = z.union(
  [z.cuid(), z.string().regex(/^seed-[a-z0-9-]+$/i)],
  { error: 'Format ID sumber daya tidak valid.' }
);
