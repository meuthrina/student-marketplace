/**
 * File app/api/v1/proyek/[id]/proposal/route.ts berfungsi sebagai endpoint REST API
 * (POST /api/v1/proyek/:id/proposal) bagi mahasiswa terverifikasi untuk mengajukan
 * proposal penawaran pada suatu proyek, yang akan divalidasi kelayakannya dan
 * dienkripsi dengan AES-256-GCM sebelum disimpan ke database.
 */

import { NextRequest } from 'next/server';
import { submitProposal } from '@/lib/dal/proposal';
import { mapErrorToProblem } from '@/lib/dal/errors';
import { bacaJson } from '@/lib/api/problem';
import { validateSameOrigin } from '@/lib/api/origin';

// Tipe konteks parameter dinamis Next.js App Router (id = ID proyek tujuan)
type RouteContext = { params: Promise<{ id: string }> };

// Handler POST /api/v1/proyek/:id/proposal: menerima & mengenkripsi pengajuan proposal mahasiswa
export async function POST(request: NextRequest, context: RouteContext) {
  // Validasi proteksi CSRF (Same-Origin) sebelum memproses mutasi
  const originError = validateSameOrigin(request);
  if (originError) return originError;

  const { id } = await context.params;
  try {
    // 1. Parse body JSON secara aman (otomatis return 400 Bad Request jika JSON tidak valid)
    const parsed = await bacaJson(request);
    if (!parsed.ok) return parsed.res;

    // 2. Validasi sesi mahasiswa terverifikasi, aturan kampus, & enkripsi proposal via DAL
    const result = await submitProposal(
      id,
      parsed.data as Parameters<typeof submitProposal>[1],
      request.headers
    );
    return Response.json(result, { status: 201 });
  } catch (error) {
    // 3. Petakan error (401, 403, 404, 409, 422, 500) ke format standar RFC 9457
    return mapErrorToProblem(error, `/api/v1/proyek/${id}/proposal`);
  }
}
