import { SubmitButton } from "@/components/submit-button";
import { ViewTransition } from "react";
import Link from "next/link";
import { TASK_STATUS, brDay, myOpenTasks } from "@/lib/project-tasks";
import { personalImpact } from "@/lib/impact";
import { dashboardSuggestions, type Suggestions } from "@/lib/suggestions";
import { explain } from "@/lib/matching";
import { mentorSummary } from "@/lib/reviews";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { presencePending } from "@/components/presence-actions";
import { AnimatedNumber } from "@/components/animated-number";
import { GlowCard } from "@/components/glow-card";
import { MeetingItem } from "@/components/meeting-item";
import { canConfirmMeeting, listMeetings, type Meeting } from "@/lib/meetings";
import { eventTimeMs } from "@/lib/event-time";
import {
  respondMentorship,
  removeMentorship,
  completeMentorship,
} from "@/lib/actions";
import {
  Avatar,
  Badge,
  Card,
  Flash,
  SkillChips,
} from "@/components/ui";

export const dynamic = "force-dynamic";

type SP = { msg?: string; error?: string };

type LinkRow = {
  mentorship_id: number;
  can_review?: number;
  id: number;
  name: string;
  headline: string;
  role: string;
  skills: string;
};

type EventRow = {
  id: number; title: string; modality: string; starts_at: string; ends_at: string;
  location: string; online_url: string; capacity: number | null; require_approval: number;
  approved: number; requested: number; checkins: number; status: string; approval_status: string;
};
type RegistrationRow = {
  id: number; event_id: number; title: string; modality: string; starts_at: string; ends_at: string;
  status: string; checked_in_at: string | null; checked_out_at: string | null; safe_home_at: string | null;
  participant_id: number; participant_name: string; certificate_code: string | null; event_status: string;
  certificate_id: number | null; certificate_revoked_at: string | null; certificate_revoke_reason: string | null;
};
function NextMeeting({ meetings }: { meetings: Meeting[] }) {
  const next = meetings.filter((m) => m.status === "scheduled").sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at))[0];
  if (!next) return null;
  const d = new Date(eventTimeMs(next.scheduled_at));
  const dateStr = d.toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "short", timeZone: "America/Sao_Paulo" });
  const timeStr = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
  return (
    <Link href="/encontros" className="group block">
      <Card className="flex items-center gap-4 transition-colors group-hover:border-accent/50">
        <Avatar name={next.other_name} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">Encontro com {next.other_name}</p>
          <p className="text-xs text-muted capitalize">{dateStr} · {timeStr} · {next.duration_minutes}min</p>
        </div>
        <span className="shrink-0 text-sm font-medium text-accent">Ver →</span>
      </Card>
    </Link>
  );
}

