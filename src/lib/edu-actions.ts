"use server";

import { redirect } from "next/navigation";
import { bareUrl } from "./url";
import { audit, getDb, getProfile, notify, saveProfile, type Profile, type Project } from "./db";
import { back, csv, one, pick, requireUser, requireVerified, safeReturn, str } from "./session";
import {
  AREAS, COMPANY_TYPES, DIFFICULTIES, HELP_TYPES, MENTEE_LEVELS, MENTOR_LEVELS, MODALITIES, OPPORTUNITY_TYPES,
  PERIODS, PROJECT_KINDS, PROJECT_STATUS, PROJECT_VISIBILITY, SECTORS, SESSION_DURATIONS, TOOLS, UFS, WEEKDAYS, WEEKLY_HOURS,
  visibilityColumns, type ProjectVisibility,
} from "./catalog";
import { getProjectForViewer } from "./projects";
import {
  FUNCTION_MAX, TASK_LIMIT, TASK_MAX, TASK_STATUS, TASK_TEXT_MAX, canCreateFor, canDeleteTask, canDeliver, canReview, getTask, isCoord,
  releaseMember, statusesFor, taskContext, taskProblem, type TaskStatus,
} from "./project-tasks";
import { blockedFor, recordAttempt, tooManyMessage } from "./rate-limit";
import { alertAdmin, ROLE_PT } from "./admin-alert";
import { emailUser } from "./user-email";
import { alertProjectMatches } from "./opportunity-alerts";

const URL_RE = /^https?:\/\/[^\s]+$/i;

