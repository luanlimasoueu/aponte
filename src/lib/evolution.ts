import { getDb, getProfile } from "./db";
import { REVIEW_MIN_SHOW } from "./reviews";

export type EvolutionNumber = { key: string; label: string; value: string; note?: string };
export type EvolutionSeries = { key: string; label: string; color: string };
export type EvolutionMonth = { month: string; values: Record<string, number> };
export type EvolutionProject = {
  id: number; title: string; status: string; mine: boolean;
  tasksDone: number; tasksTotal: number; myDone: number; myTotal: number; deliveriesApproved: number;
};
export type EvolutionMentorship = { id: number; name: string; status: string; since: string; meetings: number; minutes: number; myRating: number | null };
export type EvolutionEvent = { id: number; title: string; starts_at: string; status: string; present: boolean; certificate: string | null };
export type EvolutionGoal = { id: number; title: string; status: string; due_on: string; project: string | null; stepsDone: number; stepsTotal: number };
export type MenteeEvolution = {
  numbers: EvolutionNumber[]; series: EvolutionSeries[]; months: EvolutionMonth[];
  projects: EvolutionProject[]; mentorships: EvolutionMentorship[]; events: EvolutionEvent[]; goals: EvolutionGoal[];
};

export const MENTEE_SERIES: EvolutionSeries[] = [
  { key: "encontros", label: "Encontros concluidos", color: "#f472b6" },
  { key: "presencas", label: "Presencas em eventos", color: "#7dd3fc" },
  { key: "tarefas", label: "Tarefas concluidas", color: "#34d399" },
  { key: "entregas", label: "Entregas aprovadas", color: "#a78bfa" },
  { key: "certificados", label: "Certificados", color: "#fbbf24" },
];

/** Ultimos 12 meses (AAAA-MM), do mais antigo ao atual. */
export function lastMonths(now = new Date(), count = 12): string[] {
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i--) out.push(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)).toISOString().slice(0, 7));
  return out;
}

export function monthlyCounts(series: Record<string, (string | null)[]>, months: string[]): EvolutionMonth[] {
  const keyed = Object.entries(series).map(([k, dates]) => [k, dates.map((d) => String(d ?? "").slice(0, 7))] as const);
  return months.map((month) => ({ month, values: Object.fromEntries(keyed.map(([k, ds]) => [k, ds.filter((d) => d === month).length])) }));
}

const num = (v: unknown) => Number(v ?? 0);
const hours = (min: number) => (min % 60 === 0 ? String(min / 60) : (Math.round((min / 60) * 10) / 10).toString().replace(".", ","));

