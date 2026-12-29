import { SubmitButton } from "@/components/submit-button";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { createEvent } from "@/lib/actions";
import { MENTEE_EVENT_CATEGORIES } from "@/lib/catalog";
import { Field, Flash, inputCls } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Criar evento — Ponte" };

const modalities = [
  { value: "online", label: "Online" },
  { value: "in_person", label: "Presencial" },
  { value: "hybrid", label: "Híbrido" },
];

export default async function NovoEventoPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const mentee = user.role === "mentee";

  return (
    <div className="mx-auto max-w-lg space-y-6 py-10">
      <Link href="/eventos" className="text-sm text-muted hover:text-fg">← Eventos</Link>
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Criar encontro</h1>
        <p className="mt-1 text-muted">
          O essencial agora. Descrição, vagas e detalhes você ajusta depois, em Meus eventos.
        </p>
      </div>
      <Flash params={sp} />
      <form action={createEvent} className="group space-y-5">
        <input type="hidden" name="return" value="/eventos/novo" />
        <input
          name="title"
          required
          autoFocus
          placeholder="Nome do evento"
          className={`${inputCls} text-lg font-medium`}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Início">
            <input name="starts_at" type="datetime-local" required className={inputCls} />
          </Field>
          <Field label="Fim">
            <input name="ends_at" type="datetime-local" required className={inputCls} />
          </Field>
        </div>
        <div role="radiogroup" aria-label="Modalidade" className="grid grid-cols-3 gap-2">
          {modalities.map((m, i) => (
            <label key={m.value} className="cursor-pointer">
              <input type="radio" name="modality" value={m.value} defaultChecked={i === 0} className="peer sr-only" />
              <span className="touch-target block rounded-xl border border-line bg-surface px-3 py-2 text-center text-sm font-medium text-muted transition-colors peer-checked:border-fg peer-checked:bg-fg peer-checked:text-btn-text">
                {m.label}
              </span>
            </label>
          ))}
        </div>
        <div className="group-has-[[value=in_person]:checked]:hidden">
          <input
            name="online_url"
            type="text"
            inputMode="url"
            placeholder="Link do encontro (ex.: meet.google.com/abc-defg-hij)"
            aria-label="Link do encontro online"
            className={inputCls}
          />
        </div>
        <div className="group-has-[[value=online]:checked]:hidden">
          <input name="location" placeholder="Local presencial" aria-label="Local presencial" className={inputCls} />
        </div>
        {mentee && (
          <>
            <Field label="Categoria">
              <select name="category" required className={inputCls} defaultValue="">
                <option value="" disabled>Escolha</option>
                {MENTEE_EVENT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <p className="rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
              O evento passa pela aprovação da administração antes de aparecer em Eventos.
            </p>
          </>
        )}
        <SubmitButton className="btn-primary w-full">Publicar evento</SubmitButton>
      </form>
    </div>
  );
}
