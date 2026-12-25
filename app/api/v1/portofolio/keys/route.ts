/**
 * File app/api/v1/portofolio/keys/route.ts menyediakan endpoint REST API publik
 * (GET /api/v1/portofolio/keys) yang mengembalikan registri kunci publik Ed25519
 * platform beserta sidik jari SHA-256 dan status siklus hidupnya agar pihak ketiga
 * dapat memverifikasi keaslian bukti portofolio secara mandiri.
 */

import { NextRequest } from 'next/server';
import { getPublicSigningKeyRegistry } from '@/lib/dal/portofolio';
import { mapErrorToProblem } from '@/lib/dal/errors';
import { problem } from '@/lib/api/problem';
import {
  checkRateLimit,
  getClientIp,
  RATE_LIMIT_PRESETS,
} from '@/security/runtime/rate-limiter';

export async function GET(request: NextRequest) {
  const clientIp = getClientIp(request);
  const rl = checkRateLimit(
    `portofolio-keys:${clientIp}`,
    RATE_LIMIT_PRESETS.publicApi
  );

  if (!rl.allowed) {
    return problem(
      429,
      'Terlalu Banyak Permintaan',
      {
        detail:
          'Batas laju permintaan registri kunci publik terlampaui. Coba lagi nanti.',
        instance: '/api/v1/portofolio/keys',
      },
      { 'Retry-After': String(rl.retryAfterSeconds) }
    );
  }

  try {
    const keys = await getPublicSigningKeyRegistry();
    return Response.json(
      {
        data: {
          issuer: 'Studance Platform',
          keys,
        },
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, max-age=60',
        },
      }
    );
  } catch (error) {
    return mapErrorToProblem(error, '/api/v1/portofolio/keys');
  }
}
