/** Duvidas frequentes aprovadas, por assunto. Tambem sao fonte do chat de duvidas (pela pagina /duvidas-frequentes). */
export type FaqItem = { q: string; a: string };
export type FaqCategory = { id: string; label: string; items: FaqItem[] };

export const FAQ: FaqCategory[] = [
  {
    id: "conta",
    label: "Conta e cadastro",
    items: [
      { q: "Quem pode participar da Ponte?", a: "Qualquer pessoa ou empresa. As contas podem ser de mentor, mentorado ou empresa, e cada tipo tem recursos próprios." },
      { q: "Como crio minha conta?", a: "Clique em \"Criar conta\", escolha o tipo de conta, informe nome, e-mail e senha e aceite as condições de participação e o Código de Conduta. Também é possível entrar com a conta Google." },
      { q: "Por que preciso confirmar meu e-mail?", a: "Enquanto o e-mail não for confirmado, não é possível pedir mentoria, se inscrever em eventos ou projetos, nem criar projetos, eventos ou oportunidades. Se o e-mail não chegou, use o botão \"Reenviar e-mail de confirmação\", no topo da página." },
      { q: "Esqueci minha senha. E agora?", a: "Na página de entrada, clique em \"Esqueci minha senha\" e informe o e-mail da conta. Você recebe um link para criar uma nova senha." },
      { q: "Para que serve o perfil?", a: "Nele você informa as ferramentas que domina, as que quer aprender, os tipos de ajuda, a disponibilidade e a modalidade. A Ponte usa essas informações para calcular a compatibilidade e sugerir pessoas e oportunidades." },
      { q: "Como excluo minha conta?", a: "Em \"Meus dados\", use \"Excluir minha conta\". A exclusão é definitiva e apaga os dados ligados à conta." },
    ],
  },
  {
    id: "mentorados",
    label: "Para mentorados",
    items: [
      { q: "Como encontro um mentor?", a: "Abra \"Mentores\" e use os filtros de ferramentas, tipo de projeto, tipo de ajuda, disponibilidade, experiência e modalidade. A Ponte mostra a compatibilidade com cada mentor." },
      { q: "Como peço uma mentoria?", a: "Abra o perfil do mentor, clique em \"Solicitar mentoria\" e explique o seu objetivo. O mentor recebe um aviso e aceita ou recusa no Painel." },
      { q: "Posso ter mais de um mentor?", a: "Sim. Você pode montar sua rede com vários mentores." },
      { q: "Como fico sabendo de oportunidades?", a: "Quando um mentor ou uma empresa publica uma oportunidade com skills que você domina, você recebe um aviso no sino e, se quiser, por e-mail." },
    ],
  },
  {
    id: "mentores",
    label: "Para mentores",
    items: [
      { q: "Como recebo pedidos de mentoria?", a: "Os pedidos chegam no Painel, com o objetivo do mentorado. Você aceita ou recusa." },
      { q: "Posso convidar mentorados?", a: "Sim. Em \"Talentos\", busque mentorados compatíveis e envie um convite." },
      { q: "Sou obrigado a garantir resultados?", a: "Não. Mentores participam de forma voluntária e compartilham experiência, sem garantia de resultado." },
    ],
  },
  {
    id: "empresas",
    label: "Para empresas",
    items: [
      { q: "O que uma empresa pode fazer na Ponte?", a: "Publicar projetos empresariais ou educacionais, encontrar mentorados compatíveis, publicar oportunidades e organizar eventos." },
      { q: "A participação gera vínculo de trabalho?", a: "Não. Mentorias, projetos e eventos não criam contrato de trabalho, estágio, promessa de vaga ou qualquer vínculo empregatício." },
    ],
  },
  {
    id: "mentorias",
    label: "Mentorias",
    items: [
      { q: "O que acontece depois que a mentoria é aceita?", a: "Vocês podem agendar encontros, registrar combinados, definir metas e etapas e trocar feedback." },
      { q: "Como encerro uma mentoria?", a: "Qualquer uma das pessoas pode encerrar a mentoria a qualquer momento." },
    ],
  },
  {
    id: "projetos",
    label: "Projetos",
    items: [
      { q: "Quem pode criar projetos?", a: "Mentorados criam projetos particulares e open source. Mentores criam projetos open source e educacionais, e empresas, empresariais e educacionais." },
      { q: "Como participo de um projeto?", a: "Abra o projeto em \"Projetos\" e se inscreva. Quem criou o projeto aceita ou recusa. Projetos particulares só aceitam participantes por convite." },
    ],
  },
  {
    id: "eventos",
    label: "Eventos e certificados",
    items: [
      { q: "Como me inscrevo num evento?", a: "Em \"Eventos\", abra o evento e confirme o aviso de privacidade. Dependendo do evento, a inscrição é confirmada na hora ou vai para a aprovação do organizador. Se o evento estiver lotado, você entra na lista de espera." },
      { q: "Como funcionam os eventos pagos?", a: "O pagamento é feito direto com o organizador, fora da Ponte. A inscrição só é confirmada depois que o organizador confere o pagamento. A Ponte não recebe, não intermedeia e não devolve valores." },
      { q: "Quando posso fazer o check-in?", a: "A partir de 30 minutos antes do início do evento, até o fim do evento." },
      { q: "Posso criar um evento?", a: "Sim. Mentores e empresas publicam eventos direto. Os eventos criados por mentorados passam antes pela aprovação da administração." },
      { q: "Como recebo meu certificado?", a: "Quem fez check-in no evento pode emitir o certificado até 1 ano depois do fim do evento. Os certificados ficam em \"Certificados\"." },
      { q: "Como alguém confere se um certificado é verdadeiro?", a: "Cada certificado tem um código, que pode ser validado publicamente." },
    ],
  },
  {
    id: "privacidade",
    label: "Mensagens, privacidade e segurança",
    items: [
      { q: "Com quem posso trocar mensagens?", a: "Com quem tem uma mentoria, um vínculo de empresa ou um projeto ativo com você, e com o organizador de um evento em que você se inscreveu. Para falar com outras pessoas, use \"Pedir contato\" no perfil dela. A conversa abre quando a pessoa aceitar." },
      { q: "O que fica público no meu perfil?", a: "Com o seu aceite, nome, resumo profissional, bio, habilidades, rede e contribuições podem aparecer nas buscas. O e-mail, a disponibilidade, a presença em eventos e as anotações de mentoria nunca são públicos." },
      { q: "Como bloqueio ou denuncio alguém?", a: "Em qualquer perfil, mensagem, projeto ou evento, use \"Bloquear\" ou \"Denunciar\". A pessoa denunciada nunca vê quem denunciou." },
      { q: "Como vejo ou baixo os meus dados?", a: "Em \"Meus dados\", você pode ver e baixar seus dados, corrigir informações, escolher quais e-mails quer receber e fazer um pedido à administração." },
    ],
  },
];

/** Texto para comparar na busca: sem acentos, minusculo e com espacos simples. */
export function normalize(v: string): string {
  return v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

/** Perguntas que batem com a busca (todas as palavras, na pergunta ou na resposta) e com o assunto escolhido. */
export function filterFaq(query: string, category = ""): FaqCategory[] {
  const words = normalize(query).split(" ").filter(Boolean);
  return FAQ.filter((c) => !category || c.id === category)
    .map((c) => ({ ...c, items: c.items.filter((i) => { const t = normalize(`${i.q} ${i.a}`); return words.every((w) => t.includes(w)); }) }))
    .filter((c) => c.items.length > 0);
}
