import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { logout, resendEmailVerification } from "@/lib/actions";
import { getDb, getProfile, profileCompleteness } from "@/lib/db";
import { isTemporaryDatabase } from "@/lib/sql";
import { isPreview } from "@/lib/environment";
import { unreadMessageCount } from "@/lib/messages";
import { Suspense } from "react";
import { MobileMenuCloser } from "@/components/mobile-menu-closer";
import { PwaRegister } from "@/components/pwa-register";
import { FormKeeper } from "@/components/form-keeper";
import { HelpWidget } from "@/components/help-widget";
import { InstagramIcon, LinkedinIcon, MailIcon } from "@/components/contact-icons";
import { CONTACT } from "@/lib/contact";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
  title: "Ponte — mentoria entre geracoes de profissionais",
  description:
    "Comunidade que conecta profissionais experientes a pessoas em inicio de carreira ou transicao, em qualquer idade.",
  applicationName: "Ponte",
  icons: {
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    title: "Ponte",
    statusBarStyle: "black-translucent",
  },
  ...(isPreview() && { robots: { index: false, follow: false } }),
};

export const viewport: Viewport = {
  themeColor: "#071018",
  colorScheme: "dark",
  viewportFit: "cover",
};

const NAV = [
  { href: "/mentores", label: "Mentores" },
  { href: "/talentos", label: "Talentos" },
  { href: "/projetos", label: "Projetos" },
  { href: "/eventos", label: "Eventos" },
  { href: "/oportunidades", label: "Oportunidades" },
  { href: "/sobre", label: "Sobre" },
  { href: "/quem-somos", label: "Quem somos" },
  { href: "/duvidas-frequentes", label: "Dúvidas frequentes" },
  { href: "/contatos", label: "Contatos" },
];

const OPEN_SOURCE = { href: "/projetos?kind=open_source", label: "Projetos open source" };

