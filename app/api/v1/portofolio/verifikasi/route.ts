/**
 * File app/api/v1/portofolio/verifikasi/route.ts berfungsi sebagai endpoint REST API
 * publik (POST /api/v1/portofolio/verifikasi) untuk memverifikasi keaslian sertifikat
 * penyelesaian pesanan (CompletionProof) milik mahasiswa menggunakan tanda tangan
 * digital Ed25519 platform, pengecekan status pencabutan kunci, & hash SHA-256 berkas.
 */

import { NextRequest } from 'next/server';
import { verifyPortfolioProof } from '@/lib/dal/portofolio';
import { mapErrorToProblem } from '@/lib/dal/errors';
import { bacaJson } from '@/lib/api/problem';
import { validateSameOrigin } from '@/lib/api/origin';

// Handler POST /api/v1/portofolio/verifikasi: memeriksa keaslian bukti portofolio secara terbuka
export async function POST(request: NextRequest) {
  // Validasi proteksi CSRF (Same-Origin) sebelum memproses mutasi
  const originError = validateSameOrigin(request);
  if (originError) return originError;

  try {
    // 1. Parse body JSON secara aman (otomatis return 400 Bad Request jika JSON tidak valid)
    const parsed = await bacaJson(request);
    if (!parsed.ok) return parsed.res;

    // 2. Jalankan verifikasi tanda tangan Ed25519, cek revocation kunci, & cocokkan hash berkas via DAL
    const result = await verifyPortfolioProof(
      parsed.data as Parameters<typeof verifyPortfolioProof>[0]
    );
    return Response.json(result, { status: 200 });
  } catch (error) {
    // 3. Petakan error (404 proof tidak ditemukan, 422 format input/hash salah, 500) ke RFC 9457
    return mapErrorToProblem(error, '/api/v1/portofolio/verifikasi');
  }
}
