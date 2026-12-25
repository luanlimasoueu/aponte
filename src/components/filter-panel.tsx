"use client";

import { useState, type ReactNode } from "react";
import { btnSecondaryCls } from "@/components/ui";

/** No celular os filtros ficam recolhidos em um botao, para os resultados aparecerem primeiro. Em telas largas ficam sempre abertos. */
export function FilterPanel({ children, active = 0 }: { children: ReactNode; active?: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="self-start">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="filtros" className={`${btnSecondaryCls} w-full lg:hidden`}>
        {open ? "Fechar filtros" : `Filtrar${active ? ` (${active})` : ""}`}
      </button>
      <div id="filtros" className={`${open ? "mt-3" : "hidden"} lg:mt-0 lg:block`}>{children}</div>
    </div>
  );
}
