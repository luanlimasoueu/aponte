import { SubmitButton } from "@/components/submit-button";
import { ViewTransition } from "react";
import { externalHref } from "@/lib/url";
import { formatPrice } from "@/lib/event-price";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { ReportForm } from "@/components/report-form";
import { AttachmentList, UploadForm } from "@/components/attachments";
import { listAttachments } from "@/lib/attachments";
import { eventReviewTarget, eventSummary, myReview, REVIEW_MIN_SHOW } from "@/lib/reviews";
import { getDb, type PlatformEvent } from "@/lib/db";
import { deleteEvent, requestEventAccess, updateEventConsents } from "@/lib/actions";
import { CancelRegistration, canCancelRegistration } from "@/components/cancel-registration";
import { DeleteConfirm } from "@/components/delete-confirm";
import { CancelEvent } from "@/components/cancel-event";
import { Badge, Card, Flash, Avatar } from "@/components/ui";
import { ColorBlock } from "@/components/color-block";
import { eventEnded, eventStarted, eventTimeMs } from "@/lib/event-time";
import { EventInvites, InviteNotice } from "@/components/event-invites";
import { myInvite } from "@/lib/event-invites";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Evento — Ponte" };

const modalityLabel: Record<string, string> = { online: "Online", in_person: "Presencial", hybrid: "Híbrido" };
const regLabel: Record<string, string> = { approved: "Inscrição confirmada", requested: "Aguardando aprovação", waitlist: "Lista de espera", declined: "Inscrição recusada", cancelled: "Inscrição cancelada" };

