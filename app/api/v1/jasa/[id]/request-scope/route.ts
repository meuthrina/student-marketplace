/**
 * File app/api/v1/jasa/[id]/request-scope/route.ts berfungsi sebagai endpoint REST API
 * (POST /api/v1/jasa/:id/request-scope) bagi klien untuk mengajukan rincian kebutuhan
 * pekerjaan (Request Scope) pada suatu layanan jasa, yang otomatis membuat atau
 * memperbarui ruang obrolan (ChatThread) antara klien dan mahasiswa penyedia jasa.
 */

import { NextRequest } from 'next/server';
import { createRequestScope } from '@/lib/dal/jasa';
import { mapErrorToProblem } from '@/lib/dal/errors';
import { bacaJson } from '@/lib/api/problem';
import { validateSameOrigin } from '@/lib/api/origin';

// Tipe konteks parameter dinamis Next.js App Router (id = ID layanan jasa tujuan)
type RouteContext = { params: Promise<{ id: string }> };

// Handler POST /api/v1/jasa/:id/request-scope: mengirim rincian kebutuhan & membuka thread chat
export async function POST(request: NextRequest, context: RouteContext) {
  // Validasi proteksi CSRF (Same-Origin) sebelum memproses mutasi
  const originError = validateSameOrigin(request);
  if (originError) return originError;

  const { id } = await context.params;
  try {
    // 1. Parse body JSON secara aman (otomatis return 400 Bad Request jika JSON rusak)
    const parsed = await bacaJson(request);
    if (!parsed.ok) return parsed.res;

    // 2. Validasi sesi, buat/perbarui ChatThread beserta pesan pembuka via DAL
    const result = await createRequestScope(
      id,
      parsed.data as Parameters<typeof createRequestScope>[1],
      request.headers
    );
    return Response.json(result, { status: 201 });
  } catch (error) {
    // 3. Petakan error (401, 404, 409, 422, 500) ke format standar RFC 9457
    return mapErrorToProblem(error, `/api/v1/jasa/${id}/request-scope`);
  }
}
