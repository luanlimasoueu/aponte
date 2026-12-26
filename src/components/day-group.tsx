import type { ReactNode } from "react";

/** Grupo de eventos por dia no estilo timeline: data a esquerda, linha pontilhada e dot a direita. */
export function DayGroup({
  title,
  sub,
  count,
  children,
}: {
  title: string;
  sub?: string;
  count?: number;
  children: ReactNode;
}) {
  return (
    <section className="sm:grid sm:grid-cols-[150px_1fr] sm:gap-x-6">
      <div className="mb-3 sm:sticky sm:top-24 sm:mb-0 sm:self-start">
        <h2 className="text-base font-semibold capitalize text-fg">{title}</h2>
        <p className="mt-0.5 text-xs capitalize text-muted">
          {[sub, count != null ? `${count} ${count === 1 ? "evento" : "eventos"}` : null].filter(Boolean).join(" · ")}
        </p>
      </div>
      <div className="relative border-l border-dashed border-line pl-4 sm:pl-6">
        <span aria-hidden="true" className="absolute -left-[5px] top-5 h-2.5 w-2.5 rounded-full bg-accent" />
        <div className="grid gap-3">{children}</div>
      </div>
    </section>
  );
}
