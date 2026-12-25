import { SubmitButton } from "@/components/submit-button";
import type { Metadata } from "next";
import { PASSWORD_HINT } from "@/lib/password-policy";
import { resetTokenUser } from "@/lib/reset-token";
import Link from "next/link";
import { resetPassword } from "@/lib/password-reset";
import { PasswordInput } from "@/components/password-input";
import { Card, Flash, btnCls } from "@/components/ui";

export const metadata: Metadata = { title: "Nova senha — Ponte" };

export default async function RedefinirSenhaPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const sp = await searchParams;
  const owner = sp.token ? await resetTokenUser(sp.token) : null;
  return (
    <div className="mx-auto max-w-md py-8">
      <Card>
        <h1 className="text-xl font-bold">Criar nova senha</h1>
        {owner && <p className="mt-2 text-sm text-muted">Pedido confirmado, {owner.name}. Agora crie sua nova senha.</p>}
        <div className="mt-4"><Flash params={{ error: sp.error }} /></div>
        {!owner ? (
          <p className="text-sm text-muted">Este link e invalido, expirou ou ja foi usado. <Link href="/esqueci-senha" className="text-accent hover:underline">Peca um novo link</Link>.</p>
        ) : (
          <form action={resetPassword} className="space-y-3">
            <input type="hidden" name="token" value={sp.token} />
            <div className="space-y-1 text-sm">
              <label htmlFor="senha" className="block">Nova senha</label>
              <PasswordInput id="senha" name="password" autoComplete="new-password" minLength={8} describedBy="regra-senha" />
              <span id="regra-senha" className="text-xs text-muted">{PASSWORD_HINT}</span>
            </div>
            <div className="space-y-1 text-sm">
              <label htmlFor="confirmacao" className="block">Confirme a nova senha</label>
              <PasswordInput id="confirmacao" name="confirmation" autoComplete="new-password" minLength={8} />
            </div>
            <SubmitButton className={`${btnCls} w-full`}>Salvar nova senha</SubmitButton>
          </form>
        )}
      </Card>
    </div>
  );
}
