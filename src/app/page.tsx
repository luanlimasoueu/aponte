import Link from "next/link";
import { Avatar } from "@/components/ui";
import { EventCard } from "@/components/event-card";
import { getDb, type PlatformEvent } from "@/lib/db";
import { eventNow } from "@/lib/event-time";

export const dynamic = "force-dynamic";

const PATHS = [
  { href: "/sou-mentorado", title: "Quero aprender", description: "Encontre orientação e desenvolva sua experiência com projetos reais.", action: "Encontrar mentoria", color: "bg-violet/15 text-violet" },
  { href: "/sou-mentor", title: "Quero orientar", description: "Compartilhe conhecimento e acompanhe novos talentos.", action: "Ser mentor", color: "bg-emerald-400/15 text-emerald-300" },
  { href: "/sou-empresa", title: "Sou empresa", description: "Conecte oportunidades e projetos a pessoas com potencial.", action: "Abrir portas", color: "bg-amber-400/15 text-amber-200" },
];

export default async function Home() {
  const db = getDb();
  const [events, mentors, projects] = await Promise.all([
    db.prepare(`SELECT e.*, u.name AS owner_name FROM events e JOIN users u ON u.id = e.owner_id
      WHERE e.status = 'published' AND e.ends_at >= ? ORDER BY e.starts_at LIMIT 3`).all(eventNow()),
    db.prepare(`SELECT u.id, u.name, u.headline,
      (SELECT COUNT(*) FROM mentorships m WHERE m.mentor_id = u.id AND m.status = 'active') AS active,
      (SELECT COUNT(*) FROM mentorships m WHERE m.mentor_id = u.id AND m.status = 'completed') AS completed
      FROM users u WHERE u.role = 'mentor' AND u.account_status = 'active' AND u.public_profile_consent = 1
      ORDER BY completed DESC, active DESC, u.id LIMIT 6`).all(),
    db.prepare(`SELECT id, title, summary FROM projects WHERE visibility = 'public' AND status NOT IN ('rascunho','arquivado') ORDER BY id DESC LIMIT 3`).all(),
  ]);
  const upcoming = events as unknown as (PlatformEvent & { owner_name: string })[];
  const people = mentors as unknown as { id: number; name: string; headline: string; active: number; completed: number }[];
  const publicProjects = projects as unknown as { id: number; title: string; summary: string }[];
  return (
    <div>
      <section className="grid items-center gap-10 pb-10 pt-14 sm:pt-20 lg:grid-cols-[1.3fr_0.7fr]">
        <div>
          <p className="mb-5 text-sm font-medium text-accent">Mentoria · Projetos · Comunidade</p>
          <h1 className="max-w-3xl text-4xl font-bold leading-[1.05] tracking-[-0.045em] sm:text-6xl lg:text-[4rem]">Experiência se constrói <span className="text-accent">em comunidade.</span></h1>
          <p className="mt-5 max-w-[36rem] text-base leading-relaxed text-muted sm:text-lg">Conecte-se com mentores, participe de projetos reais e encontre oportunidades para desenvolver sua carreira.</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/signup" className="btn-primary">Fazer parte da comunidade</Link>
            <Link href="/eventos" className="btn-secondary">Explorar eventos</Link>
            <Link href="/sobre" className="self-center text-sm font-medium text-muted transition-colors hover:text-fg">Conheça a Ponte</Link>
          </div>
        </div>
        <div aria-hidden="true" className="relative hidden aspect-square max-h-80 overflow-hidden rounded-[2rem] border border-line bg-[radial-gradient(ellipse_at_center,#34446a,#191d37_65%,#141b27)] lg:block">
          <div className="absolute inset-[18%] rotate-[-35deg] rounded-full border border-accent/35" />
          <div className="absolute inset-[18%] rotate-[35deg] scale-x-125 rounded-full border border-accent/35" />
          <div className="absolute inset-[28%] rounded-full border border-accent/50" />
          <div className="absolute left-[24%] top-[29%] h-4 w-4 rounded-full bg-violet shadow-[0_0_24px_#c4b5fd]" />
          <div className="absolute bottom-[23%] right-[20%] h-3 w-3 rounded-full bg-emerald-200 shadow-[0_0_24px_#a7f3d0]" />
          <div className="absolute inset-0 flex items-center justify-center"><span className="rounded-full border border-accent/40 bg-accent/15 px-7 py-6 text-4xl font-black tracking-tight text-accent">P.</span></div>
        </div>
      </section>
      <section aria-label="Escolha seu caminho" className="grid gap-3 pb-10 sm:grid-cols-3">
        {PATHS.map((p) => <Link key={p.href} href={p.href} className="group ponte-card flex flex-col border border-line bg-surface p-5 transition-colors hover:border-accent/50">
          <h2 className="text-lg font-bold">{p.title}</h2>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{p.description}</p>
          <span className={`mt-4 self-start rounded-lg px-3 py-1.5 text-xs font-semibold ${p.color}`}>{p.action} →</span>
        </Link>)}
      </section>
      <section className="ponte-section border-t border-line" aria-labelledby="home-events">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div><h2 id="home-events" className="text-2xl font-bold tracking-tight sm:text-3xl">Próximos encontros</h2><p className="mt-1 text-sm text-muted">Aprenda junto com quem já fez o caminho.</p></div>
          <Link href="/eventos" className="shrink-0 text-sm font-medium text-accent hover:underline">Ver agenda →</Link>
        </div>
        {upcoming.length ? <div className="grid gap-3 md:grid-cols-2">{upcoming.map((e) => <EventCard key={e.id} event={e} />)}</div> : <div className="ponte-card border border-line bg-surface p-5"><p className="text-sm text-muted">Nenhum encontro marcado no momento.</p><Link className="mt-3 inline-flex text-sm text-accent hover:underline" href="/eventos">Consultar agenda →</Link></div>}
      </section>
      {people.length > 0 && <section className="ponte-section border-t border-line">
        <div className="mb-5 flex items-end justify-between gap-4"><div><h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Quem já faz parte da travessia</h2><p className="mt-1 text-sm text-muted">Conheça as pessoas que compartilham conhecimento na Ponte.</p></div><Link href="/mentores" className="shrink-0 text-sm font-medium text-accent hover:underline">Ver mentores →</Link></div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{people.map((m) => <li key={m.id}><Link href={`/pessoas/${m.id}`} className="group ponte-card flex h-full items-start gap-3 border border-line bg-surface p-4 hover:border-accent/50"><Avatar name={m.name} /><div className="min-w-0"><span className="block font-semibold group-hover:text-accent">{m.name}</span><span className="mt-1 block text-sm text-muted">{m.headline || "Mentor(a) na Ponte"}</span>{Number(m.completed) > 0 && <span className="mt-2 block text-xs font-medium text-emerald-300">Já concluiu mentoria</span>}</div></Link></li>)}</ul>
      </section>}
      {publicProjects.length > 0 && <section className="ponte-section border-t border-line">
        <div className="mb-5 flex items-end justify-between gap-4"><h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Aprenda construindo</h2><Link href="/projetos" className="shrink-0 text-sm font-medium text-accent hover:underline">Ver projetos →</Link></div>
        <div className="grid gap-3 sm:grid-cols-3">{publicProjects.map((p) => <Link key={p.id} href={`/projetos/${p.id}`} className="ponte-card border border-line bg-surface p-5 hover:border-accent/50"><h3 className="font-semibold">{p.title}</h3><p className="mt-2 line-clamp-3 text-sm text-muted">{p.summary}</p></Link>)}</div>
      </section>}
      <section className="ponte-section border-t border-line"><div className="ponte-card bg-accent/10 p-6 sm:p-8"><h2 className="text-2xl font-bold tracking-tight">Seu próximo passo começa aqui.</h2><p className="mt-2 text-sm text-muted">Uma mentoria, um projeto, um encontro.</p><Link href="/signup" className="btn-primary mt-5">Criar conta</Link></div></section>
    </div>
  );
}
