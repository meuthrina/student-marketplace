/**
 * File app/api/v1/dompet/route.ts berfungsi sebagai endpoint REST API
 * (GET /api/v1/dompet) untuk mengambil ringkasan saldo dompet milik pengguna
 * yang sedang login (saldo aktif, saldo tertahan/escrow, dan saldo refund)
 * beserta riwayat mutasi transaksi yang terpaginasi.
 */

import { NextRequest } from 'next/server';
import { getWalletSummary } from '@/lib/dal/dompet';
import { mapErrorToProblem } from '@/lib/dal/errors';

// Handler GET /api/v1/dompet: mengambil rincian saldo dompet & daftar riwayat mutasi transaksi
export async function GET(request: NextRequest) {
  try {
    // 1. Ekstrak query parameter paginasi (`page` dan `limit`) dari URL
    const sp = request.nextUrl.searchParams;

    // 2. Validasi sesi pengguna aktif & ambil ringkasan saldo beserta riwayat transaksi via DAL
    const summary = await getWalletSummary(
      {
        page: sp.get('page') ?? undefined,
        limit: sp.get('limit') ?? undefined,
      } as Parameters<typeof getWalletSummary>[0],
      request.headers
    );
    return Response.json(summary, { status: 200 });
  } catch (error) {
    // 3. Petakan error (401, 422, 500) ke format standar RFC 9457
    return mapErrorToProblem(error, '/api/v1/dompet');
  }
}
