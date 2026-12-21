import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { companyEvolution, menteeEvolution, mentorEvolution } from "@/lib/evolution";
import { CompanyEvolutionView, MenteeEvolutionView, MentorEvolutionView } from "@/components/evolution";
import { PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Minha evolucao — Ponte" };

export default async function MinhaEvolucaoPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.must_change_password) redirect("/primeiro-acesso");
  if (user.role === "mentor") {
    const data = await mentorEvolution(user.id);
    return (
      <div className="pb-10">
        <PageHeader eyebrow="Acompanhamento" title="Minha evolucao">
          Sua evolucao como mentor e a dos seus mentorados, so no que envolve voce. So voce e a administracao da Ponte veem esta pagina.
        </PageHeader>
        <MentorEvolutionView data={data} />
      </div>
    );
  }
  if (user.role === "company") {
    const data = await companyEvolution(user.id);
    return (
      <div className="pb-10">
        <PageHeader eyebrow="Acompanhamento" title="Minha evolucao">
          A evolucao da empresa e a da sua rede, so no que envolve a empresa. So a empresa e a administracao da Ponte veem esta pagina.
        </PageHeader>
        <CompanyEvolutionView data={data} />
      </div>
    );
  }
  if (user.role !== "mentee") redirect("/dashboard");
  const data = await menteeEvolution(user.id);
  return (
    <div className="pb-10">
      <PageHeader eyebrow="Acompanhamento" title="Minha evolucao">
        Seus encontros, projetos, metas, eventos e certificados ao longo do tempo. So voce e a administracao da Ponte veem esta pagina.
      </PageHeader>
      <MenteeEvolutionView data={data} />
    </div>
  );
}
