"use client";

import { useState } from "react";
import { FAQ, filterFaq } from "@/lib/faq";
import { inputCls } from "@/components/ui";

const ALL = [{ id: "", label: "Todas" }, ...FAQ.map(({ id, label }) => ({ id, label }))];

export function FaqBrowser() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const results = filterFaq(query, category);
  return (
    <div className="grid gap-6 lg:grid-cols-[250px_1fr] lg:gap-10">
      <nav aria-label="Assuntos" className="-mx-5 overflow-x-auto px-5 lg:mx-0 lg:overflow-visible lg:px-0">
        <p className="mb-2 hidden px-3 font-mono text-xs uppercase tracking-widest text-muted lg:block">Assuntos</p>
        <ul className="flex gap-2 lg:flex-col lg:gap-0.5">
          {ALL.map((c) => (
            <li key={c.id} className="shrink-0">
              <button type="button" aria-pressed={category === c.id} onClick={() => setCategory(c.id)}
                className={`cursor-pointer whitespace-nowrap rounded-full border px-3 py-1.5 text-sm transition-colors lg:w-full lg:whitespace-normal lg:rounded-md lg:border-0 lg:py-2 lg:text-left ${
                  category === c.id ? "border-accent bg-accent font-semibold text-ink lg:bg-accent/15 lg:font-normal lg:text-fg" : "border-line text-muted hover:text-fg"}`}>
                {c.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0">
        <label className="block">
          <span className="sr-only">Buscar uma dúvida</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar uma dúvida... ex.: certificado" className={`${inputCls} py-2.5`} />
        </label>
        <div aria-live="polite">
          {results.length === 0 ? (
            <p className="mt-8 text-sm text-muted">Nenhuma pergunta encontrada. Tente outras palavras ou envie sua dúvida por e-mail, no fim da página.</p>
          ) : results.map((c) => (
            <section key={c.id} aria-labelledby={`faq-${c.id}`} className="mt-8">
              <h2 id={`faq-${c.id}`} className="mb-1 text-lg font-semibold">{c.label}</h2>
              {c.items.map((i) => (
                <details key={i.q} className="group border-b border-line">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 font-medium [&::-webkit-details-marker]:hidden">
                    {i.q}
                    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180">
                      <path d="m5 8 5 5 5-5" />
                    </svg>
                  </summary>
                  <p className="pb-4 leading-relaxed text-muted">{i.a}</p>
                </details>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
