import { ChoiceField } from "@/components/choice-field";
import { SubmitButton } from "@/components/submit-button";
import Link from "next/link";
import { getDb, getProfile, profileCompleteness } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { requestMentorship } from "@/lib/actions";
import { AREAS, HELP_TYPES, MODALITIES, PERIODS, TOOLS, WEEKDAYS } from "@/lib/catalog";
import { MENTOR_EXPERIENCE_FILTER, explain, matchMentor, rank, type MatchResult, type MentorQuery } from "@/lib/matching";
import { arr, toQuery, val, type SearchParams } from "@/lib/params";
import { FilterPanel } from "@/components/filter-panel";
import {
  Avatar, Badge, Card, CheckGroup, Empty, Flash, MatchMeter, PageHeader, SelectField, SkillChips, inputCls,
} from "@/components/ui";

export const dynamic = "force-dynamic";

type MentorRow = { id: number; name: string; role: string; headline: string; bio: string; skills: string; mentees: number; completed: number };

export default async function MentoresPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getSessionUser();
  const db = getDb();
  const submitted = val(sp, "f") === "1";
  const own = user?.role === "mentee" && !submitted ? await getProfile(user.id) : null;

  const query: MentorQuery = own
    ? {
        tools: own.learnTools ?? [], areas: own.areas ?? [], help: [], days: own.days ?? [], periods: own.periods ?? [],
        experience: "Qualquer", modality: own.modality && own.modality !== "Ambas" ? own.modality : "",
      }
    : {
        tools: arr(sp, "tools", TOOLS),
        toolsRequired: val(sp, "toolsRequired") === "on",
        areas: arr(sp, "areas", AREAS),
        help: arr(sp, "help", HELP_TYPES),
        days: arr(sp, "days", WEEKDAYS),
        periods: arr(sp, "periods", PERIODS),
        availabilityRequired: val(sp, "availabilityRequired") === "on",
        experience: val(sp, "experience", MENTOR_EXPERIENCE_FILTER) || "Qualquer",
        modality: val(sp, "modality", MODALITIES),
      };
  const q = val(sp, "q");
  const historyOnly = val(sp, "historico") === "on";
  const like = `%${q}%`;

  const mentors = await db
    .prepare(
      `SELECT u.*,
         (SELECT COUNT(*) FROM mentorships m WHERE m.mentor_id = u.id AND m.status = 'active') AS mentees,
         (SELECT COUNT(*) FROM mentorships m WHERE m.mentor_id = u.id AND m.status = 'completed') AS completed
       FROM users u
       WHERE u.role IN ('mentor','company') AND u.account_status = 'active'
         AND u.public_profile_consent = 1
         AND (LOWER(u.name) LIKE LOWER(?) OR LOWER(u.skills) LIKE LOWER(?) OR LOWER(u.headline) LIKE LOWER(?) OR LOWER(u.bio) LIKE LOWER(?))`
    )
    .all(like, like, like, like) as unknown as MentorRow[];

  const scored = (await Promise.all(mentors
    .filter((m) => !historyOnly || Number(m.completed) > 0)
    .map(async (m) => {
      const p = await getProfile(m.id);
      const match = matchMentor(query, {
        tools: p.tools ?? [], areas: p.areas ?? [], help: p.help ?? [], days: p.days ?? [], periods: p.periods ?? [],
        level: p.level ?? "", modality: p.modality ?? "",
      });
      return match ? { ...m, profile: p, match, completeness: profileCompleteness(p, m.role) } : null;
    })))
    .filter(<T,>(x: T | null): x is T => x !== null);
  const results = rank(scored);
  const hasCriteria = results[0]?.match.criteria.some((c) => c.score !== null) ?? false;

  const activeFilters = query.tools.length + query.areas.length + query.help.length + query.days.length + query.periods.length
    + (query.modality ? 1 : 0) + (query.experience !== "Qualquer" ? 1 : 0) + (q ? 1 : 0) + (historyOnly ? 1 : 0);

  const myStatus = new Map<number, string>();
  if (user?.role === "mentee") {
    const rows = await db.prepare("SELECT mentor_id, status FROM mentorships WHERE mentee_id = ?").all(user.id) as unknown as { mentor_id: number; status: string }[];
    for (const r of rows) myStatus.set(r.mentor_id, r.status);
  }
  const ret = `/mentores${toQuery(sp)}`;

  return (
    <div className="pb-10">
      <PageHeader eyebrow="Busca por compatibilidade" title="Encontre seu mentor">
        Escolha o que você quer aprender. Mostramos primeiro os mentores que mais combinam com seus objetivos.
      </PageHeader>
      <Flash params={{ msg: val(sp, "msg") || undefined, error: val(sp, "error") || undefined }} />
      {own && (
        <p className="mb-4 rounded-md border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-fg">
          Filtros preenchidos com as ferramentas que voce quer aprender e a sua disponibilidade.{" "}
          <Link href="/perfil" className="text-accent underline">Atualizar perfil</Link>
        </p>
      )}

      <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
        <FilterPanel active={activeFilters}><form key={JSON.stringify(query)} method="GET" action="/mentores" className="ponte-card space-y-4 self-start border border-line bg-surface p-4" aria-label="Filtros de busca">
          <input type="hidden" name="f" value="1" />
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Nome ou palavra-chave</span>
            <input name="q" defaultValue={q} placeholder="Nome ou habilidade" className={inputCls} />
          </label>
          <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" name="historico" defaultChecked={historyOnly} /> Com mentoria concluída</label>
          <details open className="space-y-3 border-t border-line pt-3">
            <summary className="cursor-pointer text-sm font-semibold">Ferramentas</summary>
            <ChoiceField legend="Ferramentas desejadas" name="tools" options={TOOLS} selected={query.tools} />
            <label className="flex items-center gap-2 text-xs text-muted">
              <input type="checkbox" name="toolsRequired" defaultChecked={query.toolsRequired} /> Exigir todas as ferramentas selecionadas
            </label>
          </details>
          <details className="space-y-3 border-t border-line pt-3" open={query.areas.length > 0}>
            <summary className="cursor-pointer text-sm font-semibold">Área de interesse</summary>
            <ChoiceField legend="Áreas" name="areas" options={AREAS} selected={query.areas} />
          </details>
          <details className="space-y-3 border-t border-line pt-3" open={query.help.length > 0}>
            <summary className="cursor-pointer text-sm font-semibold">Tipo de ajuda</summary>
            <ChoiceField legend="Ajuda desejada" name="help" options={HELP_TYPES} selected={query.help} />
          </details>
          <details className="space-y-3 border-t border-line pt-3" open={query.days.length + query.periods.length > 0}>
            <summary className="cursor-pointer text-sm font-semibold">Disponibilidade</summary>
            <CheckGroup legend="Dias" name="days" options={WEEKDAYS} selected={query.days} />
            <CheckGroup legend="Periodos" name="periods" options={PERIODS} selected={query.periods} />
            <label className="flex items-center gap-2 text-xs text-muted">
              <input type="checkbox" name="availabilityRequired" defaultChecked={query.availabilityRequired} /> Exigir pelo menos um dia em comum
            </label>
          </details>
          <SelectField label="Experiência mínima do mentor" name="experience" options={MENTOR_EXPERIENCE_FILTER} value={query.experience} placeholder="Qualquer" />
          <SelectField label="Modalidade" name="modality" options={MODALITIES} value={query.modality} placeholder="Qualquer" />
          <div className="flex gap-2">
            <button className="btn-primary flex-1">Buscar mentores</button>
            <Link href="/mentores?f=1" className="btn-secondary">Limpar</Link>
          </div>
        </form></FilterPanel>

        <section aria-live="polite" aria-label="Resultados">
          <p className="mb-4 text-sm text-muted">
            {results.length} {results.length === 1 ? "mentor encontrado" : "mentores encontrados"}
            {hasCriteria ? ", ordenados por compatibilidade." : ". Selecione critérios para calcular a compatibilidade."}
          </p>
          {results.length === 0 ? (
            <Empty>
              Nenhum mentor atende aos critérios obrigatórios. Tente desmarcar &quot;obrigatório&quot; ou escolher menos ferramentas.
            </Empty>
          ) : (
            <ul className="space-y-4">
              {results.map((m) => (
                <li key={m.id}>
                  <MentorCard
                    m={m} match={m.match} hasCriteria={hasCriteria} status={myStatus.get(m.id)} ret={ret}
                    viewerRole={user?.role ?? null} location={[m.profile.city, m.profile.state].filter(Boolean).join("/")}
                    details={[m.profile.level, m.profile.modality, m.profile.days?.join(", "), m.profile.periods?.join(", ")].filter(Boolean) as string[]}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function MentorCard({
  m, match, hasCriteria, status, ret, viewerRole, location, details,
}: {
  m: MentorRow; match: MatchResult; hasCriteria: boolean; status?: string; ret: string; viewerRole: string | null; location: string; details: string[];
}) {
  return (
    <Card className="transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/45 hover:shadow-lg hover:shadow-black/20">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 gap-3">
          <Avatar name={m.name} />
          <div className="min-w-0">
            <Link href={`/pessoas/${m.id}`} className="font-semibold text-fg hover:text-accent">{m.name}</Link>
            <p className="mt-0.5 text-sm text-muted">{m.headline}</p>
            {(details.length > 0 || location) && (
              <p className="mt-1 text-xs text-muted/70">{[...details, location].filter(Boolean).join(" · ")}</p>
            )}
          </div>
        </div>
        {hasCriteria && <MatchMeter percent={match.percent} />}
      </div>
      <div className="mt-3"><SkillChips skills={m.skills} /></div>
      {Number(m.completed) > 0 && <p className="mt-3 text-xs font-medium text-emerald-300">Já concluiu mentoria na Ponte</p>}
      {hasCriteria && (
        <details className="mt-3 text-xs text-muted">
          <summary className="cursor-pointer font-medium">Ver cálculo</summary>
          <div className="mt-2 space-y-2 text-sm">
            <p className="text-fg/90">{explain(m.name.split(" ")[0], match)}</p>
            {match.gaps.length > 0 && (
              <ul className="list-inside list-disc space-y-0.5 text-xs text-amber-300/90">
                {match.gaps.map((g) => <li key={g}>{g}</li>)}
              </ul>
            )}
            <table className="mt-2 w-full max-w-md">
              <thead><tr className="text-left"><th className="font-medium">Critério</th><th className="font-medium">Peso</th><th className="font-medium">Atendido</th></tr></thead>
              <tbody>
                {match.criteria.map((c) => (
                  <tr key={c.key}>
                    <td>{c.label}</td>
                    <td>{c.weight}%</td>
                    <td>{c.score === null ? "não selecionado" : `${Math.round(c.score * 100)}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="text-xs text-muted">{m.mentees} {m.mentees === 1 ? "na rede" : "na rede"}</span>
        {viewerRole === "mentee" &&
          (status === "active" ? (
            <Badge kind="active" label="Na sua rede" />
          ) : status === "pending" ? (
            <Badge kind="pending" label="Solicitação enviada" />
          ) : (
            <details className="w-full sm:w-auto">
              <summary className="btn-primary w-full list-none text-center sm:w-auto">Pedir mentoria</summary>
              <form action={requestMentorship} className="mt-3 space-y-2 sm:w-96">
                <input type="hidden" name="mentor_id" value={m.id} />
                <input type="hidden" name="return" value={ret} />
                <label className="block space-y-1 text-xs">
                  <span>Objetivo da mentoria</span>
                  <select name="objective" className={inputCls} defaultValue="">
                    <option value="">Selecione</option>
                    {HELP_TYPES.map((h) => <option key={h}>{h}</option>)}
                  </select>
                </label>
                <label className="block space-y-1 text-xs">
                  <span>Mensagem (opcional)</span>
                  <textarea name="message" rows={2} maxLength={500} className={inputCls} />
                </label>
                <SubmitButton className="btn-primary w-full">Enviar solicitação</SubmitButton>
              </form>
            </details>
          ))}
        {!viewerRole && <Link href={`/login?next=/pessoas/${m.id}`} className="text-sm text-accent hover:underline">Entre para solicitar</Link>}
      </div>
    </Card>
  );
}
