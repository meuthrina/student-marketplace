/**
 * File app/api/v1/proyek/route.ts berfungsi sebagai endpoint REST API (/api/v1/proyek)
 * untuk Papan Proyek: menangani pencarian & paginasi daftar proyek aktif (GET)
 * serta pembuatan proyek baru oleh klien terautentikasi disertai penahanan saldo
 * deposit escrow secara atomik (POST) dengan pemetaan error standar RFC 9457.
 */

import { NextRequest } from 'next/server';
import { createProject, listProjects } from '@/lib/dal/proyek';
import { mapErrorToProblem } from '@/lib/dal/errors';
import { bacaJson } from '@/lib/api/problem';
import { validateSameOrigin } from '@/lib/api/origin';

// Handler GET /api/v1/proyek: mengambil daftar proyek aktif beserta filter pencarian & paginasi
export async function GET(request: NextRequest) {
  try {
    // Ekstrak query parameter dari URL (kata kunci, kategori, visibilitas PUBLIC/CAMPUS_ONLY, & paginasi)
    const sp = request.nextUrl.searchParams;
    const rawQuery = {
      q: sp.get('q') ?? undefined,
      kategori: sp.get('kategori') ?? undefined,
      visibilitas: sp.get('visibilitas') ?? undefined,
      page: sp.get('page') ?? undefined,
      limit: sp.get('limit') ?? undefined,
    };

    const result = await listProjects(
      rawQuery as Parameters<typeof listProjects>[0]
    );
    return Response.json(result, { status: 200 });
  } catch (error) {
    // Konversi error validasi parameter URL atau error server menjadi respons RFC 9457
    return mapErrorToProblem(error, '/api/v1/proyek');
  }
}

// Handler POST /api/v1/proyek: memublikasikan proyek baru & menahan saldo deposit klien di escrow
export async function POST(request: NextRequest) {
  // Validasi proteksi CSRF (Same-Origin) sebelum memproses mutasi
  const originError = validateSameOrigin(request);
  if (originError) return originError;

  try {
    // 1. Parse body JSON secara aman (otomatis return 400 Bad Request jika JSON rusak)
    const parsed = await bacaJson(request);
    if (!parsed.ok) return parsed.res;

    // 2. Teruskan payload & request headers (cookie sesi) ke DAL untuk validasi, hold deposit, & simpan proyek
    const project = await createProject(
      parsed.data as Parameters<typeof createProject>[0],
      request.headers
    );
    return Response.json(project, { status: 201 });
  } catch (error) {
    // Konversi error otorisasi (401), saldo kurang (409), validasi (422), atau server (500) ke RFC 9457
    return mapErrorToProblem(error, '/api/v1/proyek');
  }
}
