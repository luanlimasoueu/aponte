"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const icons = {
  home: "M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z",
  people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.3M18 14.6c2.1.8 3.5 2.7 3.5 5.4",
  projects: "M4 6h6l2 2h8v12H4z",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  messages: "M4 5h16v13H9l-5 3z",
  bell: "M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0",
};
export function AppSidebar({ role, unreadMessages, unread }: { role: string; unreadMessages: number; unread: number }) {
  const path = usePathname();
  const people = role === "mentor" ? { href: "/minha-rede?aba=mentorados", label: "Mentorados" } : role === "company" ? { href: "/talentos", label: "Talentos" } : { href: "/mentores", label: "Mentoria" };
  const entries = [
    { href: "/dashboard", label: "Início", icon: icons.home },
    { ...people, icon: icons.people },
    { href: "/eventos", label: "Eventos", icon: icons.calendar },
    { href: "/mensagens", label: "Mensagens", icon: icons.messages, count: unreadMessages },
    { href: "/perfil", label: "Meu perfil", icon: icons.user },
  ];
  return <aside className="ponte-sidebar hidden border-r border-line bg-ink/40 px-3 py-7 xl:block">
    <nav aria-label="Navegação do aplicativo" className="space-y-1">
      {entries.map((e) => {
        const base = e.href.split("?")[0];
        const active = path === base || path.startsWith(base + "/");
        return <Link key={e.href} href={e.href} aria-current={active ? "page" : undefined} className={`flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-all duration-150 ${active ? "bg-accent/15 text-accent" : "text-muted hover:bg-raised hover:text-fg"}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={e.icon} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          {e.label}{!!e.count && <span className="ml-auto rounded-full bg-accent px-2 py-0.5 text-xs text-ink">{e.count}</span>}
        </Link>;
      })}
      {unread > 0 && (
        <Link href="/notificacoes" aria-current={path === "/notificacoes" ? "page" : undefined} className={`flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${path === "/notificacoes" ? "bg-accent/15 text-accent" : "text-muted hover:bg-raised hover:text-fg"}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={icons.bell} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Notificações <span className="ml-auto rounded-full bg-accent px-2 py-0.5 text-xs text-ink">{unread}</span>
        </Link>
      )}
    </nav>
  </aside>;
}
