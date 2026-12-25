/**
 * File app/api/v1/jasa/[id]/route.ts berfungsi sebagai endpoint REST API dinamis
 * (/api/v1/jasa/:id) untuk mengelola satu item layanan jasa secara spesifik:
 * mengambil detail jasa & paket harga (GET), memperbarui data/status jasa (PATCH),
 * dan menghapus layanan jasa (DELETE) dengan pemetaan error standar RFC 9457.
 */

import { NextRequest } from 'next/server';
import { revalidateTag } from 'next/cache';
import { deleteService, getServiceById, updateService } from '@/lib/dal/jasa';
import { mapErrorToProblem } from '@/lib/dal/errors';
import { bacaJson } from '@/lib/api/problem';
import { validateSameOrigin } from '@/lib/api/origin';

// Tipe konteks parameter dinamis Next.js App Router (params berupa Promise di Next.js 15+)
type RouteContext = { params: Promise<{ id: string }> };

// Handler GET /api/v1/jasa/:id: mengambil detail lengkap satu layanan jasa beserta daftar paketnya
export async function GET(_request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  try {
    const service = await getServiceById(id);
    return Response.json(service, { status: 200 });
  } catch (error) {
    return mapErrorToProblem(error, `/api/v1/jasa/${id}`);
  }
}

// Handler PATCH /api/v1/jasa/:id: memperbarui informasi jasa atau paket harga (khusus pemilik jasa / Admin)
export async function PATCH(request: NextRequest, context: RouteContext) {
  // Validasi proteksi CSRF (Same-Origin) sebelum memproses mutasi
  const originError = validateSameOrigin(request);
  if (originError) return originError;

  const { id } = await context.params;
  try {
    // Parse body JSON secara aman (kembalikan 400 Bad Request jika JSON rusak)
    const parsed = await bacaJson(request);
    if (!parsed.ok) return parsed.res;

    // Teruskan ID jasa, payload perubahan, dan header sesi ke DAL untuk otorisasi & update
    const updated = await updateService(
      id,
      parsed.data as Parameters<typeof updateService>[1],
      request.headers
    );
    // Invalidasi cache katalog jasa publik setelah pembaruan listing
    try {
      revalidateTag('katalog-jasa', 'max');
    } catch {
      // Abaikan jika dipanggil di luar konteks request Next.js (mis. Vitest)
    }
    return Response.json(updated, { status: 200 });
  } catch (error) {
    return mapErrorToProblem(error, `/api/v1/jasa/${id}`);
  }
}

// Handler DELETE /api/v1/jasa/:id: menghapus layanan jasa (ditolak jika masih ada pesanan aktif)
export async function DELETE(request: NextRequest, context: RouteContext) {
  // Validasi proteksi CSRF (Same-Origin) sebelum memproses mutasi
  const originError = validateSameOrigin(request);
  if (originError) return originError;

  const { id } = await context.params;
  try {
    await deleteService(id, request.headers);
    // Invalidasi cache katalog jasa publik setelah penghapusan listing
    try {
      revalidateTag('katalog-jasa', 'max');
    } catch {
      // Abaikan jika dipanggil di luar konteks request Next.js (mis. Vitest)
    }
    // Kembalikan HTTP 204 No Content (tanpa body) menandakan penghapusan berhasil
    return new Response(null, { status: 204 });
  } catch (error) {
    return mapErrorToProblem(error, `/api/v1/jasa/${id}`);
  }
}
