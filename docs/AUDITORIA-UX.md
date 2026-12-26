# Auditoria de usabilidade — Ponte

Levantamento completo de excessos por jornada e por tela.
Cada item tem severidade (critico / alto / medio / baixo) e acao sugerida.

---

## 1. DASHBOARD — parede de FoldCards (critico)

Arquivo: `src/app/dashboard/page.tsx` (634 linhas)

O painel hoje despeja TUDO numa lista vertical de cards recolhidos:
EventCreator, MenteeCreator, AvailabilityEditor, MyCertificate,
MyEvents, UpcomingMeetings, MeetingPlanner, OpportunityEditor,
PendingRequests, NetworkList, SuggestionsCard, TrajectoryCard,
impacto, avaliacoes, contribuicoes.

Um mentorado novo ve ~12 FoldCards. Um mentor ve ~15.
A maioria esta vazia nos primeiros dias — o efeito e "site vazio".

### Acao sugerida

Dividir o dashboard em 2 zonas:

**Zona A — "Precisa da sua atencao"** (ja existe como titulo, mas o conteudo nao e filtrado):
- Pedidos pendentes (PendingRequests) — SO se houver
- Encontros proximos (MyEvents) — SO se houver nos proximos 7 dias
- Sugestoes de mentores (SuggestionsCard) — SO se perfil < 100%

**Zona B — links rapidos** (cards minimos, sem formulario):
- Meus eventos -> /meus-eventos
- Meus projetos -> /meus-projetos
- Minha rede -> /minha-rede
- Minha evolucao -> /minha-evolucao

**Remover do dashboard** (mover para as paginas proprias):
- EventCreator -> /eventos/novo (ja existe e funciona)
- MenteeCreator -> mover para /minha-rede ou /perfil
- AvailabilityEditor -> ja esta no /perfil aba Disponibilidade
- OpportunityEditor -> mover para /oportunidades
- MyCertificate -> mover para /minha-evolucao
- MeetingPlanner -> mover para /encontros
- Contribuicoes -> ja esta no perfil publico

O dashboard deve caber em 1 tela sem scroll no desktop.

---

## 2. CADASTRO — fricao desnecessaria (alto)

Arquivo: `src/app/signup/page.tsx` (99 linhas)

O formulario de cadastro exige:
1. Papel (radio: Mentorado/Mentor/Empresa)
2. Nome
3. Email
4. Senha + confirmacao (2 campos)
5. Termos de uso (checkbox com texto expandivel)
6. Codigo de conduta (checkbox)
7. Consentimento de imagem (checkbox)
8. Consentimento de perfil publico (checkbox)

Sao 8+ campos + 4 checkboxes legais. Para um visitante que acabou de chegar,
isso e um muro. Comparar com Luma: nome + email, pronto.

### Acao sugerida

**Fase 1 — cadastro**: nome + email + senha + papel (4 campos, 0 checkboxes)
**Fase 2 — primeiro acesso** (`/primeiro-acesso`): pedir consentimentos
(termos, conduta, imagem, perfil publico) DEPOIS que a pessoa ja entrou.

Isso ja existe parcialmente — `/primeiro-acesso` pede senha nova.
Basta mover os consentimentos para la e tirar do signup.

Resultado: a conversao de visitante->cadastro melhora drasticamente.

---

## 3. EVENTOS — 4 camadas de filtro redundantes (alto)

Arquivo: `src/app/eventos/(lista)/page.tsx` (167 linhas)

A listagem de eventos empilha:
1. **Tabs** — Descobrir / Inscritos / Meus eventos
2. **Segment** — Proximos / Anteriores
3. **Chips** — Todos / Online / Presencial / Hibrido
4. **FilterPanel** — Modalidade + Categoria + Cidade + botao Filtrar

A camada 3 (chips) e a opcao "Modalidade" da camada 4 fazem A MESMA COISA.
Para 3 eventos no total, o usuario ve mais controles do que conteudo.

