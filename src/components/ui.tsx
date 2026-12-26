import type { ReactNode } from "react";

const BADGE_COLORS: Record<string, string> = {
  mentor: "border-[rgba(59,130,246,0.32)] bg-[rgba(59,130,246,0.14)] text-[#93c5fd]",
  mentee: "border-[rgba(34,197,94,0.32)] bg-[rgba(34,197,94,0.14)] text-[#86efac]",
  company: "border-[rgba(245,158,11,0.32)] bg-[rgba(245,158,11,0.14)] text-[#fcd34d]",
  open_source: "border-[rgba(14,165,233,0.32)] bg-[rgba(14,165,233,0.14)] text-[#7dd3fc]",
  evento: "border-[rgba(244,63,94,0.32)] bg-[rgba(244,63,94,0.14)] text-[#fda4af]",
  vaga: "border-[rgba(245,158,11,0.32)] bg-[rgba(245,158,11,0.14)] text-[#fcd34d]",
  projeto: "border-line bg-raised text-muted",
  pending: "border-[rgba(245,158,11,0.32)] bg-[rgba(245,158,11,0.14)] text-[#fcd34d]",
  active: "border-[rgba(34,197,94,0.32)] bg-[rgba(34,197,94,0.14)] text-[#86efac]",
  online: "border-[rgba(14,165,233,0.32)] bg-[rgba(14,165,233,0.14)] text-[#7dd3fc]",
  in_person: "border-[rgba(244,114,182,0.32)] bg-[rgba(244,114,182,0.14)] text-[#f9a8d4]",
  hybrid: "border-[rgba(139,92,246,0.32)] bg-[rgba(139,92,246,0.14)] text-[#c4b5fd]",
  requested: "border-[rgba(245,158,11,0.32)] bg-[rgba(245,158,11,0.14)] text-[#fcd34d]",
  approved: "border-[rgba(34,197,94,0.32)] bg-[rgba(34,197,94,0.14)] text-[#86efac]",
  waitlist: "border-[rgba(139,92,246,0.32)] bg-[rgba(139,92,246,0.14)] text-[#c4b5fd]",
  declined: "border-[rgba(244,63,94,0.32)] bg-[rgba(244,63,94,0.14)] text-[#fda4af]",
  cancelled: "border-[rgba(244,63,94,0.32)] bg-[rgba(244,63,94,0.14)] text-[#fda4af]",
  revoked: "border-[rgba(244,63,94,0.32)] bg-[rgba(244,63,94,0.14)] text-[#fda4af]",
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
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${BADGE_COLORS[kind] ?? "border-line bg-raised text-muted"}`}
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
          className="rounded-md bg-raised px-2.5 py-1 text-xs text-fg/85"
        >
          {s}
        </span>
      ))}
    </div>
  );
}

export function Card({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <div id={id} className={`ponte-card border border-line bg-surface p-5 sm:p-6 ${className}`}>
      {children}
    </div>
  );
}

/** Quadro recolhido: mostra so o titulo e abre o conteudo ao toque. Usado nos formularios do Painel. */
export function FoldCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group ponte-card border border-line bg-surface">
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
      className={`flex shrink-0 select-none items-center justify-center rounded-full bg-accent/20 font-semibold uppercase text-accent ${big ? "h-20 w-20 text-2xl" : "h-10 w-10 text-sm"}`}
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
    <p className="text-xs font-medium tracking-wide text-muted">
      {children}
    </p>
  );
}

export { Flash } from "./flash-toast";

const EMPTY_ICON = "M20 7v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7m18 0v-.5a1.5 1.5 0 0 0-1.5-1.5h-17A1.5 1.5 0 0 0 2 6.5V7m18 0-8.7 6.1a1 1 0 0 1-1.2 0L4 7";

/** Estado vazio: texto simples ou card com icone + CTA quando `title`/`action` sao enviados. */
export function Empty({ children, title, action, icon }: { children: ReactNode; title?: string; action?: ReactNode; icon?: string }) {
  if (!title && !action) return <p className="text-sm text-muted/70 italic">{children}</p>;
  return (
    <div className="ponte-card flex flex-col items-center border border-dashed border-line bg-surface/50 px-6 py-10 text-center">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-muted/60">
        <path d={icon ?? EMPTY_ICON} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {title && <p className="mt-3 text-sm font-semibold text-fg">{title}</p>}
      <p className="mt-1 text-sm text-muted">{children}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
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
    <div className="py-8 md:py-12">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1 className="ponte-page-title mt-2 font-bold">{title}</h1>
      {children && <div className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{children}</div>}
    </div>
  );
}
