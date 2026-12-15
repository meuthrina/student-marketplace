export default function ProjectDetailLoading() {
  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 pb-20 space-y-6">
      <div className="h-4 w-40 animate-pulse rounded bg-[#EFECE6]" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className="h-6 w-24 animate-pulse rounded-full bg-[#EFECE6]" />
              <div className="h-6 w-36 animate-pulse rounded-full bg-[#EFECE6]" />
            </div>
            <div className="h-11 w-3/4 animate-pulse rounded-2xl bg-[#EFECE6]" />
          </div>

          <div className="neu-surface rounded-[26px] p-6 space-y-3">
            <div className="h-5 w-40 animate-pulse rounded bg-[#EFECE6]" />
            <div className="h-4 w-full animate-pulse rounded bg-[#EFECE6]" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-[#EFECE6]" />
            <div className="h-4 w-4/6 animate-pulse rounded bg-[#EFECE6]" />
          </div>

          <div className="neu-card rounded-[28px] p-6 h-56 animate-pulse" />
        </div>

        <div className="lg:col-span-4">
          <div className="neu-card rounded-[28px] p-6 space-y-4">
            <div className="h-4 w-28 animate-pulse rounded bg-[#EFECE6]" />
            <div className="h-9 w-44 animate-pulse rounded-xl bg-[#EFECE6]" />
            <div className="h-20 w-full animate-pulse rounded-xl bg-[#EFECE6]" />
          </div>
        </div>
      </div>
    </div>
  );
}
