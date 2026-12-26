"use client";

import { useEffect, useState, useId, useRef } from "react";

/** Seletor pesquisável e compacto. Usa os mesmos checkboxes e FormData do fluxo original. */
export function ChoiceField({ legend, name, options, selected = [], hint }: {
  legend: string; name: string; options: readonly string[]; selected?: string[]; hint?: string;
}) {
  const [value, setValue] = useState<string[]>(selected);
  const [search, setSearch] = useState("");
  const id = useId();
  const field = useRef<HTMLFieldSetElement>(null);
  const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const matches = (o: string) => normalize(o).includes(normalize(search));
  function sync() {
    const checked = field.current?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]:checked');
    setValue(Array.from(checked ?? [], (el) => el.value));
  }
  useEffect(() => {
    const form = field.current?.closest("form");
    const reset = () => queueMicrotask(sync);
    form?.addEventListener("reset", reset);
    form?.addEventListener("ponte:form-restored", sync);
    return () => {
      form?.removeEventListener("reset", reset);
      form?.removeEventListener("ponte:form-restored", sync);
    };
  }, []);
  return (
    <fieldset ref={field} className="space-y-2">
      <legend className="text-sm font-medium">{legend}</legend>
      {hint && <p className="text-xs text-muted">{hint}</p>}
      {value.length > 0 && <div className="flex flex-wrap gap-1.5" aria-live="polite">
        {value.map((v) => <button key={v} type="button" onClick={() => {
          const input = Array.from(field.current?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]') ?? []).find((el) => el.value === v);
          if (input) { input.checked = false; sync(); }
        }} aria-label={`Remover ${v}`} className="rounded-lg bg-accent/15 px-2.5 py-1.5 text-xs font-medium text-accent">{v} <span aria-hidden="true">×</span></button>)}
      </div>}
      <div className="rounded-xl border border-line bg-ink/35 p-2.5">
        <label className="sr-only" htmlFor={id}>Buscar {legend}</label>
        <input id={id} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar opções" className="w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm" />
        <div className="mt-2 max-h-32 overflow-y-auto pr-1">
          <div className="flex flex-wrap gap-1.5">
            {options.map((o) => <label key={o} hidden={!matches(o)} className={`${matches(o) ? "inline-flex" : "hidden"} cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-raised px-2.5 py-2 text-xs text-fg has-[:checked]:border-accent/60 has-[:checked]:bg-accent/15 has-[:checked]:text-accent`}>
              <input type="checkbox" name={name} value={o} defaultChecked={selected.includes(o)} onChange={sync} className="accent-accent" />{o}
            </label>)}
          </div>
          {!options.some(matches) && <p className="py-2 text-sm text-muted">Nenhuma opção encontrada.</p>}
        </div>
      </div>
    </fieldset>
  );
}
