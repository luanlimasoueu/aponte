import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { FilterPanel } from "@/components/filter-panel";
import { EventosTabs } from "@/components/eventos-tabs";
import { EventCard } from "@/components/event-card";
import { DayGroup } from "@/components/day-group";
import { Empty, Flash, inputCls } from "@/components/ui";
import { ALL_EVENT_CATEGORIES } from "@/lib/catalog";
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

function dayLabel(dateStr: string) {
  const d = new Date(eventTimeMs(dateStr));
  const today = new Date(eventTimeMs(eventNow()));
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const after = new Date(today);
  after.setDate(today.getDate() + 2);

  const dayKey = (value: Date) => value.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  if (dayKey(d) === dayKey(today)) return "Hoje";
  if (dayKey(d) === dayKey(tomorrow)) return "Amanhã";
  if (dayKey(d) === dayKey(after)) return d.toLocaleDateString("pt-BR", { weekday: "long", timeZone: "America/Sao_Paulo" });
  return d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Sao_Paulo" });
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
  const fCategory = ALL_EVENT_CATEGORIES.includes(sp.category ?? "") ? sp.category! : "";
  const fCity = (sp.city ?? "").trim();
  const cities = [...new Set(allEvents.map((e) => e.city).filter(Boolean))].sort();
  const events = allEvents.filter(
    (e) => (!fModality || e.modality === fModality) && (!fCategory || e.category === fCategory) && (!fCity || e.city === fCity)
  );

  const grouped = new Map<string, EventRow[]>();
  for (const e of events) {
    const day = dayLabel(e.starts_at);
    const list = grouped.get(day) ?? [];
    list.push(e);
    grouped.set(day, list);
  }

  const chipHref = (modality: string) => {
    const params = new URLSearchParams();
    if (past) params.set("periodo", "anteriores");
    if (modality) params.set("modality", modality);
    if (fCategory) params.set("category", fCategory);
    if (fCity) params.set("city", fCity);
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
    <div className="space-y-6 py-10 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="ponte-page-title max-w-2xl font-bold">Tem um lugar para você no próximo encontro.</h1>
          <p className="mt-3 max-w-2xl text-base text-muted">Aprenda junto com quem já fez o caminho.</p>
        </div>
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

      <FilterPanel active={[fModality, fCategory, fCity].filter(Boolean).length}>
        <form key={`${fModality}-${fCategory}-${fCity}`} method="GET" action="/eventos" aria-label="Filtros de eventos" className="grid gap-3 ponte-card border border-line bg-surface p-4 sm:grid-cols-4">
          {past && <input name="periodo" type="hidden" value="anteriores" />}
          <label className="space-y-1 text-sm"><span>Modalidade</span>
            <select name="modality" defaultValue={fModality} className={inputCls}><option value="">Todas</option>{Object.entries(modalityLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          </label>
          <label className="space-y-1 text-sm"><span>Categoria</span>
            <select name="category" defaultValue={fCategory} className={inputCls}><option value="">Todas</option>{ALL_EVENT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <label className="space-y-1 text-sm"><span>Cidade</span>
            <select name="city" defaultValue={fCity} className={inputCls}><option value="">Todas</option>{cities.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <div className="flex items-end gap-2">
            <button className="btn-primary">Filtrar</button>
            <Link href={past ? "/eventos?periodo=anteriores" : "/eventos"} className="btn-secondary">Limpar</Link>
          </div>
        </form>
      </FilterPanel>

      {events.length === 0 ? (
        <Empty>{allEvents.length ? "Nenhum evento com estes filtros." : past ? "Nenhum encontro anterior." : "Nenhum evento marcado no momento."}</Empty>
      ) : (
        <div className="space-y-8">
          {[...grouped.entries()].map(([day, dayEvents]) => (
            <DayGroup key={day} label={`${day} · ${dayEvents.length} ${dayEvents.length === 1 ? "evento" : "eventos"}`}>
              {dayEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </DayGroup>
          ))}
        </div>
      )}
    </div>
  );
}
