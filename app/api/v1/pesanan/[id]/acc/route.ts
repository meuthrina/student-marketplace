/**
 * File app/api/v1/pesanan/[id]/acc/route.ts berfungsi sebagai endpoint REST API
 * (PATCH /api/v1/pesanan/:id/acc) bagi klien pemilik pesanan untuk memberikan
 * persetujuan akhir (ACC/Approve), yang memicu pencairan dana escrow ke mahasiswa
 * serta penerbitan bukti penyelesaian portofolio bertanda tangan digital Ed25519.
 */

import { NextRequest } from 'next/server';
import { approveOrderAcc } from '@/lib/dal/pesanan';
import { mapErrorToProblem } from '@/lib/dal/errors';
import { validateSameOrigin } from '@/lib/api/origin';

// Tipe konteks parameter dinamis Next.js App Router (id = ID pesanan yang disetujui)
type RouteContext = { params: Promise<{ id: string }> };

// Handler PATCH /api/v1/pesanan/:id/acc: memproses ACC klien, cairkan escrow, & terbitkan bukti Ed25519
export async function PATCH(request: NextRequest, context: RouteContext) {
  // Validasi proteksi CSRF (Same-Origin) sebelum memproses mutasi
  const originError = validateSameOrigin(request);
  if (originError) return originError;

  const { id } = await context.params;
  try {
    // Teruskan ID pesanan & header sesi klien ke DAL untuk validasi, pencairan dana, & tanda tangan digital
    const result = await approveOrderAcc(id, request.headers);
    return Response.json(result, { status: 200 });
  } catch (error) {
    // Petakan error (401, 403, 404, 409, 500) ke format standar RFC 9457
    return mapErrorToProblem(error, `/api/v1/pesanan/${id}/acc`);
  }
}
