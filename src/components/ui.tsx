import type { ReactNode } from "react";

const BADGE_COLORS: Record<string, string> = {
  mentor: "border-accent/30 bg-accent/10 text-accent",
  mentee: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  company: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  open_source: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  evento: "border-rose-400/30 bg-rose-400/10 text-rose-300",
  vaga: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  projeto: "border-line bg-raised text-muted",
  pending: "border-line bg-raised text-muted",
  active: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  online: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  in_person: "border-pink/30 bg-pink/10 text-pink",
  hybrid: "border-violet/30 bg-violet/10 text-violet",
  requested: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  approved: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  waitlist: "border-line bg-raised text-muted",
  revoked: "border-red-400/30 bg-red-400/10 text-red-300",
};

export const ROLE_LABELS: Record<string, string> = {
  mentor: "Mentor(a)",
  mentee: "Mentorado(a)",
  company: "Empresa",
};

export const TYPE_LABELS: Record<string, string> = {
  open_source: "Open source",
  evento: "Evento",
  vaga: "Vaga",
  projeto: "Projeto",
};

export function Badge({ kind, label }: { kind: string; label?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${BADGE_COLORS[kind] ?? "border-line bg-raised text-muted"}`}
    >
      {label ?? ROLE_LABELS[kind] ?? TYPE_LABELS[kind] ?? kind}
    </span>
  );
}

export function SkillChips({ skills }: { skills: string }) {
  const items = skills
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (items.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((s) => (
        <span
          key={s}
          className="rounded-full border border-line bg-raised px-2.5 py-0.5 text-xs text-muted"
        >
          {s}
        </span>
      ))}
    </div>
  );
}

export function Card({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <div id={id} className={`rounded-xl border border-line bg-surface p-5 ${className}`}>
      {children}
    </div>
  );
}

/** Quadro recolhido: mostra so o titulo e abre o conteudo ao toque. Usado nos formularios do Painel. */
export function FoldCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group rounded-xl border border-line bg-surface">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4">
        <h3 className="font-semibold">{title}</h3>
        <svg width="16" height="16" viewBox="0 0 12 12" fill="none" aria-hidden="true" className="shrink-0 text-muted transition-transform group-open:rotate-180"><path d="M3 4.5 6 7.5 9 4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
      </summary>
      <div className="px-5 pb-5">{children}</div>
    </details>
  );
}

/** Circulo com as iniciais do nome. E decorativo: o nome sempre aparece ao lado. */
export function Avatar({ name, big = false }: { name: string; big?: boolean }) {
  const words = name.trim().split(/\s+/);
  const initials = [words[0], words.length > 1 ? words[words.length - 1] : ""].map((w) => [...(w ?? "")][0] ?? "").join("");
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 select-none items-center justify-center rounded-full bg-accent/15 font-semibold uppercase text-accent ${big ? "h-20 w-20 text-2xl" : "h-10 w-10 text-sm"}`}
    >
      {initials}
    </span>
  );
}

/** Interruptor deslizante para permissoes e preferencias. Envie `value` so quando a action esperar um valor especifico. */
export function Toggle({ name, label, hint, defaultChecked, value }: { name: string; label: string; hint?: string; defaultChecked?: boolean; value?: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 text-sm">
      <span>
        {label}
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
      <span className="relative inline-flex shrink-0">
        <input type="checkbox" name={name} defaultChecked={defaultChecked} {...(value ? { value } : {})} className="peer sr-only" />
        <span
          aria-hidden="true"
          className="h-6 w-11 rounded-full border border-line bg-raised transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:border-accent peer-checked:bg-accent peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-accent/50"
        />
      </span>
    </label>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted">
      {children}
    </p>
  );
}

export function Flash({ params }: { params: { msg?: string; error?: string } }) {
  if (!params.msg && !params.error) return null;
  return (
    <div
      role={params.error ? "alert" : "status"}
      className={`mb-4 rounded-md border px-4 py-3 text-sm ${
        params.error
          ? "border-red-400/30 bg-red-400/10 text-red-300"
          : "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
      }`}
    >
      {params.error ?? params.msg}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted/70 italic">{children}</p>;
}

export const inputCls =
  "touch-target w-full rounded-xl border border-line bg-ink px-3 py-2 text-sm text-fg placeholder:text-muted/50 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/40";

export const btnCls =
  "touch-target inline-flex items-center justify-center rounded-xl bg-fg px-4 py-2 text-sm font-semibold text-btn-text hover:opacity-90 transition-opacity cursor-pointer";

export const btnSecondaryCls =
  "touch-target inline-flex items-center justify-center rounded-xl border border-line bg-transparent px-4 py-2 text-sm font-medium text-fg hover:border-fg/40 hover:bg-raised transition-colors cursor-pointer";

export function CheckGroup({
  legend, name, options, selected = [], hint, columns = 2,
}: {
  legend: string;
  name: string;
  options: readonly string[];
  selected?: string[];
  hint?: string;
  columns?: 2 | 3 | 4;
}) {
  const cols = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "grid-cols-2 sm:grid-cols-4" }[columns];
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-fg">{legend}</legend>
      {hint && <p className="text-xs text-muted">{hint}</p>}
      <div className={`grid gap-1.5 ${cols}`}>
        {options.map((o) => (
          <label
            key={o}
            className="touch-target flex cursor-pointer items-center gap-2 rounded-xl border border-line px-2.5 py-1.5 text-sm text-muted transition-colors hover:border-fg/30 has-[:checked]:border-accent/60 has-[:checked]:bg-accent/10 has-[:checked]:text-fg has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent"
          >
            <input type="checkbox" name={name} value={o} defaultChecked={selected.includes(o)} className="accent-accent" />
            {o}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function SelectField({
  label, name, options, value = "", placeholder = "Selecione",
}: {
  label: string;
  name: string;
  options: readonly string[];
  value?: string;
  placeholder?: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-fg">{label}</span>
      <select name={name} defaultValue={value} className={inputCls}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-fg">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function MatchMeter({ percent }: { percent: number }) {
  const tone = percent >= 75 ? "bg-emerald-400" : percent >= 50 ? "bg-accent" : "bg-amber-400";
  return (
    <div className="min-w-[120px]">
      <p className="text-right text-2xl font-bold tabular-nums text-fg">
        {percent}%<span className="sr-only"> de compatibilidade</span>
      </p>
      <div className="mt-1 h-1.5 rounded-full bg-raised" aria-hidden="true">
        <div className={`h-1.5 rounded-full ${tone}`} style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-1 text-right text-[11px] uppercase tracking-wider text-muted">compatibilidade</p>
    </div>
  );
}

export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="py-6 md:py-10">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
      {children && <div className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{children}</div>}
    </div>
  );
}
