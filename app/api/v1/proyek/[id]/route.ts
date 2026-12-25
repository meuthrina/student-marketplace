/**
 * File app/api/v1/proyek/[id]/route.ts berfungsi sebagai endpoint REST API dinamis
 * (/api/v1/proyek/:id) untuk mengelola satu proyek secara spesifik: mengambil detail
 * proyek sekaligus mendekripsi proposal masuk bila diakses pemilik/Admin (GET),
 * memperbarui detail proyek saat masih OPEN (PATCH), serta membatalkan proyek disertai
 * pengembalian dana deposit escrow ke klien (DELETE).
 */

import { NextRequest } from 'next/server';
import { cancelProject, getProjectById, updateProject } from '@/lib/dal/proyek';
import { mapErrorToProblem } from '@/lib/dal/errors';
import { bacaJson } from '@/lib/api/problem';
import { validateSameOrigin } from '@/lib/api/origin';

// Tipe konteks parameter dinamis Next.js App Router (id = ID proyek)
type RouteContext = { params: Promise<{ id: string }> };

// Handler GET /api/v1/proyek/:id: mengambil detail proyek (plus proposal terdekripsi khusus pemilik/Admin)
export async function GET(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  try {
    // Teruskan request.headers agar DAL dapat mengecek apakah pengakses berhak melihat proposal terenkripsi
    const project = await getProjectById(id, request.headers);
    return Response.json(project, { status: 200 });
  } catch (error) {
    return mapErrorToProblem(error, `/api/v1/proyek/${id}`);
  }
}

// Handler PATCH /api/v1/proyek/:id: memperbarui judul, deskripsi, atau tenggat proyek (status OPEN)
export async function PATCH(request: NextRequest, context: RouteContext) {
  // Validasi proteksi CSRF (Same-Origin) sebelum memproses mutasi
  const originError = validateSameOrigin(request);
  if (originError) return originError;

  const { id } = await context.params;
  try {
    // Parse body JSON secara aman (kembalikan 400 Bad Request jika JSON tidak valid)
    const parsed = await bacaJson(request);
    if (!parsed.ok) return parsed.res;

    const updated = await updateProject(
      id,
      parsed.data as Parameters<typeof updateProject>[1],
      request.headers
    );
    return Response.json(updated, { status: 200 });
  } catch (error) {
    return mapErrorToProblem(error, `/api/v1/proyek/${id}`);
  }
}

// Handler DELETE /api/v1/proyek/:id: membatalkan proyek dan mengembalikan deposit escrow ke saldo refund klien
export async function DELETE(request: NextRequest, context: RouteContext) {
  // Validasi proteksi CSRF (Same-Origin) sebelum memproses mutasi
  const originError = validateSameOrigin(request);
  if (originError) return originError;

  const { id } = await context.params;
  try {
    await cancelProject(id, request.headers);
    // Kembalikan HTTP 204 No Content (tanpa body) menandakan pembatalan & refund berhasil
    return new Response(null, { status: 204 });
  } catch (error) {
    return mapErrorToProblem(error, `/api/v1/proyek/${id}`);
  }
}
