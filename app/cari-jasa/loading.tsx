/**
 * Skeleton loading untuk halaman /cari-jasa (Katalog Jasa Publik).
 */

export default function CariJasaLoading() {
  return (
    <div
      className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6 animate-pulse"
      aria-busy="true"
      aria-label="Memuat katalog jasa"
    >
      <div className="h-12 w-72 rounded-2xl bg-[#EFECE6]" />
      <div className="h-24 rounded-3xl bg-[#EFECE6]" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-52 rounded-3xl bg-[#EFECE6]" />
        ))}
      </div>
    </div>
  );
}
