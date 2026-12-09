import { ambilKurs } from "@/lib/eksternal/kurs";

/**
 * KartuKurs (React Server Component — tanpa "use client" dan tanpa "use cache")
 *
 * Berjalan saat permintaan untuk mengambil kurs referensi USD ke IDR dari Frankfurter API.
 * Bila layanan eksternal gagal, menampilkan kondisi sebagian (role="status") agar
 * katalog proyek utama tetap dapat digunakan.
 */
export default async function KartuKurs() {
  const kurs = await ambilKurs();

  if (!kurs) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-amber-300 bg-amber-50/90 px-4 py-3 text-xs sm:text-sm text-amber-900 shadow-xs"
      >
        Data kurs referensi USD/IDR belum tersedia. Katalog proyek tetap dapat digunakan.
      </div>
    );
  }

  const kursTerformat = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 2,
  }).format(kurs.kursIdr);

  return (
    <div className="rounded-2xl border border-[#D8DDEC] bg-white/80 px-4 py-3 text-xs sm:text-sm text-[#334155] shadow-xs flex flex-wrap items-center justify-between gap-2">
      <p>
        Kurs referensi anggaran:{" "}
        <strong className="font-semibold text-[#0F172A]">
          1 {kurs.base} = Rp {kursTerformat}
        </strong>
      </p>
      <p className="text-xs text-[#64748B]">
        Tanggal {kurs.tanggal} · sumber Frankfurter API
      </p>
    </div>
  );
}
