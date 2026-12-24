/**
 * File ini berfungsi sebagai skema validasi Zod untuk endpoint Dompet (Wallet):
 * memvalidasi nominal dan tujuan penarikan saldo (withdraw) serta parameter
 * paginasi untuk mengambil riwayat mutasi transaksi dompet pengguna.
 */

import { z } from 'zod';

// Skema validasi permintaan penarikan dana (withdraw) dari saldo aktif pengguna
export const withdrawSchema = z
  .object({
    amountIdr: z
      .number({ error: 'Nominal penarikan harus berupa angka.' })
      .int({ error: 'Nominal penarikan harus berupa bilangan bulat IDR.' })
      .safe()
      .min(10_000, { error: 'Nominal penarikan minimal Rp10.000.' }),
    destinationNote: z
      .string()
      .trim()
      .min(5, { error: 'Catatan tujuan penarikan minimal 5 karakter.' })
      .max(200, { error: 'Catatan tujuan penarikan maksimal 200 karakter.' }),
  })
  .strict(); // Tolak properti asing di luar skema

// Skema validasi query parameter URL untuk paginasi riwayat transaksi dompet
export const walletQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),             // Otomatis konversi string query ke angka (min halaman 1)
    limit: z.coerce.number().int().min(1).max(50).default(12),   // Batasi maksimal 50 item per halaman
  })
  .strict();

// Ekspor tipe TypeScript hasil inferensi otomatis dari masing-masing skema Zod
export type WithdrawInput = z.infer<typeof withdrawSchema>;
export type WalletQuery = z.infer<typeof walletQuerySchema>;
