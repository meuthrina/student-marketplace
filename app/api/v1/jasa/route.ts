/**
 * File app/api/v1/jasa/route.ts berfungsi sebagai endpoint REST API (/api/v1/jasa)
 * untuk Katalog Jasa: menangani pencarian & paginasi daftar layanan publik (GET)
 * dengan perlindungan rate limiting per IP, serta pembuatan layanan jasa baru oleh
 * mahasiswa terverifikasi (POST) dengan penanganan error standar RFC 9457.
 */

import { NextRequest } from 'next/server';
import { revalidateTag } from 'next/cache';
import { createService, listServices } from '@/lib/dal/jasa';
import { mapErrorToProblem } from '@/lib/dal/errors';
import { bacaJson, problemTooManyRequests } from '@/lib/api/problem';
import { validateSameOrigin } from '@/lib/api/origin';
import {
  checkRateLimit,
  getClientIp,
  RATE_LIMIT_PRESETS,
} from '@/security/runtime/rate-limiter';

// Handler GET /api/v1/jasa: mengambil daftar layanan jasa aktif beserta filter pencarian & paginasi
export async function GET(request: NextRequest) {
  try {
    // 1. Terapkan rate limiter publik (maks 60 request/menit per IP) untuk mencegah scraping/spam
    const ip = getClientIp(request);
    const rate = checkRateLimit(`api:jasa:list:${ip}`, RATE_LIMIT_PRESETS.publicApi);
    if (!rate.allowed) {
      return problemTooManyRequests(
        'Terlalu banyak permintaan katalog jasa. Silakan coba kembali sebentar lagi.',
        rate.retryAfterSeconds,
        { instance: '/api/v1/jasa' }
      );
    }

    // 2. Ekstrak query parameter dari URL untuk diteruskan ke validasi & kueri DAL
    const sp = request.nextUrl.searchParams;
    const rawQuery = {
      q: sp.get('q') ?? undefined,
      kategori: sp.get('kategori') ?? undefined,
      hargaMin: sp.get('hargaMin') ?? undefined,
      hargaMax: sp.get('hargaMax') ?? undefined,
      page: sp.get('page') ?? undefined,
      limit: sp.get('limit') ?? undefined,
    };

    const result = await listServices(
      rawQuery as Parameters<typeof listServices>[0]
    );
    return Response.json(result, { status: 200 });
  } catch (error) {
    // Konversi error validasi Zod atau error server menjadi respons RFC 9457
    return mapErrorToProblem(error, '/api/v1/jasa');
  }
}

// Handler POST /api/v1/jasa: membuat layanan jasa baru (khusus Mahasiswa Aktif Terverifikasi)
export async function POST(request: NextRequest) {
  // Validasi proteksi CSRF (Same-Origin) sebelum memproses mutasi
  const originError = validateSameOrigin(request);
  if (originError) return originError;

  try {
    // 1. Parse body JSON secara aman (otomatis return 400 Bad Request jika JSON tidak valid)
    const parsed = await bacaJson(request);
    if (!parsed.ok) return parsed.res;

    // 2. Teruskan payload & request headers (cookie sesi) ke DAL untuk otorisasi dan penyimpanan
    const service = await createService(
      parsed.data as Parameters<typeof createService>[0],
      request.headers
    );
    // Invalidasi cache katalog jasa publik secara aman agar listing baru segera tampil
    try {
      revalidateTag('katalog-jasa', 'max');
    } catch {
      // Abaikan jika dipanggil di luar konteks request Next.js (mis. Vitest)
    }
    return Response.json(service, { status: 201 });
  } catch (error) {
    // Konversi error otorisasi (401/403), validasi (422), atau server (500) ke RFC 9457
    return mapErrorToProblem(error, '/api/v1/jasa');
  }
}
