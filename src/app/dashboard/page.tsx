import Link from "next/link";
import { EventPricingFields } from "@/components/event-pricing-fields";
import { TASK_STATUS, brDay, myOpenTasks } from "@/lib/project-tasks";
import { personalImpact } from "@/lib/impact";
import { ImpactGrid } from "@/components/impact";
import { getProfile } from "@/lib/db";
import { dashboardSuggestions, type Suggestions } from "@/lib/suggestions";
import { explain } from "@/lib/matching";
import { eventReviewOpen, mentorSummary } from "@/lib/reviews";
import { PASSWORD_HINT } from "@/lib/password-policy";
import { EVENT_CATEGORIES, MENTEE_EVENT_CATEGORIES } from "@/lib/catalog";
import { CERTIFICATE_THEMES, DEFAULT_CERTIFICATE_THEME } from "@/lib/certificate-themes";
import { redirect } from "next/navigation";
import { getDb, type User } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { PresenceActions } from "@/components/presence-actions";
import { MeetingItem } from "@/components/meeting-item";
import { listMeetings, type Meeting } from "@/lib/meetings";
import { CancelRegistration, canCancelRegistration } from "@/components/cancel-registration";
import { checkOutOpen } from "@/lib/event-time";
import { canIssueCertificate } from "@/lib/retention";
import { CertificateRevoke } from "@/components/certificate-revoke";
import { revokedDate } from "@/lib/certificate-revoke";
import {
  updateProfile,
  respondMentorship,
  removeMentorship,
  completeMentorship,
  setImpactVisibility,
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
  Badge,
  Card,
  Empty,
  Flash,
  SkillChips,
  TYPE_LABELS,
  inputCls,
  btnCls,
  btnSecondaryCls,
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

const WEEKDAYS = ["Domingo", "Segunda", "Terca", "Quarta", "Quinta", "Sexta", "Sabado"];

function EventCreator({ mentee = false }: { mentee?: boolean }) {
  return (
    <Card>
      <h2 className="font-semibold">Criar evento</h2>
      <p className="mt-1 text-xs text-muted">Online, presencial ou hibrido. Participantes devem aceitar o aviso de privacidade para se inscrever.</p>
      {mentee && <p className="mt-1 text-xs text-muted">O evento passa pela aprovacao da administracao antes de aparecer em Eventos. Depois de enviar, voce pode convidar pessoas cadastradas.</p>}
      <form action={createEvent} className="mt-3 space-y-3">
        <input name="title" required placeholder="Nome do evento" className={inputCls} />
        <textarea name="description" rows={2} placeholder="Descricao e orientacoes" className={inputCls} />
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
        <input name="location" placeholder="Endereco / local presencial" className={inputCls} />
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
        <button className={btnSecondaryCls}>{mentee ? "Enviar para aprovacao" : "Publicar evento"}</button>
      </form>
    </Card>
  );
}

function MenteeCreator() {
  return <Card><h2 className="font-semibold">Adicionar mentorado</h2><p className="mt-1 text-xs text-muted">O acesso sera criado com uma senha temporaria. Envie-a por um canal seguro; no primeiro login, a pessoa devera trocá-la.</p><form action={createMentee} className="mt-3 space-y-3"><input name="name" required minLength={2} placeholder="Nome completo" className={inputCls}/><input name="email" type="email" required placeholder="email@exemplo.com" className={inputCls}/><input name="temporary_password" type="password" minLength={8} required placeholder="Senha temporaria" title={PASSWORD_HINT} className={inputCls}/><button className={btnSecondaryCls}>Criar e vincular mentorado</button></form></Card>;
}

function AvailabilityEditor({ rows }: { rows: AvailabilityRow[] }) {
  return (
    <Card>
      <h2 className="font-semibold">Minha disponibilidade</h2>
      <p className="mt-1 text-xs text-muted">Seu(s) mentor(es) veem apenas estes horarios para facilitar o agendamento.</p>
      <form action={updateAvailability} className="mt-3 grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr_auto]">
        <select name="weekday" className={inputCls}>{WEEKDAYS.map((day, i) => <option key={day} value={i}>{day}</option>)}</select>
        <input name="start_time" type="time" required className={inputCls} />
        <input name="end_time" type="time" required className={inputCls} />
        <button className={btnSecondaryCls}>Adicionar</button>
      </form>
      {rows.length > 0 && <ul className="mt-3 space-y-2">{rows.map((a) => (
        <li key={a.id} className="flex items-center justify-between rounded-lg bg-raised px-3 py-2 text-sm"><span>{WEEKDAYS[a.weekday]} · {a.start_time}–{a.end_time}</span><form action={removeAvailability}><input type="hidden" name="id" value={a.id} /><button className="text-xs text-muted hover:text-red-300">remover</button></form></li>
      ))}</ul>}
    </Card>
  );
}

function MyCertificate({ r }: { r: RegistrationRow }) {
  if (r.certificate_code && r.certificate_revoked_at) return <p className="mt-2 text-xs"><Badge kind="revoked" label="Certificado revogado" /> <span className="text-red-300">em {revokedDate(r.certificate_revoked_at)}{r.certificate_revoke_reason ? `. Motivo: ${r.certificate_revoke_reason}` : ""}</span> <Link href={`/certificados/${r.certificate_code}`} className="text-accent hover:underline">Ver</Link></p>;
  if (r.certificate_code) return <p className="mt-2 flex gap-3 text-xs"><Link href={`/certificados/${r.certificate_code}`} className="text-accent hover:underline">Ver meu certificado →</Link><a href={`/certificados/${r.certificate_code}/pdf`} download className="text-accent hover:underline">Baixar PDF</a></p>;
  if (!r.checked_in_at || !canIssueCertificate(r.ends_at) || r.event_status === "cancelled") return null;
  return <form action={selfIssueCertificate} className="mt-2"><input type="hidden" name="registration_id" value={r.id} /><button className="text-xs text-accent hover:underline">Emitir meu certificado</button></form>;
}

function MyEvents({ events, registrations, owner }: { events: EventRow[]; registrations: RegistrationRow[]; owner: boolean }) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">{owner ? "Meus eventos" : "Minhas inscricoes"}</h2><Link href="/eventos" className="text-xs text-accent hover:underline">Ver agenda →</Link></div>
      {(owner ? events : registrations).length === 0 ? <div className="mt-2"><Empty>{owner ? "Voce ainda nao publicou eventos." : "Voce ainda nao se inscreveu em eventos."}</Empty></div> : (
        <ul className="mt-3 space-y-3">{owner ? events.map((event) => {
          const participants = registrations.filter((r) => r.event_id === event.id);
          return <li key={event.id} className="rounded-xl border border-line p-3">
            <p className="font-medium"><Badge kind={event.modality} label={event.modality === "in_person" ? "Presencial" : event.modality === "hybrid" ? "Hibrido" : "Online"} /> <Link href={`/eventos/${event.id}`} className="hover:text-accent">{event.title}</Link>{event.status === "cancelled" && <> <Badge kind="cancelled" label="Cancelado" /></>}{event.approval_status === "pending" && <> <Badge kind="pending" label="Aguardando aprovacao" /></>}{event.approval_status === "rejected" && <> <Badge kind="cancelled" label="Recusado" /></>}</p>
            <p className="mt-1 text-xs text-muted">{new Date(event.starts_at).toLocaleString("pt-BR")} · {event.approved} confirmado(s){event.capacity ? ` / ${event.capacity}` : ""} · {event.requested} aguardando</p>
            <p className="mt-1 text-xs text-cyan-300">{event.checkins} de {event.approved} confirmado(s) fizeram check-in</p>
            {participants.length > 0 && <ul className="mt-3 space-y-2 border-t border-line pt-2">{participants.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-xs"><span>{r.participant_name} · <Badge kind={r.status} label={r.status === "requested" ? "aguardando" : r.status === "approved" ? "confirmado" : "lista de espera"} />{r.safe_home_at && <span className="ml-1 text-emerald-300">· ✓ chegou bem {safeHomeTime(r.safe_home_at)}</span>}</span>{event.status !== "cancelled" && <div className="flex gap-2">
              {r.status === "requested" && <form action={reviewEventRegistration}><input type="hidden" name="registration_id" value={r.id} /><button name="decision" value="approve" className="text-emerald-300 hover:underline">aprovar</button><button name="decision" value="decline" className="ml-2 text-red-300 hover:underline">recusar</button></form>}
              {r.status === "approved" && !r.checked_in_at && <form action={checkInEvent}><input type="hidden" name="registration_id" value={r.id} /><button className="text-cyan hover:underline">check-in</button></form>}
              {r.status === "approved" && r.checked_in_at && !r.checked_out_at && checkOutOpen(r.ends_at) && <form action={checkOutEvent}><input type="hidden" name="registration_id" value={r.id} /><button className="text-cyan hover:underline">check-out</button></form>}
              {r.certificate_id && r.certificate_code ? <CertificateRevoke id={r.certificate_id} code={r.certificate_code} revokedAt={r.certificate_revoked_at} reason={r.certificate_revoke_reason} returnTo="/dashboard" revoke={revokeCertificate} unrevoke={unrevokeCertificate} /> : r.checked_in_at && canIssueCertificate(r.ends_at) && <form action={issueCertificate}><input type="hidden" name="event_id" value={event.id} /><input type="hidden" name="recipient_id" value={r.participant_id} /><button className="text-accent hover:underline">emitir certificado</button></form>}
            </div>}</li>)}</ul>}
          </li>;
        }) : registrations.map((r) => <li key={r.id} className="rounded-xl border border-line p-3"><p className="font-medium">{r.title}</p><p className="mt-1 text-xs text-muted">{new Date(r.starts_at).toLocaleString("pt-BR")} · <Badge kind={r.status} label={r.status === "requested" ? "aguardando" : r.status === "approved" ? "confirmado" : "lista de espera"} /></p>{r.event_status === "cancelled" && <p className="mt-2 text-xs text-red-300">Evento cancelado pela organizacao.</p>}<PresenceActions r={r} returnTo="/dashboard" /><MyCertificate r={r} />{r.status === "approved" && r.checked_in_at && r.event_status !== "cancelled" && eventReviewOpen(r.ends_at) && <Link href={`/avaliar?evento=${r.event_id}`} className="mt-2 inline-block text-xs text-accent hover:underline">Avaliar o evento</Link>}{canCancelRegistration(r) && <CancelRegistration eventId={r.event_id} returnTo="/dashboard" label="Cancelar inscricao" className="mt-3" />}</li>)}</ul>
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
  return <Card><h2 className="font-semibold">Agendar encontro de mentoria</h2><form action={scheduleMentorshipMeeting} className="mt-3 grid gap-2 sm:grid-cols-[1.3fr_1.5fr_0.7fr_auto]"><select name="mentorship_id" className={inputCls}>{links.map((l) => <option key={l.mentorship_id} value={l.mentorship_id}>{l.name}</option>)}</select><input name="scheduled_at" type="datetime-local" required className={inputCls}/><input name="duration_minutes" type="number" min="15" max="480" defaultValue="60" className={inputCls}/><button className={btnSecondaryCls}>Agendar</button></form></Card>;
}

