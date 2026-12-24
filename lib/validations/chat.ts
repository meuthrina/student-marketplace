/**
 * File ini berfungsi sebagai skema validasi Zod untuk fitur pengiriman pesan
 * pada ruang obrolan (chat thread) antara klien dan mahasiswa penyedia jasa,
 * memastikan ID thread valid, isi pesan tidak kosong, dan menolak properti asing.
 */

import { z } from 'zod';

// Skema validasi payload JSON saat pengguna mengirim pesan baru ke dalam thread obrolan
export const sendMessageSchema = z
  .object({
    threadId: z.string().trim().min(1, { error: 'threadId wajib diisi.' }),
    body: z
      .string()
      .trim()
      .min(1, { error: 'Pesan tidak boleh kosong.' })
      .max(4000, { error: 'Pesan maksimal 4000 karakter.' }),
    attachmentFileId: z.string().trim().min(1).nullable().optional(), // Opsional: ID lampiran file dalam chat
  })
  .strict(); // Tolak properti asing di luar kontrak skema

// Tipe TypeScript hasil inferensi otomatis dari sendMessageSchema
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