function accountNav(role: string) {
  const base = [
    { href: "/dashboard", label: "Painel" },
    { href: "/perfil", label: "Meu perfil" },
    { href: "/meus-dados", label: "Meus dados" },
    { href: "/mensagens", label: "Mensagens" },
  ];
  if (role === "mentor")
    return [...base,
      { href: "/aprendizado", label: "Aprendizado" },
      { href: "/minha-rede?aba=mentorados", label: "Mentorados" },
      { href: "/encontros", label: "Encontros" },
      { href: "/empresas", label: "Empresas" },
      { href: "/meus-projetos", label: "Projetos mentorados" },
      OPEN_SOURCE,
      { href: "/meus-eventos", label: "Meus eventos" },
      { href: "/eventos-participantes", label: "Eventos participantes" },
      { href: "/certificados", label: "Certificados" }];
  if (role === "mentee")
    return [...base,
      { href: "/aprendizado", label: "Aprendizado" },
      { href: "/minha-rede?aba=mentores", label: "Mentores" },
      { href: "/encontros", label: "Encontros" },
      { href: "/empresas", label: "Empresas" },
      { href: "/meus-projetos", label: "Projetos proprios" },
      OPEN_SOURCE,
      { href: "/meus-eventos", label: "Eventos participantes" },
      { href: "/certificados", label: "Certificados" }];
  return [...base,
    { href: "/minha-rede?aba=mentores", label: "Mentores" },
    { href: "/minha-rede?aba=mentorados", label: "Mentorados" },
    { href: "/encontros", label: "Encontros" },
    { href: "/meus-projetos", label: "Meus projetos" },
    OPEN_SOURCE,
    { href: "/meus-eventos", label: "Meus eventos" },
    { href: "/eventos-participantes", label: "Eventos participantes" },
      { href: "/certificados", label: "Certificados" }];
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getSessionUser();
  const unread = user
    ? (await getDb().prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL").get(user.id) as { n: number }).n
    : 0;
  const unreadMessages = user ? await unreadMessageCount(user.id) : 0;
  const completeness = user ? Math.round(profileCompleteness(await getProfile(user.id), user.role) * 100) : 100;
  return (
    <html lang="pt-BR" className={geist.variable}>
      <body className="min-h-screen bg-ink font-sans text-fg antialiased">
        {isPreview() && (
          <p role="status" className="bg-amber-400/15 px-5 py-2 text-center text-xs font-semibold text-amber-200">
            Ambiente de teste (previa): os dados nao sao reais.
          </p>
        )}
        {isTemporaryDatabase() && (
          <p role="status" className="bg-amber-400/15 px-5 py-2 text-center text-xs text-amber-200">
            Modo demonstracao: o banco de dados nao esta conectado, os dados sao temporarios e o login pode cair.
            Conecte o Neon na aba Storage da Vercel e publique de novo.
          </p>
        )}
        {user && user.email_status === "pending" && (
          <div role="status" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b border-amber-400/30 bg-amber-400/10 px-5 py-2 text-center text-sm text-amber-100">
            <span>Confirme seu e-mail: enviamos um link para {user.email}. Ate confirmar, convites, candidaturas, inscricoes e novas publicacoes ficam bloqueados.</span>
            <form action={resendEmailVerification}>
              <button className="cursor-pointer font-semibold text-amber-200 underline">Reenviar e-mail de confirmacao</button>
            </form>
          </div>
        )}
        {user && completeness < 100 && (
          <p role="status" className="border-b border-accent/20 bg-accent/10 px-5 py-2 text-center text-sm text-fg">
            Seu perfil esta {completeness}% completo.{" "}
            <Link href="/perfil" className="font-semibold text-accent underline">Completar perfil</Link>
          </p>
        )}
        <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-accent focus:px-4 focus:py-2 focus:text-ink">
          Pular para o conteudo
        </a>
        <header className="border-b border-line bg-ink">
          <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5">
            <div className="flex items-center gap-10">
              <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                  <circle cx="4" cy="13" r="2.4" fill="#9db4ff" />
                  <circle cx="14" cy="5" r="2.4" fill="#9db4ff" />
                  <path d="M5.6 11.4 12.4 6.6" stroke="#9db4ff" strokeWidth="1.2" />
                </svg>
                Ponte
              </Link>
              <nav aria-label="Principal" className="hidden items-center gap-5 text-sm text-muted xl:flex [&>a]:whitespace-nowrap">
                {NAV.filter((n) => !(user?.role === "mentor" && n.href === "/mentores")).map((n) => (
                  <Link key={n.href} href={n.href} className="transition-colors hover:text-fg">
                    {n.label}
                  </Link>
                ))}
              </nav>
            </div>
            <div className="hidden items-center gap-5 text-sm xl:flex">
              {user ? (
                <>
                                    <Link href="/notificacoes" className="relative text-muted transition-colors hover:text-fg" aria-label={`Notificacoes${unread ? `, ${unread} nao lidas` : ""}`}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    {unread > 0 && <span className="absolute -right-2 -top-2 rounded-full bg-accent px-1.5 text-[10px] font-bold text-ink">{unread}</span>}
                  </Link>
                  <details id="menu-usuario" className="relative">
                    <summary className="flex cursor-pointer list-none items-center gap-1 font-medium text-fg/90 transition-colors hover:text-fg">
                      {user.name.split(" ")[0]}
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
                    </summary>
                    <nav aria-label="Minha conta" className="absolute right-0 top-8 z-40 flex w-56 flex-col rounded-lg border border-line bg-surface p-2 text-sm shadow-2xl shadow-black/50">
                      {accountNav(user.role).map((n) => (
                        <Link key={n.href} href={n.href} className="rounded-md px-3 py-2 text-muted transition-colors hover:bg-raised hover:text-fg">
                          {n.href === "/mensagens" && unreadMessages ? `Mensagens (${unreadMessages})` : n.label}
                        </Link>
                      ))}
                    </nav>
                  </details>
                  <form action={logout}>
                    <button className="text-muted transition-colors hover:text-fg cursor-pointer">
                      Sair
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/login" className="text-muted transition-colors hover:text-fg">
                    Entrar
                  </Link>
                  <Link
                    href="/signup"
                    className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-accent-strong"
                  >
                    Criar conta
                  </Link>
                </>
              )}
            </div>
            <details id="menu-mobile" className="group relative xl:hidden">
              <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-md border border-line text-muted">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                  <path d="M2.5 5.5h13M2.5 9h13M2.5 12.5h13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
                <span className="sr-only">Menu</span>
              </summary>
              <div className="absolute right-0 top-12 w-56 rounded-lg border border-line bg-surface p-2 shadow-2xl shadow-black/50">
                <nav className="flex flex-col text-sm">
                  {NAV.filter((n) => !(user?.role === "mentor" && n.href === "/mentores")).map((n) => (
                    <Link
                      key={n.href}
                      href={n.href}
                      className="rounded-md px-3 py-2.5 text-muted transition-colors hover:bg-raised hover:text-fg"
                    >
                      {n.label}
                    </Link>
                  ))}
                  <div className="my-2 border-t border-line" />
                  {user ? (
                    <>
                      {accountNav(user!.role).concat([{ href: "/notificacoes", label: `Notificacoes${unread ? ` (${unread})` : ""}` }]).map((n) => (
                        <Link key={n.href} href={n.href} className="rounded-md px-3 py-2.5 text-muted transition-colors hover:bg-raised hover:text-fg">
                          {n.href === "/mensagens" && unreadMessages ? `Mensagens (${unreadMessages})` : n.label}
                        </Link>
                      ))}
                      <Link
                        href="/dashboard"
                        className="rounded-md px-3 py-2.5 font-medium text-fg transition-colors hover:bg-raised"
                      >
                        {user.name}
                      </Link>
                      <form action={logout}>
                        <button className="w-full rounded-md px-3 py-2.5 text-left text-muted transition-colors hover:bg-raised hover:text-fg cursor-pointer">
                          Sair
                        </button>
                      </form>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/login"
                        className="rounded-md px-3 py-2.5 text-muted transition-colors hover:bg-raised hover:text-fg"
                      >
                        Entrar
                      </Link>
                      <Link
                        href="/signup"
                        className="mt-1 rounded-md bg-accent px-3 py-2.5 text-center font-semibold text-ink"
                      >
                        Criar conta
                      </Link>
                    </>
                  )}
                </nav>
              </div>
            </details>
          </div>
        </header>
        <Suspense fallback={null}>
          <MobileMenuCloser targetId="menu-mobile" />
          <MobileMenuCloser targetId="menu-usuario" />
          <FormKeeper />
          <PwaRegister />
        </Suspense>
        <main id="conteudo" className="mx-auto max-w-6xl px-5">{children}</main>
        <footer className="mt-24 border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-xs text-muted/70">
            <div className="flex flex-col items-center justify-between gap-3 lg:flex-row">
              <span className="text-center">Ponte — conecta quem quer aprender com quem pode ensinar.</span>
              <nav aria-label="Redes">
                <ul className="flex flex-col gap-2">
                  <li><a href={`mailto:${CONTACT.email}`} className="flex items-center gap-2 hover:text-fg"><MailIcon />{CONTACT.email}</a></li>
                  <li><a href={CONTACT.instagram} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-fg"><InstagramIcon />{CONTACT.instagramHandle}</a></li>
                  <li><a href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-fg"><LinkedinIcon />{CONTACT.linkedinName}</a></li>
                </ul>
              </nav>
            </div>
            <div className="flex flex-col items-center justify-between gap-3 lg:flex-row">
              <nav aria-label="Rodape" className="flex flex-wrap justify-center gap-x-4 gap-y-1 [&>a]:whitespace-nowrap">
                <Link href="/sobre" className="hover:text-fg">Sobre</Link>
                <Link href="/quem-somos" className="hover:text-fg">Quem somos</Link>
                <Link href="/contatos" className="hover:text-fg">Contatos</Link>
                <Link href="/duvidas" className="hover:text-fg">Dúvidas</Link>
                <Link href="/duvidas-frequentes" className="hover:text-fg">Dúvidas frequentes</Link>
                <Link href="/sou-mentor" className="hover:text-fg">Sou Mentor</Link>
                <Link href="/sou-mentorado" className="hover:text-fg">Sou Mentorado</Link>
                <Link href="/sou-empresa" className="hover:text-fg">Sou Empresa</Link>
                <Link href="/termos" className="hover:text-fg">Termos</Link>
                <Link href="/privacidade" className="hover:text-fg">Privacidade</Link>
                <Link href="/conduta" className="hover:text-fg">Conduta</Link>
              </nav>
              <div className="flex flex-wrap items-center justify-center gap-4">
                {process.env.VERCEL_ENV !== "production" && <span>Contas de demo: ana@ponte.dev / Ponte@2026</span>}
                <Link
                  href="/admin/login"
                  className="rounded-md border border-line px-3 py-1.5 text-muted hover:border-accent hover:text-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  Administracao
                </Link>
              </div>
            </div>
          </div>
        </footer>
        <HelpWidget loggedIn={!!user} />
      </body>
    </html>
  );
}