### Acao sugerida

- Manter: Tabs (essenciais para navegacao) + Segment (Proximos/Anteriores)
- Manter: Chips de modalidade (rapidos, visuais)
- Remover: FilterPanel inteiro (Modalidade duplica os chips; Categoria e Cidade sao uteis com 50+ eventos, nao agora)
- Quando houver volume, restaurar o FilterPanel SEM a opcao Modalidade

Headline "Tem um lugar para voce no proximo encontro." -> trocar por algo mais curto,
ex.: "Encontros" (como ja tinhamos, 1 palavra).

---

## 4. PAGINA DO EVENTO — colunas demais para mobile (medio)

Arquivo: `src/app/eventos/[id]/page.tsx` (294 linhas)

No desktop, 2 colunas funcionam. No mobile, o usuario ve:
capa quadrada (ocupa toda a tela), organizador, "Quem vai", site oficial,
denunciar, SO ENTAO badges + titulo + data + local + vagas + inscricao + descricao.

O titulo e a informacao mais importante e so aparece depois de 2 scrolls no celular.

### Acao sugerida

No mobile, inverter a ordem: titulo + badges + data/local PRIMEIRO,
depois capa + organizador + "Quem vai".
No desktop, manter colunas como estao.

Implementacao: `order-last` no bloco visual em mobile, `lg:order-none` no desktop.

---

## 5. PERFIL PUBLICO — tudo de uma vez (medio)

Arquivo: `src/app/pessoas/[id]/page.tsx` (313 linhas)

A pagina do perfil publico mostra:
- Banner + avatar + badges + botao mentoria/convite
- Bio + skills + email + bloquear/denunciar
- Contato/mensagem
- Impacto na Ponte (grid de numeros)
- Curriculo e arquivos
- Contribuicoes (lista com endosso)
- Rede de mentorados (lista)
- Oportunidades publicadas (lista)

Para um perfil de mentorado sem atividade, 4 secoes ficam vazias
com texto "Nenhum(a) ... ainda." — parece abandonado.

### Acao sugerida

- Esconder secoes vazias completamente (nao mostrar "Nenhuma contribuicao ainda")
- Manter visivel: banner+avatar, bio+skills, botao de acao, e SO as secoes com conteudo
- A secao "Bloquear/Denunciar" pode ir para um menu "..." (3 pontos) no canto —
  nao precisa estar inline com o conteudo principal

---

## 6. PAGINA DE MENTORES — filtros pesados (medio)

Arquivo: `src/app/mentores/page.tsx` (241 linhas)

O FilterPanel tem: ferramentas, areas, tipos de ajuda, dias, periodos,
experiencia, modalidade — 7 filtros para uma base de 5 mentores.

### Acao sugerida

- Esconder o FilterPanel por padrao (ja e um `<details>`, ok)
- Trocar o titulo "Filtros avancados" por "Refinar busca"
- Quando houver < 10 mentores, esconder o filtro completamente e mostrar todos
- Manter o campo de busca por texto como unico filtro visivel

---

## 7. PAGINA DE PROJETOS — 3 mini-listas + filtros (medio)

Arquivo: `src/app/projetos/page.tsx` (109 linhas)

No topo: 3 cards "Meus projetos" / "Participando" / "Ajudando" —
todos vazios para usuario novo. Depois: FilterPanel com 5 filtros.

### Acao sugerida

- Esconder as 3 mini-listas quando todas estiverem vazias
- Ou: colapsar as 3 em 1 card "Seus projetos" com sub-linhas
- Reduzir filtros visiveis para: Busca + Tipo (os 2 mais uteis)
- Ferramenta/Nivel/Modalidade -> dentro de "Mais filtros" recolhido

---

## 8. NAVEGACAO — 5 superficies (medio)

