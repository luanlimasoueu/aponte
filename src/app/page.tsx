import Link from "next/link";
import { Eyebrow } from "@/components/ui";
import { EventCard } from "@/components/event-card";
import { TimelineStep } from "@/components/timeline-step";
import { getDb, type PlatformEvent } from "@/lib/db";
import { eventNow } from "@/lib/event-time";

export const dynamic = "force-dynamic";

const PATHS = [
  {
    href: "/sou-mentor",
    label: "Quero orientar",
    description: "Compartilhe o que você sabe: acompanhe mentorados, oriente projetos e dê feedback.",
  },
  {
    href: "/sou-mentorado",
    label: "Quero aprender",
    description: "Encontre mentores compatíveis, crie projetos e acompanhe suas metas.",
  },
  {
    href: "/sou-empresa",
    label: "Quero abrir portas",
    description: "Publique projetos e encontre mentorados com as ferramentas que você procura.",
  },
];

const TRAVESSIA = [
  {
    title: "Ponto de partida",
    description: "Alguém quer trabalhar na área, mas nunca teve a oportunidade.",
    accent: false,
  },
  {
    title: "Quem atravessa junto",
    description: "Um mentor ajuda a escolher o primeiro projeto e o próximo passo.",
    accent: false,
  },
  {
    title: "O que ela construiu",
    description: "Um projeto real, com recomendação do mentor, no próprio perfil.",
    accent: false,
  },
  {
    title: "Marco no caminho",
    description: "O projeto vira evidência: portas se abrem para quem constrói.",
    accent: true,
  },
];

const MIN_STAT = 10;

function NetworkVisual() {
  return (
    <svg
      viewBox="0 0 520 520"
      fill="none"
      className="h-auto w-full max-w-[400px]"
      role="img"
      aria-label="Visual abstrato de uma rede de conexões"
    >
      <defs>
        <radialGradient id="heroGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#9db5ff" stopOpacity="0.16" />
          <stop offset="55%" stopColor="#9db5ff" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#9db5ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="260" cy="260" r="250" fill="url(#heroGlow)" />
      <circle cx="260" cy="260" r="210" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
      <circle cx="260" cy="260" r="150" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="2 7" />
      <g className="origin-[260px_260px] animate-[spin_90s_linear_infinite]">
        <circle cx="260" cy="260" r="90" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
        <circle cx="345" cy="229" r="4" fill="#0f1923" stroke="#9db5ff" strokeWidth="1.4" />
        <circle cx="229" cy="345" r="4" fill="#0f1923" stroke="#9db5ff" strokeWidth="1.4" />
      </g>
      <g stroke="rgba(255,255,255,0.18)" strokeWidth="1">
        <line x1="260" y1="260" x2="345" y2="229" />
        <line x1="260" y1="260" x2="229" y2="345" />
        <line x1="345" y1="229" x2="390" y2="335" />
        <line x1="345" y1="229" x2="332" y2="63" />
        <line x1="229" y1="345" x2="62" y2="332" />
        <line x1="119" y1="209" x2="164" y2="145" />
        <line x1="119" y1="209" x2="260" y2="260" />
      </g>
      <circle cx="332" cy="63" r="5" fill="#0f1923" stroke="#9db5ff" strokeWidth="1.4" />
      <circle cx="62" cy="332" r="5" fill="#0f1923" stroke="#9db5ff" strokeWidth="1.4" />
      <circle cx="390" cy="335" r="4" fill="#9db5ff" fillOpacity="0.9" />
      <circle cx="119" cy="209" r="4" fill="#9db5ff" fillOpacity="0.9" />
      <circle cx="164" cy="145" r="3" fill="#9db5ff" fillOpacity="0.5" />
      <circle cx="447" cy="190" r="3" fill="#9db5ff" fillOpacity="0.4" />
      <circle cx="150" cy="430" r="3" fill="#9db5ff" fillOpacity="0.4" />
      <circle cx="260" cy="260" r="26" stroke="rgba(157,181,255,0.35)" strokeWidth="1" />
      <circle cx="260" cy="260" r="14" fill="#9db5ff" fillOpacity="0.15" />
      <circle cx="260" cy="260" r="8" fill="#9db5ff" />
    </svg>
  );
}

