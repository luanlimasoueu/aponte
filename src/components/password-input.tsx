"use client";

import { useState } from "react";
import { inputCls } from "@/components/ui";

/** Campo de senha com botao de mostrar. data-secret impede o FormKeeper de guardar o valor quando ele esta visivel. */
export function PasswordInput({ id, name, autoComplete, minLength, describedBy }: {
  id: string; name: string; autoComplete: "current-password" | "new-password"; minLength?: number; describedBy?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input id={id} name={name} type={visible ? "text" : "password"} required minLength={minLength} autoComplete={autoComplete}
        aria-describedby={describedBy} data-secret autoCapitalize="none" autoCorrect="off" spellCheck={false} className={`${inputCls} pr-20`} />
      <button type="button" onClick={() => setVisible(!visible)} aria-controls={id} aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
        className="absolute inset-y-0 right-0 cursor-pointer px-3 text-xs font-medium text-accent">
        {visible ? "Ocultar" : "Mostrar"}
      </button>
    </div>
  );
}