/** Evolucao de um mentorado: so para a propria pessoa e para o admin. */
export async function menteeEvolution(userId: number, now = new Date()): Promise<MenteeEvolution> {
  const db = getDb();
  const u = userId;
  const dates = async (sql: string, ...args: number[]) => ((await db.prepare(sql).all(...args)) as { d: string | null }[]).map((r) => r.d);

  const series = {
    encontros: await dates(
      `SELECT mm.scheduled_at AS d FROM mentorship_meetings mm JOIN mentorships m ON m.id = mm.mentorship_id
       WHERE m.mentee_id = ? AND mm.status = 'completed'`, u),
    presencas: await dates("SELECT checked_in_at AS d FROM event_registrations WHERE user_id = ? AND status = 'approved' AND checked_in_at IS NOT NULL", u),
    tarefas: await dates("SELECT updated_at AS d FROM project_tasks WHERE assignee_id = ? AND status = 'done'", u),
    entregas: await dates("SELECT reviewed_at AS d FROM project_deliveries WHERE author_id = ? AND status = 'approved'", u),
    certificados: await dates("SELECT issued_at AS d FROM certificates WHERE user_id = ? AND revoked_at IS NULL", u),
  };

  const mentorships = ((await db.prepare(
    `SELECT m.id, u.name, m.status, m.created_at,
       (SELECT COUNT(*) FROM mentorship_meetings mm WHERE mm.mentorship_id = m.id AND mm.status = 'completed') AS meetings,
       (SELECT COALESCE(SUM(mm.duration_minutes), 0) FROM mentorship_meetings mm WHERE mm.mentorship_id = m.id AND mm.status = 'completed') AS minutes,
       (SELECT r.rating FROM reviews r WHERE r.kind = 'mentorship' AND r.mentorship_id = m.id AND r.author_id = m.mentee_id) AS my_rating
     FROM mentorships m JOIN users u ON u.id = m.mentor_id
     WHERE m.mentee_id = ? ORDER BY CASE m.status WHEN 'active' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END, m.created_at DESC`
  ).all(u)) as { id: number; name: string; status: string; created_at: string; meetings: number; minutes: number; my_rating: number | null }[])
    .map((r) => ({ id: num(r.id), name: r.name, status: r.status, since: String(r.created_at).slice(0, 10), meetings: num(r.meetings), minutes: num(r.minutes), myRating: r.my_rating === null ? null : num(r.my_rating) }));

  const projects = ((await db.prepare(
    `SELECT p.id, p.title, p.status, CASE WHEN p.owner_id = ? THEN 1 ELSE 0 END AS mine,
       (SELECT COUNT(*) FROM project_tasks t WHERE t.project_id = p.id AND t.status = 'done') AS tasks_done,
       (SELECT COUNT(*) FROM project_tasks t WHERE t.project_id = p.id) AS tasks_total,
       (SELECT COUNT(*) FROM project_tasks t WHERE t.project_id = p.id AND t.assignee_id = ? AND t.status = 'done') AS my_done,
       (SELECT COUNT(*) FROM project_tasks t WHERE t.project_id = p.id AND t.assignee_id = ?) AS my_total,
       (SELECT COUNT(*) FROM project_deliveries d JOIN project_tasks t ON t.id = d.task_id WHERE t.project_id = p.id AND d.author_id = ? AND d.status = 'approved') AS deliveries
     FROM projects p
     WHERE p.owner_id = ? OR EXISTS (SELECT 1 FROM project_applications pa WHERE pa.project_id = p.id AND pa.user_id = ? AND pa.status = 'accepted')
     ORDER BY p.updated_at DESC, p.id DESC`
  ).all(u, u, u, u, u, u)) as Record<string, unknown>[])
    .map((r) => ({
      id: num(r.id), title: String(r.title), status: String(r.status), mine: num(r.mine) === 1,
      tasksDone: num(r.tasks_done), tasksTotal: num(r.tasks_total), myDone: num(r.my_done), myTotal: num(r.my_total), deliveriesApproved: num(r.deliveries),
    }));

  const events = ((await db.prepare(
    `SELECT e.id, e.title, e.starts_at, r.status, r.checked_in_at,
       (SELECT c.verification_code FROM certificates c WHERE c.user_id = r.user_id AND c.event_id = e.id AND c.revoked_at IS NULL) AS certificate
     FROM event_registrations r JOIN events e ON e.id = r.event_id
     WHERE r.user_id = ? AND r.status <> 'cancelled' ORDER BY e.starts_at DESC`
  ).all(u)) as { id: number; title: string; starts_at: string; status: string; checked_in_at: string | null; certificate: string | null }[])
    .map((r) => ({ id: num(r.id), title: r.title, starts_at: r.starts_at, status: r.status, present: r.status === "approved" && !!r.checked_in_at, certificate: r.certificate ?? null }));

  const goals = ((await db.prepare(
    `SELECT g.id, g.title, g.status, g.due_on, p.title AS project,
       (SELECT COUNT(*) FROM goal_steps s WHERE s.goal_id = g.id AND s.done = 1) AS steps_done,
       (SELECT COUNT(*) FROM goal_steps s WHERE s.goal_id = g.id) AS steps_total
     FROM learning_goals g LEFT JOIN projects p ON p.id = g.project_id
     WHERE g.mentee_id = ? ORDER BY g.status, g.created_at DESC`
  ).all(u)) as Record<string, unknown>[])
    .map((r) => ({ id: num(r.id), title: String(r.title), status: String(r.status), due_on: String(r.due_on ?? ""), project: r.project ? String(r.project) : null, stepsDone: num(r.steps_done), stepsTotal: num(r.steps_total) }));

  const rating = (await db.prepare(
    "SELECT COUNT(*) AS n, AVG(rating) AS avg FROM reviews WHERE kind = 'mentorship' AND subject_id = ? AND subject_role = 'mentee'"
  ).get(u)) as { n: number; avg: number | null };
  const ratingCount = num(rating.n);
  const minutes = mentorships.reduce((s, m) => s + m.minutes, 0);
  const stepsDone = goals.reduce((s, g) => s + g.stepsDone, 0);
  const stepsTotal = goals.reduce((s, g) => s + g.stepsTotal, 0);
  const myDone = projects.reduce((s, p) => s + p.myDone, 0);
  const myTotal = projects.reduce((s, p) => s + p.myTotal, 0);
  const confirmed = events.filter((e) => e.status === "approved").length;
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

  const numbers: EvolutionNumber[] = [
    { key: "mentorias", label: "Mentorias ativas", value: String(mentorships.filter((m) => m.status === "active").length), note: count(mentorships.filter((m) => m.status === "completed").length, "concluida", "concluidas") },
    { key: "horas", label: "Horas de encontro", value: hours(minutes), note: count(series.encontros.length, "encontro concluido", "encontros concluidos") },
    { key: "metas", label: "Metas concluidas", value: `${goals.filter((g) => g.status === "concluida").length}/${goals.length}`, note: `${stepsDone}/${stepsTotal} etapas feitas` },
    { key: "projetos", label: "Projetos", value: String(projects.length), note: `${myDone}/${myTotal} tarefas suas feitas` },
    { key: "eventos", label: "Presencas em eventos", value: String(series.presencas.length), note: count(confirmed, "inscricao confirmada", "inscricoes confirmadas") },
    { key: "certificados", label: "Certificados", value: String(series.certificados.length) },
    {
      key: "nota", label: "Nota media dos mentores",
      value: ratingCount >= REVIEW_MIN_SHOW ? (Math.round(num(rating.avg) * 10) / 10).toString().replace(".", ",") : "—",
      note: ratingCount >= REVIEW_MIN_SHOW ? count(ratingCount, "avaliacao", "avaliacoes") : `Aparece a partir de ${REVIEW_MIN_SHOW} avaliacoes`,
    },
  ];

  return { numbers, series: MENTEE_SERIES, months: monthlyCounts(series, lastMonths(now)), projects, mentorships, events, goals };
}

