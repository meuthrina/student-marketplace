/**
 * File app/api/v1/dompet/withdraw/route.ts berfungsi sebagai endpoint REST API
 * (POST /api/v1/dompet/withdraw) bagi pengguna terautentikasi untuk mengajukan
 * penarikan saldo aktif (activeBalanceIdr), memotong saldo secara atomik di
 * ledger database, dan mencatat riwayat mutasi penarikan dana.
 */

import { NextRequest } from 'next/server';
import { requestWithdraw } from '@/lib/dal/dompet';
import { mapErrorToProblem } from '@/lib/dal/errors';
import { bacaJson } from '@/lib/api/problem';
import { validateSameOrigin } from '@/lib/api/origin';

// Handler POST /api/v1/dompet/withdraw: memproses permintaan penarikan dana dari saldo aktif pengguna
export async function POST(request: NextRequest) {
  // Validasi proteksi CSRF (Same-Origin) sebelum memproses mutasi
  const originError = validateSameOrigin(request);
  if (originError) return originError;

  try {
    // 1. Parse body JSON secara aman (otomatis return 400 Bad Request jika JSON tidak valid)
    const parsed = await bacaJson(request);
    if (!parsed.ok) return parsed.res;

    // 2. Validasi sesi, cek kecukupan saldo aktif, & eksekusi mutasi penarikan secara atomik via DAL
    const tx = await requestWithdraw(
      parsed.data as Parameters<typeof requestWithdraw>[0],
      request.headers
    );
    return Response.json(tx, { status: 201 });
  } catch (error) {
    // 3. Petakan error (401, 409 saldo kurang, 422 validasi, 500) ke format standar RFC 9457
    return mapErrorToProblem(error, '/api/v1/dompet/withdraw');
  }
}