export default async function EventoPage({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ msg?: string; error?: string; q?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await getSessionUser();
  const db = getDb();
  const e = await db
    .prepare(
      `SELECT e.*, u.name AS owner_name, u.role AS owner_role,
        (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id AND r.status = 'approved') AS approved,
        (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id) + (SELECT COUNT(*) FROM certificates c WHERE c.event_id = e.id) AS history
       FROM events e JOIN users u ON u.id = e.owner_id WHERE e.id = ? AND e.status IN ('published','cancelled','draft')`
    )
    .get(Number(id)) as (PlatformEvent & { owner_name: string; owner_role: string; approved: number; history: number }) | undefined;
  if (!e || (e.status === "draft" && user?.id !== e.owner_id)) notFound();
  const draft = e.status === "draft";
  const rejected = e.approval_status === "rejected";
  const reg = user
    ? (await db.prepare("SELECT status, checked_in_at, communication_consent, image_consent FROM event_registrations WHERE event_id = ? AND user_id = ?").get(e.id, user.id) as { status: string; checked_in_at: string | null; communication_consent: number; image_consent: number } | undefined)
    : undefined;
  const cancelledEvent = e.status === "cancelled";
  if (cancelledEvent && user?.id !== e.owner_id && !reg) notFound();
  const registration = reg?.status === "cancelled" ? undefined : reg?.status;
  const canCancel = !!reg && canCancelRegistration({ ...reg, starts_at: e.starts_at, event_status: e.status });
  const ended = eventEnded(e.ends_at);
  const full = e.capacity !== null && e.approved >= e.capacity;
  const ret = `/eventos/${e.id}`;
  const showLink = e.online_url && registration === "approved" && !cancelledEvent;
  const paid = Number(e.price_cents) > 0;
  const showPayment = paid && !cancelledEvent && (user?.id === e.owner_id || !!registration) && !!(e.payment_url || e.payment_info);

  const isOrganizer = user?.id === e.owner_id;
  const materials = isOrganizer || reg?.status === "approved" ? await listAttachments({ scope: "event_material", eventId: e.id }) : null;
  const canEvidence = reg?.status === "approved" && !!reg.checked_in_at;
  const evidence = isOrganizer ? await listAttachments({ scope: "event_evidence", eventId: e.id }) : canEvidence && user ? await listAttachments({ scope: "event_evidence", eventId: e.id, ownerId: user.id }) : null;
  const canReview = user ? !!(await eventReviewTarget(user.id, e.id)) : false;
  const reviewed = canReview && user ? !!(await myReview(user.id, "event", e.id)) : false;
  const summary = user?.id === e.owner_id ? await eventSummary(e.id) : null;
  const invite = user && !isOrganizer && !draft ? await myInvite(e.id, user.id) : null;
  const canInvite = isOrganizer && e.owner_role === "mentee" && !cancelledEvent && !rejected && !ended;
  const live = eventStarted(e.starts_at) && !eventEnded(e.ends_at);
  const attendees = await db.prepare(
    `SELECT u.id, u.name FROM event_registrations r JOIN users u ON u.id = r.user_id
     WHERE r.event_id = ? AND r.status = 'approved' AND u.public_profile_consent = 1
     ORDER BY r.id LIMIT 8`
  ).all(e.id) as unknown as { id: number; name: string }[];

  const startDate = new Date(eventTimeMs(e.starts_at));
  const endDate = new Date(eventTimeMs(e.ends_at));
  const dateStr = startDate.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Sao_Paulo" });
  const timeStr = `${startDate.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })} — ${endDate.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })}`;
  const locStr = e.location
    ? `${e.location}${e.city ? ` — ${e.city}${e.state ? `/${e.state}` : ""}` : ""}`
    : "Online";

  const showRegistration = !isOrganizer && !cancelledEvent && !draft && !ended;
  const canRegister = showRegistration && user && (!registration || reg?.status === "cancelled");
  const bottomPad = canRegister ? "pb-32" : "pb-10";

  return (
    <div className={`pt-8 ${bottomPad} lg:pb-10`}>
      <Link href="/eventos" className="text-sm text-muted hover:text-fg">← Eventos</Link>
      <Flash params={sp} />
      <div className="mt-4 grid gap-6 lg:grid-cols-[2fr_3fr]">
        {/* Coluna esquerda: visual + organizador + consentimentos — fica depois do titulo no mobile */}
        <div className="space-y-4 order-2 lg:order-1">
          <ViewTransition name={`capa-${e.id}`} share="morph" default="none">
            <ColorBlock id={e.id} label={e.title} className="aspect-square w-full max-w-[420px]" />
          </ViewTransition>
          <div className="flex items-center gap-3">
            <Avatar name={e.organizer || e.owner_name} />
            <div>
              <p className="text-sm font-medium">{e.organizer || e.owner_name}</p>
              <p className="text-xs text-muted">Organizador</p>
            </div>
          </div>
          {attendees.length > 0 && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted">Quem vai</p>
              <div className="mt-2 flex items-center -space-x-2">
                {attendees.map((a) => (
                  <Link key={a.id} href={`/pessoas/${a.id}`} title={a.name} className="rounded-full ring-2 ring-ink">
                    <Avatar name={a.name} />
                  </Link>
                ))}
                {e.approved > attendees.length && <span className="ml-3 text-xs text-muted">+{e.approved - attendees.length}</span>}
              </div>
            </div>
          )}
          {e.website_url && (
            <a href={externalHref(e.website_url)} target="_blank" rel="noopener noreferrer" className="btn-secondary w-full">
              Site oficial do evento
            </a>
          )}
          {user && user.id !== e.owner_id && (
            <div><ReportForm type="event" id={e.id} ret={ret} label="Denunciar evento" /></div>
          )}
        </div>

        {/* Coluna direita: informacoes + acao — primeiro no mobile */}
        <div className="order-1 lg:order-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {live && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500 px-2.5 py-0.5 text-xs font-semibold text-white">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" aria-hidden="true" />
                Agora
              </span>
            )}
            <Badge kind={e.modality} label={modalityLabel[e.modality]} />
            {e.category && <Badge kind="projeto" label={e.category} />}
            {paid ? <Badge kind="projeto" label={formatPrice(e.price_cents)} /> : <Badge kind="projeto" label="Gratuito" />}
          </div>
          <h1 className="ponte-page-title mt-3 font-bold">{e.title}</h1>
          {cancelledEvent && <p className="mt-3 rounded-xl border border-red-400/40 bg-red-400/10 px-3 py-2 text-sm text-red-300">Este evento foi cancelado pela organização.</p>}
          {draft && !rejected && <p className="mt-3 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-sm text-amber-200">Este evento aguarda a aprovação da administração. Só você vê esta página.</p>}
          {rejected && <p className="mt-3 rounded-xl border border-red-400/40 bg-red-400/10 px-3 py-2 text-sm text-red-300 [overflow-wrap:anywhere]">A administração recusou este evento. Motivo: {e.approval_note}</p>}

          <dl className="mt-6 space-y-4">
            {paid && (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-muted">Valor</dt>
                <dd className="mt-1 text-sm text-muted">O pagamento é feito direto com o organizador. A Ponte não recebe nem devolve valores.</dd>
              </div>
            )}
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-muted">Quando</dt>
              <dd className="mt-1 text-sm capitalize">{dateStr}, {timeStr}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-muted">Onde</dt>
              <dd className="mt-1 text-sm">
                {locStr}
                {e.modality !== "in_person" && (
                  <span className="block text-xs text-muted mt-0.5">
                    {showLink ? <a href={externalHref(e.online_url)} className="text-accent underline" target="_blank" rel="noreferrer">Link do encontro</a> : "O link online é liberado para inscrições confirmadas."}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-muted">Vagas</dt>
              <dd className="mt-1 text-sm">{e.capacity ? `${e.approved}/${e.capacity} confirmadas` : "Sem limite"}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-muted">Inscrição</dt>
              <dd className="mt-1 text-sm">{e.require_approval ? "Sujeita à aprovação do organizador" : "Confirmação automática"}</dd>
            </div>
          </dl>

          {e.description && (
            <div className="mt-6">
              <h2 className="text-xs font-medium uppercase tracking-wider text-muted">Sobre</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-fg">{e.description}</p>
            </div>
          )}
        </div>
      </div>

      {/* Acoes do organizador */}
      {canInvite && <div className="mt-8"><EventInvites eventId={e.id} ownerId={e.owner_id} q={sp.q ?? ""} /></div>}
      {user?.id === e.owner_id && !cancelledEvent && !rejected && !ended && <Link href={`/meus-eventos/${e.id}/editar`} className="btn-secondary mt-8">Editar evento</Link>}
      {user?.id === e.owner_id && !cancelledEvent && Number(e.history) > 0 && <CancelEvent eventId={e.id} returnTo={ret} className="mt-8" />}
      {user?.id === e.owner_id && !cancelledEvent && Number(e.history) === 0 && (
        <DeleteConfirm action={deleteEvent} fields={{ event_id: e.id, return: ret }} label="Excluir evento" className="mt-8">
          O evento e as inscrições serão apagados. As pessoas inscritas recebem um aviso de cancelamento.
        </DeleteConfirm>
      )}

      {/* Pagamento */}
      {showPayment && (
        <Card className="mt-8">
          <h2 className="font-semibold">Pagamento</h2>
          <p className="mt-1 text-xs text-muted">{user?.id === e.owner_id ? "Só quem pediu inscrição vê este quadro." : "Pague direto ao organizador."}</p>
          {e.payment_info && <p className="mt-3 whitespace-pre-line text-sm [overflow-wrap:anywhere]">{e.payment_info}</p>}
          {e.payment_url && <a href={externalHref(e.payment_url)} target="_blank" rel="noopener noreferrer" className="btn-primary mt-3">Pagar no site do organizador</a>}
        </Card>
      )}

      {/* Materiais */}
      {materials && (isOrganizer || materials.length > 0) && (
        <Card className="mt-8">
          <h2 className="font-semibold">Materiais do evento</h2>
          <p className="mt-1 text-xs text-muted">{isOrganizer ? "Até 10 arquivos. Só inscritos confirmados veem." : "Materiais da organização."}</p>
          <AttachmentList items={materials} reportFor={user?.id} ret={ret} removableIds={isOrganizer ? materials.map((a) => a.id) : []} />
          {isOrganizer && materials.length < 10 && <UploadForm scope="event_material" targetId={e.id} label="Enviar material" />}
        </Card>
      )}

      {/* Evidencias */}
      {evidence && (isOrganizer ? evidence.length > 0 : true) && (
        <Card className="mt-8">
          <h2 className="font-semibold">{isOrganizer ? "Evidências dos participantes" : "Minha evidência"}</h2>
          <p className="mt-1 text-xs text-muted">{isOrganizer ? "Fotos de quem fez check-in." : "Quem fez check-in pode enviar 1 foto."}</p>
          <AttachmentList items={evidence} showOwner={isOrganizer} reportFor={user?.id} ret={ret} removableIds={evidence.filter((a) => a.owner_id === user?.id).map((a) => a.id)} empty="Nenhuma evidência enviada." />
          {!isOrganizer && evidence.length === 0 && <UploadForm scope="event_evidence" targetId={e.id} label="Enviar evidência" />}
        </Card>
      )}

      {/* Avaliacoes */}
      {canReview && (
        <Card className="mt-8">
          <h2 className="font-semibold">Avaliar este evento</h2>
          <p className="mt-1 text-sm text-muted">{reviewed ? "Você já avaliou. Pode alterar até 30 dias após o fim." : "Conte como foi, até 30 dias após o fim."}</p>
          <Link href={`/avaliar?evento=${e.id}`} className="btn-secondary mt-3">{reviewed ? "Alterar minha avaliação" : "Avaliar o evento"}</Link>
        </Card>
      )}
      {summary && (
        <Card className="mt-8">
          <h2 className="font-semibold">Avaliações do evento</h2>
          {summary.avg === null ? (
            <p className="mt-1 text-sm text-muted">Aparece com pelo menos {REVIEW_MIN_SHOW} avaliações (agora: {summary.count}).</p>
          ) : (
            <>
              <p className="mt-1 text-sm text-muted"><span className="text-lg font-semibold text-fg">{summary.avg.toLocaleString("pt-BR")} de 5</span> em {summary.count} avaliações.</p>
              {summary.comments.length > 0 && <ul className="mt-3 space-y-2 text-sm">{summary.comments.map((c, i) => <li key={i} className="whitespace-pre-wrap rounded-xl bg-raised px-3 py-2 [overflow-wrap:anywhere]">{c}</li>)}</ul>}
            </>
          )}
        </Card>
      )}

      {/* Inscricao — barra fixa no mobile, painel grudado no topo no desktop */}
      <div className="mt-8 md:sticky md:top-24">
        {invite?.status === "pending" && !registration && !cancelledEvent && !ended && <InviteNotice eventId={e.id} inviter={invite.inviter} />}
        {!user ? (
          ended ? <p className="text-sm text-muted">Este evento já terminou.</p> : <Link href={`/login?next=/eventos/${e.id}`} className="btn-primary w-full">Entre para se inscrever</Link>
        ) : e.owner_id === user.id ? (
          <p className="text-sm text-muted">Você organiza este evento. Gerencie as inscrições em Meus eventos.</p>
        ) : cancelledEvent ? (
          reg ? <Badge kind={reg.status} label={regLabel[reg.status] ?? reg.status} /> : null
        ) : registration ? (
          <>
            <Badge kind={registration} label={regLabel[registration] ?? registration} />
            <form action={updateEventConsents} className="mt-4 space-y-2">
              <input type="hidden" name="event_id" value={e.id} />
              <p className="text-sm font-medium">Suas permissões neste evento</p>
              <label className="flex items-start gap-2 text-sm text-muted"><input name="communications" type="checkbox" defaultChecked={Boolean(reg!.communication_consent)} className="mt-1" />Quero receber comunicações sobre eventos (opcional).</label>
              <label className="flex items-start gap-2 text-sm text-muted"><input name="image" type="checkbox" defaultChecked={Boolean(reg!.image_consent)} className="mt-1" />Autorizo uso de imagem deste evento (opcional).</label>
              <SubmitButton className="btn-secondary">Salvar permissões</SubmitButton>
            </form>
            {canCancel && <CancelRegistration eventId={e.id} className="mt-6" />}
          </>
        ) : ended ? (
          <p className="text-sm text-muted">Este evento já terminou e não recebe mais inscrições.</p>
        ) : (
          <form action={requestEventAccess} className="space-y-3">
            {reg?.status === "cancelled" && <p className="text-sm text-muted"><Badge kind="cancelled" label={regLabel.cancelled} /> Você pode se inscrever de novo.</p>}
            <input type="hidden" name="event_id" value={e.id} />
            <input type="hidden" name="return" value={ret} />
            <label className="flex items-start gap-2 text-sm text-muted"><input name="communications" type="checkbox" className="mt-1" />Quero receber comunicações sobre eventos (opcional).</label>
            <label className="flex items-start gap-2 text-sm text-muted"><input name="image" type="checkbox" className="mt-1" />Autorizo uso de imagem deste evento (opcional).</label>
            {/* Barra com consentimentos obrigatorios + botao: sticky no mobile, inline no desktop */}
            <div className="ponte-glass-bar fixed inset-x-0 z-30 px-5 py-3 md:static md:p-0" style={{ bottom: "calc(5rem + env(safe-area-inset-bottom))" }}>
              <div className="mx-auto max-w-lg space-y-2 md:max-w-none md:space-y-3">
                <label className="flex items-start gap-2 text-xs text-muted md:text-sm"><input name="lgpd" type="checkbox" required className="mt-0.5 md:mt-1" />Li o <Link href="/privacidade" className="text-accent underline">aviso de privacidade</Link> e autorizo o uso dos meus dados.</label>
                {paid && <label className="flex items-start gap-2 text-xs text-muted md:text-sm"><input name="paid_ack" type="checkbox" required className="mt-0.5 md:mt-1" />Entendi que o pagamento é feito direto com o organizador, fora da Ponte.</label>}
                <SubmitButton className="btn-primary w-full md:w-auto">{full ? "Entrar na lista de espera" : "Quero participar"}</SubmitButton>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
