/**
 * File app/api/v1/pesanan/[id]/komplain/route.ts berfungsi sebagai endpoint REST API
 * (POST /api/v1/pesanan/:id/komplain) bagi klien atau mahasiswa penyedia jasa untuk
 * mengajukan sengketa (dispute) pesanan, yang membekukan status pesanan ke DISPUTED
 * dan membuat tiket mediasi baru bagi Admin.
 */

import { NextRequest } from 'next/server';
import { openOrderDispute } from '@/lib/dal/pesanan';
import { mapErrorToProblem } from '@/lib/dal/errors';
import { bacaJson } from '@/lib/api/problem';
import { validateSameOrigin } from '@/lib/api/origin';

// Tipe konteks parameter dinamis Next.js App Router (id = ID pesanan yang disengketakan)
type RouteContext = { params: Promise<{ id: string }> };

// Handler POST /api/v1/pesanan/:id/komplain: menerima alasan komplain & membuka tiket sengketa
export async function POST(request: NextRequest, context: RouteContext) {
  // Validasi proteksi CSRF (Same-Origin) sebelum memproses mutasi
  const originError = validateSameOrigin(request);
  if (originError) return originError;

  const { id } = await context.params;
  try {
    // 1. Parse body JSON secara aman (otomatis return 400 Bad Request jika JSON tidak valid)
    const parsed = await bacaJson(request);
    if (!parsed.ok) return parsed.res;

    // 2. Validasi keterlibatan pihak, bekukan status pesanan ke DISPUTED, & buat tiket sengketa via DAL
    const result = await openOrderDispute(
      id,
      parsed.data as Parameters<typeof openOrderDispute>[1],
      request.headers
    );
    return Response.json(result, { status: 201 });
  } catch (error) {
    // 3. Petakan error (401, 403, 404, 409, 422, 500) ke format standar RFC 9457
    return mapErrorToProblem(error, `/api/v1/pesanan/${id}/komplain`);
  }
}
