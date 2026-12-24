/**
 * File ini berfungsi sebagai skema validasi Zod untuk seluruh endpoint Katalog Jasa
 * (pembuatan jasa, pembaruan jasa, paket harga BASIC/STANDARD/PREMIUM, pengajuan
 * Request Scope pesanan, serta filter & paginasi pencarian katalog).
 */

import { z } from 'zod';

// Daftar tingkatan paket harga dan status jasa yang dapat diatur oleh penyedia jasa
export const PACKAGE_TIERS = ['BASIC', 'STANDARD', 'PREMIUM'] as const;
export const SERVICE_EDITABLE_STATUSES = ['ACTIVE', 'PAUSED'] as const;

// Skema validasi untuk satu paket layanan (harga bulat min Rp10.000, durasi 1-180 hari)
export const servicePackageSchema = z
  .object({
    tier: z.enum(PACKAGE_TIERS, { error: 'Tier paket tidak valid (BASIC/STANDARD/PREMIUM).' }),
    name: z
      .string()
      .trim()
      .min(2, { error: 'Nama paket minimal 2 karakter.' })
      .max(80, { error: 'Nama paket maksimal 80 karakter.' }),
    description: z
      .string()
      .trim()
      .min(10, { error: 'Deskripsi paket minimal 10 karakter.' })
      .max(500, { error: 'Deskripsi paket maksimal 500 karakter.' }),
    priceIdr: z
      .number({ error: 'Harga paket harus berupa angka.' })
      .int({ error: 'Harga paket harus berupa bilangan bulat IDR.' })
      .safe()
      .min(10_000, { error: 'Harga paket minimal Rp10.000.' }),
    deliveryDays: z
      .number({ error: 'Durasi pengerjaan harus berupa angka.' })
      .int({ error: 'Durasi pengerjaan harus berupa bilangan bulat hari.' })
      .min(1, { error: 'Durasi minimal 1 hari.' })
      .max(180, { error: 'Durasi maksimal 180 hari.' }),
    maxRevisions: z
      .number({ error: 'Batas revisi harus berupa angka.' })
      .int({ error: 'Batas revisi harus bilangan bulat.' })
      .min(0, { error: 'Batas revisi minimal 0.' })
      .max(20, { error: 'Batas revisi maksimal 20.' })
      .default(2),
  })
  .strict(); // Tolak properti tambahan di luar skema

// Skema validasi saat mahasiswa membuat layanan jasa baru beserta 1-3 paket harga unik
export const createServiceSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(5, { error: 'Judul jasa minimal 5 karakter.' })
      .max(120, { error: 'Judul jasa maksimal 120 karakter.' }),
    category: z
      .string()
      .trim()
      .min(2, { error: 'Kategori minimal 2 karakter.' })
      .max(60, { error: 'Kategori maksimal 60 karakter.' }),
    description: z
      .string()
      .trim()
      .min(20, { error: 'Deskripsi jasa minimal 20 karakter.' })
      .max(4000, { error: 'Deskripsi jasa maksimal 4000 karakter.' }),
    packages: z
      .array(servicePackageSchema)
      .min(1, { error: 'Minimal 1 paket layanan wajib disertakan.' })
      .max(3, { error: 'Maksimal 3 paket layanan (BASIC/STANDARD/PREMIUM).' })
      // Pastikan tidak ada dua paket dengan tier yang sama (misal dua paket BASIC)
      .superRefine((packages, ctx) => {
        const seen = new Set<string>();
        for (const pkg of packages) {
          if (seen.has(pkg.tier)) {
            ctx.addIssue({
              code: 'custom',
              message: `Duplikasi tier paket '${pkg.tier}' tidak diperbolehkan.`,
            });
          }
          seen.add(pkg.tier);
        }
      }),
  })
  .strict();

// Skema validasi untuk pembaruan parsial (PATCH) layanan jasa; wajib mengubah minimal 1 field
export const updateServiceSchema = z
  .object({
    title: z.string().trim().min(5).max(120).optional(),
    category: z.string().trim().min(2).max(60).optional(),
    description: z.string().trim().min(20).max(4000).optional(),
    status: z.enum(SERVICE_EDITABLE_STATUSES).optional(),
    packages: z.array(servicePackageSchema).min(1).max(3).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    error: 'Kirim minimal satu field yang diubah.',
  });

// Skema validasi saat klien mengirimkan rincian kebutuhan (Request Scope) untuk memesan jasa
export const requestScopeSchema = z
  .object({
    servicePackageId: z.string().trim().min(1).optional(),
    requestScopeText: z
      .string()
      .trim()
      .min(20, { error: 'Rincian Request Scope minimal 20 karakter.' })
      .max(2000, { error: 'Rincian Request Scope maksimal 2000 karakter.' }),
  })
  .strict();

// Skema validasi query parameter URL (search, filter harga, & paginasi) pada daftar katalog jasa
export const listServiceQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    kategori: z.string().trim().max(60).optional(),
    hargaMin: z.coerce.number().int().min(0).optional(), // coerce mengubah string query URL menjadi number
    hargaMax: z.coerce.number().int().min(1).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  })
  .strict()
  .refine(
    (q) =>
      q.hargaMin === undefined ||
      q.hargaMax === undefined ||
      q.hargaMin <= q.hargaMax,
    { error: 'hargaMin tidak boleh melebihi hargaMax.' }
  );

// Ekspor tipe TypeScript hasil inferensi otomatis dari masing-masing skema Zod
export type ServicePackageInput = z.infer<typeof servicePackageSchema>;
export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
export type RequestScopeInput = z.infer<typeof requestScopeSchema>;
export type ListServiceQuery = z.infer<typeof listServiceQuerySchema>;
