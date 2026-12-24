/**
 * File ini berfungsi sebagai skema validasi Zod untuk seluruh alur transaksi pesanan
 * (Orders): pembuatan pesanan dari katalog jasa maupun dari proposal proyek yang dipilih,
 * pengiriman catatan hasil pekerjaan (deliverables), serta pengajuan komplain/sengketa.
 */

import { z } from 'zod';

// Skema pesanan yang dibuat langsung dari pembelian paket pada Katalog Jasa
const createServiceOrderSchema = z
  .object({
    orderType: z.literal('SERVICE'),
    serviceId: z.string().trim().min(1, { error: 'serviceId wajib diisi.' }),
    servicePackageId: z.string().trim().min(1, { error: 'servicePackageId wajib diisi.' }),
  })
  .strict();

// Skema pesanan yang dibuat saat klien memilih proposal pemenang pada Papan Proyek
const createProjectOrderSchema = z
  .object({
    orderType: z.literal('PROJECT'),
    projectId: z.string().trim().min(1, { error: 'projectId wajib diisi.' }),
    proposalId: z.string().trim().min(1, { error: 'proposalId wajib diisi.' }),
  })
  .strict();

// Gabungan skema pembuatan pesanan berdasarkan pembeda (discriminator) `orderType`
export const createOrderSchema = z.discriminatedUnion('orderType', [
  createServiceOrderSchema,
  createProjectOrderSchema,
]);

// Skema validasi catatan penyerahan hasil kerja (deliverables) oleh mahasiswa
export const deliverablesSchema = z
  .object({
    deliverableNote: z
      .string()
      .trim()
      .min(10, { error: 'Catatan deliverables minimal 10 karakter.' })
      .max(2000, { error: 'Catatan deliverables maksimal 2000 karakter.' }),
  })
  .strict();

// Skema validasi alasan saat klien atau mahasiswa membuka sengketa (dispute) pesanan
export const openDisputeSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .min(20, { error: 'Alasan komplain/sengketa minimal 20 karakter.' })
      .max(2000, { error: 'Alasan komplain/sengketa maksimal 2000 karakter.' }),
  })
  .strict();

// Ekspor tipe TypeScript hasil inferensi otomatis dari masing-masing skema Zod
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type DeliverablesInput = z.infer<typeof deliverablesSchema>;
export type OpenDisputeInput = z.infer<typeof openDisputeSchema>;
