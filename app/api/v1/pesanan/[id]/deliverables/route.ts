/**
 * File app/api/v1/pesanan/[id]/deliverables/route.ts berfungsi sebagai endpoint REST API
 * (PATCH /api/v1/pesanan/:id/deliverables) bagi mahasiswa penyedia jasa untuk mengunggah
 * berkas hasil pekerjaan (multipart/form-data) beserta catatan penyerahan, memvalidasi
 * tipe berkas, menghitung hash SHA-256, dan mengubah status pesanan menjadi DELIVERED.
 */

import { NextRequest } from 'next/server';
import { uploadDeliverables } from '@/lib/dal/pesanan';
import { mapErrorToProblem } from '@/lib/dal/errors';
import { problemBadRequest, problemUnprocessable } from '@/lib/api/problem';
import { validateSameOrigin } from '@/lib/api/origin';

// Tipe konteks parameter dinamis Next.js App Router (id = ID pesanan)
type RouteContext = { params: Promise<{ id: string }> };

// Handler PATCH /api/v1/pesanan/:id/deliverables: menerima unggahan berkas hasil kerja mahasiswa
export async function PATCH(request: NextRequest, context: RouteContext) {
  // Validasi proteksi CSRF (Same-Origin) sebelum memproses mutasi
  const originError = validateSameOrigin(request);
  if (originError) return originError;

  const { id } = await context.params;
  const instance = `/api/v1/pesanan/${id}/deliverables`;

  try {
    // 1. Parse payload multipart/form-data secara aman (return 400 jika format form rusak)
    const formData = await request.formData().catch(() => null);
    if (!formData) {
      return problemBadRequest('Permintaan harus berupa multipart/form-data yang valid.', {
        instance,
      });
    }

    // 2. Ambil field berkas (`file`) dan catatan (`deliverableNote`) dari form data
    const file = formData.get('file');
    const deliverableNote = formData.get('deliverableNote');

    // Pastikan field `file` benar-benar berupa objek File unggahan
    if (!(file instanceof File)) {
      return problemUnprocessable(
        'Berkas deliverables (field `file`) wajib disertakan.',
        { file: ['Field file wajib berupa berkas biner (.pdf, .png, .jpg).'] },
        { instance }
      );
    }

    // 3. Konversi File ke Buffer biner dan teruskan ke DAL untuk validasi magic bytes, hashing SHA-256, & simpan
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const updatedOrder = await uploadDeliverables(
      id,
      {
        fileName: file.name,
        fileBuffer,
        deliverableNote: typeof deliverableNote === 'string' ? deliverableNote : '',
      },
      request.headers
    );

    return Response.json(updatedOrder, { status: 200 });
  } catch (error) {
    // 4. Petakan error (401, 403, 404, 409, 413, 422, 500) ke format standar RFC 9457
    return mapErrorToProblem(error, instance);
  }
}
