export default function Loading() {
  return (
    <div className="space-y-4 py-8" aria-busy="true">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-raised" />
      <div className="flex gap-4">
        <div className="hidden w-[300px] space-y-3 md:block">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
              <div className="h-10 w-10 animate-pulse rounded-full bg-raised" />
              <div className="flex-1">
                <div className="h-4 w-2/3 animate-pulse rounded bg-raised" />
                <div className="mt-1 h-3 w-1/2 animate-pulse rounded bg-raised" />
              </div>
            </div>
          ))}
        </div>
        <div className="flex-1 space-y-4 rounded-xl border border-line bg-surface p-5">
          {[...Array(5)].map((_, i) => (
            <div key={i} className={`flex ${i % 2 === 0 ? "justify-start" : "justify-end"}`}>
              <div className={`h-10 animate-pulse rounded-xl ${i % 2 === 0 ? "w-3/5 bg-raised" : "w-2/5 bg-accent/15"}`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
