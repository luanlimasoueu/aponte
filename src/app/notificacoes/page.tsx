import { SubmitButton } from "@/components/submit-button";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { markNotificationsRead, openNotification } from "@/lib/edu-actions";
import { RelativeTime } from "@/components/relative-time";
import { Empty, Flash, PageHeader, btnSecondaryCls } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Notificacoes — Ponte" };

export default async function NotificacoesPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const sp = await searchParams;
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const rows = await getDb()
    .prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 100")
    .all(user.id) as unknown as { id: number; body: string; link: string; read_at: string | null; created_at: string }[];
  const unread = rows.filter((r) => !r.read_at).length;
  return (
    <div className="mx-auto max-w-2xl pb-10">
      <PageHeader eyebrow="Notificacoes" title="Avisos da sua rede" />
      <Flash params={sp} />
      {unread > 0 && (
        <form action={markNotificationsRead} className="mb-4">
          <SubmitButton className={btnSecondaryCls}>Marcar {unread} como lidas</SubmitButton>
        </form>
      )}
      {rows.length === 0 ? (
        <Empty>Voce nao tem notificacoes.</Empty>
      ) : (
        <ul className="space-y-2">
          {rows.map((n) => (
            <li key={n.id}>
              <form action={openNotification}>
                <input type="hidden" name="id" value={n.id} />
                <SubmitButton className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border bg-surface px-5 py-3 text-left transition-colors hover:bg-raised ${n.read_at ? "border-line opacity-70" : "border-accent/40"}`}>
                  <span className="min-w-0">
                    <span className="block text-sm [overflow-wrap:anywhere]">{!n.read_at && <span className="sr-only">Nao lida: </span>}{n.body}</span>
                    <RelativeTime date={n.created_at} className="block text-xs text-muted" />
                  </span>
                  <span className="shrink-0 text-sm text-accent">{n.link ? "Abrir" : n.read_at ? "" : "Marcar como lida"}</span>
                </SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