export const MENTOR_SERIES: EvolutionSeries[] = [
  { key: "encontros", label: "Encontros concluidos", color: "#f472b6" },
  { key: "mentorias", label: "Mentorias concluidas", color: "#fb923c" },
  { key: "presencas", label: "Presencas nos seus eventos", color: "#7dd3fc" },
  { key: "tarefas", label: "Tarefas nos seus projetos", color: "#34d399" },
  { key: "certificados", label: "Certificados emitidos", color: "#fbbf24" },
];

export const MENTORED_SERIES: EvolutionSeries[] = [
  { key: "encontros", label: "Encontros com voce", color: "#f472b6" },
  { key: "tarefas", label: "Tarefas em conjunto", color: "#34d399" },
  { key: "entregas", label: "Entregas aprovadas", color: "#a78bfa" },
  { key: "presencas", label: "Presencas em conjunto", color: "#7dd3fc" },
];

export type OwnProject = { id: number; title: string; status: string; tasksDone: number; tasksTotal: number; participants: number; applications: number; deliveriesApproved: number };
export type OwnEvent = { id: number; title: string; starts_at: string; status: string; confirmed: number; present: number };
export type ToolCount = { label: string; value: number };
export type MentoredSummary = {
  id: number; name: string; role: string; relation: "mentorship" | "company"; status: string; since: string; meetings: number; minutes: number;
  goals: { done: number; total: number; stepsDone: number; stepsTotal: number } | null;
  projects: { id: number; title: string; status: string; myDone: number; myTotal: number; deliveriesApproved: number }[];
  events: { id: number; title: string; starts_at: string; present: boolean }[];
  tools: string[]; learnTools: string[]; canTeach: string[]; practiced: ToolCount[];
  months: EvolutionMonth[];
};
export type MentorEvolution = {
  numbers: EvolutionNumber[]; series: EvolutionSeries[]; months: EvolutionMonth[];
  projects: OwnProject[]; events: OwnEvent[]; mentorships: EvolutionMentorship[];
  mentored: { series: EvolutionSeries[]; all: EvolutionMonth[]; people: MentoredSummary[] };
};

