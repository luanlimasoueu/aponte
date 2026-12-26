"use client";

import { useCallback, useEffect, useState } from "react";

/** Feedback como toast flutuante: sucesso some sozinho em 6s, erro fica ate fechar. */
export function Flash({ params }: { params: { msg?: string; error?: string } }) {
  const message = params.error ?? params.msg;
  const [dismissed, setDismissed] = useState(false);
  const [prevMessage, setPrevMessage] = useState(message);
  if (prevMessage !== message) {
    setPrevMessage(message);
    setDismissed(false);
  }

  const dismiss = useCallback(() => {
    setDismissed(true);
    const url = new URL(window.location.href);
    url.searchParams.delete("msg");
    url.searchParams.delete("error");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }, []);

  useEffect(() => {
    if (!params.msg || dismissed) return;
    const t = setTimeout(dismiss, 6000);
    return () => clearTimeout(t);
  }, [params.msg, dismissed, dismiss]);

  if (!message || dismissed) return null;
  const isError = Boolean(params.error);

  return (
    <div
      role={isError ? "alert" : "status"}
      className={`fixed inset-x-4 bottom-20 z-[70] flex items-start gap-3 rounded-lg border bg-surface px-4 py-3 text-sm shadow-lg shadow-black/30 animate-[toastIn_.25s_ease-out] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-96 ${
        isError ? "border-red-400/30 text-red-200" : "border-emerald-400/30 text-emerald-200"
      }`}
    >
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{message}</span>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Fechar aviso"
        className="shrink-0 cursor-pointer rounded p-0.5 text-muted transition-colors hover:text-fg"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
