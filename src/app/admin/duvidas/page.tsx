import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { HELP_ANSWER_MAX, type HelpQuestion } from "@/lib/help";
import { adminAnswerHelp } from "@/lib/help-actions";
import { brDate } from "@/lib/my-data";
import { AdminNav } from "@/components/admin-nav";
import { Badge, Card, Empty, Flash, btnCls, inputCls } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin — Ponte" };

const TABS = { open: "Aguardando", answered: "Respondidas" } as const;

export default async function AdminHelpPage({ searchParams }: { searchParams: Promise<{ situacao?: string; msg?: string; error?: string }> }) {
  if (!(await isAdmin())) redirect("/admin/login");
  const sp = await searchParams;
  const status = sp.situacao === "answered" ? "answered" : "open";
  const rows = (await getDb().prepare(
    `SELECT q.*, u.name AS user_name FROM help_questions q JOIN users u ON u.id = q.user_id
     WHERE q.status = ? ORDER BY ${status === "open" ? "q.created_at ASC" : "q.answered_at DESC"}, q.id`
  ).all(status)) as (HelpQuestion & { user_name: string })[];
  const waiting = status === "open" ? rows.length : ((await getDb().prepare("SELECT COUNT(*) AS n FROM help_questions WHERE status = 'open'").get()) as { n: number }).n;
  return (
    <div className="py-8">
      <AdminNav current="/admin/duvidas" />
      <h1 className="mb-1 text-2xl font-bold">Dúvidas para a equipe <span className="text-base font-normal text-muted">({Number(waiting)} aguardando)</span></h1>
      <p className="mb-4 text-sm text-muted">Perguntas que a assistente do chat não soube responder. A resposta chega para a pessoa no sino e por e-mail, e fica na página Dúvidas.</p>
      <Flash params={sp} />
      <nav aria-label="Situacao" className="mb-4 flex flex-wrap gap-2 text-sm">
        {Object.entries(TABS).map(([k, v]) => (
          <Link key={k} href={k === "open" ? "/admin/duvidas" : `/admin/duvidas?situacao=${k}`} aria-current={status === k ? "page" : undefined}
            className={`rounded-md px-3 py-1.5 ${status === k ? "bg-accent/15 text-fg" : "text-muted hover:text-fg"}`}>{v}</Link>
        ))}
      </nav>
      {rows.length === 0 ? <Empty>{status === "open" ? "Nenhuma pergunta aguardando resposta." : "Nenhuma pergunta respondida."}</Empty> : (
        <div className="space-y-4">
          {rows.map((q) => (
            <Card key={q.id} className="space-y-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-muted">
                  <Link href={`/admin/usuarios/${q.user_id}`} className="text-accent hover:underline">{q.user_name}</Link> · enviada em {brDate(q.created_at)}
                </p>
                <Badge kind={q.status === "answered" ? "active" : "pending"} label={TABS[q.status]} />
              </div>
              <p className="whitespace-pre-wrap font-medium [overflow-wrap:anywhere]">{q.question}</p>
              {q.status === "answered" ? (
                <div className="rounded-md bg-raised px-3 py-2">
                  <p className="text-xs text-muted">Respondida em {brDate(q.answered_at ?? "")}</p>
                  <p className="mt-1 whitespace-pre-wrap [overflow-wrap:anywhere]">{q.answer}</p>
                </div>
              ) : (
                <form action={adminAnswerHelp} className="space-y-2 border-t border-line pt-3">
                  <input type="hidden" name="id" value={q.id} />
                  <textarea name="answer" required maxLength={HELP_ANSWER_MAX} rows={3} aria-label={`Resposta para ${q.user_name}`} placeholder="Escreva a resposta..." className={inputCls} />
                  <button className={btnCls}>Responder</button>
                </form>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
