"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { askHelp, requestHumanHelp } from "@/lib/help-actions";
import { HELP_MAX, type HelpReply } from "@/lib/help-shared";
import { btnCls, btnSecondaryCls, inputCls } from "@/components/ui";

type Msg =
  | { id: number; from: "user"; text: string }
  | { id: number; from: "bot"; reply: HelpReply; question?: string };

const NOT_FOUND = "Não encontrei essa informação no site da Ponte, então prefiro não arriscar uma resposta. Como você quer continuar?";
const UNAVAILABLE = "A assistente está indisponível agora. Como você quer continuar?";

let seq = 0;

export function useHelpChat() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [pending, start] = useTransition();
  const ask = (text: string) => {
    const q = text.trim();
    if (!q || pending) return;
    setMsgs((m) => [...m, { id: ++seq, from: "user", text: q }]);
    start(async () => {
      let reply: HelpReply;
      try {
        reply = await askHelp(q);
      } catch {
        reply = { kind: "unknown", reason: "unavailable" };
      }
      setMsgs((m) => [...m, { id: ++seq, from: "bot", reply, question: q }]);
    });
  };
  return { msgs, pending, ask };
}

function Options({ question, loggedIn }: { question: string; loggedIn: boolean }) {
  const [state, setState] = useState<{ ok?: boolean; error?: string }>({});
  const [pending, start] = useTransition();
  const mail = `/contatos?tipo=${encodeURIComponent("Dúvida")}&mensagem=${encodeURIComponent(question)}`;
  if (state.ok) {
    return (
      <p role="status" className="mt-2 rounded-md border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-emerald-200">
        Pergunta enviada para a equipe. A resposta chega no sino e por e-mail, e fica em <Link href="/duvidas#minhas-perguntas" className="underline">Minhas perguntas</Link>.
      </p>
    );
  }
  return (
    <div className="mt-2.5 flex flex-col gap-2">
      {loggedIn ? (
        <button type="button" disabled={pending} className={`${btnCls} disabled:opacity-60`}
          onClick={() => start(async () => setState(await requestHumanHelp(question).catch(() => ({ error: "Não foi possível enviar agora. Tente de novo." }))))}>
          {pending ? "Enviando..." : "Esperar a resposta da equipe"}
        </button>
      ) : (
        <Link href="/login?next=/duvidas" className={btnCls}>Entrar para esperar a resposta da equipe</Link>
      )}
      <Link href={mail} className={btnSecondaryCls}>Enviar por e-mail</Link>
      {state.error && <p role="alert" className="text-red-300">{state.error}</p>}
    </div>
  );
}

function Bubble({ m, loggedIn }: { m: Msg; loggedIn: boolean }) {
  if (m.from === "user") {
    return <div className="max-w-[85%] self-end whitespace-pre-wrap rounded-2xl rounded-br-sm bg-accent px-3 py-2 text-ink [overflow-wrap:anywhere]">{m.text}</div>;
  }
  const r = m.reply;
  return (
    <div className="max-w-[90%] self-start rounded-2xl rounded-bl-sm border border-line bg-raised px-3 py-2.5 [overflow-wrap:anywhere]">
      {r.kind === "answer" ? (
        <>
          <p className="whitespace-pre-wrap">{r.text}</p>
          <p className="mt-1.5 text-xs text-muted">
            Fonte:{" "}
            {r.sources.map((s, i) => (
              <span key={s.label}>
                {i > 0 && ", "}
                {s.path ? <Link href={s.path} className="text-accent hover:underline">{s.label}</Link> : s.label}
              </span>
            ))}
          </p>
        </>
      ) : r.kind === "error" ? (
        <p role="alert" className="text-red-300">{r.message}</p>
      ) : (
        <>
          <p>{r.reason === "limit" ? `${r.message} Se preferir:` : r.reason === "unavailable" ? UNAVAILABLE : NOT_FOUND}</p>
          {m.question && <Options question={m.question} loggedIn={loggedIn} />}
        </>
      )}
    </div>
  );
}

export function HelpChat({ loggedIn, chat, className = "", header }: { loggedIn: boolean; chat: ReturnType<typeof useHelpChat>; className?: string; header?: React.ReactNode }) {
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const { msgs, pending, ask } = chat;
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs.length, pending]);
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || pending) return;
    ask(text);
    setText("");
  };
  return (
    <div className={`flex min-h-0 flex-col overflow-hidden bg-surface text-sm ${className}`}>
      {header}
      <div ref={listRef} aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-4 py-4">
        <div className="max-w-[90%] self-start rounded-2xl rounded-bl-sm border border-line bg-raised px-3 py-2.5">
          Olá! Sou a assistente da Ponte. Respondo dúvidas sobre a plataforma com base nos textos do site.
        </div>
        {msgs.map((m) => <Bubble key={m.id} m={m} loggedIn={loggedIn} />)}
        {pending && <div className="self-start rounded-2xl border border-line bg-raised px-3 py-2 text-muted">Procurando nos textos do site...</div>}
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-line p-3">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={HELP_MAX} placeholder="Escreva sua dúvida..." aria-label="Sua dúvida" className={inputCls} />
        <button disabled={pending || !text.trim()} className={`${btnCls} shrink-0 disabled:opacity-60`}>Enviar</button>
      </form>
      <p className="px-3 pb-3 text-[11px] leading-snug text-muted">Respostas geradas por IA com base nos textos do site. Não envie dados pessoais.</p>
    </div>
  );
}
