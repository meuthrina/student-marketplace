/**
 * File app/api/v1/pesanan/route.ts berfungsi sebagai endpoint REST API
 * (POST /api/v1/pesanan) untuk membuat transaksi pesanan baru: baik melalui
 * checkout paket pada Katalog Jasa (orderType: 'SERVICE') maupun pemilihan
 * proposal pemenang pada Papan Proyek (orderType: 'PROJECT') dengan penguncian
 * dana escrow dan pemetaan error standar RFC 9457.
 */

import { NextRequest } from 'next/server';
import { createOrder } from '@/lib/dal/pesanan';
import { mapErrorToProblem } from '@/lib/dal/errors';
import { bacaJson } from '@/lib/api/problem';
import { validateSameOrigin } from '@/lib/api/origin';

// Handler POST /api/v1/pesanan: memproses pembuatan pesanan baru (jasa atau proyek)
export async function POST(request: NextRequest) {
  // Validasi proteksi CSRF (Same-Origin) sebelum memproses mutasi
  const originError = validateSameOrigin(request);
  if (originError) return originError;

  try {
    // 1. Parse body JSON secara aman (otomatis return 400 Bad Request jika JSON tidak valid)
    const parsed = await bacaJson(request);
    if (!parsed.ok) return parsed.res;

    // 2. Teruskan payload pesanan & header sesi ke DAL untuk validasi, hold/alokasi escrow, & simpan order
    const order = await createOrder(
      parsed.data as Parameters<typeof createOrder>[0],
      request.headers
    );
    return Response.json(order, { status: 201 });
  } catch (error) {
    // 3. Petakan error (401, 403, 404, 409, 422, 500) ke format standar RFC 9457
    return mapErrorToProblem(error, '/api/v1/pesanan');
  }
}
