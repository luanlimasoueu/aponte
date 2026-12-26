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

## Resumo por prioridade

| # | Tela | Severidade | Acao principal |
|---|------|-----------|----------------|
| 1 | Dashboard | Critico | Reduzir de ~15 FoldCards para 2 zonas (atencao + links) |
| 2 | Cadastro | Alto | Mover consentimentos para pos-login |
| 3 | Eventos lista | Alto | Remover FilterPanel redundante |
| 4 | Evento detalhe | Medio | Mobile: titulo antes da capa |
| 5 | Perfil publico | Medio | Esconder secoes vazias |
| 6 | Mentores | Medio | Esconder filtros quando poucos mentores |
| 7 | Projetos | Medio | Esconder mini-listas vazias, reduzir filtros |
| 8 | Navegacao | Medio | Remover "Mais" da sidebar |
| 9 | Landings de papel | Baixo | Simplificar para 3 bullets |
| 10 | Institucionais | Baixo | Remover "Quem somos" do footer |
| 11 | Onboarding | Baixo | Unificar primeiro acesso |
| 12 | Mensagens | — | Manter como esta |

---

## Principio geral

> Mostrar so o que tem conteudo. Esconder o que esta vazio.
> Formularios: o minimo para comecar, o resto depois.
> Filtros: so quando houver volume para filtrar.
> Navegacao: cada link em 1 lugar, nao em 3.