export default async function Home() {
  const db = getDb();
  const events = await db
    .prepare("SELECT * FROM events WHERE status = 'published' AND ends_at >= ? ORDER BY starts_at LIMIT 1")
    .all(eventNow()) as unknown as PlatformEvent[];
  const nextEvents = await db
    .prepare("SELECT * FROM events WHERE status = 'published' AND ends_at >= ? ORDER BY starts_at LIMIT 4")
    .all(eventNow()) as unknown as PlatformEvent[];
  const count = async (sql: string) => ((await db.prepare(sql).get()) as { n: number }).n;
  const stats = [
    { value: await count("SELECT COUNT(*) AS n FROM users WHERE role = 'mentor' AND account_status = 'active'"), label: "mentores ativos" },
    { value: await count("SELECT COUNT(*) AS n FROM users WHERE role = 'mentee' AND account_status = 'active'"), label: "mentorados" },
    { value: await count("SELECT COUNT(*) AS n FROM mentorships WHERE status = 'active'"), label: "mentorias em andamento" },
    { value: await count("SELECT COUNT(*) AS n FROM projects WHERE visibility IN ('public','invite') AND status NOT IN ('rascunho','arquivado')"), label: "projetos abertos" },
  ].filter((s) => Number(s.value) >= MIN_STAT);

  return (
    <div>
      {/* Hero */}
      <section className="grid items-center gap-10 py-12 sm:py-20 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <Eyebrow>Comunidade aberta de mentoria</Eyebrow>
          <h1 className="mt-5 text-[32px] font-bold leading-[1.15] tracking-tight sm:text-5xl">
            Experiência se constrói.{" "}
            <span className="text-accent">E não precisa ser sozinho.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-muted">
            Encontre quem já fez o caminho e construa algo que mostre do que você é capaz.
          </p>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Link href="/signup" className="btn-primary w-full sm:w-auto">
              Começar minha travessia
            </Link>
            <Link href="/sobre" className="text-sm font-medium text-accent hover:underline">
              Conheça a Ponte
            </Link>
          </div>
        </div>
        <div className="hidden justify-center lg:flex lg:justify-end">
          <NetworkVisual />
        </div>
      </section>

      {/* Como é uma travessia */}
      <section className="py-14">
        <h2 className="text-xl font-bold sm:text-2xl">Como é uma travessia</h2>
        <ol className="mt-6 space-y-8">
          {TRAVESSIA.map((step, i) => (
            <TimelineStep
              key={step.title}
              title={step.title}
              description={step.description}
              accent={step.accent}
              isLast={i === TRAVESSIA.length - 1}
            />
          ))}
        </ol>
      </section>

      {/* Próximo encontro */}
      {events.length > 0 && (
        <section className="py-14">
          <h2 className="text-xl font-bold sm:text-2xl">Próximo encontro</h2>
          <div className="mt-5">
            <EventCard event={events[0]} />
          </div>
        </section>
      )}

      {/* Caminhos */}
      <section aria-labelledby="caminhos" className="py-14">
        <h2 id="caminhos" className="text-xl font-bold sm:text-2xl">Escolha seu caminho</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {PATHS.map((p) => (
            <Link
              key={p.href}
              href={p.href}
              className="group flex flex-col rounded-xl border border-line bg-surface p-6 transition-colors hover:border-accent focus-visible:border-accent"
            >
              <span className="text-lg font-bold tracking-tight">{p.label}</span>
              <span className="mt-2 flex-1 text-sm leading-relaxed text-muted">{p.description}</span>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-accent">
                Começar <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Próximos eventos */}
      {nextEvents.length > 1 && (
        <section className="border-t border-line py-14">
          <div className="flex items-end justify-between">
            <h2 className="text-xl font-bold sm:text-2xl">Encontros</h2>
            <Link href="/eventos" className="text-sm text-accent">
              Ver todos →
            </Link>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {nextEvents.slice(1).map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </div>
        </section>
      )}

      {/* Stats */}
      {stats.length > 0 && (
        <section className="border-t border-line py-14">
          <dl className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="text-xs text-muted">{s.label}</dt>
                <dd className="mt-1 text-3xl font-bold tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* CTA final */}
      <section className="border-t border-line py-14">
        <div className="flex flex-col items-start gap-6 rounded-xl border border-line bg-surface px-8 py-10 sm:px-10 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="max-w-lg text-2xl font-bold tracking-tight">
              Pronto para começar sua travessia?
            </h2>
          </div>
          <div className="flex shrink-0 gap-3">
            <Link href="/signup" className="btn-primary">
              Criar conta
            </Link>
            <Link href="/mentores" className="btn-secondary">
              Explorar mentores
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
