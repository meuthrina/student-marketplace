/**
 * File ini berfungsi sebagai skema validasi Zod untuk endpoint verifikasi bukti
 * penyelesaian pesanan (Completion Proof), memastikan proofId valid dan
 * memvalidasi format hash SHA-256 berkas deliverables (64 karakter heksadesimal)
 * apabila disertakan sebagai pembanding integritas file.
 */

import { z } from 'zod';

// Skema validasi payload JSON saat memeriksa keaslian sertifikat/bukti penyelesaian pesanan
export const verifyProofSchema = z
  .object({
    proofId: z.string().trim().min(1, { error: 'proofId wajib diisi.' }),
    deliverableSha256: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-f0-9]{64}$/, {
        error: 'deliverableSha256 harus berupa 64 karakter heksadesimal SHA-256.',
      })
      .optional(), // Opsional: disertakan jika ingin mencocokkan keaslian file hasil kerja
  })
  .strict(); // Tolak properti asing di luar kontrak skema

// Tipe TypeScript hasil inferensi otomatis dari verifyProofSchema
export type VerifyProofInput = z.infer<typeof verifyProofSchema>;
