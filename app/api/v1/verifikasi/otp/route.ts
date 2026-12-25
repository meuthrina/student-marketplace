/**
 * File app/api/v1/verifikasi/otp/route.ts berfungsi sebagai endpoint REST API terpadu
 * (POST /api/v1/verifikasi/otp) untuk verifikasi mahasiswa via email kampus (*.ac.id):
 * menerapkan rate limiting ketat per IP (maks 3 req/menit), memvalidasi jenis aksi
 * ('REQUEST' untuk meminta kode OTP atau 'VERIFY' untuk mencocokkan kode 6-digit),
 * serta memetakan seluruh error ke format standar RFC 9457.
 */

import { NextRequest } from 'next/server';
import { requestCampusOtp, verifyCampusOtp } from '@/lib/dal/verifikasi';
import { mapErrorToProblem } from '@/lib/dal/errors';
import { otpActionSchema } from '@/lib/validations/verifikasi';
import { bacaJson, problemTooManyRequests } from '@/lib/api/problem';
import { validateSameOrigin } from '@/lib/api/origin';
import {
  checkRateLimit,
  getClientIp,
  RATE_LIMIT_PRESETS,
} from '@/security/runtime/rate-limiter';

// Handler POST /api/v1/verifikasi/otp: menangani permintaan kode OTP baru maupun verifikasi kode OTP
export async function POST(request: NextRequest) {
  // Validasi proteksi CSRF (Same-Origin) sebelum memproses mutasi
  const originError = validateSameOrigin(request);
  if (originError) return originError;

  try {
    // 1. Terapkan rate limiter ketat khusus OTP (maks 3 request/menit per IP) untuk cegah spam & brute-force
    const ip = getClientIp(request);
    const rate = checkRateLimit(`api:verifikasi:otp:${ip}`, RATE_LIMIT_PRESETS.otp);
    if (!rate.allowed) {
      return problemTooManyRequests(
        'Batas permintaan OTP terlampaui. Silakan coba kembali sebentar lagi.',
        rate.retryAfterSeconds,
        { instance: '/api/v1/verifikasi/otp' }
      );
    }

    // 2. Parse body JSON secara aman (otomatis return 400 Bad Request jika JSON tidak valid)
    const parsedJson = await bacaJson(request);
    if (!parsedJson.ok) return parsedJson.res;

    // 3. Validasi struktur input dan arahkan ke handler DAL sesuai nilai discriminator `action`
    const input = otpActionSchema.parse(parsedJson.data);
    if (input.action === 'REQUEST') {
      const result = await requestCampusOtp(input, request.headers);
      return Response.json(result, { status: 200 });
    }

    const result = await verifyCampusOtp(input, request.headers);
    return Response.json(result, { status: 200 });
  } catch (error) {
    // 4. Petakan error (401, 422, 429, 500) ke format standar RFC 9457
    return mapErrorToProblem(error, '/api/v1/verifikasi/otp');
  }
}
