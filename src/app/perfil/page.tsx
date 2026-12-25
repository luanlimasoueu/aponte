import { SubmitButton } from "@/components/submit-button";
import { bareUrl } from "@/lib/url";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getProfile, profileCompleteness } from "@/lib/db";
import { saveDetailedProfile } from "@/lib/edu-actions";
import { deleteAccount, updateProfilePrivacy, setImpactVisibility } from "@/lib/actions";
import { personalImpact } from "@/lib/impact";
import { ImpactGrid } from "@/components/impact";
import {
  AREAS, COMPANY_TYPES, HELP_TYPES, MENTEE_LEVELS, MENTOR_LEVELS, MODALITIES, NO_TOOLS, PERIODS, SECTORS,
  SESSION_DURATIONS, TOOLS, UFS, WEEKDAYS, WEEKLY_HOURS,
} from "@/lib/catalog";
import { AttachmentList, UploadForm } from "@/components/attachments";
import { listAttachments } from "@/lib/attachments";
import { signatureFont } from "@/lib/fonts";
import { SocialField } from "@/components/social-field";
import { Avatar, Card, CheckGroup, Field, Flash, SelectField, inputCls } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Meu perfil — Ponte" };

export default async function PerfilPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.must_change_password) redirect("/primeiro-acesso");
  const p = await getProfile(user.id);
  const [resume, files] = await Promise.all([listAttachments({ scope: "resume", ownerId: user.id }), listAttachments({ scope: "profile", ownerId: user.id })]);
  const completeness = Math.round(profileCompleteness(p, user.role) * 100);
  const isCompany = user.role === "company";
  const isMentor = user.role === "mentor";
  const impact = await personalImpact(user.id, user.role);
  const showImpact = !!p.show_impact;

  return (
    <div className="group pb-10">
      <div className="flex items-center justify-between gap-4 py-6">
        <div>
          <h1 className="text-2xl font-bold">Meu perfil</h1>
          <p className="mt-1 text-sm text-muted">
            {completeness}% completo ·{" "}
            <Link href={`/pessoas/${user.id}`} className="text-accent hover:underline">Ver perfil público</Link>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Avatar name={user.name} />
          <div className="h-1.5 w-16 rounded-full bg-raised" aria-hidden="true">
            <div className="h-1.5 rounded-full bg-accent" style={{ width: `${completeness}%` }} />
          </div>
        </div>
      </div>
      <Flash params={sp} />

      <nav aria-label="Seções do perfil" className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
        <div className="flex gap-6 border-b border-line">
          {isCompany ? (
            <>
              <TabRadio name="aba" value="perfil" label="Perfil" defaultChecked />
              <TabRadio name="aba" value="conta" label="Conta" />
            </>
          ) : (
            <>
              <TabRadio name="aba" value="perfil" label="Perfil" defaultChecked />
              <TabRadio name="aba" value="conhecimentos" label="Conhecimentos" />
              <TabRadio name="aba" value="disponibilidade" label="Disponibilidade" />
              <TabRadio name="aba" value="conta" label="Conta" />
            </>
          )}
        </div>
      </nav>

      <div className="mt-6">
        {/* Formulario principal — todos os campos ficam no DOM, abas alternam a visibilidade */}
        <form action={saveDetailedProfile}>
          <div className="space-y-6 group-has-[[value=perfil]:not(:checked)]:hidden">
            <Card className="space-y-4">
              <Field label={isCompany ? "Resumo da empresa" : "Resumo profissional"}>
                <input name="headline" defaultValue={user.headline} maxLength={160} className={inputCls} />
              </Field>
              <Field label={isCompany ? "Descrição" : "Sobre você"}>
                <textarea name="bio" rows={3} defaultValue={user.bio} className={inputCls} />
              </Field>
              {isCompany && (
                <>
                  <Field label="Especialidades" hint="Separe por vírgula.">
                    <input name="skills" defaultValue={user.skills} maxLength={300} className={inputCls} />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <SelectField label="Tipo de empresa" name="companyType" options={COMPANY_TYPES} value={p.companyType} />
                    <SelectField label="Setor" name="sector" options={SECTORS} value={p.sector} />
                    <Field label="Pessoa responsável *"><input name="responsible" required defaultValue={p.responsible} className={inputCls} /></Field>
                    <Field label="Cargo"><input name="responsibleRole" defaultValue={p.responsibleRole} className={inputCls} /></Field>
                    <Field label="Site"><input name="website" type="text" inputMode="url" placeholder="empresa.com.br" defaultValue={bareUrl(p.website)} className={inputCls} /></Field>
                    <Field label="CNPJ (opcional)"><input name="cnpj" inputMode="numeric" defaultValue={p.cnpj} className={inputCls} /></Field>
                    <Field label="Telefone"><input name="phone" type="tel" autoComplete="tel" defaultValue={p.phone} className={inputCls} /></Field>
                    <Field label="Colaboradores"><input name="companySize" defaultValue={p.companySize} className={inputCls} /></Field>
                  </div>
                </>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Cidade"><input name="city" defaultValue={p.city} className={inputCls} /></Field>
                <SelectField label="Estado" name="state" options={UFS} value={p.state} placeholder="UF" />
              </div>
            </Card>

            {!isCompany && (
              <Card className="space-y-4">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">Links sociais</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <SocialField icon="🔗" prefix="linkedin.com/" name="linkedin" defaultValue={bareUrl(p.linkedin)} placeholder="in/seu-nome" />
                  <SocialField icon="🐙" prefix="github.com/" name="github" defaultValue={bareUrl(p.github)} placeholder="seu-usuario" />
                  <SocialField icon="🌐" prefix="" name="portfolio" defaultValue={bareUrl(p.portfolio)} placeholder="seusite.com" />
                </div>
                <label className="flex items-start gap-2 text-sm">
                  <input name="show_email" type="checkbox" defaultChecked={Boolean(user.show_email)} className="mt-1" />
                  <span>
                    Mostrar meu e-mail para cadastrados
                    <span className="block text-xs text-muted">Desligado, aparece só para quem tem mentoria ou projeto ativo.</span>
                  </span>
                </label>
              </Card>
            )}

            {(isMentor || isCompany) && (
              <Card className="space-y-4">
                <Field label="Assinatura nos certificados" hint="Aparece em letra cursiva nos certificados.">
                  <input name="signature_name" defaultValue={user.signature_name ?? user.name} maxLength={60} className={inputCls} />
                  {(user.signature_name ?? user.name) && (
                    <p className={`${signatureFont.className} mt-2 text-3xl`}>{user.signature_name ?? user.name}</p>
                  )}
                </Field>
              </Card>
            )}
          </div>

          {!isCompany && (
            <>
              <div className="space-y-6 group-has-[[value=conhecimentos]:not(:checked)]:hidden">
                <Card className="space-y-5">
                  <CheckGroup
                    legend={isMentor ? "Ferramentas que você domina *" : "Ferramentas que você já conhece"}
                    name="tools" options={TOOLS} selected={p.tools} columns={4}
                  />
                  {!isMentor && (
                    <label className="flex items-center gap-2 text-sm text-muted">
                      <input type="checkbox" name="noTools" defaultChecked={!p.tools?.length && !!p.learnTools?.length} /> {NO_TOOLS}
                    </label>
                  )}
                  <Field label="Outras ferramentas"><input name="toolsOther" defaultValue={p.toolsOther} className={inputCls} /></Field>
                  {!isMentor && <CheckGroup legend="Ferramentas que você quer aprender" name="learnTools" options={TOOLS} selected={p.learnTools} columns={4} />}
                  <CheckGroup
                    legend={isMentor ? "Tipos de projeto" : "Áreas de interesse"}
                    name="areas" options={AREAS} selected={p.areas} columns={3}
                  />
                  {isMentor && <CheckGroup legend="Tipos de ajuda *" name="help" options={HELP_TYPES} selected={p.help} />}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <SelectField label={isMentor ? "Nível de experiência" : "Nível atual"} name="level" options={isMentor ? MENTOR_LEVELS : MENTEE_LEVELS} value={p.level} />
                    {isMentor && (
                      <Field label="Mentorados ao mesmo tempo">
                        <input name="maxMentees" type="number" min={1} max={50} defaultValue={p.maxMentees} className={inputCls} />
                      </Field>
                    )}
                  </div>
                  {!isMentor && (
                    <Field label="Objetivos de aprendizado" hint="Ex.: conseguir a primeira vaga em dados.">
                      <textarea name="goals" rows={3} defaultValue={p.goals} className={inputCls} />
                    </Field>
                  )}
                </Card>
              </div>

              <div className="space-y-6 group-has-[[value=disponibilidade]:not(:checked)]:hidden">
                <Card className="space-y-5">
                  <CheckGroup legend="Dias disponíveis *" name="days" options={WEEKDAYS} selected={p.days} columns={4} />
                  <CheckGroup legend="Períodos *" name="periods" options={PERIODS} selected={p.periods} columns={4} />
                  <div className="grid gap-4 sm:grid-cols-3">
                    {isMentor && <SelectField label="Duração de cada mentoria" name="sessionDuration" options={SESSION_DURATIONS} value={p.sessionDuration} />}
                    <SelectField label="Horas por semana" name="weeklyHours" options={WEEKLY_HOURS} value={p.weeklyHours} />
                    <SelectField label="Modalidade" name="modality" options={MODALITIES} value={p.modality} />
                  </div>
                </Card>
              </div>
            </>
          )}

          <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-5 mt-6 border-t border-line bg-ink/95 px-5 py-3 group-has-[[value=conta]:checked]:hidden md:bottom-0">
            <SubmitButton className="btn-primary w-full sm:w-auto">Salvar</SubmitButton>
          </div>
        </form>

        {/* Conta — secoes proprias, fora do form principal */}
        <div className="space-y-6 group-has-[[value=conta]:not(:checked)]:hidden">
          <Card>
            <h2 className="font-semibold">Impacto na Ponte</h2>
            <ImpactGrid items={impact} />
            <form action={setImpactVisibility} className="mt-3 flex flex-wrap items-center gap-3 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" name="show_impact" value="1" defaultChecked={showImpact} />Mostrar no perfil público</label>
              <SubmitButton className="text-xs text-accent hover:underline">Salvar</SubmitButton>
            </form>
          </Card>
          <Card>
            <h2 className="font-semibold">Privacidade</h2>
            <form action={updateProfilePrivacy} className="mt-3 space-y-3">
              <label className="flex items-start gap-2 text-sm leading-relaxed text-muted">
                <input name="public_profile_consent" type="checkbox" defaultChecked={Boolean(user.public_profile_consent)} className="mt-1" />
                <span>Permito que meu nome, resumo, bio, habilidades e rede apareçam no perfil público.</span>
              </label>
              <label className="flex items-start gap-2 text-sm leading-relaxed text-muted">
                <input name="image_consent" type="checkbox" defaultChecked={Boolean(user.image_consent)} className="mt-1" />
                <span>Autorizo uso da minha imagem em registros da Ponte.</span>
              </label>
              <SubmitButton className="btn-secondary">Salvar permissões</SubmitButton>
            </form>
          </Card>
          <Card>
            <h2 className="font-semibold">Currículo e arquivos</h2>
            <p className="mt-1 text-xs text-muted">O currículo aparece só para quem tem mentoria ou projeto ativo.</p>
            <h3 className="mt-4 text-sm font-semibold">Currículo (PDF)</h3>
            <AttachmentList items={resume} removableIds={resume.map((a) => a.id)} ret="/perfil" empty="Nenhum currículo enviado." />
            {resume.length === 0 && <UploadForm scope="resume" label="Enviar currículo" pdfOnly withTitle={false} />}
            <h3 className="mt-6 text-sm font-semibold">Portfólio (até 5)</h3>
            <AttachmentList items={files} removableIds={files.map((a) => a.id)} ret="/perfil" />
            {files.length < 5 && <UploadForm scope="profile" />}
          </Card>
          <details className="rounded-xl border border-red-400/30 bg-red-400/5 p-5">
            <summary className="cursor-pointer text-sm font-semibold text-red-300">Excluir minha conta</summary>
            <form action={deleteAccount} data-no-keep className="mt-4 space-y-4">
              <p className="text-sm text-muted">Apaga sua conta e dados de forma definitiva. Não dá para desfazer.</p>
              <Field label="Digite sua senha para confirmar">
                <input name="password" type="password" required autoComplete="current-password" className={inputCls} />
              </Field>
              <label className="flex items-center gap-2 text-sm text-muted">
                <input type="checkbox" name="confirm" value="1" required /> Entendo que a exclusão é definitiva.
              </label>
              <SubmitButton className="rounded-xl bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600">
                Excluir definitivamente
              </SubmitButton>
            </form>
          </details>
        </div>
      </div>
    </div>
  );
}

function TabRadio({ name, value, label, defaultChecked }: { name: string; value: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="relative shrink-0 cursor-pointer pb-3">
      <input
        type="radio"
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        className="peer sr-only"
      />
      <span className="text-sm font-medium text-muted transition-colors peer-checked:text-fg peer-hover:text-fg">
        {label}
      </span>
      <span className="absolute inset-x-0 bottom-[-1px] h-0.5 bg-transparent transition-colors peer-checked:bg-accent" aria-hidden="true" />
    </label>
  );
}
