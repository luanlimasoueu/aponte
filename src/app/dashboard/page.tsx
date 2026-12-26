import { SubmitButton } from "@/components/submit-button";
import Link from "next/link";
import { EventPricingFields } from "@/components/event-pricing-fields";
import { TASK_STATUS, brDay, myOpenTasks } from "@/lib/project-tasks";
import { personalImpact } from "@/lib/impact";
import { dashboardSuggestions, type Suggestions } from "@/lib/suggestions";
import { explain } from "@/lib/matching";
import { eventReviewOpen, mentorSummary } from "@/lib/reviews";
import { PASSWORD_HINT } from "@/lib/password-policy";
import { EVENT_CATEGORIES, MENTEE_EVENT_CATEGORIES } from "@/lib/catalog";
import { CERTIFICATE_THEMES, DEFAULT_CERTIFICATE_THEME } from "@/lib/certificate-themes";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { PresenceActions, presencePending } from "@/components/presence-actions";
import { MeetingItem } from "@/components/meeting-item";
import { canConfirmMeeting, listMeetings, type Meeting } from "@/lib/meetings";
import { CancelRegistration, canCancelRegistration } from "@/components/cancel-registration";
import { checkOutOpen, eventEnded } from "@/lib/event-time";
import { canIssueCertificate } from "@/lib/retention";
import { CertificateRevoke } from "@/components/certificate-revoke";
import { revokedDate } from "@/lib/certificate-revoke";
import { TrajectoryCard } from "@/components/trajectory-card";
import {
  respondMentorship,
  removeMentorship,
  completeMentorship,
  addContribution,
  deleteContribution,
  addOpportunity,
  deleteOpportunity,
  checkInEvent,
  checkOutEvent,
  createMentee,
  createEvent,
  issueCertificate,
  revokeCertificate,
  unrevokeCertificate,
  selfIssueCertificate,
  removeAvailability,
  reviewEventRegistration,
  scheduleMentorshipMeeting,
  updateAvailability,
} from "@/lib/actions";
import {
  Avatar,
  Badge,
  Card,
  Empty,
  Flash,
  FoldCard,
  SkillChips,
  TYPE_LABELS,
  inputCls,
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

type ContributionRow = {
  id: number;
  title: string;
  url: string;
  type: string;
  description: string;
  endorsements: number;
  endorsers: string | null;
};

type OppRow = {
  id: number;
  type: string;
  title: string;
  description: string;
  created_at: string;
};

type AvailabilityRow = { id: number; weekday: number; start_time: string; end_time: string };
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
type MeetingLink = LinkRow & { mentorship_id: number };

// safe_home_at vem de datetime('now') em UTC ("AAAA-MM-DD HH:MM:SS").
function safeHomeTime(at: string): string {
  const d = new Date(`${at.replace(" ", "T")}Z`);
  return Number.isNaN(d.getTime()) ? "" : `em ${d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })}`;
}

const WEEKDAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

function EventCreator({ mentee = false }: { mentee?: boolean }) {
  return (
    <FoldCard title="Criar evento">
      <p className="mt-1 text-xs text-muted">Online, presencial ou híbrido. Participantes devem aceitar o aviso de privacidade para se inscrever.</p>
      {mentee && <p className="mt-1 text-xs text-muted">O evento passa pela aprovacao da administracao antes de aparecer em Eventos. Depois de enviar, voce pode convidar pessoas cadastradas.</p>}
      <form action={createEvent} className="mt-3 space-y-3">
        <input name="title" required placeholder="Nome do evento" className={inputCls} />
        <textarea name="description" rows={2} placeholder="Descrição e orientações" className={inputCls} />
        <div className="grid gap-3 sm:grid-cols-2">
          <select name="modality" className={inputCls} defaultValue="online">
            <option value="online">Online</option>
            <option value="in_person">Presencial</option>
            <option value="hybrid">Hibrido</option>
          </select>
          <input name="capacity" type="number" min="1" placeholder="Vagas (opcional)" className={inputCls} />
          <input name="starts_at" type="datetime-local" required className={inputCls} />
          <input name="ends_at" type="datetime-local" required className={inputCls} />
        </div>
        <input name="online_url" type="text" inputMode="url" placeholder="Link do encontro online (ex.: meet.google.com/abc-defg-hij)" className={inputCls} />
        <input name="website_url" type="text" inputMode="url" maxLength={500} placeholder="Site oficial do evento (opcional, ex.: lu.ma/meu-evento)" aria-label="Site oficial do evento" className={inputCls} />
        <input name="location" placeholder="Endereço / local presencial" className={inputCls} />
        <div className="grid gap-3 sm:grid-cols-3">
          <select name="category" aria-label="Categoria" className={inputCls} defaultValue="" required={mentee}>
            <option value="">Categoria</option>
            {(mentee ? MENTEE_EVENT_CATEGORIES : EVENT_CATEGORIES).map((c) => <option key={c}>{c}</option>)}
          </select>
          <input name="city" placeholder="Cidade" aria-label="Cidade" className={inputCls} />
          <input name="state" placeholder="UF" aria-label="Estado (UF)" maxLength={2} className={inputCls} />
        </div>
        <select name="certificate_theme" aria-label="Modelo do certificado" className={inputCls} defaultValue={DEFAULT_CERTIFICATE_THEME}>
          {CERTIFICATE_THEMES.map((t) => <option key={t.id} value={t.id}>Certificado: {t.label}</option>)}
        </select>
        <EventPricingFields />
        <label className="flex items-center gap-2 text-xs text-muted"><input name="require_approval" type="checkbox" /> Aprovar inscricoes manualmente</label>
        <SubmitButton className="btn-secondary">{mentee ? "Enviar para aprovação" : "Publicar evento"}</SubmitButton>
      </form>
    </FoldCard>
  );
}

function MenteeCreator() {
  return <FoldCard title="Adicionar mentorado"><p className="mt-1 text-xs text-muted">O acesso sera criado com uma senha temporaria. Envie-a por um canal seguro; no primeiro login, a pessoa devera trocá-la.</p><form action={createMentee} className="mt-3 space-y-3"><input name="name" required minLength={2} placeholder="Nome completo" className={inputCls}/><input name="email" type="email" required placeholder="email@exemplo.com" className={inputCls}/><input name="temporary_password" type="password" minLength={8} required placeholder="Senha temporária" title={PASSWORD_HINT} className={inputCls}/><SubmitButton className="btn-secondary">Criar e vincular mentorado</SubmitButton></form></FoldCard>;
}

function AvailabilityEditor({ rows }: { rows: AvailabilityRow[] }) {
  return (
    <FoldCard title={`Minha disponibilidade${rows.length ? ` (${rows.length})` : ""}`}>
      <p className="mt-1 text-xs text-muted">Seu(s) mentor(es) veem apenas estes horarios para facilitar o agendamento.</p>
      <form action={updateAvailability} className="mt-3 grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr_auto]">
        <select name="weekday" className={inputCls}>{WEEKDAYS.map((day, i) => <option key={day} value={i}>{day}</option>)}</select>
        <input name="start_time" type="time" required className={inputCls} />
        <input name="end_time" type="time" required className={inputCls} />
        <SubmitButton className="btn-secondary">Adicionar</SubmitButton>
      </form>
      {rows.length > 0 && <ul className="mt-3 space-y-2">{rows.map((a) => (
        <li key={a.id} className="flex items-center justify-between rounded-lg bg-raised px-3 py-2 text-sm"><span>{WEEKDAYS[a.weekday]} · {a.start_time}–{a.end_time}</span><form action={removeAvailability}><input type="hidden" name="id" value={a.id} /><SubmitButton className="text-xs text-muted hover:text-red-300">remover</SubmitButton></form></li>
      ))}</ul>}
    </FoldCard>
  );
}

function MyCertificate({ r }: { r: RegistrationRow }) {
  if (r.certificate_code && r.certificate_revoked_at) return <p className="mt-2 text-xs"><Badge kind="revoked" label="Certificado revogado" /> <span className="text-red-300">em {revokedDate(r.certificate_revoked_at)}{r.certificate_revoke_reason ? `. Motivo: ${r.certificate_revoke_reason}` : ""}</span> <Link href={`/certificados/${r.certificate_code}`} className="text-accent hover:underline">Ver</Link></p>;
  if (r.certificate_code) return <p className="mt-2 flex gap-3 text-xs"><Link href={`/certificados/${r.certificate_code}`} className="text-accent hover:underline">Ver meu certificado →</Link><a href={`/certificados/${r.certificate_code}/pdf`} download className="text-accent hover:underline">Baixar PDF</a></p>;
  if (!r.checked_in_at || !canIssueCertificate(r.ends_at) || r.event_status === "cancelled") return null;
  return <form action={selfIssueCertificate} className="mt-2"><input type="hidden" name="registration_id" value={r.id} /><SubmitButton className="text-xs text-accent hover:underline">Emitir meu certificado</SubmitButton></form>;
}

/** Primeiro o que ainda vai acontecer, do mais proximo ao mais distante; depois os encerrados, do mais recente ao mais antigo. */
function byDate(a: { starts_at: string; ends_at: string }, b: { starts_at: string; ends_at: string }): number {
  const ended = eventEnded(a.ends_at);
  if (ended !== eventEnded(b.ends_at)) return ended ? 1 : -1;
  return a.starts_at.localeCompare(b.starts_at) * (ended ? -1 : 1);
}

function MyEvents({ events, registrations, owner, title, empty }: { events: EventRow[]; registrations: RegistrationRow[]; owner: boolean; title?: string; empty?: string }) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">{title ?? (owner ? "Meus eventos" : "Minhas inscrições")}</h2><Link href="/eventos" className="text-xs text-accent hover:underline">Ver agenda →</Link></div>
      {(owner ? events : registrations).length === 0 ? <div className="mt-2"><Empty>{empty ?? (owner ? "Você ainda não publicou eventos." : "Você ainda não se inscreveu em eventos.")}</Empty></div> : (
        <ul className="mt-3 space-y-3">{owner ? [...events].sort(byDate).map((event) => {
          const participants = registrations.filter((r) => r.event_id === event.id);
          return <li key={event.id} className="rounded-xl border border-line p-3">
            <p className="font-medium"><Badge kind={event.modality} label={event.modality === "in_person" ? "Presencial" : event.modality === "hybrid" ? "Híbrido" : "Online"} /> <Link href={`/eventos/${event.id}`} className="hover:text-accent">{event.title}</Link>{event.status === "cancelled" && <> <Badge kind="cancelled" label="Cancelado" /></>}{event.approval_status === "pending" && <> <Badge kind="pending" label="Aguardando aprovação" /></>}{event.approval_status === "rejected" && <> <Badge kind="cancelled" label="Recusado" /></>}</p>
            <p className="mt-1 text-xs text-muted">{new Date(event.starts_at).toLocaleString("pt-BR", { dateStyle: "medium", timeStyle: "short" })} · {event.approved} confirmado(s){event.capacity ? ` / ${event.capacity}` : ""} · {event.requested} aguardando</p>
            <p className="mt-1 text-xs text-cyan-300">{event.checkins} de {event.approved} confirmado(s) fizeram check-in</p>
            {participants.length > 0 && <ul className="mt-3 space-y-2 border-t border-line pt-2">{participants.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-xs"><span>{r.participant_name} · <Badge kind={r.status} label={r.status === "requested" ? "aguardando" : r.status === "approved" ? "confirmado" : "lista de espera"} />{r.safe_home_at && <span className="ml-1 text-emerald-300">· ✓ chegou bem {safeHomeTime(r.safe_home_at)}</span>}</span>{event.status !== "cancelled" && <div className="flex gap-2">
              {r.status === "requested" && <form action={reviewEventRegistration}><input type="hidden" name="registration_id" value={r.id} /><SubmitButton name="decision" value="approve" className="text-emerald-300 hover:underline">aprovar</SubmitButton><SubmitButton name="decision" value="decline" className="ml-2 text-red-300 hover:underline">recusar</SubmitButton></form>}
              {r.status === "approved" && !r.checked_in_at && <form action={checkInEvent}><input type="hidden" name="registration_id" value={r.id} /><SubmitButton className="text-cyan hover:underline">check-in</SubmitButton></form>}
              {r.status === "approved" && r.checked_in_at && !r.checked_out_at && checkOutOpen(r.ends_at) && <form action={checkOutEvent}><input type="hidden" name="registration_id" value={r.id} /><SubmitButton className="text-cyan hover:underline">check-out</SubmitButton></form>}
              {r.certificate_id && r.certificate_code ? <CertificateRevoke id={r.certificate_id} code={r.certificate_code} revokedAt={r.certificate_revoked_at} reason={r.certificate_revoke_reason} returnTo="/dashboard" revoke={revokeCertificate} unrevoke={unrevokeCertificate} /> : r.checked_in_at && canIssueCertificate(r.ends_at) && <form action={issueCertificate}><input type="hidden" name="event_id" value={event.id} /><input type="hidden" name="recipient_id" value={r.participant_id} /><SubmitButton className="text-accent hover:underline">emitir certificado</SubmitButton></form>}
            </div>}</li>)}</ul>}
          </li>;
        }) : [...registrations].sort(byDate).map((r) => <li key={r.id} className="rounded-xl border border-line p-3"><p className="font-medium">{r.title}</p><p className="mt-1 text-xs text-muted">{new Date(r.starts_at).toLocaleString("pt-BR", { dateStyle: "medium", timeStyle: "short" })} · <Badge kind={r.status} label={r.status === "requested" ? "aguardando" : r.status === "approved" ? "confirmado" : "lista de espera"} /></p>{r.event_status === "cancelled" && <p className="mt-2 text-xs text-red-300">Evento cancelado pela organizacao.</p>}<PresenceActions r={r} returnTo="/dashboard" /><MyCertificate r={r} />{r.status === "approved" && r.checked_in_at && r.event_status !== "cancelled" && eventReviewOpen(r.ends_at) && <Link href={`/avaliar?evento=${r.event_id}`} className="mt-2 inline-block text-xs text-accent hover:underline">Avaliar o evento</Link>}{canCancelRegistration(r) && <CancelRegistration eventId={r.event_id} returnTo="/dashboard" label="Cancelar inscrição" className="mt-3" />}</li>)}</ul>
      )}
    </Card>
  );
}