function ProfileEditor({ user }: { user: User }) {
  return (
    <Card>
      <h2 className="font-semibold">Editar perfil</h2>
      <form action={updateProfile} className="mt-3 space-y-3">
        <div>
          <label className="mb-1 block text-sm font-medium">Titulo / resumo</label>
          <input name="headline" defaultValue={user.headline} className={inputCls} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Bio</label>
          <textarea name="bio" defaultValue={user.bio} rows={3} className={inputCls} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Especialidades (virgula)</label>
          <input name="skills" defaultValue={user.skills} className={inputCls} />
        </div>
        <label className="flex items-start gap-2 text-xs leading-relaxed text-muted">
          <input name="public_profile_consent" type="checkbox" defaultChecked={Boolean(user.public_profile_consent)} className="mt-0.5" />
          <span>Permito que meu nome, resumo, bio, habilidades, rede e contribuicoes aparecam no perfil publico. Posso revogar essa permissao a qualquer momento.</span>
        </label>
        <label className="flex items-start gap-2 text-xs leading-relaxed text-muted">
          <input name="image_consent" type="checkbox" defaultChecked={Boolean(user.image_consent)} className="mt-0.5" />
          <span>Autorizo o uso da minha imagem em registros e comunicacoes da Ponte. Esta autorizacao e opcional e posso revoga-la a qualquer momento.</span>
        </label>
        <button className={btnSecondaryCls}>Salvar perfil</button>
      </form>
    </Card>
  );
}

