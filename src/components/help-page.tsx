"use client";

import { HelpChat, useHelpChat } from "@/components/help-chat";
import { Eyebrow, btnSecondaryCls } from "@/components/ui";

const SUGGESTIONS = ["Como peço uma mentoria?", "Como me inscrevo num evento?", "Como recebo um certificado?"];

export function HelpPage({ loggedIn }: { loggedIn: boolean }) {
  const chat = useHelpChat();
  return (
    <div className="grid gap-8 lg:grid-cols-[280px_1fr] lg:gap-12">
      <section>
        <Eyebrow>Dúvidas</Eyebrow>
        <h1 className="mt-4 text-4xl font-bold tracking-tight">Pergunte para a Ponte</h1>
        <p className="mt-4 leading-relaxed text-muted">
          A assistente responde com base no que está escrito no site. Quando não souber, você escolhe: esperar a resposta da equipe ou enviar por e-mail.
        </p>
        <p className="mt-6 text-sm text-muted">Sugestões:</p>
        <div className="mt-2 flex flex-col gap-2">
          {SUGGESTIONS.map((s) => (
            <button key={s} type="button" disabled={chat.pending} onClick={() => chat.ask(s)} className={`${btnSecondaryCls} disabled:opacity-60`}>{s}</button>
          ))}
        </div>
      </section>
      <HelpChat loggedIn={loggedIn} chat={chat} className="h-[600px] max-h-[80dvh] rounded-2xl border border-line bg-surface"
        header={
          <div className="flex items-center gap-3 border-b border-line px-4 py-3">
            <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/10 text-xs font-bold text-accent">IA</span>
            <p className="font-semibold">Assistente da Ponte</p>
          </div>
        } />
    </div>
  );
}
