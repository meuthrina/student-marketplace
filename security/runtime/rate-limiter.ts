/**
 * File lib/rate-limit.ts berfungsi sebagai pembatas laju permintaan (Rate Limiter)
 * berbasis algoritma Sliding Window di memori server untuk melindungi endpoint
 * sensitif (seperti login, registrasi, dan pengiriman OTP) dari serangan brute-force,
 * spam, maupun penyalahgunaan API publik.
 * 
 * In-Memory Sliding Window Rate Limiter
 * Platform: Studance (Student Freelance Marketplace)
 * Digunakan untuk endpoint Autentikasi, OTP Verifikasi, dan API Publik.
 * Catatan: Untuk deployment multi-instance produksi, pindahkan state ke Redis/proxy.
 *
 * Cara kerja: Menyimpan timestamp setiap request per kunci (misal IP/user) di memori,
 * lalu menghitung jumlah request yang masih berada di dalam rentang waktu terakhir
 * (sliding window) untuk mencegah brute-force dan spam OTP.
 */

// Struktur aturan batas permintaan: rentang waktu (ms) dan jumlah maksimal request
export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

// Struktur hasil pengecekan rate limit beserta sisa kuota dan estimasi waktu tunggu
export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  resetAt: number;
}

// Penyimpanan sementara di RAM: memetakan kunci unik (misal "otp:127.0.0.1") ke daftar timestamp request
const buckets = new Map<string, number[]>();

// Preset aturan rate limit bawaan untuk berbagai jenis endpoint
export const RATE_LIMIT_PRESETS = {
  auth: { windowMs: 60_000, maxRequests: 5 },       // 5 req / menit (login/register)
  otp: { windowMs: 60_000, maxRequests: 3 },        // 3 req / menit (kirim/verifikasi OTP)
  publicApi: { windowMs: 60_000, maxRequests: 60 }, // 60 req / menit (endpoint umum)
} as const satisfies Record<string, RateLimitConfig>;

/**
 * Memeriksa dan mencatat permintaan pada bucket `key` menggunakan jendela geser (sliding window).
 * Membuang timestamp lama di luar rentang windowMs, menolak jika kuota penuh,
 * dan mencatat timestamp baru jika masih diizinkan.
 */
export function checkRateLimit(
  key: string,
  config: RateLimitConfig,
  nowMs: number = Date.now()
): RateLimitResult {
  // Hitung batas awal jendela waktu dan saring hanya timestamp yang masih aktif
  const windowStart = nowMs - config.windowMs;
  const timestamps = (buckets.get(key) ?? []).filter((ts) => ts > windowStart);

  // Jika jumlah request aktif sudah mencapai batas maksimal, tolak dan hitung waktu tunggu (Retry-After)
  if (timestamps.length >= config.maxRequests) {
    const oldest = timestamps[0] ?? nowMs;
    const resetAt = oldest + config.windowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - nowMs) / 1000));
    buckets.set(key, timestamps);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
      resetAt,
    };
  }

  // Catat timestamp permintaan saat ini ke dalam bucket
  timestamps.push(nowMs);
  buckets.set(key, timestamps);

  // Pembersihan ringan bila jumlah bucket tumbuh besar (mencegah memory leak di RAM)
  if (buckets.size > 5_000) {
    for (const [k, list] of buckets.entries()) {
      const fresh = list.filter((ts) => ts > windowStart);
      if (fresh.length === 0) {
        buckets.delete(k);
      } else {
        buckets.set(k, fresh);
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, config.maxRequests - timestamps.length),
    retryAfterSeconds: 0,
    resetAt: nowMs + config.windowMs,
  };
}

/**
 * Mengambil identitas klien (IP) secara aman dari header HTTP standar.
 * Memprioritaskan IP paling kiri pada `x-forwarded-for` (IP asal klien di balik proxy/CDN),
 * lalu fallback ke `x-real-ip` jika tidak tersedia.
 */
export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    return forwardedFor.split(',')[0]?.trim() || 'unknown';
  }
  return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

/**
 * Mereset seluruh state rate limiter (khusus untuk kebutuhan unit test).
 */
export function resetRateLimiter(): void {
  buckets.clear();
}
