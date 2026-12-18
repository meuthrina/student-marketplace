import React, { Suspense } from "react";
import Link from "next/link";
import { Shield } from "lucide-react";
import { sesiWajib } from "@/lib/dal";
import { boleh } from "@/lib/otorisasi";
import AdminClient from "./AdminClient";

async function AdminGuard() {
  const pengguna = await sesiWajib();

  if (!boleh(pengguna, "pengguna:lihat")) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-[#141416] text-[#F7F6F2] flex items-center justify-center mx-auto">
          <Shield size={24} />
        </div>
        <h1 className="font-editorial text-3xl text-[#141416]">
          Akses Ditolak (403)
        </h1>
        <p className="text-sm text-[#52525B]">
          Halaman ini hanya dapat diakses oleh Administrator Studance.
        </p>
        <Link
          href="/beranda"
          className="inline-flex items-center justify-center rounded-full bg-[#141416] text-[#F7F6F2] px-5 py-2.5 text-sm font-medium"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  return <AdminClient />;
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto px-4 py-20 text-center text-sm text-[#78716C]">
          Memverifikasi otorisasi Administrator...
        </div>
      }
    >
      <AdminGuard />
    </Suspense>
  );
}
