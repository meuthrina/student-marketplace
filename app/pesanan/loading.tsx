/**
 * Skeleton loading untuk ruang kerja /pesanan.
 */

export default function PesananLoading() {
  return (
    <div
      className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6 animate-pulse"
      aria-busy="true"
      aria-label="Memuat ruang kerja pesanan"
    >
      <div className="h-12 w-60 rounded-2xl bg-[#EFECE6]" />
      <div className="h-11 w-80 rounded-full bg-[#EFECE6]" />
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-44 rounded-[28px] bg-[#EFECE6]" />
        ))}
      </div>
    </div>
  );
}