export function sumMonths(list: EvolutionMonth[][], months: string[]): EvolutionMonth[] {
  return months.map((month, i) => {
    const values: Record<string, number> = {};
    for (const ms of list) for (const [k, v] of Object.entries(ms[i]?.values ?? {})) values[k] = (values[k] ?? 0) + v;
    return { month, values };
  });
}

/** Ferramentas dos projetos em conjunto, pesadas pelas tarefas concluidas do mentorado em cada projeto. */
export function practicedTools(projects: { tools: string; done: number }[]): ToolCount[] {
  const tally = new Map<string, number>();
  for (const p of projects) if (p.done > 0) for (const t of p.tools.split(",").map((x) => x.trim()).filter(Boolean)) tally.set(t, (tally.get(t) ?? 0) + p.done);
  return [...tally].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
}

type Db = ReturnType<typeof getDb>;
const datesFrom = (db: Db) => async (sql: string, ...args: number[]) => ((await db.prepare(sql).all(...args)) as { d: string | null }[]).map((r) => r.d);
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

async function ownProjects(db: Db, u: number): Promise<OwnProject[]> {
  return ((await db.prepare(
    `SELECT p.id, p.title, p.status,
       (SELECT COUNT(*) FROM project_tasks t WHERE t.project_id = p.id AND t.status = 'done') AS tasks_done,
       (SELECT COUNT(*) FROM project_tasks t WHERE t.project_id = p.id) AS tasks_total,
       (SELECT COUNT(*) FROM project_applications pa WHERE pa.project_id = p.id AND pa.status = 'accepted') AS participants,
       (SELECT COUNT(*) FROM project_applications pa WHERE pa.project_id = p.id) AS applications,
       (SELECT COUNT(*) FROM project_deliveries d JOIN project_tasks t ON t.id = d.task_id WHERE t.project_id = p.id AND d.status = 'approved') AS deliveries
     FROM projects p WHERE p.owner_id = ? ORDER BY p.updated_at DESC, p.id DESC`
  ).all(u)) as Record<string, unknown>[])
    .map((r) => ({
      id: num(r.id), title: String(r.title), status: String(r.status), tasksDone: num(r.tasks_done), tasksTotal: num(r.tasks_total),
      participants: num(r.participants), applications: num(r.applications), deliveriesApproved: num(r.deliveries),
    }));
}

async function ownEvents(db: Db, u: number): Promise<OwnEvent[]> {
  return ((await db.prepare(
    `SELECT e.id, e.title, e.starts_at, e.status,
       (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id AND r.status = 'approved') AS confirmed,
       (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id AND r.status = 'approved' AND r.checked_in_at IS NOT NULL) AS present
     FROM events e WHERE e.owner_id = ? ORDER BY e.starts_at DESC`
  ).all(u)) as Record<string, unknown>[])
    .map((r) => ({ id: num(r.id), title: String(r.title), starts_at: String(r.starts_at), status: String(r.status), confirmed: num(r.confirmed), present: num(r.present) }));
}

async function ownMentorships(db: Db, u: number) {
  return ((await db.prepare(
    `SELECT m.id, m.mentee_id, u.name, m.status, m.created_at,
       (SELECT COUNT(*) FROM mentorship_meetings mm WHERE mm.mentorship_id = m.id AND mm.status = 'completed') AS meetings,
       (SELECT COALESCE(SUM(mm.duration_minutes), 0) FROM mentorship_meetings mm WHERE mm.mentorship_id = m.id AND mm.status = 'completed') AS minutes,
       (SELECT r.rating FROM reviews r WHERE r.kind = 'mentorship' AND r.mentorship_id = m.id AND r.author_id = m.mentor_id) AS my_rating
     FROM mentorships m JOIN users u ON u.id = m.mentee_id
     WHERE m.mentor_id = ? ORDER BY CASE m.status WHEN 'active' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END, m.created_at DESC`
  ).all(u)) as Record<string, unknown>[])
    .map((r) => ({
      id: num(r.id), menteeId: num(r.mentee_id), name: String(r.name), status: String(r.status), since: String(r.created_at).slice(0, 10),
      meetings: num(r.meetings), minutes: num(r.minutes), myRating: r.my_rating === null || r.my_rating === undefined ? null : num(r.my_rating),
    }));
}

type RelatedInput = {
  id: number; name: string; role: string; relation: "mentorship" | "company"; status: string; since: string;
  meetingDates: (string | null)[]; minutes: number; withGoals: boolean;
};