function PendingRequests({ rows }: { rows: LinkRow[] }) {
  if (rows.length === 0) return null;
  return (
    <Card className="border-accent/50">
      <h2 className="font-semibold">Solicitacoes de mentoria</h2>
      <ul className="mt-3 space-y-3">
        {rows.map((r) => (
          <li key={r.mentorship_id} className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Link href={`/pessoas/${r.id}`} className="font-medium text-accent hover:underline">
                {r.name}
              </Link>
              <p className="text-sm text-muted">{r.headline}</p>
              <SkillChips skills={r.skills} />
            </div>
            <form action={respondMentorship} className="flex gap-2">
              <input type="hidden" name="id" value={r.mentorship_id} />
              <SubmitButton name="decision" value="accept" className="btn-primary">
                Aceitar
              </SubmitButton>
              <SubmitButton name="decision" value="decline" className="btn-secondary">
                Recusar
              </SubmitButton>
            </form>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function ImpactGrid({ impact, avg, count }: { impact: { key: string; label: string; value: number; note?: string }[]; avg: number | null; count: number }) {
  const shown = impact.filter((i) => i.value > 0).slice(0, 4);
  if (shown.length === 0 && avg === null) return null;
  return (
    <GlowCard>
      <h2 className="font-semibold">Seu impacto</h2>
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {shown.map((i) => (
          <div key={i.key}>
            <AnimatedNumber value={i.value} className="block text-2xl font-bold tabular-nums" />
            <p className="mt-0.5 text-xs text-muted">{i.label}</p>
            {i.note && <p className="mt-0.5 text-xs text-muted/60">{i.note}</p>}
          </div>
        ))}
        {avg !== null && (
          <div>
            <p className="text-2xl font-bold tabular-nums"><AnimatedNumber value={Math.round(avg * 10) / 10} /></p>
            <p className="mt-0.5 text-xs text-muted">Avaliacao media</p>
            <p className="mt-0.5 text-xs text-muted/60">{count} avaliacoes</p>
          </div>
        )}
      </div>
    </GlowCard>
  );
}

function SuggestionsCard({ data, role }: { data: Suggestions; role: string }) {
  const mentee = role === "mentee";
  const title = mentee ? "Mentores para voce" : "Sugestoes";
  const fill = role === "company"
    ? <>Publique um projeto para receber sugestoes. <Link href="/meus-projetos" className="text-accent hover:underline">Meus projetos</Link></>
    : <>Complete seu perfil para receber sugestoes. <Link href="/perfil" className="text-accent hover:underline">Completar perfil</Link></>;
  if (data.needsProfile) return <Card><p className="text-sm text-muted">{fill}</p></Card>;
  if (data.items.length === 0) return null;
  const headline = mentee ? "Para crescer na sua area:" : "Compativel com voce:";
  return (
    <GlowCard>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">{title}</h2>
          <p className="mt-0.5 text-xs text-muted">{headline}</p>
        </div>
        <Link href={data.searchHref} className="shrink-0 text-xs text-accent hover:underline">Ver todos →</Link>
      </div>
      <ul aria-label={title} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.items.slice(0, 6).map((s) => (
          <li key={s.id} className="flex items-start gap-3 rounded-xl border border-line p-3">
            <Avatar name={s.name} />
            <div className="min-w-0 flex-1">
              <Link href={`/pessoas/${s.id}`} className="font-medium text-fg hover:text-accent">{s.name}</Link>
              {s.headline && <p className="text-xs text-muted truncate">{s.headline}</p>}
              <p className="mt-1 text-xs text-muted">{explain(s.name, s.match)}</p>
            </div>
            <span className="shrink-0 text-sm font-bold tabular-nums">{s.match.percent}%</span>
          </li>
        ))}
      </ul>
    </GlowCard>
  );
}

function QuickLinks({ role }: { role: string }) {
  const links = role === "mentor" || role === "company"
    ? [
        { href: "/eventos/novo", label: "Criar evento" },
        { href: "/meus-eventos", label: "Meus eventos" },
        { href: "/minha-evolucao", label: "Minha evolucao" },
      ]
    : [
        { href: "/mentores", label: "Buscar mentores" },
        { href: "/minha-evolucao", label: "Minha evolucao" },
        { href: "/meus-projetos", label: "Meus projetos" },
        { href: "/aprendizado", label: "Aprendizado" },
      ];
  return (
    <div className="flex flex-wrap gap-3">
      {links.map((l) => (
        <Link key={l.href} href={l.href} className="btn-secondary">{l.label}</Link>
      ))}
    </div>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.must_change_password) redirect("/primeiro-acesso");
  const sp = await searchParams;
  const db = getDb();

  const links = await db
    .prepare(
      `SELECT m.id AS mentorship_id, m.status, m.mentor_id, m.mentee_id, m.requested_by,
              u.id, u.name, u.headline, u.role, u.skills,
              EXISTS(SELECT 1 FROM mentorship_meetings mm WHERE mm.mentorship_id = m.id AND mm.status = 'completed') AS can_review
       FROM mentorships m
       JOIN users u ON u.id = CASE WHEN m.mentor_id = ? THEN m.mentee_id ELSE m.mentor_id END
       WHERE (m.mentor_id = ? OR m.mentee_id = ?)`
    )
    .all(user.id, user.id, user.id) as unknown as (LinkRow & { status: string; requested_by: string })[];

  const isMentorSide = user.role === "mentor" || user.role === "company";
  const myEvents = isMentorSide || user.role === "mentee"
    ? (await db.prepare(
        `SELECT e.*,
          (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id AND r.status = 'approved') AS approved,
          (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id AND r.status = 'requested') AS requested,
          (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id AND r.status = 'approved' AND r.checked_in_at IS NOT NULL) AS checkins
         FROM events e WHERE e.owner_id = ? ORDER BY e.starts_at DESC`
      ).all(user.id) as unknown as EventRow[])
    : [];
  const myRegistrations = (await db.prepare(
    `SELECT r.*, e.title, e.modality, e.starts_at, e.ends_at, e.status AS event_status, u.id AS participant_id, u.name AS participant_name,
       (SELECT c.verification_code FROM certificates c WHERE c.user_id = r.user_id AND c.event_id = r.event_id) AS certificate_code,
       (SELECT c.id FROM certificates c WHERE c.user_id = r.user_id AND c.event_id = r.event_id) AS certificate_id,
       (SELECT c.revoked_at FROM certificates c WHERE c.user_id = r.user_id AND c.event_id = r.event_id) AS certificate_revoked_at,
       (SELECT c.revoke_reason FROM certificates c WHERE c.user_id = r.user_id AND c.event_id = r.event_id) AS certificate_revoke_reason
     FROM event_registrations r JOIN events e ON e.id = r.event_id JOIN users u ON u.id = r.user_id
     WHERE r.user_id = ? AND r.status IN ('requested','approved','waitlist') ORDER BY e.starts_at DESC`
  ).all(user.id)) as unknown as RegistrationRow[];
  const incoming = links.filter((l) => l.status === "pending" && isMentorSide && l.requested_by !== "mentor");
  const sentPending = links.filter((l) => l.status === "pending" && !isMentorSide && l.requested_by !== "mentor");
  const invites = links.filter((l) => l.status === "pending" && !isMentorSide && l.requested_by === "mentor");
  const network = links.filter((l) => l.status === "active");
  const meetings = await listMeetings(user.id);
  const toAnswer = meetings.filter((m) => canConfirmMeeting(m, user.id));
  const presence = myRegistrations.filter((r) => presencePending(r));
  const registrations = myRegistrations.filter((r) => !presence.includes(r));
  const myTasks = await myOpenTasks(user.id);
  const impact = await personalImpact(user.id, user.role);
  const reviewSummary = isMentorSide ? await mentorSummary(user.id) : null;
  const suggestions = await dashboardSuggestions(user);

  return (
    <ViewTransition enter="auto" default="none">
    <div className="space-y-6 py-8">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="ponte-page-title font-bold">Olá, {user.name.split(" ")[0]}.</h1>
        <Badge kind={user.role} />
      </div>
      <Flash params={sp} />

      <NextMeeting meetings={meetings.filter((m) => !toAnswer.includes(m))} />

      {(incoming.length > 0 || invites.length > 0 || toAnswer.length > 0 || presence.length > 0 || myTasks.length > 0) && (
        <section aria-labelledby="atencao" className="space-y-4">
          <h2 id="atencao" className="text-lg font-semibold">Precisa da sua atenção</h2>
          {presence.length > 0 && (
            <Card className="border-accent/50">
              <h3 className="font-semibold">Confirme sua presença</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {presence.map((r) => (
                  <li key={r.id} className="rounded-lg bg-raised px-3 py-2">
                    <p className="font-medium">{r.title}</p>
                    <p className="text-xs text-muted">{new Date(eventTimeMs(r.starts_at)).toLocaleString("pt-BR", { dateStyle: "medium", timeStyle: "short" })}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <PendingRequests rows={incoming} />
          {invites.length > 0 && (
            <Card className="border-accent/50">
              <h3 className="font-semibold">Convites de mentoria</h3>
              <p className="mt-1 text-sm text-muted">{invites.map((i) => i.name).join(", ")} {invites.length === 1 ? "convidou" : "convidaram"} voce para uma mentoria.</p>
              <Link href="/minha-rede?aba=mentores" className="btn-primary mt-3">Responder</Link>
            </Card>
          )}
          {toAnswer.length > 0 && (
            <Card>
              <h3 className="font-semibold">Encontros para responder</h3>
              <ul className="mt-3 space-y-2">{toAnswer.map((m) => <MeetingItem key={`${m.kind}-${m.id}`} m={m} userId={user.id} returnTo="/dashboard" />)}</ul>
            </Card>
          )}
          {myTasks.length > 0 && (
            <Card>
              <h3 className="font-semibold">Minhas tarefas</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {myTasks.map((t) => (
                  <li key={t.id} className="rounded-lg bg-raised px-3 py-2">
                    <Link href={`/projetos/${t.project_id}/tarefas#tarefa-${t.id}`} className="font-medium text-accent hover:underline [overflow-wrap:anywhere]">{t.title}</Link>
                    <p className="text-xs text-muted">{t.project_title} · {TASK_STATUS[t.status]}{t.due_on && ` · Prazo: ${brDay(t.due_on)}`}</p>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </section>
      )}

      <ImpactGrid
        impact={impact}
        avg={reviewSummary?.avg ?? null}
        count={reviewSummary?.count ?? 0}
      />

      {network.length > 0 && (
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold">{isMentorSide ? "Sua rede" : "Seus mentores"}</h2>
            <Link href={isMentorSide ? "/minha-rede?aba=mentorados" : "/minha-rede?aba=mentores"} className="shrink-0 text-xs text-accent hover:underline">Ver todos →</Link>
          </div>
          <ul className="mt-4 space-y-3">
            {network.slice(0, 5).map((r) => (
              <li key={r.mentorship_id} className="flex items-start gap-3">
                <Avatar name={r.name} />
                <div className="min-w-0 flex-1">
                  <Link href={`/pessoas/${r.id}`} className="font-medium text-accent hover:underline">
                    {r.name}
                  </Link>
                  <p className="text-sm text-muted">{r.headline}</p>
                </div>
                {Number(r.can_review) > 0 && (
                  <div className="flex gap-2">
                    <Link href={`/avaliar?mentoria=${r.mentorship_id}`} className="text-xs text-accent hover:underline">Avaliar</Link>
                    <form action={completeMentorship}>
                      <input type="hidden" name="id" value={r.mentorship_id} />
                      <input type="hidden" name="return" value="/dashboard" />
                      <SubmitButton className="text-xs text-muted hover:text-fg">Concluir</SubmitButton>
                    </form>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {registrations.length > 0 && !isMentorSide && (
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold">Suas inscrições</h2>
            <Link href="/eventos-participantes" className="shrink-0 text-xs text-accent hover:underline">Ver todas →</Link>
          </div>
          <ul className="mt-3 space-y-2">
            {registrations.slice(0, 3).map((r) => (
              <li key={r.id} className="rounded-lg bg-raised px-3 py-2">
                <Link href={`/eventos/${r.event_id}`} className="font-medium text-accent hover:underline">{r.title}</Link>
                <p className="text-xs text-muted">{new Date(eventTimeMs(r.starts_at)).toLocaleString("pt-BR", { dateStyle: "medium", timeStyle: "short" })} · <Badge kind={r.status} label={r.status === "approved" ? "Confirmado" : r.status === "requested" ? "Aguardando" : "Lista de espera"} /></p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {myEvents.length > 0 && isMentorSide && (
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold">Meus eventos</h2>
            <Link href="/meus-eventos" className="shrink-0 text-xs text-accent hover:underline">Ver todos →</Link>
          </div>
          <ul className="mt-3 space-y-2">
            {myEvents.slice(0, 3).map((e) => (
              <li key={e.id} className="rounded-lg bg-raised px-3 py-2">
                <Link href={`/eventos/${e.id}`} className="font-medium text-accent hover:underline">{e.title}</Link>
                <p className="text-xs text-muted">{new Date(eventTimeMs(e.starts_at)).toLocaleString("pt-BR", { dateStyle: "medium", timeStyle: "short" })} · {e.approved} confirmado(s){e.capacity ? ` / ${e.capacity}` : ""}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {sentPending.length > 0 && (
        <Card>
          <h2 className="font-semibold">Solicitacoes enviadas</h2>
          <ul className="mt-3 space-y-2">
            {sentPending.map((r) => (
              <li key={r.mentorship_id} className="flex items-center justify-between text-sm">
                <span>{r.name} <Badge kind="pending" label="aguardando" /></span>
                <form action={removeMentorship}>
                  <input type="hidden" name="id" value={r.mentorship_id} />
                  <SubmitButton className="text-xs text-muted/60 hover:text-red-400">cancelar</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <SuggestionsCard data={suggestions} role={user.role} />

      <QuickLinks role={user.role} />
    </div>
    </ViewTransition>
  );
}
