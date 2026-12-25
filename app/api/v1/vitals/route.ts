/**
 * File app/api/v1/vitals/route.ts berfungsi sebagai endpoint penerima telemetri
 * Core Web Vitals (`POST /api/v1/vitals`) dari komponen klien `<WebVitals />`.
 * Memvalidasi payload secara ketat menggunakan Zod, menulis satu baris log JSON
 * terstruktur ke stdout tanpa PII, dan mengembalikan HTTP 204 No Content.
 * Acuan: docs/arsitektur.md & docs/keamanan.md
 */

import { NextResponse } from 'next/server';
import { z } from 'zod';

// Skema validasi ketat untuk payload Web Vitals (menolak field ekstra & nilai tidak wajar)
const webVitalSchema = z
  .object({
    name: z.enum(['TTFB', 'FCP', 'LCP', 'CLS', 'INP']),
    value: z.number().finite().nonnegative().max(120_000),
    rating: z.enum(['good', 'needs-improvement', 'poor']),
    id: z.string().min(1).max(100),
    halaman: z.string().startsWith('/').max(200),
  })
  .strict();

// Menangani laporan metrik Web Vitals dari browser (POST /api/v1/vitals)
export async function POST(request: Request) {
  // Baca badan permintaan sebagai teks lalu parse JSON secara aman
  let parsedBody: unknown;
  try {
    const rawText = await request.text();
    if (!rawText) {
      return NextResponse.json({ error: 'Payload Web Vitals kosong.' }, { status: 400 });
    }
    parsedBody = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ error: 'Format JSON Web Vitals tidak valid.' }, { status: 400 });
  }

  // Validasi struktur payload menggunakan Zod safeParse
  const hasil = webVitalSchema.safeParse(parsedBody);
  if (!hasil.success) {
    return NextResponse.json(
      { error: 'Data Web Vitals tidak memenuhi skema yang diizinkan.' },
      { status: 400 }
    );
  }

  // Tulis satu baris log JSON terstruktur untuk observability produksi (tanpa PII)
  console.log(
    JSON.stringify({
      jenis: 'web-vital',
      waktu: new Date().toISOString(),
      ...hasil.data,
    })
  );

  // Kembalikan 204 No Content sesuai standar beacon telemetri
  return new NextResponse(null, { status: 204 });
}
