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
    <div className="w-full min-h-[65vh] py-12 px-4 sm:px-6 flex items-center justify-center">
      <div
        role="alert"
        className="w-full max-w-md neu-surface rounded-[28px] p-8 text-center"
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#FEE2E2] text-lg font-bold text-[#E05A47]"
        >
          !
        </div>
        <h1 className="font-editorial text-[30px] leading-tight text-[#141416]">
          Katalog proyek gagal dimuat
        </h1>
        <p className="mt-2 text-[14px] text-[#52525B]">
          Periksa koneksi Anda, lalu coba lagi.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="mt-6 inline-flex items-center justify-center rounded-full bg-[#141416] px-6 py-3 text-[13.5px] font-semibold text-[#F7F6F2] transition-colors hover:bg-[#27272A]"
        >
          Coba lagi
        </button>
      </div>
    </div>
  );
}