Hoje um usuario logado no desktop tem:
1. Header (logo + sino + nome dropdown + hamburger pra visitante)
2. Sidebar (7 itens + "Mais" com 6 sub-itens)
3. Bottom nav mobile (4 itens + hamburger)
4. Footer (8 links)
5. Hamburger menu (repete sidebar + extras)

A sidebar "Mais" (Oportunidades, Talentos, Empresas, Sobre, Duvidas, Contatos)
duplica parcialmente o footer. O hamburger logado repete a sidebar.

### Acao sugerida

- Sidebar: remover o "Mais" — essas paginas estao no footer e no hamburger
- Footer: manter os 8 links atuais (ja limpo)
- Hamburger logado: manter (unico acesso a links extras no tablet 768-1280px)
- Bottom nav: manter (4 itens, essencial no mobile)

Resultado: 4 superficies em vez de 5, sem duplicacao.

---

## 9. LANDING PAGES DE PAPEL — conteudo pesado, pouco uso (baixo)

Arquivos: `src/app/sou-mentorado/page.tsx`, `sou-mentor/page.tsx`, `sou-empresa/page.tsx`

Cada uma usa `RoleLanding` com 6 features, 5 etapas de jornada e 3-4 acoes.
Sao paginas de venda para um produto que ainda nao precisa vender — o visitante
ja escolhe o papel no cadastro.

### Acao sugerida

- Simplificar para: titulo + 1 paragrafo + 3 bullets (nao 6) + CTA "Criar conta"
- Ou: unificar as 3 em uma unica pagina `/como-funciona` com 3 abas/secoes
- Remover a jornada numerada (Cadastro->Busca->Mentoria->Projeto->Aprendizado)
  — e informacao interna, nao vende

---

## 10. PAGINAS INSTITUCIONAIS — sobreposicao (baixo)

- `/sobre` — Missao, Visao, Valores, Proposito
- `/quem-somos` — Equipe / fundadores

Dois visitantes de cada 100 abrem essas paginas. Ter as duas e fino,
mas o link "Quem somos" vive dentro de `/sobre` — sao praticamente uma coisa so.

### Acao sugerida

- Manter as 2 separadas (testes E2E dependem), mas remover `/quem-somos` do footer
- `/quem-somos` fica acessivel via link em `/sobre` (ja e assim)
- Footer: trocar "Quem somos" por nada (ou manter — impacto minimo)

---

## 11. SIGNUP -> PRIMEIRO ACESSO — fluxo quebrado (baixo)

O `/primeiro-acesso` so aparece quando `must_change_password = true`
(conta criada pelo mentor). O fluxo normal de cadastro vai direto pro dashboard.

Se movermos os consentimentos do signup para o primeiro acesso (item 2),
o `/primeiro-acesso` vira o onboarding universal: senha (se criada pelo mentor)
+ consentimentos (sempre) + "Complete seu perfil" com barra de progresso.

### Acao sugerida

- Renomear para `/bem-vindo` ou `/onboarding`
- Mostrar para TODA conta nova (nao so as criadas por mentor)
- Etapas: consentimentos -> perfil basico (headline + foto) -> pronto
- Dashboard so aparece depois do onboarding

---

## 12. MENSAGENS — OK (manter)

Arquivo: `src/app/mensagens/page.tsx` (156 linhas)

Escopo correto: lista de conversas, thread, enviar, bloquear, denunciar.
Nenhum excesso identificado.

---

## 13. REFERENCIA: ADPList (https://adplist.org/)

O ADPList e a plataforma de mentoria mais proxima do modelo da Ponte.
As telas abaixo sao de videos de demonstracao do ADPList e servem
como norte para o redesign. Arquivos em `telas-dos-videos/`.

### O que o ADPList faz e a Ponte deveria adotar

