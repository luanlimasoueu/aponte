import { getDb, getProfile, notify } from "./db";
import { emailUser } from "./user-email";
import { canViewProject } from "./matching";

export const OPPORTUNITY_ALERT_MAX = 50;
export const OPPORTUNITY_EMAILS_PER_DAY = 3;
const LINK_PREFIX = "/oportunidades#oportunidade-";

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

// datetime('now') grava "AAAA-MM-DD HH:MM:SS" em UTC.
const dayAgo = (now: number) => new Date(now - 24 * 60 * 60 * 1000).toISOString().slice(0, 19).replace("T", " ");

const PROJECT_LINK_SUFFIX = "#projeto-compativel";
export const projectAlertLink = (id: number) => `/projetos/${id}${PROJECT_LINK_SUFFIX}`;

type Alert = { ownerId: number; skills: string; link: string; body: (common: string[]) => string; subject: string; button: string };

/**
 * Avisa no sino os mentorados ativos que dominam pelo menos uma das skills pedidas
 * (ate 50, primeiro quem tem mais em comum). E-mail so para quem quer e-mails de rede,
 * ate 3 por dia somando oportunidades e projetos.
 */
async function alertMentees(a: Alert, canSee: (menteeId: number) => boolean, now: number): Promise<{ notified: number[]; emailed: number[] }> {
  const db = getDb();
  const wanted = new Set(a.skills.split(",").map(norm).filter(Boolean));
  if (wanted.size === 0) return { notified: [], emailed: [] };

  const rows = (await db.prepare(
    `SELECT u.id FROM users u
     WHERE u.role = 'mentee' AND u.account_status = 'active' AND u.id <> ?
       AND NOT EXISTS (SELECT 1 FROM user_blocks b WHERE (b.blocker_id = ? AND b.blocked_id = u.id) OR (b.blocker_id = u.id AND b.blocked_id = ?))`
  ).all(a.ownerId, a.ownerId, a.ownerId)) as unknown as { id: number }[];

  const matches: { id: number; common: string[] }[] = [];
  for (const r of rows) {
    if (!canSee(Number(r.id))) continue;
    const common = ((await getProfile(Number(r.id))).tools ?? []).filter((t) => wanted.has(norm(t)));
    if (common.length > 0) matches.push({ id: Number(r.id), common });
  }
  matches.sort((x, y) => y.common.length - x.common.length || x.id - y.id);

  const since = dayAgo(now);
  const result = { notified: [] as number[], emailed: [] as number[] };
  for (const m of matches.slice(0, OPPORTUNITY_ALERT_MAX)) {
    const sent = (await db.prepare(
      "SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND (link LIKE ? OR link LIKE ?) AND created_at > ?"
    ).get(m.id, `${LINK_PREFIX}%`, `/projetos/%${PROJECT_LINK_SUFFIX}`, since)) as { n: number };
    const body = a.body(m.common);
    await notify(m.id, body, a.link);
    result.notified.push(m.id);
    if (Number(sent.n) < OPPORTUNITY_EMAILS_PER_DAY) {
      await emailUser(m.id, a.subject, `${body}. Entre na Ponte para ver os detalhes.`, a.button, a.link, "network");
      result.emailed.push(m.id);
    }
  }
  return result;
}

export async function alertMatchingMentees(
  opp: { id: number; ownerId: number; title: string; skills: string },
  now = Date.now()
): Promise<{ notified: number[]; emailed: number[] }> {
  const owner = (await getDb().prepare("SELECT public_profile_consent FROM users WHERE id = ?").get(opp.ownerId)) as { public_profile_consent: number } | undefined;
  if (!owner || Number(owner.public_profile_consent) !== 1) return { notified: [], emailed: [] };
  return alertMentees({
    ownerId: opp.ownerId, skills: opp.skills, link: `${LINK_PREFIX}${opp.id}`,
    body: (common) => `Nova oportunidade compativel: ${opp.title} (${common.join(", ")})`,
    subject: `Nova oportunidade: ${opp.title}`, button: "Ver oportunidade",
  }, () => true, now);
}

/**
 * Avisa uma unica vez por projeto, quando ele fica publico e aberto para participacao,
 * os mentorados que dominam pelo menos uma das ferramentas e podem ver o projeto.
 */
export async function alertProjectMatches(projectId: number, now = Date.now()): Promise<{ notified: number[]; emailed: number[] }> {
  const db = getDb();
  const none = { notified: [], emailed: [] };
  const p = (await db.prepare("SELECT id, owner_id, kind, title, tools, status, visibility FROM projects WHERE id = ?").get(projectId)) as
    { id: number; owner_id: number; kind: string; title: string; tools: string; status: string; visibility: string } | undefined;
  if (!p || p.status !== "aberto" || p.visibility !== "public") return none;
  const link = projectAlertLink(Number(p.id));
  if (await db.prepare("SELECT 1 FROM notifications WHERE link = ?").get(link)) return none;
  const access = { ownerId: Number(p.owner_id), kind: p.kind, visibility: p.visibility, status: p.status };
  return alertMentees({
    ownerId: Number(p.owner_id), skills: p.tools, link,
    body: (common) => `Novo projeto compativel: ${p.title} (${common.join(", ")})`,
    subject: `Novo projeto: ${p.title}`, button: "Ver projeto",
  }, (id) => canViewProject({ id, role: "mentee" }, access, { grantedMentorIds: [], participantIds: [] }), now);
}
