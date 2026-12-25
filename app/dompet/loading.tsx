/**
 * Skeleton loading untuk halaman /dompet (Saldo & Withdraw).
 */

export default function DompetLoading() {
  return (
    <div
      className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-20 space-y-6 animate-pulse"
      aria-busy="true"
      aria-label="Memuat dompet dan riwayat mutasi"
    >
      <div className="h-12 w-64 rounded-2xl bg-[#EFECE6]" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-32 rounded-3xl bg-[#EFECE6]" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="h-72 rounded-[28px] bg-[#EFECE6]" />
        <div className="lg:col-span-2 h-72 rounded-[28px] bg-[#EFECE6]" />
      </div>
    </div>
  );
}
