import Link from "next/link";
import { ColorBlock } from "@/components/color-block";
import { formatPrice } from "@/lib/event-price";
import { eventStarted, eventEnded, eventTimeMs } from "@/lib/event-time";

const modalityLabel = { online: "Online", in_person: "Presencial", hybrid: "Híbrido" };

export function EventCard({ event }: {
  event: {
    id: number; title: string; modality: "online" | "in_person" | "hybrid";
    category?: string; starts_at: string; ends_at: string; price_cents?: number;
    owner_name?: string; organizer?: string; city?: string; state?: string;
    approved?: number; capacity?: number | null;
  };
}) {
  const start = new Date(eventTimeMs(event.starts_at));
  const day = start.toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "short", timeZone: "America/Sao_Paulo" });
  const time = start.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
  const ended = eventEnded(event.ends_at);
  const live = eventStarted(event.starts_at) && !ended;
  const full = event.capacity != null && event.approved != null && Number(event.approved) >= Number(event.capacity);
  const place = event.modality === "online" ? "Online" : [event.city, event.state].filter(Boolean).join(", ") || modalityLabel[event.modality];
  return (
    <Link href={`/eventos/${event.id}`} className="group block h-full rounded-[1.35rem]">
      <article className="ponte-card flex h-full items-start gap-4 border border-line bg-surface p-4 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-accent/45 group-hover:shadow-lg group-hover:shadow-black/20 sm:gap-5 sm:p-5">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-muted capitalize sm:text-sm">{day} · {time} · {place}</p>
          <h2 className="mt-2 text-lg font-bold leading-tight tracking-tight transition-colors group-hover:text-accent sm:text-xl">{event.title}</h2>
          {(event.organizer || event.owner_name) && <p className="mt-1 text-sm text-muted">{event.organizer || event.owner_name}</p>}
          <p className="mt-1 text-xs text-muted">{[event.category, (event.price_cents ?? 0) > 0 ? formatPrice(event.price_cents!) : "Gratuito"].filter(Boolean).join(" · ")}</p>
          <span className={`mt-3 inline-flex rounded-lg px-3 py-1.5 text-xs font-semibold ${live ? "bg-emerald-400/15 text-emerald-300" : "bg-accent/12 text-accent"}`}>
            {live ? "Acontecendo agora" : ended ? "Ver encontro" : full ? "Ver lista de espera" : "Ver evento"}
          </span>
        </div>
        <ColorBlock id={event.id} label={event.title} className="aspect-square w-24 shrink-0 sm:w-28" />
      </article>
    </Link>
  );
}