function OpportunityEditor({ myOpps }: { myOpps: OppRow[] }) {
  return (
    <Card>
      <h2 className="font-semibold">Publicar oportunidade</h2>
      <p className="mt-1 text-xs text-muted">
        Projetos open source, eventos ou vagas — visiveis para toda a comunidade.
      </p>
      <form action={addOpportunity} className="mt-3 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="title" required placeholder="Titulo" className={inputCls} />
          <select name="type" required className={inputCls}>
            <option value="open_source">Open source</option>
            <option value="evento">Evento</option>
            <option value="vaga">Vaga</option>
          </select>
        </div>
        <textarea name="description" rows={2} placeholder="Descricao" className={inputCls} />
        <input name="skills" placeholder="Skills desejadas (virgula)" className={inputCls} />
        <button className={btnSecondaryCls}>Publicar</button>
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
                <button className="text-xs text-red-400 hover:underline">remover</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </Card>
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
              <button name="decision" value="accept" className={btnCls}>
                Aceitar
              </button>
              <button name="decision" value="decline" className={btnSecondaryCls}>
                Recusar
              </button>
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
            <li key={r.mentorship_id} className="flex items-center justify-between gap-3">
              <div>
                <Link href={`/pessoas/${r.id}`} className="font-medium text-accent hover:underline">
                  {r.name}
                </Link>
                <p className="text-sm text-muted">{r.headline}</p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                {Number(r.can_review) > 0 && <Link href={`/avaliar?mentoria=${r.mentorship_id}`} className="text-xs text-accent hover:underline">avaliar mentoria</Link>}
                {Number(r.can_review) > 0 && (
                  <form action={completeMentorship}>
                    <input type="hidden" name="id" value={r.mentorship_id} />
                    <input type="hidden" name="return" value="/dashboard" />
                    <button className="text-xs text-accent hover:underline">concluir mentoria</button>
                  </form>
                )}
                <form action={removeMentorship}>
                  <input type="hidden" name="id" value={r.mentorship_id} />
                  <button className="text-xs text-muted/60 hover:text-red-400">desconectar</button>
                </form>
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
  const title = mentee ? "Mentores sugeridos para voce" : "Mentorados sugeridos para voce";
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
              <div>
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
  const network = links.filter((l) => l.status === "active");
  const meetings = await listMeetings(user.id);
  const myTasks = await myOpenTasks(user.id);
  const impact = await personalImpact(user.id, user.role);
  const showImpact = !!(await getProfile(user.id)).show_impact;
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
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold">{user.name}</h1>
        <Badge kind={user.role} />
      </div>
      <Flash params={sp} />
      {myTasks.length > 0 && (
        <Card>
          <h2 className="font-semibold">Minhas tarefas</h2>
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

      <Card>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">Meu impacto</h2>
          {(user.role === "mentee" || user.role === "mentor" || user.role === "company") && <Link href="/minha-evolucao" className="text-xs text-accent hover:underline">Ver minha evolucao →</Link>}
        </div>
        <p className="mt-1 text-xs text-muted">So voce ve estes numeros, a menos que escolha mostra-los no seu perfil publico.</p>
        <ImpactGrid items={impact} />
        <form action={setImpactVisibility} className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" name="show_impact" value="1" defaultChecked={showImpact} />Mostrar meu impacto no perfil publico</label>
          <button className="text-xs text-accent hover:underline">Salvar</button>
        </form>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          {isMentorSide ? (
            <>
              <PendingRequests rows={incoming} />
              <SuggestionsCard data={suggestions} role={user.role} />
              {reviewSummary && (
                <Card>
                  <h2 className="font-semibold">Avaliacoes das suas mentorias</h2>
                  {reviewSummary.avg === null ? (
                    <p className="mt-1 text-sm text-muted">A media aparece quando houver pelo menos 3 avaliacoes de mentorados (agora: {reviewSummary.count}). Para proteger quem avalia, os comentarios nao aparecem.</p>
                  ) : (
                    <p className="mt-1 text-sm text-muted"><span className="text-lg font-semibold text-fg">{reviewSummary.avg.toLocaleString("pt-BR")} de 5</span> em {reviewSummary.count} avaliacoes · {reviewSummary.recommendPct}% recomendariam · {reviewSummary.agreedPct}% disseram que os encontros aconteceram como combinado. Os comentarios nao aparecem, para proteger quem avalia.</p>
                  )}
                </Card>
              )}
              {user.role === "mentor" && <MenteeCreator />}
              <NetworkList
                rows={network}
                title="Minha rede de mentorados"
                empty="Ninguem na sua rede ainda. Aceite solicitacoes de mentoria."
              />
              <MeetingPlanner links={network as MeetingLink[]} />
              <UpcomingMeetings meetings={meetings} userId={user.id} />
              {user.role === "company" && (
                <Card className="border-amber-400/40 bg-amber-400/5">
                  <h2 className="font-semibold">Encontrar talentos</h2>
                  <p className="mt-1 text-sm text-muted">
                    Busque mentorados por habilidade e veja contribuicoes reais recomendadas por mentores.
                  </p>
                  <Link href="/talentos" className={`${btnCls} mt-3`}>
                    Buscar talentos
                  </Link>
                </Card>
              )}
            </>
          ) : (
            <>
              <NetworkList
                rows={network}
                title="Meus mentores"
                empty="Voce ainda nao tem mentores. Explore a comunidade e solicite mentoria."
              />
              <MeetingPlanner links={network as MeetingLink[]} />
              <UpcomingMeetings meetings={meetings} userId={user.id} />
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
                          <button className="text-xs text-muted/60 hover:text-red-400">cancelar</button>
                        </form>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
              <SuggestionsCard data={suggestions} role={user.role} />
              <Card className="border-accent/40 bg-accent/5">
                <h2 className="font-semibold">Encontrar mentores</h2>
                <p className="mt-1 text-sm text-muted">
                  Voce pode ter varios mentores, de areas diferentes.
                </p>
                <Link href="/mentores" className={`${btnCls} mt-3`}>
                  Explorar mentores
                </Link>
              </Card>
              <AvailabilityEditor rows={availability} />
            </>
          )}
          <ProfileEditor user={user} />
        </div>

        <div className="space-y-6">
          {user.role === "mentee" ? (
            <>
              <MyEvents events={[]} registrations={myRegistrations} owner={false} />
              <EventCreator mentee />
              {myEvents.length > 0 && <MyEvents events={myEvents} registrations={eventRegistrations} owner />}
              <Card>
                <h2 className="font-semibold">Minhas contribuicoes</h2>
              <p className="mt-1 text-xs text-muted">
                Projetos, PRs, palestras e eventos — visiveis no seu perfil publico para empresas.
              </p>
              <form action={addContribution} className="mt-3 space-y-3">
                <input name="title" required maxLength={150} placeholder="Titulo da contribuicao" className={inputCls} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <input name="url" type="text" inputMode="url" maxLength={500} placeholder="Link (opcional, ex.: github.com/meu-projeto)" aria-label="Link da contribuicao" className={inputCls} />
                  <select name="type" className={inputCls}>
                    <option value="projeto">Projeto</option>
                    <option value="open_source">Open source</option>
                    <option value="evento">Evento / palestra</option>
                  </select>
                </div>
                <textarea name="description" rows={2} maxLength={1000} placeholder="O que voce fez?" className={inputCls} />
                <button className={btnSecondaryCls}>Publicar contribuicao</button>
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
                          <button className="text-xs text-muted/60 hover:text-red-400">remover</button>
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
              </Card>
            </>
          ) : (
            <>
              {myRegistrations.length > 0 && <MyEvents events={[]} registrations={myRegistrations} owner={false} />}
              <EventCreator />
              <MyEvents events={myEvents} registrations={eventRegistrations} owner />
              <OpportunityEditor myOpps={myOpps} />
            </>
          )}
          <Card>
            <h2 className="font-semibold">Seu perfil publico</h2>
            <p className="mt-1 text-sm text-muted">
              Qualquer pessoa pode ver seu perfil, rede e contribuicoes.
            </p>
            <Link href={`/pessoas/${user.id}`} className="mt-2 inline-block text-sm text-accent hover:underline">
              Ver meu perfil publico →
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