**Dashboard do MENTOR (02-inicio-mentor, 04-inicio-celular):**
- Saudacao + proxima sessao em destaque: "Next: Jordan Tomorrow 4:00 PM · View bookings"
- Stats em grid limpo: Sessions completed (917) / People helped (567) / Minutes (19,230) / Countries (57)
- Rating com barras de distribuicao (Excellent 91%, Great 8%, ...)
- Depoimentos de mentorados em carrossel horizontal
- Sidebar minima: Home, Explore, Bookings, More (4 itens, nao 13)
- Mobile: mesmas informacoes, sem perda — scroll vertical natural

**Na Ponte hoje:** dashboard do mentor tem ~15 FoldCards, impacto escondido,
encontros enterrados, pedidos dentro de card recolhido.

**Acao:** reescrever o dashboard do mentor:
1. "Ola, {nome}." + proximo encontro (data + nome do mentorado + link)
2. Pedidos pendentes como cards com Accept/Decline visivel (01-aceitar-pedido)
3. Grid de impacto: sessoes / pessoas / horas
4. Rating + distribuicao de avaliacoes
5. Depoimentos recentes em carrossel
6. Links rapidos para Meus eventos, Minha rede, Projetos

**Dashboard do MENTORADO (08-inicio-mentorado, 09-plano):**
- Headline de objetivo: "Your goal: Product Designer"
- Plano de 12 semanas com sessoes numeradas
- Cada sessao tem: titulo ("Sharpen your story") + status (Not booked yet)
  + "WHAT TO ASK" (perguntas sugeridas) + botao "Find a mentor"
- Lateral: "WHAT WINNING LOOKS LIKE" (chips dos resultados esperados)
- Mentores sugeridos POR CONTEXTO: "For interview practice: talk to someone who's done it." (07-mentores)
- Achievements + Milestones na barra lateral

**Na Ponte hoje:** mentorado ve os mesmos ~15 FoldCards do mentor.
`/aprendizado` existe com metas e etapas, mas esta separado do dashboard
e nao sugere perguntas nem conecta mentor ao objetivo.

**Acao:** reescrever o dashboard do mentorado:
1. "Ola, {nome}." + objetivo atual (campo no perfil ou meta principal)
2. Plano inline — puxar de `/aprendizado`: etapas como timeline,
   cada uma com status (concluida/pendente) e CTA "Buscar mentor"
3. Mentores sugeridos com headline contextual baseada na meta
4. "Minha jornada" como barra de progresso (nao card recolhido)

**Onboarding do MENTORADO (05-definir-objetivo, 06-etiquetas):**
- Passo 1: definir area ("Product Design") — input de texto
- Passo 2: objetivo ("Looking for a new job") — dropdown
- Passo 3: "What would be a win" — chips selecionaveis
  (Clear next-role target / Sharper story / Mock interview reps /
   Portfolio critique / Negotiation plan / 30-day action list)
- Passo 4: "What's in the way" — chips selecionaveis
  (Interview practice / Portfolio or resume / Not sure what to aim for /
   Network and referrals / Confidence / Salary and offers)

**Na Ponte hoje:** cadastro vai direto pro dashboard sem perguntar objetivo.
O perfil tem campos de texto livre. Nao existem chips predefinidos.

**Acao:**
- Criar onboarding pos-cadastro (`/bem-vindo`) com 2-3 etapas:
  1. Objetivo: "O que voce quer aprender?" (texto ou dropdown por area)
  2. Resultados esperados: chips (adaptar para PT-BR e contexto da Ponte)
  3. Bloqueios: chips
- Usar essas respostas para personalizar o dashboard e as sugestoes de mentor
- Para ja (sem backend): transformar as metas do `/aprendizado` em chips
  predefinidos em vez de texto livre

**Aceitar/Recusar pedido (01-aceitar-pedido):**
- Dois botoes grandes: Decline (texto) + Accept (preto, primario)
- Sem formulario, sem card recolhido — acao imediata

**Na Ponte hoje:** pedidos ficam dentro de um FoldCard no dashboard.
O mentor precisa: abrir o card → ler → clicar aceitar/recusar.

