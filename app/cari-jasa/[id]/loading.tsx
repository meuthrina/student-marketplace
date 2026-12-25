/**
 * Skeleton loading untuk halaman detail layanan /cari-jasa/[id].
 */

export default function DetailJasaLoading() {
  return (
    <div
      className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6 animate-pulse"
      aria-busy="true"
      aria-label="Memuat detail layanan jasa"
    >
      <div className="h-5 w-44 rounded-full bg-[#EFECE6]" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="h-80 rounded-[28px] bg-[#EFECE6]" />
          <div className="h-56 rounded-[28px] bg-[#EFECE6]" />
        </div>
        <div className="h-96 rounded-[28px] bg-[#EFECE6]" />
      </div>
    </div>
  );
}
