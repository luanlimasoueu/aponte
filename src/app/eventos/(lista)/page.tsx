import Link from "next/link";
import { ViewTransition } from "react";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { EventosTabs } from "@/components/eventos-tabs";
import { EventCard } from "@/components/event-card";
import { DayGroup } from "@/components/day-group";
import { Empty, Flash } from "@/components/ui";
import { eventNow, eventTimeMs } from "@/lib/event-time";

export const dynamic = "force-dynamic";

type EventRow = {
  id: number;
  owner_id: number;
  title: string;
  description: string;
  modality: "online" | "in_person" | "hybrid";
  starts_at: string;
  ends_at: string;
  online_url: string;
  location: string;
  capacity: number | null;
  require_approval: number;
  owner_name: string;
  approved: number;
  category: string;
  city: string;
  state: string;
  price_cents: number;
};

const modalityLabel = { online: "Online", in_person: "Presencial", hybrid: "Híbrido" };

function dayParts(dateStr: string) {
  const d = new Date(eventTimeMs(dateStr));
  const today = new Date(eventTimeMs(eventNow()));
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const key = (v: Date) => v.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  const weekday = d.toLocaleDateString("pt-BR", { weekday: "long", timeZone: "America/Sao_Paulo" });
  const full = d.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" });
  if (key(d) === key(today)) return { key: key(d), title: "Hoje", sub: weekday };
  if (key(d) === key(tomorrow)) return { key: key(d), title: "Amanhã", sub: weekday };
  return { key: key(d), title: full, sub: weekday };
}

export default async function EventosPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; error?: string; modality?: string; category?: string; city?: string; periodo?: string }>;
}) {
  const [sp, user] = await Promise.all([searchParams, getSessionUser()]);
  const db = getDb();
  const past = sp.periodo === "anteriores";
  const allEvents = await db.prepare(
    `SELECT e.*, u.name AS owner_name,
      (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id AND r.status = 'approved') AS approved
     FROM events e JOIN users u ON u.id = e.owner_id
     WHERE e.status = 'published' AND e.ends_at ${past ? '<' : '>='} ? ORDER BY e.starts_at ${past ? 'DESC' : 'ASC'}`
  ).all(eventNow()) as unknown as EventRow[];
  const fModality = sp.modality && sp.modality in modalityLabel ? sp.modality : "";
  const events = allEvents.filter((e) => !fModality || e.modality === fModality);

  const grouped = new Map<string, { title: string; sub: string; events: EventRow[] }>();
  for (const e of events) {
    const d = dayParts(e.starts_at);
    const group = grouped.get(d.key) ?? { title: d.title, sub: d.sub, events: [] };
    group.events.push(e);
    grouped.set(d.key, group);
  }

  const chipHref = (modality: string) => {
    const params = new URLSearchParams();
    if (past) params.set("periodo", "anteriores");
    if (modality) params.set("modality", modality);
    const qs = params.toString();
    return `/eventos${qs ? `?${qs}` : ""}`;
  };
  const chips = [
    { key: "", label: "Todos" },
    { key: "online", label: "Online" },
    { key: "in_person", label: "Presencial" },
    { key: "hybrid", label: "Híbrido" },
  ];

  return (
    <ViewTransition enter="auto" default="none">
    <div className="space-y-6 py-10 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="ponte-page-title font-bold">Encontros</h1>
        {user && <Link href="/eventos/novo" className="btn-primary">Criar evento</Link>}
      </div>
      <Flash params={sp} />
      {user && <EventosTabs active="descobrir" />}
      <nav className="ponte-segment" aria-label="Período dos eventos">
        <Link href="/eventos" aria-current={!past ? "page" : undefined}>Próximos</Link>
        <Link href="/eventos?periodo=anteriores" aria-current={past ? "page" : undefined}>Anteriores</Link>
      </nav>

      <nav aria-label="Filtro rápido por modalidade" className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
        <div className="flex gap-2">
          {chips.map((c) => {
            const active = fModality === c.key;
            return (
              <Link
                key={c.key}
                href={chipHref(c.key)}
                aria-current={active ? "true" : undefined}
                className={`touch-target inline-flex shrink-0 items-center rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                  active ? "border-fg bg-fg text-btn-text" : "border-line bg-surface text-muted hover:border-fg/40 hover:text-fg"
                }`}
              >
                {c.label}
              </Link>
            );
          })}
        </div>
      </nav>

      {events.length === 0 ? (
        <Empty
          title={allEvents.length ? "Nenhum evento com estes filtros" : past ? "Nenhum encontro anterior" : "Nenhum evento marcado"}
          action={user ? <Link href="/eventos/novo" className="btn-secondary">Criar evento</Link> : <Link href="/login" className="btn-secondary">Entrar para criar</Link>}
        >
          {allEvents.length
            ? "Tente remover a modalidade selecionada para ver todos os eventos."
            : past
              ? "Os eventos anteriores aparecem aqui."
              : "Quando alguem da rede publicar um encontro, ele aparece aqui."}
        </Empty>
      ) : (
        <div className="space-y-8">
          {[...grouped.entries()].map(([key, group]) => (
            <DayGroup key={key} title={group.title} sub={group.sub} count={group.events.length}>
              {group.events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </DayGroup>
          ))}
        </div>
      )}
    </div>
    </ViewTransition>
  );
}
