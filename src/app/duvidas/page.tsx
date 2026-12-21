import type { Metadata } from "next";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import type { HelpQuestion } from "@/lib/help";
import { brDate } from "@/lib/my-data";
import { HelpPage } from "@/components/help-page";
import { Badge, Card, Empty } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dúvidas — Ponte" };

export default async function DuvidasPage() {
  const user = await getSessionUser();
  const mine = user
    ? ((await getDb().prepare("SELECT * FROM help_questions WHERE user_id = ? ORDER BY created_at DESC, id DESC").all(user.id)) as HelpQuestion[])
    : [];
  return (
    <div className="py-12">
      <HelpPage loggedIn={!!user} />
      {user && (
        <section id="minhas-perguntas" aria-labelledby="minhas-perguntas-titulo" className="mt-14 scroll-mt-8">
          <h2 id="minhas-perguntas-titulo" className="text-2xl font-bold tracking-tight">Minhas perguntas</h2>
          <p className="mt-1 text-sm text-muted">Perguntas que você enviou para a equipe pelo chat.</p>
          <div className="mt-5 space-y-3">
            {mine.length === 0 ? <Empty>Você ainda não enviou perguntas para a equipe.</Empty> : mine.map((q) => (
              <Card key={q.id} className="space-y-2 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted">Enviada em {brDate(q.created_at)}</p>
                  <Badge kind={q.status === "answered" ? "active" : "pending"} label={q.status === "answered" ? "Respondida" : "Aguardando a equipe"} />
                </div>
                <p className="whitespace-pre-wrap font-medium [overflow-wrap:anywhere]">{q.question}</p>
                {q.status === "answered" && (
                  <div className="rounded-md bg-raised px-3 py-2">
                    <p className="text-xs text-muted">Resposta da equipe em {brDate(q.answered_at ?? "")}</p>
                    <p className="mt-1 whitespace-pre-wrap [overflow-wrap:anywhere]">{q.answer}</p>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
