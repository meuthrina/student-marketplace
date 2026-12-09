"use client";

import { useEffect } from "react";

export default function GalatKatalogProyek({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("galat katalog proyek", error.digest);
  }, [error]);

  return (
    <main className="w-full min-h-[70vh] bg-[#F0F1FB] py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div
        role="alert"
        className="w-full max-w-md rounded-[24px] border border-rose-200 bg-white/90 p-8 text-center shadow-sm"
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-lg font-bold text-rose-600"
        >
          !
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
          Katalog proyek gagal dimuat
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          Periksa koneksi Anda, lalu coba lagi.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#4338CA] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#3730A3]"
        >
          Coba lagi
        </button>
      </div>
    </main>
  );
}
