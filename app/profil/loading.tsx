/**
 * Skeleton loading untuk halaman /profil dan portofolio terverifikasi.
 */

export default function ProfilLoading() {
  return (
    <div
      className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6 animate-pulse"
      aria-busy="true"
      aria-label="Memuat profil dan portofolio"
    >
      <div className="h-36 rounded-[32px] bg-[#EFECE6]" />
      <div className="h-10 w-64 rounded-2xl bg-[#EFECE6]" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-44 rounded-3xl bg-[#EFECE6]" />
        ))}
      </div>
    </div>
  );
}
