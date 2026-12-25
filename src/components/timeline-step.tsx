export function TimelineStep({
  number,
  title,
  description,
  accent = false,
  isLast = false,
}: {
  number?: string;
  title: string;
  description: string;
  accent?: boolean;
  isLast?: boolean;
}) {
  return (
    <li className="relative flex gap-4">
      {!isLast && (
        <div
          aria-hidden="true"
          className="absolute left-[5px] top-4 h-full w-px bg-line"
        />
      )}
      <div
        aria-hidden="true"
        className={`mt-1.5 h-3 w-3 shrink-0 rounded-full ${
          accent ? "bg-amber-400" : "bg-accent"
        }`}
      />
      <div>
        {number && <span className="text-xs font-medium tabular-nums tracking-wider text-muted">{number}</span>}
        <h3 className={`font-semibold ${number ? "mt-0.5" : ""}`}>{title}</h3>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
    </li>
  );
}