**Acao:** pedidos como cards individuais com botoes Accept/Decline
visíveis sem precisar abrir nada. Rejeicao pode pedir motivo em modal.

**Proxima sessao (03-proxima-sessao):**
- Notificacao tipo pill: avatar + "Session with Maya" + "Mon, Dec 14 · 10:00 AM"
- Aparece no topo do dashboard

**Na Ponte hoje:** encontros ficam em FoldCard ou em `/encontros`.

**Acao:** card de proximo encontro no topo do dashboard (ja sugerido no item 1).

### Viabilidade sem mudar backend

| Item | Precisa de backend? | Componentes existentes |
|---|---|---|
| Dashboard mentor com stats | Nao — dados ja existem (`personalImpact`, `eventSummary`, `mentorships`) | `ImpactGrid`, `Avatar`, `Badge` |
| Dashboard mentorado com plano | Nao — `/aprendizado` ja tem metas/etapas, so precisa inline | `Card`, `Badge` |
| Accept/Decline em cards | Nao — actions `acceptMentorship`/`rejectMentorship` existem | `SubmitButton`, `Card` |
| Proximo encontro no topo | Nao — query de meetings ja existe no dashboard | `Card`, `Avatar` |
| Mentores com headline contextual | Parcial — precisa do objetivo do mentorado (campo novo no perfil) | `Avatar`, `MatchMeter` |
| Chips de objetivo no onboarding | Sim — campos novos: `goal_area`, `goal_wins`, `goal_blockers` | `ChoiceField` (ja existe) |
| Perguntas sugeridas por sessao | Sim — precisa de IA ou tabela de perguntas por area | Novo |

### Prioridade de implementacao

1. **Dashboard mentor** — reescrever com stats + pedidos + proximo encontro (sem backend)
2. **Dashboard mentorado** — objetivo + plano inline + mentores sugeridos (sem backend)
3. **Accept/Decline visivel** — extrair de FoldCard para cards (sem backend)
4. **Onboarding pos-cadastro** — `/bem-vindo` com etapas (backend: 3 campos novos)
5. **Chips de objetivo** — substituir texto livre por chips no perfil (backend: migrar campo)
6. **Perguntas sugeridas** — IA ou curadoria manual (backend novo, pode ser fase 2)

---

## Resumo por prioridade

| # | Tela | Severidade | Acao principal |
|---|------|-----------|----------------|
| 1 | Dashboard | Critico | Reescrever: mentor com stats/pedidos/encontro; mentorado com objetivo/plano/mentores (ref: ADPList) |
| 2 | Cadastro | Alto | Mover consentimentos para pos-login |
| 3 | Eventos lista | Alto | Remover FilterPanel redundante |
| 4 | Evento detalhe | Medio | Mobile: titulo antes da capa |
| 5 | Perfil publico | Medio | Esconder secoes vazias |
| 6 | Mentores | Medio | Esconder filtros quando poucos mentores |
| 7 | Projetos | Medio | Esconder mini-listas vazias, reduzir filtros |
| 8 | Navegacao | Medio | Remover "Mais" da sidebar |
| 9 | Landings de papel | Baixo | Simplificar para 3 bullets |
| 10 | Institucionais | Baixo | Remover "Quem somos" do footer |
| 11 | Onboarding | Baixo | Criar `/bem-vindo` com objetivo + chips (ref: ADPList) |
| 12 | Mensagens | — | Manter como esta |
| 13 | Ref. ADPList | — | Dashboard orientado por objetivo, Accept/Decline visivel, plano guiado, stats em grid |

---

## Principio geral

> Mostrar so o que tem conteudo. Esconder o que esta vazio.
> Formularios: o minimo para comecar, o resto depois.
> Filtros: so quando houver volume para filtrar.
> Navegacao: cada link em 1 lugar, nao em 3.