function UpcomingMeetings({ meetings, userId }: { meetings: Meeting[]; userId: number }) {
  const next = meetings.filter((m) => m.status === "scheduled").slice(0, 3);
  return <Card><div className="flex items-center justify-between gap-3"><h2 className="font-semibold">Proximos encontros</h2><Link href="/encontros" className="text-xs text-accent hover:underline">Ver todos os encontros →</Link></div>{next.length === 0 ? <div className="mt-2"><Empty>Nenhum encontro agendado.</Empty></div> : <ul className="mt-3 space-y-2">{next.map((m) => <MeetingItem key={`${m.kind}-${m.id}`} m={m} userId={userId} returnTo="/dashboard" />)}</ul>}</Card>;
}

function MeetingPlanner({ links }: { links: MeetingLink[] }) {
  if (!links.length) return null;
  return <FoldCard title="Agendar encontro de mentoria"><form action={scheduleMentorshipMeeting} className="mt-3 grid gap-2 sm:grid-cols-[1.3fr_1.5fr_0.7fr_auto]"><select name="mentorship_id" className={inputCls}>{links.map((l) => <option key={l.mentorship_id} value={l.mentorship_id}>{l.name}</option>)}</select><input name="scheduled_at" type="datetime-local" required className={inputCls}/><input name="duration_minutes" type="number" min="15" max="480" defaultValue="60" className={inputCls}/><SubmitButton className="btn-secondary">Agendar</SubmitButton></form></FoldCard>;
}

