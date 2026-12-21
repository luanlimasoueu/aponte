import type { Metadata } from "next";
import Link from "next/link";
import { FaqBrowser } from "@/components/faq-browser";
import { Eyebrow, btnCls } from "@/components/ui";

export const metadata: Metadata = { title: "Dúvidas frequentes — Ponte" };

export default function DuvidasFrequentesPage() {
  return (
    <div className="py-12">
      <Eyebrow>Ajuda</Eyebrow>
      <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">Dúvidas frequentes</h1>
      <p className="mt-4 text-lg text-muted">Procure sua dúvida pelo assunto ou pela busca.</p>
      <div className="mt-8">
        <FaqBrowser />
      </div>
      <section aria-labelledby="nao-encontrou" className="mt-12 flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between lg:ml-[290px]">
        <div>
          <h2 id="nao-encontrou" className="text-lg font-semibold">Não encontrou sua dúvida?</h2>
          <p className="mt-1 text-sm text-muted">Mande para a gente por e-mail. Respondemos no e-mail que você informar.</p>
        </div>
        <Link href={`/contatos?tipo=${encodeURIComponent("Dúvida")}`} className={`${btnCls} shrink-0`}>Enviar minha dúvida por e-mail</Link>
      </section>
    </div>
  );
}
