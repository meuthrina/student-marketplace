'use client';

/**
 * Error boundary ramah pengguna untuk halaman detail jasa /cari-jasa/[id].
 */

import React from 'react';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';

export default function DetailJasaError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      role="alert"
      className="max-w-lg mx-auto px-4 py-20 text-center space-y-4"
    >
      <div className="w-12 h-12 rounded-full bg-[#FEE2E2] text-[#E05A47] flex items-center justify-center mx-auto">
        <AlertCircle className="w-6 h-6" />
      </div>
      <h2 className="font-editorial text-[32px] text-[#141416]">
        Gagal Memuat Detail Jasa
      </h2>
      <p className="text-[14px] text-[#52525B]">
        Informasi layanan belum dapat ditampilkan saat ini. Silakan coba kembali.
      </p>
      {error.digest && (
        <p className="text-[11.5px] font-mono text-[#78716C]">
          Kode referensi: {error.digest}
        </p>
      )}
      <div className="flex justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={reset}
          className="px-5 py-2.5 rounded-full bg-[#141416] text-[#F7F6F2] text-[13px] font-semibold"
        >
          Coba Lagi
        </button>
        <Link
          href="/cari-jasa"
          className="px-5 py-2.5 rounded-full bg-[#EFECE6] text-[#141416] text-[13px] font-semibold"
        >
          Katalog Jasa
        </Link>
      </div>
    </div>
  );
}
