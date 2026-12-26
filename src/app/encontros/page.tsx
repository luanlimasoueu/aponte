import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { listMeetings } from "@/lib/meetings";
import { scheduleMentorshipMeeting } from "@/lib/actions";
import { SubmitButton } from "@/components/submit-button";
import { MeetingItem } from "@/components/meeting-item";
import { Card, Empty, Flash, PageHeader, inputCls } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Encontros — Ponte" };

export default async function EncontrosPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const sp = await searchParams;
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const db = getDb();
  const meetings = await listMeetings(user.id);
  const agenda = meetings.filter((m) => m.status === "scheduled");
  const history = meetings.filter((m) => m.status !== "scheduled").reverse();
  const network = (await db.prepare(
    `SELECT m.id AS link_id, u.name FROM mentorships m
     JOIN users u ON u.id = CASE WHEN m.mentor_id = ? THEN m.mentee_id ELSE m.mentor_id END
     WHERE (m.mentor_id = ? OR m.mentee_id = ?) AND m.status = 'active'`
  ).all(user.id, user.id, user.id)) as { link_id: number; name: string }[];
  return (
    <div className="pb-10">
      <PageHeader eyebrow="Minha conta" title="Encontros">Agenda e historico dos encontros de mentoria e com empresas.</PageHeader>
      <Flash params={sp} />
      {network.length > 0 && (
        <Card>
          <h2 className="font-semibold">Agendar encontro</h2>
          <form action={scheduleMentorshipMeeting} className="mt-3 grid gap-2 sm:grid-cols-[1.3fr_1.5fr_0.7fr_auto]">
            <select name="mentorship_id" className={inputCls}>{network.map((n) => <option key={n.link_id} value={n.link_id}>{n.name}</option>)}</select>
            <input name="scheduled_at" type="datetime-local" required className={inputCls} />
            <input name="duration_minutes" type="number" min="15" max="480" defaultValue="60" className={inputCls} />
            <SubmitButton className="btn-secondary">Agendar</SubmitButton>
          </form>
        </Card>
      )}
      <div className="space-y-6">
        <Card>
          <h2 className="font-semibold">Agenda</h2>
          {agenda.length === 0 ? <div className="mt-2"><Empty>Nenhum encontro agendado.</Empty></div> : <ul className="mt-3 space-y-2">{agenda.map((m) => <MeetingItem key={`${m.kind}-${m.id}`} m={m} userId={user.id} returnTo="/encontros" />)}</ul>}
        </Card>
        <Card>
          <h2 className="font-semibold">Historico</h2>
          {history.length === 0 ? <div className="mt-2"><Empty>Nenhum encontro concluido ou cancelado.</Empty></div> : <ul className="mt-3 space-y-2">{history.map((m) => <MeetingItem key={`${m.kind}-${m.id}`} m={m} userId={user.id} returnTo="/encontros" />)}</ul>}
        </Card>
      </div>
    </div>
  );
}
