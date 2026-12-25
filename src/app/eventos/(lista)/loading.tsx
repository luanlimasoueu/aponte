export default function Loading() {
  return (
    <div className="space-y-6 py-8" aria-busy="true">
      <div className="h-8 w-32 animate-pulse rounded-lg bg-raised" />
      <div className="grid gap-4 lg:grid-cols-2">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="overflow-hidden rounded-xl border border-line bg-surface">
            <div className="h-[180px] animate-pulse bg-raised lg:h-[220px]" />
            <div className="p-4">
              <div className="h-4 w-3/4 animate-pulse rounded bg-raised" />
              <div className="mt-2 h-4 w-1/2 animate-pulse rounded bg-raised" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
