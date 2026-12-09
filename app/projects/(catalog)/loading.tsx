export default function ProjectsLoading() {
  return (
    <main
      className="w-full min-h-screen bg-[#F0F1FB] py-6 sm:py-8"
      aria-busy="true"
    >
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8">
        <p className="sr-only">Memuat katalog proyek...</p>

        {/* Header Skeleton */}
        <div className="flex flex-col gap-3">
          <div className="h-8 w-32 animate-pulse rounded-full bg-slate-200/80" />
          <div className="h-9 w-72 sm:w-96 animate-pulse rounded-xl bg-slate-200/80" />
          <div className="h-4 w-full max-w-xl animate-pulse rounded bg-slate-200/70" />
          <div className="h-3.5 w-48 animate-pulse rounded bg-slate-200/60" />

          {/* Kartu Kurs Skeleton */}
          <div className="mt-1 h-12 w-full animate-pulse rounded-2xl border border-slate-200/70 bg-white/70" />
        </div>

        {/* Scope Filter Tabs Skeleton */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="h-11 w-32 animate-pulse rounded-full bg-slate-200/80" />
          <div className="h-11 w-52 animate-pulse rounded-full bg-white/80" />
          <div className="h-11 w-36 animate-pulse rounded-full bg-white/80" />
        </div>

        {/* Projects Grid Skeleton (2-col md+) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-[24px] bg-white/75 p-6 shadow-xs border border-slate-100"
            />
          ))}
        </div>
      </div>
    </main>
  );
}
