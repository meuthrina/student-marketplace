export default function ProjectsLoading() {
  return (
    <div
      className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 pb-20 space-y-6"
      aria-busy="true"
    >
      <p className="sr-only">Memuat katalog proyek...</p>

      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2.5">
          <div className="h-4 w-44 animate-pulse rounded-full bg-[#EFECE6]" />
          <div className="h-11 w-80 sm:w-[420px] animate-pulse rounded-2xl bg-[#EFECE6]" />
          <div className="h-3.5 w-48 animate-pulse rounded bg-[#EFECE6]" />
        </div>
        <div className="h-11 w-40 animate-pulse rounded-full bg-[#141416]/15" />
      </div>

      {/* Kartu Kurs Skeleton */}
      <div className="h-11 w-full animate-pulse rounded-2xl neu-surface" />

      {/* Filter Bar Skeleton */}
      <div className="h-16 w-full animate-pulse rounded-[24px] neu-surface" />

      {/* Projects Grid Skeleton (2-col lg+) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 w-full">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-60 animate-pulse rounded-[26px] neu-card p-6"
          />
        ))}
      </div>
    </div>
  );
}
