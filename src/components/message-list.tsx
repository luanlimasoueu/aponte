"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Lista da conversa com rolagem propria, que abre na mensagem mais recente. */
export function MessageList({ lastId, children }: { lastId: number; children: ReactNode }) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [lastId]);
  return (
    <ol ref={list} tabIndex={0} aria-label="Mensagens" className="max-h-[45dvh] space-y-3 overflow-y-auto md:max-h-[55dvh]">
      {children}
    </ol>
  );
}
