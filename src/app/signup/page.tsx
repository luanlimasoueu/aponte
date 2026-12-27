import { SubmitButton } from "@/components/submit-button";
import Link from "next/link";
import { PASSWORD_HINT } from "@/lib/password-policy";
import { registerAccount } from "@/lib/actions";
import { SIGNUP_STARTED_FIELD, SIGNUP_TRAP_FIELD, signupStartedAt } from "@/lib/signup-guard";
import { Card, Flash, btnCls, inputCls } from "@/components/ui";
import { PasswordInput } from "@/components/password-input";
import { TermsAccept } from "@/components/terms-accept";
import { TermsText } from "@/components/terms-text";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; role?: string }>;
}) {
  const sp = await searchParams;
  const role = ["mentor", "mentee", "company"].includes(sp.role ?? "") ? sp.role : "mentee";
  return (
    <div className="mx-auto max-w-md py-8">
      <Card>
        <h1 className="text-xl font-bold">Criar conta na Ponte</h1>
        <div className="mt-4">
          <Flash params={sp} inline />
        </div>
        <p className="mb-4 text-sm text-muted">
          {process.env.REQUIRE_APPROVAL === "1" ? "A administracao confere cada cadastro." : "Complete seu perfil depois para receber sugestoes."}
        </p>
        <form action={registerAccount} className="space-y-3">
          <input type="hidden" name={SIGNUP_STARTED_FIELD} value={signupStartedAt()} />
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label>
              Deixe este campo em branco
              <input name={SIGNUP_TRAP_FIELD} type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
            </label>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Como voce quer participar?</legend>
            <div className="grid grid-cols-3 gap-2">
              {[
                ["mentee", "Sou Mentorado"],
                ["mentor", "Sou Mentor"],
                ["company", "Sou Empresa"],
              ].map(([value, label]) => (
                <label key={value} className="flex cursor-pointer items-center justify-center rounded-md border border-line px-2 py-2.5 text-center text-xs font-medium text-muted has-[:checked]:border-accent has-[:checked]:bg-accent/10 has-[:checked]:text-fg has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent">
                  <input type="radio" name="role" value={value} defaultChecked={role === value} className="sr-only" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block space-y-1 text-sm">
            <span>Nome completo ou nome da empresa</span>
            <input name="name" required minLength={2} autoComplete="name" className={inputCls} />
          </label>
          <label className="block space-y-1 text-sm">
            <span>Email</span>
            <input name="email" type="email" required autoComplete="email" placeholder="email@exemplo.com" className={inputCls} />
          </label>
          <div className="space-y-1 text-sm">
            <label htmlFor="senha" className="block">Senha</label>
            <PasswordInput id="senha" name="password" autoComplete="new-password" minLength={8} describedBy="regra-senha" />
            <span id="regra-senha" className="text-xs text-muted">{PASSWORD_HINT}</span>
          </div>
          <div className="space-y-1 text-sm">
            <label htmlFor="confirmacao" className="block">Confirme a senha</label>
            <PasswordInput id="confirmacao" name="confirmation" autoComplete="new-password" minLength={8} />
          </div>
          <TermsAccept label={
            <span>Li e aceito os <Link href="/termos" target="_blank" className="text-accent underline">Termos de Uso</Link> e o <Link href="/conduta" target="_blank" className="text-accent underline">Codigo de Conduta</Link>. A participacao na Ponte nao cria vinculo empregaticio.</span>
          }>
            <TermsText />
          </TermsAccept>
          <input type="hidden" name="code_of_conduct" value="on" />
          <label className="flex items-start gap-2 text-xs leading-relaxed text-muted">
            <input name="public_profile_consent" type="checkbox" required className="mt-0.5" />
            <span>Entendo que meu nome, resumo, bio, habilidades e contribuicoes ficam visiveis na comunidade.</span>
          </label>
          <label className="flex items-start gap-2 text-xs leading-relaxed text-muted">
            <input name="image_consent" type="checkbox" className="mt-0.5" />
            <span>Autorizo o uso da minha imagem em registros da Ponte (opcional).</span>
          </label>
          <SubmitButton className={`${btnCls} w-full`}>
            Criar minha conta
          </SubmitButton>
        </form>
        <p className="mt-4 text-center text-sm text-muted">
          Ja tem conta?{" "}
          <Link href="/login" className="text-accent hover:underline">
            Entrar
          </Link>
        </p>
      </Card>
    </div>
  );
}
