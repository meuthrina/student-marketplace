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
        className="rounded-2xl border border-[#D97706]/25 bg-[#FEF3C7]/80 px-4 py-3 text-[12.5px] sm:text-[13px] text-[#92400E]"
      >
        Data kurs referensi USD/IDR belum tersedia. Katalog proyek tetap dapat digunakan.
      </div>
    );
  }

  const kursTerformat = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 2,
  }).format(kurs.kursIdr);

  return (
    <div className="neu-surface rounded-2xl px-4 py-2.5 text-[12.5px] sm:text-[13px] text-[#52525B] flex flex-wrap items-center justify-between gap-2">
      <p>
        Kurs referensi anggaran:{" "}
        <strong className="font-semibold text-[#141416] tabular-nums">
          1 {kurs.base} = Rp {kursTerformat}
        </strong>
      </p>
      <p className="text-[11.5px] text-[#78716C]">
        Tanggal {kurs.tanggal} · sumber Frankfurter API
      </p>
    </div>
  );
}
