export function TimelineStep({
  title,
  description,
  accent = false,
  isLast = false,
}: {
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
        <h3 className="font-semibold">{title}</h3>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
    </li>
  );
}
