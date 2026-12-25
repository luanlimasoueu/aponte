import Link from "next/link";
import { Badge } from "@/components/ui";
import { ColorBlock } from "@/components/color-block";
import { formatPrice } from "@/lib/event-price";
import { eventStarted, eventEnded } from "@/lib/event-time";

const modalityLabel = { online: "Online", in_person: "Presencial", hybrid: "Híbrido" };

export function EventCard({
  event,
}: {
  event: {
    id: number;
    title: string;
    modality: "online" | "in_person" | "hybrid";
    category?: string;
    starts_at: string;
    ends_at: string;
    price_cents?: number;
  };
}) {
  const start = new Date(event.starts_at);
  const day = start.toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "short" });
  const time = start.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const live = eventStarted(event.starts_at) && !eventEnded(event.ends_at);
  return (
    <Link href={`/eventos/${event.id}`} className="group block">
      <article className="relative overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-fg/30">
        {live && (
          <span className="absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-red-500/90 px-2.5 py-0.5 text-xs font-semibold text-white backdrop-blur">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" aria-hidden="true" />
            Agora
          </span>
        )}
        <ColorBlock id={event.id} className="h-[180px] lg:h-[220px]" />
        <div className="p-4">
          <div className="flex flex-wrap gap-1.5">
            <Badge kind={event.modality} label={modalityLabel[event.modality]} />
            {event.category && <Badge kind="projeto" label={event.category} />}
            {(event.price_cents ?? 0) > 0
              ? <Badge kind="projeto" label={formatPrice(event.price_cents!)} />
              : <Badge kind="projeto" label="Gratuito" />}
          </div>
          <h2 className="mt-2 text-lg font-semibold group-hover:text-accent transition-colors">
            {event.title}
          </h2>
          <p className="mt-1 text-sm text-muted capitalize">{day} · {time}</p>
        </div>
      </article>
    </Link>
  );
}
