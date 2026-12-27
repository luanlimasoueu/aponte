import { SubmitButton } from "@/components/submit-button";
import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/lib/actions";
import { getSessionUser } from "@/lib/auth";
import { safeReturn } from "@/lib/session";
import { PasswordInput } from "@/components/password-input";
import { Card, Flash, inputCls, btnCls } from "@/components/ui";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; msg?: string; next?: string }>;
}) {
  const sp = await searchParams;
  const next = safeReturn(sp.next ?? "", "");
  if (next && (await getSessionUser())) redirect(next);
  const googleReady = !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  return (
    <div className="mx-auto max-w-sm py-10">
      <Card>
        <h1 className="text-xl font-bold">Entrar na Ponte</h1>
        <div className="mt-4">
          <Flash params={sp} inline />
        </div>
        {googleReady && <><a
          href={`/auth/google${next ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="mb-4 flex w-full items-center justify-center gap-2 rounded-md border border-line bg-raised px-4 py-2 text-sm font-medium text-fg transition-colors hover:border-fg/40"
        >
          Entrar com Google
        </a>
        <div className="mb-4 flex items-center gap-3 text-xs text-muted">
          <span className="h-px flex-1 bg-line" />
          ou com email e senha
          <span className="h-px flex-1 bg-line" />
        </div></>}
        <form action={login} className="space-y-4">
          {next && <input type="hidden" name="next" value={next} />}
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium">E-mail</label>
            <input id="email" name="email" type="email" required autoComplete="email" autoCapitalize="none" className={inputCls} />
          </div>
          <div>
            <label htmlFor="senha" className="mb-1 block text-sm font-medium">Senha</label>
            <PasswordInput id="senha" name="password" autoComplete="current-password" />
          </div>
          <SubmitButton className={`${btnCls} w-full`}>
            Entrar
          </SubmitButton>
        </form>
        <p className="mt-4 text-center text-sm text-muted">
          <Link href="/esqueci-senha" className="mb-3 block text-accent hover:underline">
            Esqueci minha senha
          </Link>
          Ainda nao tem conta?{" "}
          <Link href="/signup" className="text-accent hover:underline">
            Criar conta
          </Link>
        </p>
      </Card>
    </div>
  );
}