function OpportunityEditor({ myOpps }: { myOpps: OppRow[] }) {
  return (
    <FoldCard title={`Publicar oportunidade${myOpps.length ? ` (${myOpps.length})` : ""}`}>
      <p className="mt-1 text-xs text-muted">
        Projetos open source, eventos ou vagas — visiveis para toda a comunidade.
      </p>
      <form action={addOpportunity} className="mt-3 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="title" required placeholder="Título" className={inputCls} />
          <select name="type" required className={inputCls}>
            <option value="open_source">Open source</option>
            <option value="evento">Evento</option>
            <option value="vaga">Vaga</option>
          </select>
        </div>
        <textarea name="description" rows={2} placeholder="Descrição" className={inputCls} />
        <input name="skills" placeholder="Skills desejadas (vírgula)" className={inputCls} />
        <SubmitButton className="btn-secondary">Publicar</SubmitButton>
      </form>
      {myOpps.length > 0 && (
        <ul className="mt-4 space-y-2">
          {myOpps.map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-3 rounded-lg bg-raised px-3 py-2 text-sm">
              <span>
                <Badge kind={o.type} label={TYPE_LABELS[o.type]} /> {o.title}
              </span>
              <form action={deleteOpportunity}>
                <input type="hidden" name="id" value={o.id} />
                <SubmitButton className="text-xs text-red-400 hover:underline">remover</SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      )}
    </FoldCard>
  );
}

function PendingRequests({ rows }: { rows: LinkRow[] }) {
  if (rows.length === 0) return null;
  return (
    <Card className="border-accent/50">
      <h3 className="font-semibold">Solicitacoes de mentoria</h3>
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

function NetworkList({ rows, title, empty }: { rows: LinkRow[]; title: string; empty: string }) {
  return (
    <Card>
      <h2 className="font-semibold">{title}</h2>
      {rows.length === 0 ? (
        <div className="mt-2">
          <Empty>{empty}</Empty>
        </div>
      ) : (
        <ul className="mt-3 space-y-3">
          {rows.map((r) => (
            <li key={r.mentorship_id} className="flex items-start gap-3">
              <Avatar name={r.name} />
              <div className="min-w-0 flex-1">
                <Link href={`/pessoas/${r.id}`} className="font-medium text-accent hover:underline">
                  {r.name}
                </Link>
                <p className="text-sm text-muted">{r.headline}</p>
                <div className="mt-1 flex flex-wrap items-start gap-x-4">
                  {Number(r.can_review) > 0 && <Link href={`/avaliar?mentoria=${r.mentorship_id}`} className="touch-target inline-flex items-center text-xs text-accent hover:underline">Avaliar mentoria</Link>}
                  {Number(r.can_review) > 0 && (
                    <form action={completeMentorship}>
                      <input type="hidden" name="id" value={r.mentorship_id} />
                      <input type="hidden" name="return" value="/dashboard" />
                      <SubmitButton className="text-xs text-accent hover:underline">Concluir mentoria</SubmitButton>
                    </form>
                  )}
                  <details className="open:w-full">
                    <summary className="cursor-pointer list-none text-xs text-muted hover:text-red-300">Desconectar</summary>
                    <form action={removeMentorship} data-no-keep className="mt-2 space-y-3 rounded-md border border-red-400/30 bg-red-400/5 p-3">
                      <input type="hidden" name="id" value={r.mentorship_id} />
                      <p className="text-sm text-muted">A mentoria com {r.name} sai da sua rede e os encontros marcados sao apagados. Nao da para desfazer.</p>
                      <SubmitButton className="rounded-md bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600">Sim, desconectar</SubmitButton>
                    </form>
                  </details>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function SuggestionsCard({ data, role }: { data: Suggestions; role: string }) {
  const mentee = role === "mentee";
  const title = mentee ? "Mentores sugeridos para você" : "Mentorados sugeridos para você";
  const fill = role === "company"
    ? <>Publique um projeto com ferramentas e areas para receber sugestoes. <Link href="/meus-projetos" className="text-accent hover:underline">Meus projetos</Link></>
    : <>Complete seu perfil para receber sugestoes. <Link href="/perfil" className="text-accent hover:underline">Completar perfil</Link></>;
  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">{title}</h2>
        {!data.needsProfile && <Link href={data.searchHref} className="text-xs text-accent hover:underline">Ver todos →</Link>}
      </div>
      {data.needsProfile ? (
        <p className="mt-2 text-sm text-muted">{fill}</p>
      ) : data.items.length === 0 ? (
        <div className="mt-2"><Empty>Nenhuma sugestao compativel no momento.</Empty></div>
      ) : (
        <ul className="mt-3 space-y-3" aria-label={title}>
          {data.items.map((s) => (
            <li key={s.id} className="flex items-start justify-between gap-3 text-sm">
              <Avatar name={s.name} />
              <div className="min-w-0 flex-1">
                <Link href={`/pessoas/${s.id}`} className="font-medium text-fg hover:text-accent">{s.name}</Link>
                {s.headline && <p className="text-xs text-muted">{s.headline}</p>}
                <p className="mt-1 text-xs text-muted">{explain(s.name, s.match)}</p>
              </div>
              <span className="shrink-0 text-lg font-bold tabular-nums">{s.match.percent}%<span className="sr-only"> de compatibilidade</span></span>
            </li>
          ))}
        </ul>
      )}
    </Card>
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

  const myOpps = await db
    .prepare("SELECT * FROM opportunities WHERE owner_id = ? ORDER BY created_at DESC")
    .all(user.id) as unknown as OppRow[];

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
  const eventRegistrations = isMentorSide || myEvents.length > 0
    ? (await db.prepare(
        `SELECT r.*, e.title, e.modality, e.starts_at, e.ends_at, e.status AS event_status, u.id AS participant_id, u.name AS participant_name,
       (SELECT c.verification_code FROM certificates c WHERE c.user_id = r.user_id AND c.event_id = r.event_id) AS certificate_code,
       (SELECT c.id FROM certificates c WHERE c.user_id = r.user_id AND c.event_id = r.event_id) AS certificate_id,
       (SELECT c.revoked_at FROM certificates c WHERE c.user_id = r.user_id AND c.event_id = r.event_id) AS certificate_revoked_at,
       (SELECT c.revoke_reason FROM certificates c WHERE c.user_id = r.user_id AND c.event_id = r.event_id) AS certificate_revoke_reason
         FROM event_registrations r JOIN events e ON e.id = r.event_id JOIN users u ON u.id = r.user_id
         WHERE e.owner_id = ? AND r.status IN ('requested','approved','waitlist') ORDER BY e.starts_at DESC, r.created_at DESC`
      ).all(user.id) as unknown as RegistrationRow[])
    : myRegistrations;
  const availability = user.role === "mentee"
    ? (await db.prepare("SELECT * FROM availability WHERE user_id = ? ORDER BY weekday, start_time").all(user.id) as unknown as AvailabilityRow[])
    : [];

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

  const myContribs =
    user.role === "mentee"
      ? (await db
          .prepare(
            `SELECT c.*,
               (SELECT COUNT(*) FROM endorsements e WHERE e.contribution_id = c.id) AS endorsements,
               (SELECT GROUP_CONCAT(u.name, ' & ') FROM endorsements e JOIN users u ON u.id = e.mentor_id WHERE e.contribution_id = c.id) AS endorsers
             FROM contributions c WHERE c.user_id = ? ORDER BY c.created_at DESC`
          )
          .all(user.id) as unknown as ContributionRow[])
      : [];

  return (
    <div className="space-y-8 py-8">
      <div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="ponte-page-title font-bold">Olá, {user.name.split(" ")[0]}.</h1>
          <Badge kind={user.role} />
        </div>
        <p className="mt-2 text-muted">Continue sua jornada na comunidade.</p>
        <p className="mt-2 flex flex-wrap gap-x-4 text-sm">
          <Link href="/perfil" className="touch-target inline-flex items-center text-accent hover:underline">Editar perfil e privacidade</Link>
          <Link href={`/pessoas/${user.id}`} className="touch-target inline-flex items-center text-accent hover:underline">Ver perfil publico</Link>
        </p>
      </div>
      <Flash params={sp} />

      {(incoming.length > 0 || invites.length > 0 || toAnswer.length > 0 || presence.length > 0 || myTasks.length > 0) && (
        <section aria-labelledby="atencao" className="space-y-4">
          <h2 id="atencao" className="text-lg font-semibold">Precisa da sua atenção</h2>
          {presence.length > 0 && <MyEvents events={[]} registrations={presence} owner={false} title="Confirme sua presença" />}
          <PendingRequests rows={incoming} />
          {invites.length > 0 && (
            <Card className="border-accent/50">
              <h3 className="font-semibold">Convites de mentoria</h3>
              <p className="mt-1 text-sm text-muted">{invites.map((i) => i.name).join(", ")} {invites.length === 1 ? "convidou" : "convidaram"} voce para uma mentoria.</p>
              <Link href="/minha-rede?aba=mentores" className={`btn-primary mt-3`}>Responder</Link>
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

      <TrajectoryCard
        milestones={[
          { label: "Você chegou à Ponte", detail: "Começo da travessia", done: true },
          { label: network.length > 0 ? "Mentoria iniciada" : "Primeira mentoria", detail: network.length > 0 ? `${network[0].name}` : "Encontre quem te acompanha", done: network.length > 0 },
          { label: myContribs.length > 0 || myEvents.length > 0 ? "Primeiro projeto ou evento" : "Primeiro projeto", detail: myContribs.length > 0 ? `${myContribs.length} contribuições` : myEvents.length > 0 ? "Organizando" : "Construa algo público", done: myContribs.length > 0 || myEvents.length > 0 },
          { label: "Marco no caminho", detail: impact.some((i) => i.value > 0) ? "Evidências no perfil" : "Sua trajetória vira evidência", done: impact.some((i) => i.value > 0) },
        ]}
        nextStep={network.length === 0 ? "Encontrar um mentor" : myContribs.length === 0 && myEvents.length === 0 ? "Criar seu primeiro projeto" : undefined}
        nextAction={network.length === 0 ? "Buscar mentores" : "Criar projeto"}
        nextHref={network.length === 0 ? "/mentores" : "/projetos/novo"}
      />
      {(user.role === "mentee" || user.role === "mentor" || user.role === "company") && (
        <p className="mt-3 text-right">
          <Link href="/minha-evolucao" className="text-xs text-accent hover:underline">Ver minha evolucao →</Link>
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <UpcomingMeetings meetings={meetings.filter((m) => !toAnswer.includes(m))} userId={user.id} />
        {(user.role === "mentee" || registrations.length > 0) && (
          <MyEvents events={[]} registrations={registrations} owner={false} empty={presence.length ? "Nenhuma outra inscrição." : undefined} />
        )}
        {(isMentorSide || myEvents.length > 0) && <MyEvents events={myEvents} registrations={eventRegistrations} owner />}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {isMentorSide ? (
          <NetworkList rows={network} title="Minha rede de mentorados" empty="Ninguém na sua rede ainda. Aceite solicitações de mentoria." />
        ) : (
          <NetworkList rows={network} title="Meus mentores" empty="Você ainda não tem mentores. Explore a comunidade e solicite mentoria." />
        )}
              {sentPending.length > 0 && (
                <Card>
                  <h2 className="font-semibold">Solicitacoes enviadas</h2>
                  <ul className="mt-3 space-y-2">
                    {sentPending.map((r) => (
                      <li key={r.mentorship_id} className="flex items-center justify-between text-sm">
                        <span>
                          {r.name} <Badge kind="pending" label="aguardando" />
                        </span>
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
        {user.role === "company" && (
          <Card className="border-amber-400/40 bg-amber-400/5">
            <h2 className="font-semibold">Encontrar talentos</h2>
            <p className="mt-1 text-sm text-muted">Busque mentorados por habilidade e veja contribuicoes reais recomendadas por mentores.</p>
            <Link href="/talentos" className={`btn-primary mt-3`}>Buscar talentos</Link>
          </Card>
        )}
        {user.role === "mentee" && (
          <Card className="border-accent/40 bg-accent/5">
            <h2 className="font-semibold">Encontrar mentores</h2>
            <p className="mt-1 text-sm text-muted">Você pode ter vários mentores, de áreas diferentes.</p>
            <Link href="/mentores" className={`btn-primary mt-3`}>Explorar mentores</Link>
          </Card>
        )}
      </div>

              {reviewSummary && (
                <Card>
                  <h2 className="font-semibold">Avaliacoes das suas mentorias</h2>
                  {reviewSummary.avg === null ? (
                    <p className="mt-1 text-sm text-muted">A média aparece quando houver pelo menos 3 avaliações de mentorados (agora: {reviewSummary.count}). Para proteger quem avalia, os comentários não aparecem.</p>
                  ) : (
                    <p className="mt-1 text-sm text-muted"><span className="text-lg font-semibold text-fg">{reviewSummary.avg.toLocaleString("pt-BR")} de 5</span> em {reviewSummary.count} avaliações · {reviewSummary.recommendPct}% recomendariam · {reviewSummary.agreedPct}% disseram que os encontros aconteceram como combinado. Os comentários não aparecem, para proteger quem avalia.</p>
                  )}
                </Card>
              )}

      <section aria-labelledby="criar" className="space-y-4">
        <h2 id="criar" className="text-lg font-semibold">Criar e organizar</h2>
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <MeetingPlanner links={network as MeetingLink[]} />
          <EventCreator mentee={user.role === "mentee"} />
          {user.role === "mentor" && <MenteeCreator />}
          {isMentorSide && <OpportunityEditor myOpps={myOpps} />}
          {user.role === "mentee" && <AvailabilityEditor rows={availability} />}
          {user.role === "mentee" && (
            <FoldCard title={`Minhas contribuicoes${myContribs.length ? ` (${myContribs.length})` : ""}`}>
              <p className="mt-1 text-xs text-muted">
                Projetos, PRs, palestras e eventos — visiveis no seu perfil publico para empresas.
              </p>
              <form action={addContribution} className="mt-3 space-y-3">
                <input name="title" required maxLength={150} placeholder="Título da contribuição" className={inputCls} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <input name="url" type="text" inputMode="url" maxLength={500} placeholder="Link (opcional, ex.: github.com/meu-projeto)" aria-label="Link da contribuição" className={inputCls} />
                  <select name="type" className={inputCls}>
                    <option value="projeto">Projeto</option>
                    <option value="open_source">Open source</option>
                    <option value="evento">Evento / palestra</option>
                  </select>
                </div>
                <textarea name="description" rows={2} maxLength={1000} placeholder="O que você fez?" className={inputCls} />
                <SubmitButton className="btn-secondary">Publicar contribuicao</SubmitButton>
              </form>
              {myContribs.length > 0 && (
                <ul className="mt-4 space-y-3">
                  {myContribs.map((c) => (
                    <li key={c.id} className="rounded-lg bg-raised px-3 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium">
                          <Badge kind={c.type} label={TYPE_LABELS[c.type] ?? c.type} /> {c.title}
                        </span>
                        <form action={deleteContribution}>
                          <input type="hidden" name="id" value={c.id} />
                          <SubmitButton className="text-xs text-muted/60 hover:text-red-400">remover</SubmitButton>
                        </form>
                      </div>
                      {c.endorsements > 0 && (
                        <p className="mt-1 text-xs text-emerald-400">
                          Recomendado por {c.endorsers}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </FoldCard>
          )}
        </div>
      </section>
    </div>
  );
}
