"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { HelpChat, useHelpChat } from "@/components/help-chat";

export function HelpWidget({ loggedIn }: { loggedIn: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const chat = useHelpChat();
  if (path.startsWith("/admin") || path === "/duvidas") return null;
  // No celular, quem entrou tem a barra inferior; em conversas e no perfil o botao cobriria "Enviar" e "Salvar".
  const place = !loggedIn ? "bottom-5" : `bottom-[calc(5.75rem+env(safe-area-inset-bottom))] md:bottom-5${path === "/mensagens" || path === "/perfil" ? " max-md:hidden" : ""}`;
  return (
    <>
      {!open && (
        <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label="? Tire sua dúvida"
          className={`ponte-glass fixed right-5 z-30 cursor-pointer rounded-full px-3 py-2.5 text-sm font-semibold text-accent transition-colors hover:[--glass-edge:rgba(178,194,255,0.45)] ${place}`}>
          <span aria-hidden="true">?</span><span className="sr-only sm:not-sr-only"> Tire sua dúvida</span>
        </button>
      )}
      <div role="dialog" aria-label="Dúvidas sobre a Ponte" hidden={!open}
        className="fixed inset-0 z-50 border border-line bg-surface shadow-2xl shadow-black/40 sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[560px] sm:max-h-[calc(100dvh-2.5rem)] sm:w-[380px] sm:rounded-2xl">
        <HelpChat loggedIn={loggedIn} chat={chat} className="h-full sm:rounded-2xl"
          header={
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/10 text-xs font-bold text-accent">IA</span>
              <div className="min-w-0">
                <p className="font-semibold">Dúvidas sobre a Ponte</p>
                <p className="text-xs text-muted">Assistente da Ponte</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Fechar" className="ml-auto cursor-pointer rounded-md px-2 py-1 text-lg leading-none text-muted hover:text-fg">×</button>
            </div>
          } />
      </div>
    </>
  );
}