/** Resumo de uma pessoa so no que envolve o dono da pagina: encontros, metas (se pedido), projetos e eventos em conjunto e ferramentas. */
async function relatedPerson(db: Db, ownerId: number, ownerTools: Set<string>, p: RelatedInput, months: string[]): Promise<MentoredSummary> {
  const dates = datesFrom(db);
  const u = ownerId;
  const e = p.id;
  const goals = p.withGoals
    ? (await db.prepare(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN g.status = 'concluida' THEN 1 ELSE 0 END) AS done,
         (SELECT COUNT(*) FROM goal_steps s JOIN learning_goals g2 ON g2.id = s.goal_id WHERE g2.mentee_id = ? AND s.done = 1) AS steps_done,
         (SELECT COUNT(*) FROM goal_steps s JOIN learning_goals g2 ON g2.id = s.goal_id WHERE g2.mentee_id = ?) AS steps_total
       FROM learning_goals g WHERE g.mentee_id = ?`
    ).get(e, e, e)) as Record<string, unknown>
    : null;
  const member = (who: string) =>
    `(p.owner_id = ${who} OR EXISTS (SELECT 1 FROM project_applications pa WHERE pa.project_id = p.id AND pa.user_id = ${who} AND pa.status = 'accepted'))`;
  const joint = ((await db.prepare(
    `SELECT p.id, p.title, p.status, p.tools,
       (SELECT COUNT(*) FROM project_tasks t WHERE t.project_id = p.id AND t.assignee_id = ? AND t.status = 'done') AS my_done,
       (SELECT COUNT(*) FROM project_tasks t WHERE t.project_id = p.id AND t.assignee_id = ?) AS my_total,
       (SELECT COUNT(*) FROM project_deliveries d JOIN project_tasks t ON t.id = d.task_id WHERE t.project_id = p.id AND d.author_id = ? AND d.status = 'approved') AS deliveries
     FROM projects p WHERE ${member("?")} AND ${member("?")} ORDER BY p.updated_at DESC, p.id DESC`
  ).all(e, e, e, u, u, e, e)) as Record<string, unknown>[])
    .map((r) => ({ id: num(r.id), title: String(r.title), status: String(r.status), tools: String(r.tools ?? ""), myDone: num(r.my_done), myTotal: num(r.my_total), deliveriesApproved: num(r.deliveries) }));
  const attends = (who: string) =>
    `(e.owner_id = ${who} OR EXISTS (SELECT 1 FROM event_registrations r WHERE r.event_id = e.id AND r.user_id = ${who} AND r.status <> 'cancelled'))`;
  const jointEvents = ((await db.prepare(
    `SELECT e.id, e.title, e.starts_at,
       (SELECT r.checked_in_at FROM event_registrations r WHERE r.event_id = e.id AND r.user_id = ? AND r.status = 'approved') AS checked_in_at
     FROM events e WHERE ${attends("?")} AND ${attends("?")} ORDER BY e.starts_at DESC`
  ).all(e, u, u, e, e)) as Record<string, unknown>[])
    .map((r) => ({ id: num(r.id), title: String(r.title), starts_at: String(r.starts_at), present: !!r.checked_in_at, checkedIn: r.checked_in_at ? String(r.checked_in_at) : null }));
  const ids = (xs: { id: number }[]) => (xs.length ? xs.map((x) => x.id).join(",") : "0");
  const personSeries = {
    encontros: p.meetingDates,
    tarefas: await dates(`SELECT updated_at AS d FROM project_tasks WHERE assignee_id = ? AND status = 'done' AND project_id IN (${ids(joint)})`, e),
    entregas: await dates(
      `SELECT d.reviewed_at AS d FROM project_deliveries d JOIN project_tasks t ON t.id = d.task_id
       WHERE d.author_id = ? AND d.status = 'approved' AND t.project_id IN (${ids(joint)})`, e),
    presencas: jointEvents.map((x) => x.checkedIn).filter(Boolean),
  };
  const profile = await getProfile(e);
  const tools = profile.tools ?? [];
  const learnTools = profile.learnTools ?? [];
  return {
    id: e, name: p.name, role: p.role, relation: p.relation, status: p.status, since: p.since, meetings: p.meetingDates.length, minutes: p.minutes,
    goals: goals ? { total: num(goals.total), done: num(goals.done), stepsDone: num(goals.steps_done), stepsTotal: num(goals.steps_total) } : null,
    projects: joint.map((x) => ({ id: x.id, title: x.title, status: x.status, myDone: x.myDone, myTotal: x.myTotal, deliveriesApproved: x.deliveriesApproved })),
    events: jointEvents.map((x) => ({ id: x.id, title: x.title, starts_at: x.starts_at, present: x.present })),
    tools, learnTools, canTeach: learnTools.filter((t) => ownerTools.has(t)),
    practiced: practicedTools(joint.map((x) => ({ tools: x.tools, done: x.myDone }))),
    months: monthlyCounts(personSeries, months),
  };
}

async function ratingOf(db: Db, u: number): Promise<EvolutionNumber> {
  const rating = (await db.prepare(
    "SELECT COUNT(*) AS n, AVG(rating) AS avg FROM reviews WHERE kind = 'mentorship' AND subject_id = ? AND subject_role = 'mentor'"
  ).get(u)) as { n: number; avg: number | null };
  const n = num(rating.n);
  return {
    key: "nota", label: "Nota media dos mentorados",
    value: n >= REVIEW_MIN_SHOW ? (Math.round(num(rating.avg) * 10) / 10).toString().replace(".", ",") : "—",
    note: n >= REVIEW_MIN_SHOW ? count(n, "avaliacao", "avaliacoes") : `Aparece a partir de ${REVIEW_MIN_SHOW} avaliacoes`,
  };
}

const mentorshipItem = (x: Awaited<ReturnType<typeof ownMentorships>>[number]): EvolutionMentorship =>
  ({ id: x.id, name: x.name, status: x.status, since: x.since, meetings: x.meetings, minutes: x.minutes, myRating: x.myRating });

/** Evolucao de um mentor e dos seus mentorados, so no que envolve o mentor: para o proprio mentor e para o admin. */
export async function mentorEvolution(mentorId: number, now = new Date()): Promise<MentorEvolution> {
  const db = getDb();
  const u = mentorId;
  const dates = datesFrom(db);
  const months = lastMonths(now);

  const series = {
    encontros: await dates(
      `SELECT mm.scheduled_at AS d FROM mentorship_meetings mm JOIN mentorships m ON m.id = mm.mentorship_id
       WHERE m.mentor_id = ? AND mm.status = 'completed'`, u),
    mentorias: await dates("SELECT completed_at AS d FROM mentorships WHERE mentor_id = ? AND completed_at IS NOT NULL", u),
    presencas: await dates(
      `SELECT r.checked_in_at AS d FROM event_registrations r JOIN events e ON e.id = r.event_id
       WHERE e.owner_id = ? AND r.status = 'approved' AND r.checked_in_at IS NOT NULL`, u),
    tarefas: await dates("SELECT t.updated_at AS d FROM project_tasks t JOIN projects p ON p.id = t.project_id WHERE p.owner_id = ? AND t.status = 'done'", u),
    certificados: await dates("SELECT issued_at AS d FROM certificates WHERE issued_by = ? AND revoked_at IS NULL", u),
  };

  const mentorships = await ownMentorships(db, u);
  const projects = await ownProjects(db, u);
  const events = await ownEvents(db, u);

  const mentorTools = new Set((await getProfile(u)).tools ?? []);
  const people: MentoredSummary[] = [];
  for (const m of mentorships.filter((x) => x.status === "active" || x.status === "completed")) {
    people.push(await relatedPerson(db, u, mentorTools, {
      id: m.menteeId, name: m.name, role: "mentee", relation: "mentorship", status: m.status, since: m.since, minutes: m.minutes,
      meetingDates: await dates("SELECT scheduled_at AS d FROM mentorship_meetings WHERE mentorship_id = ? AND status = 'completed'", m.id),
      withGoals: m.status === "active",
    }, months));
  }

  const goalsReached = num(((await db.prepare(
    `SELECT COUNT(*) AS n FROM learning_goals WHERE status = 'concluida'
     AND mentee_id IN (SELECT mentee_id FROM mentorships WHERE mentor_id = ? AND status IN ('active','completed'))`
  ).get(u)) as { n: number }).n);
  const minutes = mentorships.reduce((s, m) => s + m.minutes, 0);
  const tasksDone = projects.reduce((s, p) => s + p.tasksDone, 0);
  const tasksTotal = projects.reduce((s, p) => s + p.tasksTotal, 0);

  const numbers: EvolutionNumber[] = [
    { key: "mentorados", label: "Mentorados ativos", value: String(mentorships.filter((m) => m.status === "active").length), note: count(mentorships.filter((m) => m.status === "completed").length, "mentoria concluida", "mentorias concluidas") },
    { key: "horas", label: "Horas de mentoria", value: hours(minutes), note: count(series.encontros.length, "encontro concluido", "encontros concluidos") },
    { key: "metas", label: "Metas atingidas pelos mentorados", value: String(goalsReached) },
    { key: "eventos", label: "Eventos organizados", value: String(events.length), note: count(series.presencas.length, "presenca", "presencas") },
    { key: "projetos", label: "Projetos", value: String(projects.length), note: `${tasksDone}/${tasksTotal} tarefas feitas` },
    { key: "certificados", label: "Certificados emitidos", value: String(series.certificados.length) },
    await ratingOf(db, u),
  ];

  return {
    numbers, series: MENTOR_SERIES, months: monthlyCounts(series, months), projects, events,
    mentorships: mentorships.map(mentorshipItem),
    mentored: { series: MENTORED_SERIES, all: sumMonths(people.map((p) => p.months), months), people },
  };
}

export const COMPANY_SERIES: EvolutionSeries[] = [
  { key: "encontros", label: "Encontros concluidos", color: "#f472b6" },
  { key: "candidaturas", label: "Candidaturas recebidas", color: "#fb923c" },
  { key: "tarefas", label: "Tarefas nos seus projetos", color: "#34d399" },
  { key: "presencas", label: "Presencas nos seus eventos", color: "#7dd3fc" },
];
export const OPPORTUNITY_TYPES: Record<string, [string, string]> = { vaga: ["vaga", "vagas"], open_source: ["open source", "open source"], evento: ["evento", "eventos"] };
export type EvolutionOpportunity = { id: number; title: string; type: string; created_at: string };
export type CompanyEvolution = {
  numbers: EvolutionNumber[]; series: EvolutionSeries[]; months: EvolutionMonth[];
  projects: OwnProject[]; events: OwnEvent[]; opportunities: EvolutionOpportunity[]; mentorships: EvolutionMentorship[];
  network: { series: EvolutionSeries[]; all: EvolutionMonth[]; people: MentoredSummary[] };
};

/** Evolucao de uma empresa e da sua rede ativa, so no que envolve a empresa: para a propria empresa e para o admin. */
export async function companyEvolution(companyId: number, now = new Date()): Promise<CompanyEvolution> {
  const db = getDb();
  const u = companyId;
  const dates = datesFrom(db);
  const months = lastMonths(now);

  const companyMeetings = (await db.prepare(
    `SELECT cm.scheduled_at AS d, cm.duration_minutes AS minutes, l.member_id FROM company_meetings cm JOIN company_links l ON l.id = cm.company_link_id
     WHERE l.company_id = ? AND cm.status = 'completed'`
  ).all(u)) as { d: string; minutes: number; member_id: number }[];
  const mentorshipMeetings = (await db.prepare(
    `SELECT mm.scheduled_at AS d, mm.mentorship_id FROM mentorship_meetings mm JOIN mentorships m ON m.id = mm.mentorship_id
     WHERE m.mentor_id = ? AND mm.status = 'completed'`
  ).all(u)) as { d: string; mentorship_id: number }[];

  const series = {
    encontros: [...companyMeetings.map((x) => x.d), ...mentorshipMeetings.map((x) => x.d)],
    candidaturas: await dates("SELECT pa.created_at AS d FROM project_applications pa JOIN projects p ON p.id = pa.project_id WHERE p.owner_id = ?", u),
    tarefas: await dates("SELECT t.updated_at AS d FROM project_tasks t JOIN projects p ON p.id = t.project_id WHERE p.owner_id = ? AND t.status = 'done'", u),
    presencas: await dates(
      `SELECT r.checked_in_at AS d FROM event_registrations r JOIN events e ON e.id = r.event_id
       WHERE e.owner_id = ? AND r.status = 'approved' AND r.checked_in_at IS NOT NULL`, u),
  };

  const mentorships = await ownMentorships(db, u);
  const projects = await ownProjects(db, u);
  const events = await ownEvents(db, u);
  const opportunities = ((await db.prepare("SELECT id, title, type, created_at FROM opportunities WHERE owner_id = ? ORDER BY created_at DESC, id DESC").all(u)) as Record<string, unknown>[])
    .map((r) => ({ id: num(r.id), title: String(r.title), type: String(r.type), created_at: String(r.created_at) }));
  const links = ((await db.prepare(
    `SELECT l.member_id, u.name, u.role, l.created_at FROM company_links l JOIN users u ON u.id = l.member_id
     WHERE l.company_id = ? AND l.status = 'active' ORDER BY u.name`
  ).all(u)) as Record<string, unknown>[])
    .map((r) => ({ id: num(r.member_id), name: String(r.name), role: String(r.role), since: String(r.created_at).slice(0, 10) }));

  const companyTools = new Set((await getProfile(u)).tools ?? []);
  const meetingsWith = (id: number) => companyMeetings.filter((x) => num(x.member_id) === id);
  const people: MentoredSummary[] = [];
  const seen = new Set<number>();
  for (const m of mentorships.filter((x) => x.status === "active" || x.status === "completed")) {
    const extra = meetingsWith(m.menteeId);
    seen.add(m.menteeId);
    people.push(await relatedPerson(db, u, companyTools, {
      id: m.menteeId, name: m.name, role: "mentee", relation: "mentorship", status: m.status, since: m.since,
      minutes: m.minutes + extra.reduce((s, x) => s + num(x.minutes), 0),
      meetingDates: [...mentorshipMeetings.filter((x) => num(x.mentorship_id) === m.id).map((x) => x.d), ...extra.map((x) => x.d)],
      withGoals: m.status === "active",
    }, months));
  }
  for (const l of links.filter((x) => !seen.has(x.id))) {
    const ms = meetingsWith(l.id);
    people.push(await relatedPerson(db, u, companyTools, {
      id: l.id, name: l.name, role: l.role, relation: "company", status: "active", since: l.since,
      minutes: ms.reduce((s, x) => s + num(x.minutes), 0), meetingDates: ms.map((x) => x.d), withGoals: false,
    }, months));
  }

  const minutes = companyMeetings.reduce((s, x) => s + num(x.minutes), 0) + mentorships.reduce((s, m) => s + m.minutes, 0);
  const tasksDone = projects.reduce((s, p) => s + p.tasksDone, 0);
  const tasksTotal = projects.reduce((s, p) => s + p.tasksTotal, 0);
  const accepted = projects.reduce((s, p) => s + p.participants, 0);
  const mentors = people.filter((p) => p.role === "mentor").length;
  const byType = Object.entries(OPPORTUNITY_TYPES)
    .map(([k, [one, many]]) => [opportunities.filter((o) => o.type === k).length, one, many] as const)
    .filter(([n]) => n > 0).map(([n, one, many]) => count(n, one, many)).join(" · ");

  const numbers: EvolutionNumber[] = [
    { key: "rede", label: "Pessoas na rede", value: String(people.length), note: `${count(mentors, "mentor", "mentores")} · ${count(people.length - mentors, "mentorado", "mentorados")}` },
    { key: "horas", label: "Horas de encontro", value: hours(minutes), note: count(series.encontros.length, "encontro concluido", "encontros concluidos") },
    { key: "projetos", label: "Projetos", value: String(projects.length), note: `${tasksDone}/${tasksTotal} tarefas feitas` },
    { key: "candidaturas", label: "Candidaturas recebidas", value: String(series.candidaturas.length), note: count(accepted, "participante aceito", "participantes aceitos") },
    { key: "eventos", label: "Eventos organizados", value: String(events.length), note: count(series.presencas.length, "presenca", "presencas") },
    { key: "oportunidades", label: "Oportunidades publicadas", value: String(opportunities.length), ...(byType ? { note: byType } : {}) },
    { ...(await ratingOf(db, u)), label: "Nota media recebida" },
  ];

  return {
    numbers, series: COMPANY_SERIES, months: monthlyCounts(series, months), projects, events, opportunities,
    mentorships: mentorships.map(mentorshipItem),
    network: { series: MENTORED_SERIES, all: sumMonths(people.map((p) => p.months), months), people },
  };
}
