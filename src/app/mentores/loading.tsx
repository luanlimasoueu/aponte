export default function Loading() {
  return (
    <div className="space-y-6 py-8" aria-busy="true">
      <div className="h-8 w-48 animate-pulse rounded-lg bg-raised" />
      <div className="grid gap-4 lg:grid-cols-2">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="space-y-3 rounded-xl border border-line bg-surface p-5">
            <div className="h-5 w-3/4 animate-pulse rounded bg-raised" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-raised" />
            <div className="h-4 w-2/3 animate-pulse rounded bg-raised" />
          </div>
        ))}
      </div>
    </div>
  );
}
