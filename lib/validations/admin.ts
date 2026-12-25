/**
 * File ini berfungsi sebagai skema validasi Zod untuk seluruh tindakan administratif
 * di panel /admin: meninjau verifikasi KTM mahasiswa, memutuskan penyelesaian sengketa
 * pesanan (pencairan dana ke mahasiswa atau refund ke klien), serta menurunkan (takedown)
 * layanan jasa maupun proyek yang melanggar ketentuan platform.
 */

import { z } from 'zod';

// Skema validasi saat admin menyetujui atau menolak pengajuan verifikasi KTM mahasiswa
export const reviewKtmSchema = z
  .object({
    verificationId: z.string().trim().min(1, { error: 'verificationId wajib diisi.' }),
    decision: z.enum(['APPROVED', 'REJECTED'], {
      error: 'Keputusan harus APPROVED atau REJECTED.',
    }),
    rejectionReason: z.string().trim().max(500).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    // Aturan kondisional: jika KTM ditolak (REJECTED), alasan penolakan minimal 5 karakter wajib disertakan
    if (
      data.decision === 'REJECTED' &&
      (!data.rejectionReason || data.rejectionReason.trim().length < 5)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['rejectionReason'],
        message: 'Alasan penolakan minimal 5 karakter wajib diisi saat menolak KTM.',
      });
    }
  });

// Skema validasi putusan mediasi sengketa pesanan untuk menentukan arah aliran dana escrow
export const resolveDisputeSchema = z
  .object({
    disputeId: z.string().trim().min(1, { error: 'disputeId wajib diisi.' }),
    decision: z.enum(['RESOLVED_RELEASE_PROVIDER', 'RESOLVED_REFUND_CLIENT'], {
      error: 'Putusan sengketa tidak valid.',
    }),
    resolutionNote: z
      .string()
      .trim()
      .min(10, { error: 'Catatan putusan mediasi minimal 10 karakter.' })
      .max(2000, { error: 'Catatan putusan mediasi maksimal 2000 karakter.' }),
  })
  .strict();

// Skema validasi saat admin menurunkan (takedown) jasa atau proyek karena pelanggaran aturan
export const takedownListingSchema = z
  .object({
    listingType: z.enum(['SERVICE', 'PROJECT']),
    listingId: z.string().trim().min(1, { error: 'listingId wajib diisi.' }),
    reason: z
      .string()
      .trim()
      .min(10, { error: 'Alasan takedown minimal 10 karakter.' })
      .max(1000, { error: 'Alasan takedown maksimal 1000 karakter.' }),
  })
  .strict();

// Skema validasi rotasi kunci penandatanganan Ed25519
export const rotateSigningKeySchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(5, { error: 'Alasan rotasi kunci minimal 5 karakter.' })
      .max(300, { error: 'Alasan rotasi kunci maksimal 300 karakter.' })
      .optional(),
  })
  .strict();

// Skema validasi pencabutan darurat kunci Ed25519 (status REVOKED)
export const revokeSigningKeySchema = z
  .object({
    kid: z
      .string()
      .trim()
      .min(1, { error: 'kid wajib diisi.' })
      .max(128, { error: 'kid maksimal 128 karakter.' }),
    revokedSince: z.iso.datetime({
      offset: true,
      error: 'revokedSince wajib berupa format ISO datetime yang valid.',
    }),
    reason: z
      .string()
      .trim()
      .min(10, { error: 'Alasan pencabutan kunci minimal 10 karakter.' })
      .max(500, { error: 'Alasan pencabutan kunci maksimal 500 karakter.' }),
  })
  .strict();

// Ekspor tipe TypeScript hasil inferensi otomatis dari masing-masing skema Zod
export type ReviewKtmInput = z.infer<typeof reviewKtmSchema>;
export type ResolveDisputeInput = z.infer<typeof resolveDisputeSchema>;
export type TakedownListingInput = z.infer<typeof takedownListingSchema>;
export type RotateSigningKeyInput = z.infer<typeof rotateSigningKeySchema>;
export type RevokeSigningKeyInput = z.infer<typeof revokeSigningKeySchema>;
