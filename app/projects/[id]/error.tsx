'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';

interface ProjectDetailErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
  retry?: () => void;
}

export default function ProjectDetailError({
  error,
  reset,
  retry,
}: ProjectDetailErrorProps) {
  useEffect(() => {
    console.error('ProjectDetailError caught:', error);
  }, [error]);

  const handleRetry = () => {
    if (typeof retry === 'function') {
      retry();
    } else {
      reset();
    }
  };

  return (
    <div className="w-full min-h-[65vh] flex items-center justify-center px-4 py-12">
      <div
        role="alert"
        aria-live="assertive"
        className="max-w-lg w-full neu-surface rounded-[28px] p-8 text-center"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FEE2E2] text-[#E05A47] text-xl font-bold mb-4">
          !
        </div>
        <h2 className="font-editorial text-[32px] leading-tight text-[#141416]">
          Proyek Gagal Diproses
        </h2>
        <p className="mt-2 text-[14px] text-[#52525B] leading-relaxed">
          Terjadi kendala saat memuat atau memutasi data proyek ini. Kemungkinan
          data telah dihapus pada sesi lain atau koneksi basis data mengalami
          gangguan sesaat.
        </p>

        {error.digest && (
          <div className="mt-4 p-3 neu-inset rounded-xl text-left">
            <span className="text-[10.5px] font-semibold text-[#78716C] uppercase tracking-wider block mb-0.5">
              Error Digest:
            </span>
            <code className="font-mono text-[12px] text-[#E05A47] break-all">
              {error.digest}
            </code>
          </div>
        )}

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleRetry}
            className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-[#141416] hover:bg-[#27272A] text-[#F7F6F2] text-[13.5px] font-semibold transition-colors"
          >
            Coba Lagi
          </button>
          <Link
            href="/cari-proyek"
            className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-[#EFECE6] hover:bg-[#E6E1D6] text-[#141416] text-[13.5px] font-semibold transition-colors text-center"
          >
            Kembali ke Cari Proyek
          </Link>
        </div>
      </div>
    </div>
  );
}
