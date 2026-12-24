/**
 * File ini berfungsi sebagai skema validasi Zod untuk seluruh endpoint Papan Proyek
 * (pembuatan proyek baru, pembaruan detail proyek, serta filter & paginasi daftar proyek),
 * termasuk aturan khusus proyek internal kampus (CAMPUS_ONLY) dan validasi tenggat waktu.
 */

import { z } from 'zod';

// Daftar mode visibilitas proyek dan pola regex domain akademik Indonesia (*.ac.id)
export const PROJECT_VISIBILITIES = ['PUBLIC', 'CAMPUS_ONLY'] as const;
const CAMPUS_DOMAIN_REGEX = /^[a-z0-9.-]+\.ac\.id$/;

// Skema validasi pembuatan proyek baru oleh klien
export const createProjectSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(5, { error: 'Judul proyek minimal 5 karakter.' })
      .max(140, { error: 'Judul proyek maksimal 140 karakter.' }),
    category: z
      .string()
      .trim()
      .min(2, { error: 'Kategori proyek minimal 2 karakter.' })
      .max(60, { error: 'Kategori proyek maksimal 60 karakter.' }),
    description: z
      .string()
      .trim()
      .min(20, { error: 'Deskripsi proyek minimal 20 karakter.' })
      .max(5000, { error: 'Deskripsi proyek maksimal 5000 karakter.' }),
    budgetIdr: z
      .number({ error: 'Anggaran proyek harus berupa angka.' })
      .int({ error: 'Anggaran proyek harus berupa bilangan bulat IDR.' })
      .safe()
      .min(25_000, { error: 'Anggaran proyek minimal Rp25.000.' }),
    deadlineAt: z.coerce.date({ error: 'Tenggat waktu harus berupa tanggal valid.' }), // Otomatis parse string ISO ke Date
    visibility: z.enum(PROJECT_VISIBILITIES, {
      error: 'Visibilitas proyek harus PUBLIC atau CAMPUS_ONLY.',
    }),
    targetCampusDomain: z
      .string()
      .trim()
      .toLowerCase()
      .regex(CAMPUS_DOMAIN_REGEX, {
        error: 'Domain kampus harus berformat *.ac.id yang valid.',
      })
      .nullable()
      .optional(),
  })
  .strict() // Tolak properti asing di luar skema
  .superRefine((data, ctx) => {
    // Aturan kondisional 1: Jika proyek khusus kampus, domain kampus sasaran wajib diisi
    if (data.visibility === 'CAMPUS_ONLY' && !data.targetCampusDomain) {
      ctx.addIssue({
        code: 'custom',
        path: ['targetCampusDomain'],
        message: 'targetCampusDomain wajib diisi untuk proyek CAMPUS_ONLY.',
      });
    }
    // Aturan kondisional 2: Tenggat waktu proyek harus lebih besar dari waktu saat ini
    if (data.deadlineAt.getTime() <= Date.now()) {
      ctx.addIssue({
        code: 'custom',
        path: ['deadlineAt'],
        message: 'Tenggat waktu harus berada di masa depan.',
      });
    }
  });

// Skema validasi pembaruan parsial (PATCH) proyek; wajib mengubah minimal 1 field
export const updateProjectSchema = z
  .object({
    title: z.string().trim().min(5).max(140).optional(),
    description: z.string().trim().min(20).max(5000).optional(),
    deadlineAt: z.coerce.date().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    error: 'Kirim minimal satu field yang diubah.',
  })
  .superRefine((data, ctx) => {
    // Pastikan jika tenggat waktu diubah, tanggal barunya tetap berada di masa depan
    if (data.deadlineAt && data.deadlineAt.getTime() <= Date.now()) {
      ctx.addIssue({
        code: 'custom',
        path: ['deadlineAt'],
        message: 'Tenggat waktu harus berada di masa depan.',
      });
    }
  });

// Skema validasi query parameter URL (pencarian, kategori, visibilitas, & paginasi) daftar proyek
export const listProjectQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    kategori: z.string().trim().max(60).optional(),
    visibilitas: z.enum(PROJECT_VISIBILITIES).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  })
  .strict();

// Ekspor tipe TypeScript hasil inferensi otomatis dari masing-masing skema Zod
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ListProjectQuery = z.infer<typeof listProjectQuerySchema>;
