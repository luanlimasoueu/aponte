"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

/** Botao de formulario: fica desativado e mostra "Enviando..." enquanto a acao do servidor roda. */
export function SubmitButton({ children, className = "", name, value }: { children: ReactNode; className?: string; name?: string; value?: string }) {
  const { pending, data } = useFormStatus();
  const clicked = pending && (!name || data?.get(name) === value);
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={`${className} cursor-pointer disabled:cursor-wait disabled:opacity-70`}>
      {clicked ? "Enviando..." : children}
    </button>
  );
}
