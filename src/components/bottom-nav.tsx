"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS = {
  painel: "M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z",
  pessoas: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.3M18 14.6c2.1.8 3.5 2.7 3.5 5.4",
  eventos: "M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1ZM4 11h16M8 3v4M16 3v4",
  mensagens: "M5 5h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
};

const PEOPLE: Record<string, { href: string; label: string }> = {
  mentor: { href: "/minha-rede?aba=mentorados", label: "Mentorados" },
  company: { href: "/talentos", label: "Talentos" },
  mentee: { href: "/mentores", label: "Mentores" },
};

/** Barra fixa do celular para quem entrou. A quinta posicao e o botao de menu, que fica no cabecalho (layout.tsx). */
export function BottomNav({ role, unreadMessages }: { role: string; unreadMessages: number }) {
  const path = usePathname();
  const items = [
    { href: "/dashboard", label: "Painel", icon: ICONS.painel },
    { ...(PEOPLE[role] ?? PEOPLE.mentee), icon: ICONS.pessoas },
    { href: "/eventos", label: "Eventos", icon: ICONS.eventos },
    { href: "/mensagens", label: "Mensagens", icon: ICONS.mensagens, count: unreadMessages },
  ];
  return (
    <nav aria-label="Atalhos" className="ponte-glass fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 grid grid-cols-5 rounded-2xl md:hidden">
      {items.map(({ href, label, icon, count = 0 }) => {
        const base = href.split("?")[0];
        const active = path === base || path.startsWith(`${base}/`);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}
            className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${active ? "text-accent" : "text-muted"}`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={icon} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {label}
            {count > 0 && <span className="absolute left-1/2 top-1.5 ml-1.5 rounded-full bg-accent px-1.5 text-[10px] font-bold text-ink">{count}<span className="sr-only"> não lidas</span></span>}
          </Link>
        );
      })}
    </nav>
  );
}
