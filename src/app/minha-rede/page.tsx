import { SubmitButton } from "@/components/submit-button";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { completeMentorship, removeMentorship, respondMentorInvite, createMentee } from "@/lib/actions";
import { listMeetings } from "@/lib/meetings";
import { PersonMeetings } from "@/components/meeting-item";
import { PASSWORD_HINT } from "@/lib/password-policy";
import { Badge, Card, Empty, Flash, PageHeader, ROLE_LABELS, btnCls, btnSecondaryCls, inputCls } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Minha rede — Ponte" };

type Person = { kind: "mentorship" | "company"; mid: number; id: number; name: string; role: string; headline: string; email: string; status: string; objective: string; message: string; requested_by: string };

export default async function MinhaRedePage({ searchParams }: { searchParams: Promise<{ aba?: string; msg?: string; error?: string }> }) {
  const sp = await searchParams;
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const tab = sp.aba === "mentorados" ? "mentorados" : "mentores";
  const db = getDb();
  const people = (tab === "mentores"
    ? await db.prepare(
        `SELECT 'mentorship' AS kind, m.id AS mid, u.id, u.name, u.role, u.headline, u.email, m.status, m.objective, m.message, m.requested_by FROM mentorships m
         JOIN users u ON u.id = m.mentor_id WHERE m.mentee_id = ? ORDER BY m.status, u.name`
      ).all(user.id)
    : await db.prepare(
        `SELECT 'mentorship' AS kind, m.id AS mid, u.id, u.name, u.role, u.headline, u.email, m.status, m.objective, m.message, m.requested_by FROM mentorships m
         JOIN users u ON u.id = m.mentee_id WHERE m.mentor_id = ? ORDER BY m.status, u.name`
      ).all(user.id)) as unknown as Person[];
  if (user.role === "company") {
    const role = tab === "mentores" ? "mentor" : "mentee";
    const linked = (await db.prepare(
      `SELECT 'company' AS kind, l.id AS mid, u.id, u.name, u.role, u.headline, u.email, l.status, '' AS objective, l.message, 'company' AS requested_by FROM company_links l
       JOIN users u ON u.id = l.member_id WHERE l.company_id = ? AND u.role = ? ORDER BY l.status, u.name`
    ).all(user.id, role)) as unknown as Person[];
    people.push(...linked.filter((l) => people.every((p) => p.id !== l.id)));
  }
  const meetings = await listMeetings(user.id);
  const reviewable = new Set(((await db.prepare(
    `SELECT DISTINCT m.id FROM mentorships m JOIN mentorship_meetings mm ON mm.mentorship_id = m.id
     WHERE (m.mentor_id = ? OR m.mentee_id = ?) AND m.status IN ('active','completed') AND mm.status = 'completed'`
  ).all(user.id, user.id)) as { id: number }[]).map((r) => Number(r.id)));
  const ret = `/minha-rede?aba=${tab}`;
  const tabs = [
    { key: "mentores", label: "Mentores" },
    { key: "mentorados", label: "Mentorados" },
  ];
  return (
    <div className="pb-10">
      <PageHeader eyebrow="Minha conta" title="Minha rede" />
      <Flash params={sp} />
      <div className="mb-4 flex flex-wrap gap-2">
        {tab === "mentorados" && user.role !== "mentee" && <Link href="/talentos" className={btnCls}>Buscar mentorados</Link>}
        {tab === "mentores" && user.role !== "mentor" && <Link href="/mentores" className={btnCls}>Buscar mentores</Link>}
        {tab === "mentorados" && user.role === "mentor" && (
          <details className="group">
            <summary className={`${btnSecondaryCls} cursor-pointer list-none`}>Adicionar mentorado</summary>
            <form action={createMentee} className="mt-3 space-y-3 rounded-xl border border-line bg-surface p-4">
              <p className="text-xs text-muted">O acesso sera criado com uma senha temporaria. No primeiro login, a pessoa devera trocá-la.</p>
              <input name="name" required minLength={2} placeholder="Nome completo" className={inputCls} />
              <input name="email" type="email" required placeholder="email@exemplo.com" className={inputCls} />
              <input name="temporary_password" type="password" minLength={8} required placeholder="Senha temporária" title={PASSWORD_HINT} className={inputCls} />
              <SubmitButton className={btnSecondaryCls}>Criar e vincular mentorado</SubmitButton>
            </form>
          </details>
        )}
      </div>
      <div role="tablist" className="mb-6 flex gap-2 border-b border-line">
        {tabs.map((t) => (
          <Link key={t.key} role="tab" aria-selected={tab === t.key} href={`/minha-rede?aba=${t.key}`}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === t.key ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg"}`}>
            {t.label}
          </Link>
        ))}
      </div>
      {people.length === 0 ? (
        <Empty>
          {tab === "mentores"
            ? <>Voce ainda nao tem mentores. <Link href="/mentores" className="text-accent underline">Encontrar mentores</Link></>
            : "Voce ainda nao tem mentorados."}
        </Empty>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {people.map((p) => (
            <li key={p.id}>
              <Card>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link href={`/pessoas/${p.id}`} className="font-semibold text-accent hover:underline">{p.name}</Link>
                    <p className="text-xs text-muted">{ROLE_LABELS[p.role]}{p.status === "active" ? ` · ${p.email}` : ""}</p>
                  </div>
                  <Badge kind={p.status === "completed" ? "active" : p.status} label={p.status === "active" ? "Ativa" : p.status === "completed" ? "Concluida" : p.requested_by === "company" ? "Convite enviado" : p.requested_by === "mentor" ? (tab === "mentores" ? "Convite recebido" : "Convite enviado") : "Pendente"} />
                </div>
                {p.headline && <p className="mt-2 text-sm text-muted">{p.headline}</p>}
                {p.objective && <p className="mt-2 text-xs text-muted">Objetivo: {p.objective}</p>}
                {p.message && <p className="mt-1 text-xs text-muted">Mensagem: {p.message}</p>}
                {tab === "mentores" && user.role === "mentee" && p.status === "pending" && p.requested_by === "mentor" && (
                  <div className="mt-3 flex gap-2">
                    <form action={respondMentorInvite}><input type="hidden" name="id" value={p.mid} /><input type="hidden" name="decision" value="accept" /><SubmitButton className={btnCls}>Aceitar</SubmitButton></form>
                    <form action={respondMentorInvite}><input type="hidden" name="id" value={p.mid} /><input type="hidden" name="decision" value="decline" /><SubmitButton className={btnSecondaryCls}>Recusar</SubmitButton></form>
                  </div>
                )}
                {p.kind === "mentorship" && reviewable.has(Number(p.mid)) && <Link href={`/avaliar?mentoria=${p.mid}`} className="mt-2 inline-block text-xs text-accent hover:underline">Avaliar mentoria</Link>}
                {p.kind === "mentorship" && p.status === "active" && reviewable.has(Number(p.mid)) && (
                  <form action={completeMentorship} className="mt-2">
                    <input type="hidden" name="id" value={p.mid} />
                    <input type="hidden" name="return" value={ret} />
                    <SubmitButton className="text-xs text-accent hover:underline">Concluir mentoria</SubmitButton>
                  </form>
                )}
                {p.status === "active" && <PersonMeetings meetings={meetings} kind={p.kind} linkId={p.mid} userId={user.id} returnTo={ret} />}
                {p.kind === "mentorship" && p.status === "active" && (
                  <details className="mt-2 open:w-full">
                    <summary className="cursor-pointer list-none text-xs text-muted hover:text-red-300">Desconectar</summary>
                    <form action={removeMentorship} data-no-keep className="mt-2 space-y-3 rounded-md border border-red-400/40 bg-red-400/10 p-3">
                      <input type="hidden" name="id" value={p.mid} />
                      <input type="hidden" name="return" value={ret} />
                      <p className="text-sm text-muted">A mentoria com {p.name} sai da sua rede e os encontros marcados sao apagados. Nao da para desfazer.</p>
                      <SubmitButton className="rounded-md bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600">Sim, desconectar</SubmitButton>
                    </form>
                  </details>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
