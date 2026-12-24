/**
 * File ini berfungsi sebagai skema validasi Zod untuk pengajuan proposal proyek
 * oleh mahasiswa, memvalidasi nominal penawaran (bid), estimasi durasi pengerjaan,
 * teks strategi pengerjaan, serta ID berkas lampiran opsional sebelum diproses
 * ke tahap enkripsi proposal dan penyimpanan database.
 */

import { z } from 'zod';

// Skema validasi payload JSON saat mahasiswa mengirimkan proposal pada suatu proyek
export const submitProposalSchema = z
  .object({
    bidAmountIdr: z
      .number({ error: 'Nominal penawaran harus berupa angka.' })
      .int({ error: 'Nominal penawaran harus berupa bilangan bulat IDR.' })
      .safe()
      .min(10_000, { error: 'Nominal penawaran minimal Rp10.000.' }),
    durationDays: z
      .number({ error: 'Durasi pengerjaan harus berupa angka.' })
      .int({ error: 'Durasi pengerjaan harus bilangan bulat hari.' })
      .min(1, { error: 'Durasi minimal 1 hari.' })
      .max(365, { error: 'Durasi maksimal 365 hari.' }),
    strategyPitch: z
      .string()
      .trim()
      .min(30, { error: 'Strategi pengerjaan minimal 30 karakter.' })
      .max(5000, { error: 'Strategi pengerjaan maksimal 5000 karakter.' }),
    attachmentFileId: z.string().trim().min(1).nullable().optional(), // Opsional: ID file pendukung jika ada
  })
  .strict(); // Tolak properti asing di luar kontrak skema

// Tipe TypeScript hasil inferensi otomatis dari submitProposalSchema
export type SubmitProposalInput = z.infer<typeof submitProposalSchema>;