const DOMAIN_RE = /^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?([/?#]\S*)?$/i;

/** Accepts "empresa.com.br" or "https://empresa.com.br" and stores it without the scheme. */
function optionalUrl(formData: FormData, key: string, label: string, ret: string): string {
  const v = str(formData, key, 300);
  if (!v) return "";
  if (!/^https?:\/\//i.test(v)) {
    if (!DOMAIN_RE.test(v)) back(ret, "error", `${label}: informe um endereco valido, por exemplo empresa.com.br`);
  } else if (!URL_RE.test(v)) {
    back(ret, "error", `${label}: informe um endereco valido, por exemplo empresa.com.br`);
  }
  return bareUrl(v);
}

// ---------------- Perfil detalhado ----------------

export async function saveDetailedProfile(formData: FormData) {
  const user = await requireUser();
  const ret = "/perfil";
  const current = await getProfile(user.id);
  const common: Profile = {
    city: str(formData, "city", 80),
    state: one(formData, "state", UFS),
    linkedin: optionalUrl(formData, "linkedin", "LinkedIn", ret),
    github: optionalUrl(formData, "github", "GitHub", ret),
    portfolio: optionalUrl(formData, "portfolio", "Portfolio", ret),
  };
  let data: Profile;
  if (user.role === "company") {
    data = {
      ...current, ...common,
      companyType: one(formData, "companyType", COMPANY_TYPES),
      sector: one(formData, "sector", SECTORS),
      website: optionalUrl(formData, "website", "Site", ret),
      cnpj: str(formData, "cnpj", 20),
      responsible: str(formData, "responsible", 120),
      responsibleRole: str(formData, "responsibleRole", 120),
      phone: str(formData, "phone", 30),
      companySize: str(formData, "companySize", 60),
    };
    if (!data.responsible) back(ret, "error", "Informe o nome da pessoa responsavel pela empresa.");
  } else {
    const tools = pick(formData, "tools", TOOLS);
    const days = pick(formData, "days", WEEKDAYS);
    const periods = pick(formData, "periods", PERIODS);
    data = {
      ...current, ...common,
      tools,
      toolsOther: str(formData, "toolsOther", 200),
      areas: pick(formData, "areas", AREAS),
      days, periods,
      modality: one(formData, "modality", MODALITIES),
      weeklyHours: one(formData, "weeklyHours", WEEKLY_HOURS),
    };
    if (user.role === "mentor") {
      Object.assign(data, {
        help: pick(formData, "help", HELP_TYPES),
        level: one(formData, "level", MENTOR_LEVELS),
        sessionDuration: one(formData, "sessionDuration", SESSION_DURATIONS),
        maxMentees: str(formData, "maxMentees", 3),
      });
      if (!tools.length) back(ret, "error", "Selecione pelo menos uma ferramenta que voce domina.");
      if (!data.help?.length) back(ret, "error", "Selecione pelo menos um tipo de ajuda que voce oferece.");
    } else {
      Object.assign(data, {
        learnTools: pick(formData, "learnTools", TOOLS),
        level: one(formData, "level", MENTEE_LEVELS),
        goals: str(formData, "goals", 1000),
      });
      if (!tools.length && formData.get("noTools") !== "on" && !data.learnTools?.length) {
        back(ret, "error", "Selecione as ferramentas que voce conhece, as que quer aprender, ou marque que ainda nao conhece nenhuma.");
      }
    }
    if (!days.length || !periods.length) back(ret, "error", "Informe pelo menos um dia e um periodo de disponibilidade.");
  }
  await saveProfile(user.id, data);
  const skills = user.role === "company" ? str(formData, "skills", 300) : csv([...(data.tools ?? []), ...(data.toolsOther ? [data.toolsOther] : [])]);
  await getDb()
    .prepare("UPDATE users SET headline = ?, bio = ?, skills = ?, show_email = ? WHERE id = ?")
    .run(str(formData, "headline", 160), str(formData, "bio", 2000), skills, formData.get("show_email") === "on" ? 1 : 0, user.id);
  if (user.role === "mentor" || user.role === "company") {
    await getDb().prepare("UPDATE users SET signature_name = ? WHERE id = ?").run(str(formData, "signature_name", 60), user.id);
  }
  await audit(user.id, "profile.updated", "user", user.id);
  await alertAdmin(`Cadastro atualizado: ${user.name} (${ROLE_PT[user.role] ?? user.role})`);
  back(ret, "msg", "Perfil salvo. Ele ja e usado no calculo de compatibilidade.");
}

// ---------------- Projetos ----------------

const KINDS_BY_ROLE: Record<string, string[]> = {
  mentee: ["particular", "open_source"],
  mentor: ["open_source", "educacional"],
  company: ["empresarial", "educacional"],
};

export async function createProject(formData: FormData) {
  const user = await requireUser();
  const ret = "/projetos/novo";
  requireVerified(user, ret);
  const kind = one(formData, "kind", Object.keys(PROJECT_KINDS));
  if (!KINDS_BY_ROLE[user.role]?.includes(kind)) back(ret, "error", "Este tipo de projeto nao esta disponivel para o seu perfil.");
  const title = str(formData, "title", 140);
  const description = str(formData, "description", 4000);
  if (title.length < 3) back(ret, "error", "Informe um nome para o projeto (minimo 3 caracteres).");
  if (description.length < 10) back(ret, "error", "Descreva o projeto em pelo menos 10 caracteres.");
  const tools = pick(formData, "tools", TOOLS);
  if (!tools.length) back(ret, "error", "Selecione pelo menos uma ferramenta usada no projeto.");
  const slotsText = str(formData, "slots");
  const slots = slotsText ? Number(slotsText) : null;
  if (slots !== null && (!Number.isInteger(slots) || slots < 1 || slots > 500)) back(ret, "error", "Vagas deve ser um numero inteiro maior que zero.");
  const repo = optionalUrl(formData, "repo_url", "Repositorio", ret);
  if (kind === "open_source" && !repo) back(ret, "error", "Projetos open source precisam do link do repositorio.");
  const visibilityKey = (one(formData, "visibility", Object.keys(PROJECT_VISIBILITY)) || "public") as ProjectVisibility;
  const { visibility, open_contribution } = visibilityColumns(visibilityKey);
  const status = formData.get("draft") === "on" ? "rascunho" : "aberto";
  const result = await getDb()
    .prepare(
      `INSERT INTO projects (owner_id, kind, title, summary, description, goals, tools, areas, difficulty, opportunity_type,
         modality, weekly_hours, starts_on, ends_on, slots, repo_url, help_needed, status, visibility, open_contribution)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    )
    .run(
      user.id, kind, title, str(formData, "summary", 240), description, str(formData, "goals", 1000),
      csv(tools), csv(pick(formData, "areas", AREAS)), one(formData, "difficulty", DIFFICULTIES),
      one(formData, "opportunity_type", OPPORTUNITY_TYPES), one(formData, "modality", MODALITIES),
      one(formData, "weekly_hours", WEEKLY_HOURS), str(formData, "starts_on", 10), str(formData, "ends_on", 10),
      slots, repo, str(formData, "help_needed", 500), status, visibility, open_contribution
    );
  const id = Number(result.lastInsertRowid);
  await audit(user.id, "project.created", "project", id);
  await alertAdmin(`Novo projeto: "${title}", de ${user.name}`);
  await alertProjectMatches(id);
  back(`/projetos/${id}`, "msg", `Projeto criado com visibilidade "${PROJECT_VISIBILITY[visibilityKey].label}". Convide mentores e mentorados na lateral.`);
}

async function ownProject(id: number, userId: number): Promise<Project | null> {
  return (await getDb().prepare("SELECT * FROM projects WHERE id = ? AND owner_id = ?").get(id, userId) as Project | undefined) ?? null;
}

export async function updateProjectStatus(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("project_id"));
  const ret = `/projetos/${id}`;
  const project = await ownProject(id, user.id);
  if (!project) back("/projetos", "error", "Projeto nao encontrado.");
  const status = one(formData, "status", Object.keys(PROJECT_STATUS));
  if (!status) back(ret, "error", "Status invalido.");
  await getDb().prepare("UPDATE projects SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
  await audit(user.id, "project.status", "project", id);
  await alertProjectMatches(id);
  back(ret, "msg", `Status atualizado para "${PROJECT_STATUS[status as keyof typeof PROJECT_STATUS]}".`);
}

export async function updateProjectVisibility(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("project_id"));
  const ret = `/projetos/${id}`;
  const project = await ownProject(id, user.id);
  if (!project) back("/projetos", "error", "Projeto nao encontrado.");
  const key = one(formData, "visibility", Object.keys(PROJECT_VISIBILITY)) as ProjectVisibility | "";
  if (!key) back(ret, "error", "Visibilidade invalida.");
  const { visibility, open_contribution } = visibilityColumns(key as ProjectVisibility);
  await getDb().prepare("UPDATE projects SET visibility = ?, open_contribution = ?, updated_at = datetime('now') WHERE id = ?").run(visibility, open_contribution, id);
  await audit(user.id, "project.visibility", "project", id);
  await alertProjectMatches(id);
  back(ret, "msg", `Visibilidade atualizada para "${PROJECT_VISIBILITY[key as ProjectVisibility].label}".`);
}

export async function removeProjectParticipant(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("project_id"));
  const memberId = Number(formData.get("user_id"));
  const ret = `/projetos/${id}`;
  const project = await ownProject(id, user.id);
  if (!project) back("/projetos", "error", "Projeto nao encontrado.");
  const res = await getDb()
    .prepare("UPDATE project_applications SET status = 'rejected' WHERE project_id = ? AND user_id = ? AND status = 'accepted'")
    .run(id, memberId);
  if (!Number(res.changes)) back(ret, "error", "Participante nao encontrado.");
  await releaseMember(id, memberId);
  await notify(memberId, `Voce foi removido(a) do projeto "${project!.title}" por ${user.name}.`, "/meus-projetos");
  await audit(user.id, "project.participant_removed", "project", id);
  back(ret, "msg", "Participante removido do projeto.");
}

export async function deleteProject(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("project_id"));
  const ret = safeReturn(str(formData, "return"), `/projetos/${id}`);
  const project = await ownProject(id, user.id);
  if (!project) back("/meus-projetos", "error", "Projeto nao encontrado ou voce nao e a pessoa responsavel.");
  if (formData.get("confirm") !== "1") back(ret, "error", "Marque a confirmacao para excluir o projeto.");
  const db = getDb();
  const people = (await db.prepare(
    `SELECT user_id FROM project_applications WHERE project_id = ? AND status IN ('pending','accepted')
     UNION SELECT mentor_id FROM project_access WHERE project_id = ? AND revoked_at IS NULL
     UNION SELECT mentor_id FROM project_mentor_invites WHERE project_id = ?
     UNION SELECT user_id FROM project_member_invites WHERE project_id = ?`
  ).all(id, id, id, id)) as unknown as { user_id: number }[];
  await db.prepare("DELETE FROM project_deliveries WHERE task_id IN (SELECT id FROM project_tasks WHERE project_id = ?)").run(id);
  await db.prepare("DELETE FROM project_tasks WHERE project_id = ?").run(id);
  await db.prepare("DELETE FROM attachments WHERE project_id = ?").run(id);
  await db.prepare("DELETE FROM projects WHERE id = ?").run(id);
  for (const p of people) await notify(p.user_id, `O projeto "${project!.title}" foi excluido por ${user.name}.`, "/meus-projetos");
  await audit(user.id, "project.delete", "project", id);
  await alertAdmin(`Projeto excluido: "${project!.title}" por ${user.name} (${ROLE_PT[user.role] ?? user.role})`);
  back("/meus-projetos", "msg", `Projeto "${project!.title}" excluido.`);
}

export async function grantProjectAccess(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("project_id"));
  const mentorId = Number(formData.get("mentor_id"));
  const ret = `/projetos/${id}`;
  requireVerified(user, ret);
  const project = await ownProject(id, user.id);
  if (!project) back("/projetos", "error", "Projeto nao encontrado.");
  const linked = await getDb()
    .prepare(
      `SELECT u.id, u.name FROM mentorships m JOIN users u ON u.id = m.mentor_id
       WHERE m.mentor_id = ? AND m.mentee_id = ? AND m.status = 'active' AND u.role = 'mentor'`
    )
    .get(mentorId, user.id) as { id: number; name: string } | undefined;
  if (!linked) back(ret, "error", "So e possivel autorizar mentores com mentoria ativa com voce.");
  await getDb()
    .prepare(
      `INSERT INTO project_access (project_id, mentor_id) VALUES (?,?)
       ON CONFLICT(project_id, mentor_id) DO UPDATE SET revoked_at = NULL, granted_at = datetime('now')`
    )
    .run(id, mentorId);
  await audit(user.id, "project.access_granted", "project", id);
  await alertAdmin(`Nova conexao: ${user.name} compartilhou o projeto "${project!.title}" com ${linked!.name}`);
  await notify(mentorId, `${user.name} compartilhou o projeto "${project!.title}" com voce.`, ret);
  back(ret, "msg", `${linked!.name} agora pode ver e comentar este projeto.`);
}

export async function inviteProjectMentor(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("project_id"));
  const mentorId = Number(formData.get("mentor_id"));
  const ret = `/projetos/${id}`;
  requireVerified(user, ret);
  const project = await ownProject(id, user.id);
  if (!project) back("/projetos", "error", "Projeto nao encontrado.");
  const db = getDb();
  const mentor = (await db.prepare("SELECT id, name FROM users WHERE id = ? AND role = 'mentor' AND account_status = 'active'").get(mentorId)) as { id: number; name: string } | undefined;
  if (!mentor || mentor.id === user.id) back(ret, "error", "Escolha um mentor para convidar.");
  const granted = await db.prepare("SELECT 1 FROM project_access WHERE project_id = ? AND mentor_id = ? AND revoked_at IS NULL").get(id, mentorId);
  if (granted) back(ret, "error", `${mentor!.name} ja ajuda neste projeto.`);
  const res = await db.prepare(
    "INSERT INTO project_mentor_invites (project_id, mentor_id, message) VALUES (?,?,?) ON CONFLICT(project_id, mentor_id) DO NOTHING"
  ).run(id, mentorId, str(formData, "message", 500));
  if (!Number(res.changes)) back(ret, "error", `Voce ja convidou ${mentor!.name}. Aguarde a resposta.`);
  await notify(mentorId, `${user.name} convidou voce para ajudar no projeto "${project!.title}".`, "/meus-projetos");
  await emailUser(mentorId, `${user.name} convidou voce para ajudar em um projeto`, `${user.name} convidou voce para ser mentor do projeto "${project!.title}" na Ponte. Entre no site para aceitar ou recusar.`, "Ver convite", "/meus-projetos", "network");
  await audit(user.id, "project.mentor_invited", "project", id);
  await alertAdmin(`Novo convite: ${user.name} convidou ${mentor!.name} para o projeto "${project!.title}"`);
  back(ret, "msg", `Convite enviado para ${mentor!.name}. Voce recebe um aviso quando ele responder.`);
}

export async function respondProjectMentorInvite(formData: FormData) {
  const user = await requireUser();
  const inviteId = Number(formData.get("invite_id"));
  const accept = str(formData, "decision") === "accept";
  const db = getDb();
  const inv = (await db.prepare(
    `SELECT i.project_id, p.title, p.owner_id FROM project_mentor_invites i JOIN projects p ON p.id = i.project_id
     WHERE i.id = ? AND i.mentor_id = ?`
  ).get(inviteId, user.id)) as { project_id: number; title: string; owner_id: number } | undefined;
  if (!inv) back("/meus-projetos", "error", "Convite nao encontrado.");
  await db.prepare("DELETE FROM project_mentor_invites WHERE id = ?").run(inviteId);
  if (accept) {
    await db.prepare(
      `INSERT INTO project_access (project_id, mentor_id) VALUES (?,?)
       ON CONFLICT(project_id, mentor_id) DO UPDATE SET revoked_at = NULL, granted_at = datetime('now')`
    ).run(inv!.project_id, user.id);
  }
  await notify(inv!.owner_id, `${user.name} ${accept ? "aceitou" : "recusou"} o convite para ajudar no projeto "${inv!.title}".`, `/projetos/${inv!.project_id}`);
  await audit(user.id, accept ? "project.mentor_accepted" : "project.mentor_declined", "project", inv!.project_id);
  if (accept) await alertAdmin(`Nova conexao: ${user.name} agora ajuda no projeto "${inv!.title}"`);
  if (accept) back(`/projetos/${inv!.project_id}`, "msg", "Convite aceito. Agora voce pode ver e comentar este projeto.");
  back("/meus-projetos", "msg", "Convite recusado.");
}

export async function inviteProjectMember(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("project_id"));
  const memberId = Number(formData.get("user_id"));
  const ret = `/projetos/${id}`;
  requireVerified(user, ret);
  const project = await ownProject(id, user.id);
  if (!project) back("/projetos", "error", "Projeto nao encontrado.");
  const db = getDb();
  const member = (await db.prepare("SELECT id, name FROM users WHERE id = ? AND role = 'mentee' AND account_status = 'active'").get(memberId)) as { id: number; name: string } | undefined;
  if (!member || member.id === user.id) back(ret, "error", "Escolha um mentorado para convidar.");
  const joined = await db.prepare("SELECT 1 FROM project_applications WHERE project_id = ? AND user_id = ? AND status = 'accepted'").get(id, memberId);
  if (joined) back(ret, "error", `${member!.name} ja participa deste projeto.`);
  const res = await db.prepare(
    "INSERT INTO project_member_invites (project_id, user_id, message) VALUES (?,?,?) ON CONFLICT(project_id, user_id) DO NOTHING"
  ).run(id, memberId, str(formData, "message", 500));
  if (!Number(res.changes)) back(ret, "error", `Voce ja convidou ${member!.name}. Aguarde a resposta.`);
  await notify(memberId, `${user.name} convidou voce para participar do projeto "${project!.title}".`, "/meus-projetos");
  await emailUser(memberId, `${user.name} convidou voce para participar de um projeto`, `${user.name} convidou voce para participar do projeto "${project!.title}" na Ponte. Entre no site para aceitar ou recusar.`, "Ver convite", "/meus-projetos", "network");
  await audit(user.id, "project.member_invited", "project", id);
  await alertAdmin(`Novo convite: ${user.name} convidou ${member!.name} para o projeto "${project!.title}"`);
  back(ret, "msg", `Convite enviado para ${member!.name}. Voce recebe um aviso quando a pessoa responder.`);
}

export async function respondProjectMemberInvite(formData: FormData) {
  const user = await requireUser();
  const inviteId = Number(formData.get("invite_id"));
  const accept = str(formData, "decision") === "accept";
  const db = getDb();
  const inv = (await db.prepare(
    `SELECT i.project_id, p.title, p.owner_id, p.slots FROM project_member_invites i JOIN projects p ON p.id = i.project_id
     WHERE i.id = ? AND i.user_id = ?`
  ).get(inviteId, user.id)) as { project_id: number; title: string; owner_id: number; slots: number | null } | undefined;
  if (!inv) back("/meus-projetos", "error", "Convite nao encontrado.");
  if (accept && inv!.slots !== null) {
    const { n } = await db.prepare("SELECT COUNT(*) AS n FROM project_applications WHERE project_id = ? AND status = 'accepted'").get(inv!.project_id) as { n: number };
    if (n >= inv!.slots!) back("/meus-projetos", "error", "Todas as vagas deste projeto ja foram preenchidas.");
  }
  await db.prepare("DELETE FROM project_member_invites WHERE id = ?").run(inviteId);
  if (accept) {
    await db.prepare(
      `INSERT INTO project_applications (project_id, user_id, message, status) VALUES (?,?,'Entrou por convite','accepted')
       ON CONFLICT(project_id, user_id) DO UPDATE SET status = 'accepted'`
    ).run(inv!.project_id, user.id);
  }
  await notify(inv!.owner_id, `${user.name} ${accept ? "aceitou" : "recusou"} o convite para participar do projeto "${inv!.title}".`, `/projetos/${inv!.project_id}`);
  await audit(user.id, accept ? "project.member_accepted" : "project.member_declined", "project", inv!.project_id);
  if (accept) await alertAdmin(`Nova participacao: ${user.name} entrou no projeto "${inv!.title}" por convite`);
  if (accept) back(`/projetos/${inv!.project_id}`, "msg", "Convite aceito. Agora voce participa deste projeto.");
  back("/meus-projetos", "msg", "Convite recusado.");
}

export async function revokeProjectAccess(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("project_id"));
  const mentorId = Number(formData.get("mentor_id"));
  const ret = `/projetos/${id}`;
  if (!await ownProject(id, user.id)) back("/projetos", "error", "Projeto nao encontrado.");
  await getDb()
    .prepare("UPDATE project_access SET revoked_at = datetime('now') WHERE project_id = ? AND mentor_id = ? AND revoked_at IS NULL")
    .run(id, mentorId);
  await audit(user.id, "project.access_revoked", "project", id);
  back(ret, "msg", "Acesso removido. O mentor nao consegue mais ver este projeto.");
}

export async function applyToProject(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("project_id"));
  const ret = `/projetos/${id}`;
  requireVerified(user, ret);
  const view = await getProjectForViewer(id, user);
  if (!view) back("/projetos", "error", "Projeto nao encontrado.");
  const p = view!.project;
  if (view!.isOwner) back(ret, "error", "Voce e o responsavel por este projeto.");
  if (p.visibility === "private") back(ret, "error", "Este projeto e particular: a participacao e so por convite.");
  if (p.status !== "aberto") back(ret, "error", "Este projeto nao esta recebendo inscricoes.");
  if (p.slots !== null && view!.participants.length >= p.slots) back(ret, "error", "Todas as vagas deste projeto ja foram preenchidas.");
  const message = str(formData, "message", 1000);
  const existing = await getDb().prepare("SELECT status FROM project_applications WHERE project_id = ? AND user_id = ?").get(id, user.id) as { status: string } | undefined;
  if (existing && existing.status !== "cancelled") back(ret, "error", "Voce ja possui uma inscricao neste projeto.");
  if (p.open_contribution) {
    await getDb()
      .prepare(
        `INSERT INTO project_applications (project_id, user_id, message, status) VALUES (?,?,?,'accepted')
         ON CONFLICT(project_id, user_id) DO UPDATE SET status = 'accepted', message = excluded.message, created_at = datetime('now')`
      )
      .run(id, user.id, message);
    const who = `${user.name} (${ROLE_PT[user.role] ?? user.role})`;
    await audit(user.id, "project.contribution_started", "project", id);
    await alertAdmin(`Nova contribuicao: ${who} comecou a contribuir com o projeto "${p.title}"`);
    await notify(p.owner_id, `${who} comecou a contribuir com o projeto "${p.title}".`, ret);
    await emailUser(p.owner_id, `${user.name} comecou a contribuir com o seu projeto`, `${who} comecou a contribuir com o projeto "${p.title}" na Ponte.${message ? ` Mensagem: "${message}"` : ""} Se precisar, voce pode remover a pessoa na pagina do projeto.`, "Ver projeto", ret, "network");
    back(ret, "msg", "Pronto! Voce ja contribui com este projeto. O responsavel foi avisado.");
  }
  await getDb()
    .prepare(
      `INSERT INTO project_applications (project_id, user_id, message, status) VALUES (?,?,?,'pending')
       ON CONFLICT(project_id, user_id) DO UPDATE SET status = 'pending', message = excluded.message, created_at = datetime('now')`
    )
    .run(id, user.id, message);
  await alertAdmin(`Nova candidatura: ${user.name} se candidatou ao projeto "${p.title}"`);
  await notify(p.owner_id, `${user.name} se candidatou ao projeto "${p.title}".`, ret);
  await emailUser(p.owner_id, `${user.name} se candidatou ao seu projeto`, `${user.name} (${ROLE_PT[user.role] ?? user.role}) se candidatou ao projeto "${p.title}" na Ponte.${message ? ` Mensagem: "${message}"` : ""} Entre no site para aceitar ou recusar.`, "Ver candidatura", ret, "network");
  back(ret, "msg", "Candidatura enviada. Voce sera avisado(a) quando o responsavel responder.");
}

export async function cancelApplication(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("project_id"));
  await getDb()
    .prepare("UPDATE project_applications SET status = 'cancelled' WHERE project_id = ? AND user_id = ? AND status IN ('pending','accepted')")
    .run(id, user.id);
  await releaseMember(id, user.id);
  back(`/projetos/${id}`, "msg", "Inscricao cancelada.");
}

export async function reviewApplication(formData: FormData) {
  const user = await requireUser();
  const appId = Number(formData.get("application_id"));
  const decision = str(formData, "decision");
  const row = await getDb()
    .prepare(
      `SELECT pa.id, pa.user_id, p.id AS project_id, p.title, p.slots FROM project_applications pa
       JOIN projects p ON p.id = pa.project_id WHERE pa.id = ? AND p.owner_id = ? AND pa.status = 'pending'`
    )
    .get(appId, user.id) as { id: number; user_id: number; project_id: number; title: string; slots: number | null } | undefined;
  if (!row) back("/projetos", "error", "Candidatura nao encontrada.");
  const ret = `/projetos/${row!.project_id}`;
  if (decision === "accept") {
    const { n } = await getDb().prepare("SELECT COUNT(*) AS n FROM project_applications WHERE project_id = ? AND status = 'accepted'").get(row!.project_id) as { n: number };
    if (row!.slots !== null && n >= row!.slots) back(ret, "error", "Todas as vagas ja foram preenchidas.");
  }
  const status = decision === "accept" ? "accepted" : "rejected";
  await getDb().prepare("UPDATE project_applications SET status = ? WHERE id = ?").run(status, appId);
  await notify(
    row!.user_id,
    status === "accepted" ? `Sua candidatura ao projeto "${row!.title}" foi aceita!` : `Sua candidatura ao projeto "${row!.title}" nao foi aceita desta vez.`,
    ret
  );
  await audit(user.id, `project.application_${status}`, "project", row!.project_id);
  if (status === "accepted") {
    const who = (await getDb().prepare("SELECT name FROM users WHERE id = ?").get(row!.user_id)) as { name: string } | undefined;
    await alertAdmin(`Nova participacao: ${who?.name ?? "alguem"} entrou no projeto "${row!.title}"`);
  }
  back(ret, "msg", status === "accepted" ? "Participante aceito." : "Candidatura recusada.");
}

export async function addProjectFeedback(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("project_id"));
  const ret = `/projetos/${id}`;
  requireVerified(user, ret);
  const view = await getProjectForViewer(id, user);
  if (!view) back("/projetos", "error", "Projeto nao encontrado.");
  const allowed =
    view!.isOwner || view!.grantedMentors.some((m) => m.id === user.id) || view!.participants.some((p) => p.id === user.id);
  if (!allowed) back(ret, "error", "Apenas o responsavel, mentores autorizados e participantes podem comentar.");
  const body = str(formData, "body", 2000);
  if (body.length < 2) back(ret, "error", "Escreva o comentario antes de enviar.");
  await getDb().prepare("INSERT INTO project_feedback (project_id, author_id, body) VALUES (?,?,?)").run(id, user.id, body);
  if (!view!.isOwner) await notify(view!.project.owner_id, `${user.name} comentou no projeto "${view!.project.title}".`, ret);
  back(ret, "msg", "Comentario publicado.");
}

// ---------------- Aprendizado ----------------

async function ownGoal(goalId: number, menteeId: number) {
  return await getDb().prepare("SELECT * FROM learning_goals WHERE id = ? AND mentee_id = ?").get(goalId, menteeId) as
    | { id: number; title: string }
    | undefined;
}

export async function createGoal(formData: FormData) {
  const user = await requireUser();
  const ret = "/aprendizado";
  if (user.role !== "mentee") back(ret, "error", "Metas sao criadas pelos mentorados.");
  const title = str(formData, "title", 160);
  if (title.length < 3) back(ret, "error", "Informe a meta em pelo menos 3 caracteres.");
  const projectId = Number(formData.get("project_id")) || null;
  if (projectId) {
    const ok = await getDb()
      .prepare(
        `SELECT 1 FROM projects WHERE id = ? AND (owner_id = ? OR id IN
           (SELECT project_id FROM project_applications WHERE user_id = ? AND status = 'accepted'))`
      )
      .get(projectId, user.id, user.id);
    if (!ok) back(ret, "error", "Projeto invalido para esta meta.");
  }
  const goalId = (
    await getDb()
      .prepare("INSERT INTO learning_goals (mentee_id, project_id, title, description, due_on) VALUES (?,?,?,?,?)")
      .run(user.id, projectId, title, str(formData, "description", 1000), str(formData, "due_on", 10))
  ).lastInsertRowid;
  const steps = str(formData, "steps", 3000).split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 20);
  const insert = getDb().prepare("INSERT INTO goal_steps (goal_id, title) VALUES (?,?)");
  for (const s of steps) await insert.run(goalId, s.slice(0, 200));
  const mentors = await getDb()
    .prepare("SELECT mentor_id FROM mentorships WHERE mentee_id = ? AND status = 'active'")
    .all(user.id) as { mentor_id: number }[];
  for (const m of mentors) await notify(m.mentor_id, `${user.name} criou a meta "${title}".`, "/aprendizado");
  back(ret, "msg", "Meta criada.");
}

export async function toggleGoalStep(formData: FormData) {
  const user = await requireUser();
  const stepId = Number(formData.get("step_id"));
  const row = await getDb()
    .prepare("SELECT s.id, s.done FROM goal_steps s JOIN learning_goals g ON g.id = s.goal_id WHERE s.id = ? AND g.mentee_id = ?")
    .get(stepId, user.id) as { id: number; done: number } | undefined;
  if (!row) back("/aprendizado", "error", "Etapa nao encontrada.");
  await getDb().prepare("UPDATE goal_steps SET done = ? WHERE id = ?").run(row!.done ? 0 : 1, stepId);
  back("/aprendizado", "msg", row!.done ? "Etapa reaberta." : "Etapa concluida.");
}

export async function addGoalStep(formData: FormData) {
  const user = await requireUser();
  const goalId = Number(formData.get("goal_id"));
  if (!await ownGoal(goalId, user.id)) back("/aprendizado", "error", "Meta nao encontrada.");
  const title = str(formData, "title", 200);
  if (!title) back("/aprendizado", "error", "Informe a etapa.");
  await getDb().prepare("INSERT INTO goal_steps (goal_id, title) VALUES (?,?)").run(goalId, title);
  back("/aprendizado", "msg", "Etapa adicionada.");
}

export async function setGoalStatus(formData: FormData) {
  const user = await requireUser();
  const goalId = Number(formData.get("goal_id"));
  if (!await ownGoal(goalId, user.id)) back("/aprendizado", "error", "Meta nao encontrada.");
  const status = formData.get("status") === "concluida" ? "concluida" : "andamento";
  await getDb().prepare("UPDATE learning_goals SET status = ? WHERE id = ?").run(status, goalId);
  back("/aprendizado", "msg", status === "concluida" ? "Meta concluida. Parabens!" : "Meta reaberta.");
}

export async function addGoalFeedback(formData: FormData) {
  const user = await requireUser();
  const goalId = Number(formData.get("goal_id"));
  const goal = await getDb()
    .prepare(
      `SELECT g.id, g.title, g.mentee_id FROM learning_goals g
       WHERE g.id = ? AND (g.mentee_id = ? OR g.mentee_id IN
         (SELECT mentee_id FROM mentorships WHERE mentor_id = ? AND status = 'active'))`
    )
    .get(goalId, user.id, user.id) as { id: number; title: string; mentee_id: number } | undefined;
  if (!goal) back("/aprendizado", "error", "Voce so pode comentar metas dos seus mentorados.");
  const body = str(formData, "body", 2000);
  if (body.length < 2) back("/aprendizado", "error", "Escreva o feedback antes de enviar.");
  await getDb().prepare("INSERT INTO goal_feedback (goal_id, author_id, body) VALUES (?,?,?)").run(goalId, user.id, body);
  if (goal!.mentee_id !== user.id) await notify(goal!.mentee_id, `${user.name} deixou um feedback na meta "${goal!.title}".`, "/aprendizado");
  back("/aprendizado", "msg", "Feedback registrado.");
}

// ---------------- Notificacoes ----------------

export async function markNotificationsRead(formData: FormData) {
  const user = await requireUser();
  await getDb().prepare("UPDATE notifications SET read_at = datetime('now') WHERE user_id = ? AND read_at IS NULL").run(user.id);
  back(safeReturn(str(formData, "return"), "/notificacoes"), "msg", "Notificacoes marcadas como lidas.");
}

/** Abre um aviso: marca so ele como lido e leva para a pagina dele. */
export async function openNotification(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("id")) || 0;
  const row = (await getDb().prepare("SELECT link FROM notifications WHERE id = ? AND user_id = ?").get(id, user.id)) as { link: string } | undefined;
  if (row) await getDb().prepare("UPDATE notifications SET read_at = datetime('now') WHERE id = ? AND user_id = ? AND read_at IS NULL").run(id, user.id);
  redirect(safeReturn(row?.link ?? "", "/notificacoes"));
}

// ---------------- Tarefas e entregas dos projetos ----------------

function backAt(ret: string, hash: string, text: string): never {
  redirect(`${ret}?msg=${encodeURIComponent(text)}#${hash}`);
}

async function taskScope(formData: FormData) {
  const user = await requireUser();
  const id = Number(formData.get("project_id")) || 0;
  const ret = `/projetos/${id}/tarefas`;
  const ctx = await taskContext(id, user);
  if (!ctx) back("/projetos", "error", "Projeto nao encontrado.");
  if (!ctx!.me) back(`/projetos/${id}`, "error", "So quem participa do projeto ve as tarefas.");
  return { user, id, ret, ...ctx!, me: ctx!.me! };
}

async function tellTask(userId: number, text: string, path: string, subject: string) {
  await notify(userId, text, path);
  await emailUser(userId, subject, text, "Ver tarefas", path, "network");
}

async function taskRateLimit(userId: number, ret: string) {
  const limit = { action: "project_task", subject: `user:${userId}`, ...TASK_LIMIT };
  const wait = await blockedFor([limit]);
  if (wait) back(ret, "error", tooManyMessage(wait));
  await recordAttempt("project_task", [limit.subject]);
}

export async function createProjectTask(formData: FormData) {
  const { user, id, ret, view, team, me } = await taskScope(formData);
  requireVerified(user, ret);
  const title = str(formData, "title", 120);
  const description = str(formData, "description", TASK_TEXT_MAX + 1);
  const due = str(formData, "due_on", 10);
  const problem = taskProblem(title, description, due);
  if (problem) back(ret, "error", problem);
  const raw = Number(formData.get("assignee_id")) || null;
  const assignee = me.role === "participant" ? me.id : raw;
  if (!canCreateFor(me, team, assignee)) back(ret, "error", me.role === "mentor" ? "Mentores revisam as entregas, mas nao criam tarefas." : "Voce so pode criar tarefas para si.");
  const db = getDb();
  const { n } = (await db.prepare("SELECT COUNT(*) AS n FROM project_tasks WHERE project_id = ?").get(id)) as { n: number };
  if (Number(n) >= TASK_MAX) back(ret, "error", `O projeto chegou ao limite de ${TASK_MAX} tarefas.`);
  await taskRateLimit(user.id, ret);
  const r = await db.prepare("INSERT INTO project_tasks (project_id, created_by, assignee_id, title, description, due_on) VALUES (?,?,?,?,?,?)")
    .run(id, user.id, assignee, title, description, due);
  await audit(user.id, "project.task_created", "project", id);
  if (assignee && assignee !== user.id) {
    await tellTask(assignee, `${user.name} passou para voce a tarefa "${title}" do projeto "${view.project.title}".`, ret, "Voce recebeu uma tarefa");
  }
  backAt(ret, `tarefa-${Number(r.lastInsertRowid)}`, "Tarefa criada.");
}

export async function assignProjectTask(formData: FormData) {
  const { user, id, ret, view, team, me } = await taskScope(formData);
  const task = await getTask(Number(formData.get("task_id")) || 0, id);
  if (!task) back(ret, "error", "Tarefa nao encontrada.");
  const assignee = Number(formData.get("assignee_id")) || null;
  if (!isCoord(me) || !canCreateFor(me, team, assignee)) back(ret, "error", "So a coordenacao distribui as tarefas.");
  if (assignee === task!.assignee_id) back(ret, "msg", "Nada mudou.");
  await getDb().prepare("UPDATE project_tasks SET assignee_id = ?, updated_at = datetime('now') WHERE id = ?").run(assignee, task!.id);
  await audit(user.id, "project.task_assigned", "project", id);
  if (assignee && assignee !== user.id) {
    await tellTask(assignee, `${user.name} passou para voce a tarefa "${task!.title}" do projeto "${view.project.title}".`, ret, "Voce recebeu uma tarefa");
  }
  backAt(ret, `tarefa-${task!.id}`, assignee ? "Responsavel atualizado." : "A tarefa ficou sem responsavel.");
}

export async function setProjectTaskStatus(formData: FormData) {
  const { user, id, ret, me } = await taskScope(formData);
  const task = await getTask(Number(formData.get("task_id")) || 0, id);
  if (!task) back(ret, "error", "Tarefa nao encontrada.");
  const status = one(formData, "status", Object.keys(TASK_STATUS)) as TaskStatus | "";
  if (!status || !statusesFor(me, task!).includes(status)) {
    back(ret, "error", status === "done" ? "A tarefa fica Feita quando a entrega e aprovada." : "So o responsavel ou a coordenacao mudam a situacao.");
  }
  await getDb().prepare("UPDATE project_tasks SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, task!.id);
  await audit(user.id, "project.task_status", "project", id);
  backAt(ret, `tarefa-${task!.id}`, `Situacao: ${TASK_STATUS[status as TaskStatus]}.`);
}

export async function deleteProjectTask(formData: FormData) {
  const { user, id, ret, me } = await taskScope(formData);
  const task = await getTask(Number(formData.get("task_id")) || 0, id);
  if (!task || !canDeleteTask(me, task)) back(ret, "error", "Tarefa nao encontrada.");
  const db = getDb();
  await db.prepare("DELETE FROM project_deliveries WHERE task_id = ?").run(task!.id);
  await db.prepare("DELETE FROM project_tasks WHERE id = ?").run(task!.id);
  await audit(user.id, "project.task_deleted", "project", id);
  back(ret, "msg", "Tarefa excluida.");
}

export async function submitProjectDelivery(formData: FormData) {
  const { user, id, ret, view, team, me } = await taskScope(formData);
  requireVerified(user, ret);
  const task = await getTask(Number(formData.get("task_id")) || 0, id);
  if (!task) back(ret, "error", "Tarefa nao encontrada.");
  const db = getDb();
  const pending = await db.prepare("SELECT 1 FROM project_deliveries WHERE task_id = ? AND status = 'pending'").get(task!.id);
  if (!canDeliver(me, task!, !!pending)) back(ret, "error", pending ? "Esta tarefa ja tem uma entrega em revisao." : "So o responsavel entrega a tarefa.");
  const body = str(formData, "body", TASK_TEXT_MAX + 1);
  if (body.length > TASK_TEXT_MAX) back(ret, "error", `O texto pode ter ate ${TASK_TEXT_MAX} caracteres.`);
  const link = optionalUrl(formData, "link", "O link da entrega", ret);
  const fileId = Number(formData.get("attachment_id")) || null;
  if (fileId && !(await db.prepare("SELECT 1 FROM attachments WHERE id = ? AND scope = 'project' AND project_id = ? AND owner_id = ?").get(fileId, id, user.id))) {
    back(ret, "error", "Arquivo nao encontrado.");
  }
  if (!body && !link && !fileId) back(ret, "error", "Escreva um texto, coloque um link ou escolha um arquivo.");
  await taskRateLimit(user.id, ret);
  await db.prepare("INSERT INTO project_deliveries (task_id, author_id, body, link, attachment_id) VALUES (?,?,?,?,?)").run(task!.id, user.id, body, link, fileId);
  await db.prepare("UPDATE project_tasks SET status = 'doing', updated_at = datetime('now') WHERE id = ?").run(task!.id);
  await audit(user.id, "project.delivery_submitted", "project", id);
  for (const r of team.filter((m) => (m.role === "coordinator" || m.role === "mentor") && m.id !== user.id)) {
    await tellTask(r.id, `${user.name} entregou a tarefa "${task!.title}" do projeto "${view.project.title}". A entrega espera revisao.`, ret, "Uma entrega espera revisao");
  }
  backAt(ret, `tarefa-${task!.id}`, "Entrega enviada para revisao.");
}

export async function reviewProjectDelivery(formData: FormData) {
  const { user, id, ret, view, me } = await taskScope(formData);
  const db = getDb();
  const d = (await db.prepare(
    `SELECT d.id, d.author_id, d.status, t.id AS task_id, t.title FROM project_deliveries d JOIN project_tasks t ON t.id = d.task_id
     WHERE d.id = ? AND t.project_id = ?`
  ).get(Number(formData.get("delivery_id")) || 0, id)) as { id: number; author_id: number | null; status: "pending"; task_id: number; title: string } | undefined;
  if (!d || !canReview(me, d)) back(ret, "error", d && d.author_id === user.id ? "Voce nao pode revisar a propria entrega." : "Entrega nao encontrada.");
  const decision = one(formData, "decision", ["approved", "changes"]);
  if (!decision) back(ret, "error", "Escolha Aprovar ou Pedir ajustes.");
  const comment = str(formData, "comment", TASK_TEXT_MAX + 1);
  if (comment.length > TASK_TEXT_MAX) back(ret, "error", `O comentario pode ter ate ${TASK_TEXT_MAX} caracteres.`);
  if (decision === "changes" && comment.length < 2) back(ret, "error", "Explique quais ajustes sao necessarios.");
  await db.prepare("UPDATE project_deliveries SET status = ?, reviewer_id = ?, review_comment = ?, reviewed_at = datetime('now') WHERE id = ?").run(decision, user.id, comment, d!.id);
  await db.prepare("UPDATE project_tasks SET status = ?, updated_at = datetime('now') WHERE id = ?").run(decision === "approved" ? "done" : "doing", d!.task_id);
  await audit(user.id, "project.delivery_reviewed", "project", id);
  if (d!.author_id) {
    await tellTask(d!.author_id, decision === "approved"
      ? `${user.name} aprovou a sua entrega da tarefa "${d!.title}" do projeto "${view.project.title}".`
      : `${user.name} pediu ajustes na sua entrega da tarefa "${d!.title}" do projeto "${view.project.title}".`, ret, decision === "approved" ? "Sua entrega foi aprovada" : "Sua entrega precisa de ajustes");
  }
  backAt(ret, `tarefa-${d!.task_id}`, decision === "approved" ? "Entrega aprovada. A tarefa ficou Feita." : "Ajustes pedidos. A tarefa voltou para Fazendo.");
}

export async function setProjectMemberRole(formData: FormData) {
  const { user, id, ret, view, team } = await taskScope(formData);
  if (!view.isOwner) back(ret, "error", "So quem criou o projeto define os papeis.");
  const member = team.find((m) => m.id === (Number(formData.get("member_id")) || 0));
  if (!member) back(ret, "error", "Pessoa nao encontrada na equipe.");
  const fn = str(formData, "function", FUNCTION_MAX);
  const db = getDb();
  if (member!.owner) await db.prepare("UPDATE projects SET owner_function = ? WHERE id = ?").run(fn, id);
  else if (member!.role === "mentor") await db.prepare("UPDATE project_access SET project_function = ? WHERE project_id = ? AND mentor_id = ?").run(fn, id, member!.id);
  else {
    const role = str(formData, "role") === "coordinator" ? "coordinator" : "participant";
    await db.prepare("UPDATE project_applications SET project_role = ?, project_function = ? WHERE project_id = ? AND user_id = ? AND status = 'accepted'").run(role, fn, id, member!.id);
    if (role !== member!.role) {
      await notify(member!.id, role === "coordinator" ? `${user.name} colocou voce na coordenacao do projeto "${view.project.title}".` : `Voce voltou a ser participante do projeto "${view.project.title}".`, ret);
    }
  }
  await audit(user.id, "project.member_role", "project", id);
  backAt(ret, `equipe`, `Papel de ${member!.name} atualizado.`);
}
