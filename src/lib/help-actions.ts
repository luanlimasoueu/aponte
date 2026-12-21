"use server";

import { isAdmin, getSessionUser } from "./auth";
import { alertAdmin } from "./admin-alert";
import { audit, getDb, notify } from "./db";
import { HELP_ANSWER_MAX, HELP_HUMAN_LIMIT, HELP_LIMIT, HELP_MAX, HELP_SITE_LIMIT, askGemini, helpProblem, loadKnowledge, type HelpReply } from "./help";
import { blockedFor, recordAttempt } from "./rate-limit";
import { back, clientIp, siteUrl } from "./session";
import { emailUser } from "./user-email";

const clean = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max + 1);

export async function askHelp(question: string): Promise<HelpReply> {
  const q = clean(question, HELP_MAX);
  const problem = helpProblem(q);
  if (problem) return { kind: "error", message: problem };
  const user = await getSessionUser();
  const limit = { action: "help_ai", subject: user ? `user:${user.id}` : `ip:${await clientIp()}`, ...HELP_LIMIT };
  const wait = await blockedFor([limit]);
  if (wait) return { kind: "unknown", reason: "limit", message: `Você fez muitas perguntas em pouco tempo. Aguarde ${wait} minuto${wait > 1 ? "s" : ""} para perguntar de novo.` };
  if (await blockedFor([HELP_SITE_LIMIT])) return { kind: "unknown", reason: "unavailable" };
  await recordAttempt(limit.action, [limit.subject]);
  await recordAttempt(HELP_SITE_LIMIT.action, [HELP_SITE_LIMIT.subject]);
  return askGemini(q, await loadKnowledge(await siteUrl()));
}

export async function requestHumanHelp(question: string): Promise<{ ok?: boolean; error?: string }> {
  const user = await getSessionUser();
  if (!user) return { error: "Entre na sua conta para esperar a resposta da equipe." };
  const q = clean(question, HELP_MAX);
  const problem = helpProblem(q);
  if (problem) return { error: problem };
  const limit = { action: "help_human", subject: `user:${user.id}`, ...HELP_HUMAN_LIMIT };
  if (await blockedFor([limit])) return { error: `Você já enviou ${HELP_HUMAN_LIMIT.max} perguntas para a equipe hoje. Tente de novo amanhã ou use o e-mail.` };
  await recordAttempt(limit.action, [limit.subject]);
  const r = await getDb().prepare("INSERT INTO help_questions (user_id, question) VALUES (?,?)").run(user.id, q);
  await audit(user.id, "help.requested", "help_question", Number(r.lastInsertRowid));
  await alertAdmin(`Nova duvida no chat de ${user.name}`);
  return { ok: true };
}

export async function adminAnswerHelp(formData: FormData) {
  if (!(await isAdmin())) back("/admin/login", "error", "Entre como administrador.");
  const id = Number(formData.get("id"));
  const answer = String(formData.get("answer") ?? "").trim();
  if (!answer) back("/admin/duvidas", "error", "Escreva a resposta.");
  if (answer.length > HELP_ANSWER_MAX) back("/admin/duvidas", "error", `Resposta: use no maximo ${HELP_ANSWER_MAX} caracteres.`);
  const row = (await getDb().prepare("SELECT user_id FROM help_questions WHERE id = ? AND status = 'open'").get(id)) as { user_id: number } | undefined;
  if (!row) back("/admin/duvidas", "error", "Pergunta nao encontrada ou ja respondida.");
  const done = await getDb()
    .prepare("UPDATE help_questions SET status = 'answered', answer = ?, answered_at = datetime('now') WHERE id = ? AND status = 'open'")
    .run(answer, id);
  if (!Number(done.changes)) back("/admin/duvidas", "error", "Pergunta ja respondida.");
  await audit(null, "help.answered", "help_question", id);
  await notify(row!.user_id, "A equipe da Ponte respondeu a sua duvida.", "/duvidas#minhas-perguntas");
  await emailUser(row!.user_id, "a equipe respondeu a sua duvida", "A equipe da Ponte respondeu a pergunta que voce enviou pelo chat de duvidas. Entre na Ponte para ler a resposta.", "Ver resposta", "/duvidas#minhas-perguntas", "essential");
  back("/admin/duvidas", "msg", "Resposta enviada. A pessoa foi avisada no sino e por e-mail.");
}
