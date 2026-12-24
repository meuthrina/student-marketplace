/**
 * File app/api/v1/berkas/[id]/route.ts berfungsi sebagai endpoint REST API
 * pengaliran berkas privat (GET /api/v1/berkas/:id): memvalidasi izin akses
 * pengguna via DAL (termasuk dekripsi on-the-fly untuk dokumen KTM), menyaring
 * nama file untuk mencegah HTTP Header Injection, serta mengirimkan biner berkas
 * dengan security headers ketat (nosniff & no-store).
 */

import { NextRequest } from 'next/server';
import { getAuthorizedFileForStreaming } from '@/lib/dal/berkas';
import { mapErrorToProblem } from '@/lib/dal/errors';

// Tipe konteks parameter dinamis Next.js App Router (id = ID berkas di FileAsset)
type RouteContext = { params: Promise<{ id: string }> };

// Membersihkan nama file dari karakter kutip, backslash, & newline (cegah HTTP Header Injection)
function sanitizeContentDispositionName(name: string): string {
  return name.replace(/["\\\r\n]/g, '_').slice(0, 120) || 'berkas';
}

// Handler GET /api/v1/berkas/:id: mengalirkan berkas privat secara aman setelah cek otorisasi
export async function GET(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  try {
    // 1. Cek izin akses (Anti-IDOR) & ambil buffer berkas (otomatis terdekripsi jika KTM_DOCUMENT)
    const file = await getAuthorizedFileForStreaming(id, request.headers);
    const safeName = sanitizeContentDispositionName(file.originalName);

    // 2. Kirimkan stream biner file dengan security headers ketat agar aman & tidak di-cache
    return new Response(new Uint8Array(file.buffer), {
      status: 200,
      headers: {
        'Content-Type': file.mimeType,
        'Content-Length': String(file.buffer.length),
        'Content-Disposition': `inline; filename="${safeName}"`,
        'X-Content-Type-Options': 'nosniff', // Cegah browser melakukan MIME-type sniffing
        'Cache-Control': 'private, no-store', // Larang penyimpanan berkas sensitif di cache
      },
    });
  } catch (error) {
    // 3. Petakan error (401 belum login, 403 akses ditolak, 404 berkas tidak ada, 500) ke RFC 9457
    return mapErrorToProblem(error, `/api/v1/berkas/${id}`);
  }
}
