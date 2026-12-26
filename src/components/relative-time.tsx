import { relativeTime } from "@/lib/relative-time";
import { eventTimeMs } from "@/lib/event-time";

/** Data em formato "ha 2 horas" com tooltip mostrando a data completa. */
export function RelativeTime({ date, className = "" }: { date: string; className?: string }) {
  const abs = new Date(eventTimeMs(date)).toLocaleString("pt-BR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  });
  return (
    <time dateTime={date} title={abs} className={className}>
      {relativeTime(date)}
    </time>
  );
}
