import Link from "next/link";
import { EventCard } from "@/components/event-card";
import { getDb, type PlatformEvent } from "@/lib/db";
import { eventNow } from "@/lib/event-time";

export const dynamic = "force-dynamic";

export default async function Home() {
  const db = getDb();
  const events = await db.prepare(`SELECT e.*, u.name AS owner_name FROM events e JOIN users u ON u.id = e.owner_id
    WHERE e.status = 'published' AND e.ends_at >= ? ORDER BY e.starts_at LIMIT 3`).all(eventNow());
  const upcoming = events as unknown as (PlatformEvent & { owner_name: string })[];
  return (
    <div>
      <section className="pb-14 pt-16 sm:pt-24">
        <p className="mb-5 text-sm font-medium text-accent">Mentoria · Projetos · Comunidade</p>
        <h1 className="max-w-2xl text-4xl font-bold leading-[1.05] tracking-[-0.045em] sm:text-6xl lg:text-[4.5rem]">Experiência se constrói <span className="text-accent">em comunidade.</span></h1>
        <p className="mt-6 max-w-lg text-base leading-relaxed text-muted sm:text-lg">A Ponte conecta quem quer aprender com quem pode ensinar — por meio de mentoria, projetos e encontros.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link href="/signup" className="btn-primary">Criar conta</Link>
          <Link href="/sobre" className="text-sm font-medium text-muted transition-colors hover:text-fg">Conheça a Ponte</Link>
        </div>
      </section>
      {upcoming.length > 0 && <section className="ponte-section border-t border-line" aria-labelledby="home-events">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 id="home-events" className="text-xl font-bold tracking-tight sm:text-2xl">Próximos encontros</h2>
          <Link href="/eventos" className="shrink-0 text-sm font-medium text-accent hover:underline">Ver todos →</Link>
        </div>
        <div className="grid gap-3 md:grid-cols-2">{upcoming.map((e) => <EventCard key={e.id} event={e} />)}</div>
      </section>}
    </div>
  );
}
