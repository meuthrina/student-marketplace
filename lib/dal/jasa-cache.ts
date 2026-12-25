/**
 * File lib/dal/jasa-cache.ts berfungsi sebagai pembungkus (wrapper) caching khusus
 * untuk data publik Katalog Jasa menggunakan direktif Next.js 16 ("use cache",
 * cacheLife, cacheTag). Dipisahkan dari lib/dal/jasa.ts agar modul DAL inti tetap
 * murni dan kompatibel dijalankan langsung di lingkungan pengujian Vitest.
 * Acuan: docs/arsitektur.md & next.config.ts
 */

import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { listServices } from "@/lib/dal/jasa";
import type { ListServiceQuery } from "@/lib/validations/jasa";

// Nama tag cache bersama untuk invalidasi katalog jasa publik saat listing berubah
export const KATALOG_JASA_CACHE_TAG = "katalog-jasa";

// Mengambil daftar layanan jasa publik dengan cache beberapa menit & tag `katalog-jasa`
export async function getCachedPublicServices(
  query: Partial<ListServiceQuery> = {}
) {
  "use cache";
  // Simpan hasil katalog publik dalam jendela menit dan beri tag untuk revalidasi tepat sasaran
  cacheLife("minutes");
  cacheTag(KATALOG_JASA_CACHE_TAG);

  return listServices(query);
}
