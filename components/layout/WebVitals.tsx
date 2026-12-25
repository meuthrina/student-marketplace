/**
 * File components/layout/WebVitals.tsx berfungsi sebagai komponen klien ringan untuk
 * melaporkan metrik Core Web Vitals (TTFB, FCP, LCP, CLS, INP) ke endpoint internal
 * `POST /api/v1/vitals` menggunakan `navigator.sendBeacon` khusus pada lingkungan
 * produksi tanpa menyertakan query string sensitif maupun PII.
 * Acuan: docs/arsitektur.md & docs/praktikum/perf/kondisi-uji.md
 */

'use client';

import { useReportWebVitals } from 'next/web-vitals';

// Daftar nama metrik Web Vitals standar yang dilaporkan ke server
const METRIK_DIIZINKAN = new Set(['TTFB', 'FCP', 'LCP', 'CLS', 'INP']);

// Callback stabil di luar komponen untuk mengirim metrik Web Vitals melalui sendBeacon
function kirimWebVital(metric: {
  id: string;
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
}) {
  // Hanya kirim laporan pada build produksi agar pengembangan lokal tetap bersih
  if (process.env.NODE_ENV !== 'production') {
    return;
  }

  // Saring hanya metrik Web Vitals inti yang sesuai kontrak endpoint
  if (!METRIK_DIIZINKAN.has(metric.name)) {
    return;
  }

  // Pastikan API sendBeacon tersedia di browser pengguna
  if (typeof navigator === 'undefined' || typeof navigator.sendBeacon !== 'function') {
    return;
  }

  // Susun payload ringkas hanya dengan pathname (tanpa query string atau PII)
  const payload = {
    name: metric.name,
    value: metric.value,
    rating: metric.rating,
    id: metric.id,
    halaman: typeof window !== 'undefined' ? window.location.pathname : '/',
  };

  // Bungkus payload JSON sebagai Blob agar dikirim non-blocking via sendBeacon
  const body = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  navigator.sendBeacon('/api/v1/vitals', body);
}

// Komponen pelapor Web Vitals tanpa output visual (tidak memengaruhi layout/CLS)
export function WebVitals() {
  useReportWebVitals(kirimWebVital);
  return null;
}

export default WebVitals;
