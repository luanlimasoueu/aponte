# Spec de redesign — como cada tela deve ficar

Referencias: ADPList (adplist.org), Luma (lu.ma), Cerebral Valley (cerebralvalley.ai)
Telas de referencia: `docs/telas-dos-videos/`

> **Tema escuro se mantem.** Os wireframes mostram estrutura, hierarquia e
> comportamento — nao cores. A Ponte usa paleta escura (`#0B111B` ink,
> `#131c2a` surface, `#b2c2ff` accent). O designer aplica os mesmos tokens
> (`bg-ink`, `bg-surface`, `text-fg`, `text-muted`, `border-line`, `bg-accent`,
> `bg-raised`, `btn-primary`, `btn-secondary`) sobre a estrutura descrita.

---

## 1. DASHBOARD DO MENTOR

Arquivo: `src/app/dashboard/page.tsx`
Ref: `02-inicio-mentor.png`, `04-inicio-celular.png`

### Hoje (634 linhas, ~15 FoldCards)

```
Ola, Ana.                      [Badge: Mentor(a)]
Editar perfil · Ver perfil publico

[Precisa da sua atencao]
  [FoldCard] Solicitacoes de mentoria (recolhido)
  [FoldCard] Encontros para responder (recolhido)

[Sua trajetoria - 4 marcos]

[Grid 2 colunas]
  [Card] Proximos encontros
  [Card] Meus eventos (lista completa com check-in/certificado inline)
  [Card] Minha rede de mentorados (lista)
  [Card] Sugestoes
  [Card] Avaliacoes das mentorias (texto)

[Criar e organizar]
  [FoldCard] Agendar encontro (formulario)
  [FoldCard] Criar evento (formulario grande)
  [FoldCard] Adicionar mentorado (formulario)
  [FoldCard] Publicar oportunidade (formulario)
```

### Como deve ficar

```
┌─────────────────────────────────────────────────────────┐
│ Ola, Ana.                                               │
│                                                         │
│ ┌─ Proximo encontro ──────────────────────────────────┐ │
│ │ [Avatar] Sessao com Pedro · Seg, 14 Jan · 10:00     │ │
│ │                                    [Ver encontros →] │ │
│ └─────────────────────────────────────────────────────┘ │
│                                                         │
│ ┌─ Pedidos pendentes (so se houver) ─────────────────┐ │
│ │ [Avatar] Maria Silva                                │ │
│ │ UX Designer · React, Figma                          │ │
│ │                          [Recusar]  [█ Aceitar █]   │ │
│ │─────────────────────────────────────────────────────│ │
│ │ [Avatar] Joao Costa                                 │ │
│ │ Dev Junior · Python, SQL                            │ │
│ │                          [Recusar]  [█ Aceitar █]   │ │
│ └─────────────────────────────────────────────────────┘ │
│                                                         │
│ ┌─ Seu impacto ──────────────────────────────────────┐ │
│ │  12          3          480          4.8            │ │
│ │  Sessoes     Pessoas    Minutos      Avaliacao      │ │
│ │  2 este mes            este mes     32 avaliacoes   │ │
│ │                                                     │ │
│ │  [█████████████████░░] Excelente  85%               │ │
│ │  [████░░░░░░░░░░░░░░░] Bom       12%               │ │
│ │  [█░░░░░░░░░░░░░░░░░░] Regular    3%               │ │
│ └─────────────────────────────────────────────────────┘ │
│                                                         │
│ ┌─ Sua rede (3) ───────────── [Ver todos →] ─────────┐ │
│ │ [Avatar] Pedro Lima · UX · ultima sessao: 3 dez    │ │
│ │ [Avatar] Maria Silva · Dev · ultima sessao: 1 dez  │ │
│ │ [Avatar] Ana Costa · Data · 4 sessoes              │ │
│ └─────────────────────────────────────────────────────┘ │
│                                                         │
│ ┌─ Links rapidos ────────────────────────────────────┐ │
│ │ [Criar evento]  [Meus eventos]  [Minha evolucao]   │ │
│ └─────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

### Regras

- **Proximo encontro**: query `meetings` onde `status = 'scheduled'` e `scheduled_at > now()`, LIMIT 1. Se nao houver, nao mostrar a secao.
- **Pedidos pendentes**: filtrar `links` onde `status = 'pending'` e o mentor e o usuario. Botoes Accept/Decline VISIVEIS, sem FoldCard. Componente `PendingRequests` ja existe, so tirar do FoldCard e dar mais destaque.
- **Seu impacto**: `personalImpact()` ja retorna sessoes/pessoas/horas. Avaliacoes via `mentorSummary()`. Exibir em grid 4 colunas no desktop, 2 no mobile. Barras de distribuicao (Excelente/Bom/Regular/Ruim) como `<div>` com width proporcional.
- **Sua rede**: `network` (links com status active). Mostrar avatar + nome + headline + ultima sessao. Max 5, link "Ver todos" para `/minha-rede`.
- **Links rapidos**: 3 botoes `btn-secondary` para as acoes mais comuns. Criar evento leva a `/eventos/novo`.

### O que SAI do dashboard

| Componente | Para onde vai |
|---|---|
| `EventCreator` (formulario completo) | Ja existe em `/eventos/novo` |
| `MenteeCreator` | Mover para `/minha-rede` como acao |
| `AvailabilityEditor` | Ja existe no `/perfil` aba Disponibilidade |
| `OpportunityEditor` | Mover para `/oportunidades` |
| `MyEvents` (lista completa com check-in/cert) | `/meus-eventos` ja existe |
| `MyCertificate` | `/minha-evolucao` |
| `MeetingPlanner` (formulario) | `/encontros` |
| Contribuicoes (formulario + lista) | Ja existe no perfil publico |
| `TrajectoryCard` (4 marcos) | Substituido por "Seu impacto" (numeros reais, nao marcos genericos) |

### Resultado esperado

De ~634 linhas para ~200. Uma tela. Sem scroll no desktop.

---

## 2. DASHBOARD DO MENTORADO

Ref: `08-inicio-mentorado.png`, `09-plano.png`

### Como deve ficar

```
┌─────────────────────────────────────────────────────────┐
│ Ola, Pedro.                                             │
│                                                         │
│ ┌─ Proximo encontro (so se houver) ──────────────────┐ │
│ │ [Avatar] Sessao com Ana · Qua, 18 Jan · 14:00      │ │
│ │                                    [Ver encontros →] │ │
│ └─────────────────────────────────────────────────────┘ │
│                                                         │
│ ┌─ Minha jornada ─────────────── [Editar plano →] ───┐ │
│ │                                                     │ │
│ │ ● Cadastro concluido                                │ │
│ │ │                                                   │ │
│ │ ● Mentoria com Ana (ativa)                          │ │
│ │ │  2 de 3 sessoes concluidas                        │ │
│ │ │                                                   │ │
│ │ ○ Primeiro projeto                                  │ │
│ │   Construa algo publico                             │ │
│ │                                     [Criar projeto] │ │
│ └─────────────────────────────────────────────────────┘ │
│                                                         │
│ ┌─ Mentores para voce ───────────── [Ver todos →] ───┐ │
│ │ Para aprender React: converse com quem ja ensinou.  │ │
│ │                                                     │ │
│ │ [Avatar]     [Avatar]     [Avatar]                  │ │
│ │ Ana Lima     Carlos R.    Julia M.                  │ │
│ │ 4.8 · 12     4.3 · 4     5.0 · 1                   │ │
│ │ avaliacoes   avaliacoes   avaliacao                  │ │
│ └─────────────────────────────────────────────────────┘ │
│                                                         │
│ ┌─ Suas inscricoes (so se houver) ───────────────────┐ │
│ │ Workshop React · Sab, 20 Jan · Confirmado           │ │
│ │ Meetup Python · Qua, 25 Jan · Aguardando            │ │
│ └─────────────────────────────────────────────────────┘ │
│                                                         │
│ ┌─ Links rapidos ────────────────────────────────────┐ │
│ │ [Buscar mentores]  [Meus projetos]  [Aprendizado]  │ │
│ └─────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

### Regras

- **Minha jornada**: substituir `TrajectoryCard` (marcos genericos) por uma timeline real baseada nos dados do usuario. Usar: conta criada (sempre done), mentoria ativa (de `network`), metas de `/aprendizado` (de `myOpenTasks`), primeiro projeto (de contribuicoes). Cada etapa mostra progresso real.
- **Mentores para voce**: `SuggestionsCard` ja existe. Mudar o layout: headline contextual ("Para aprender {skill}: ..."), cards de mentor em grid horizontal com avatar grande + nome + rating. Rating vem de `mentorSummary` (precisa de query por mentor, nao so pelo viewer).
- **Suas inscricoes**: `myRegistrations` filtradas para futuras. Max 3, link para `/eventos-participantes`.
- **Links rapidos**: Buscar mentores, Meus projetos, Aprendizado.
- Convites de mentoria e encontros para responder: mesma logica do mentor — card com acao direta, sem FoldCard.

### O que SAI

Mesmo do mentor: todos os formularios (EventCreator, AvailabilityEditor, contribuicoes) vao para suas paginas dedicadas.

---

## 3. DASHBOARD DA EMPRESA

### Como deve ficar

```
┌─────────────────────────────────────────────────────────┐
│ Ola, TechCorp.                                          │
│                                                         │
│ ┌─ Candidaturas pendentes (so se houver) ────────────┐ │
│ │ [Avatar] Maria · Projeto "API REST"                 │ │
│ │                          [Recusar]  [█ Aceitar █]   │ │
│ └─────────────────────────────────────────────────────┘ │
│                                                         │
│ ┌─ Seus projetos (N) ───────────── [Ver todos →] ────┐ │
│ │ API REST · 3 candidatos · Aberto                    │ │
│ │ App Mobile · 1 candidato · Aberto                   │ │
│ └─────────────────────────────────────────────────────┘ │
│                                                         │
│ ┌─ Talentos sugeridos ──────────── [Ver todos →] ────┐ │
│ │ [Avatar] Pedro · React, Node · 85% compativel       │ │
│ │ [Avatar] Ana · Python, SQL · 72% compativel         │ │
│ └─────────────────────────────────────────────────────┘ │
│                                                         │
│ ┌─ Links rapidos ────────────────────────────────────┐ │
│ │ [Publicar projeto]  [Buscar talentos]  [Eventos]   │ │
│ └─────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

---

## 4. CADASTRO (`/signup`)

Arquivo: `src/app/signup/page.tsx` (99 linhas)

### Hoje

```
Criar conta na Ponte
[texto explicativo]
[radio] Sou Mentorado / Sou Mentor / Sou Empresa
[input] Nome completo
[input] Email
[input] Senha
[input] Confirme a senha
[checkbox] Termos de uso (expandivel, texto completo)
[checkbox] Codigo de conduta
[checkbox] Consentimento de imagem
[checkbox] Consentimento de perfil publico
[botao] Criar minha conta
Ja tem conta? Entrar
```

### Como deve ficar

```
┌─────────────────────────────────────────────────────────┐
│                 Criar conta na Ponte                     │
│                                                         │
│  Como voce quer participar?                             │
│  [█ Mentorado █] [ Mentor ] [ Empresa ]                 │
│                                                         │
│  Nome _____________________________________________     │
│  Email ____________________________________________     │
│  Senha ____________________________________________     │
│  Confirme _________________________________________     │
│                                                         │
│  □ Li e aceito os Termos de uso e o Codigo de conduta.  │
│                                                         │
│  [████████ Criar minha conta ████████]                   │
│                                                         │
│  Ja tem conta? Entrar                                   │
└─────────────────────────────────────────────────────────┘
```

### Mudancas

- **Unificar checkboxes**: de 4 para 1. Um unico checkbox que cobre termos + conduta.
- **Remover**: consentimento de imagem e perfil publico do signup. Mover para o onboarding pos-login (`/bem-vindo` ou `/primeiro-acesso`).
- **Remover**: texto expandivel dos termos (ninguem le no signup). Links para `/termos` e `/conduta` bastam.
- **Remover**: paragrafo explicativo sobre aprovacao (confunde, nao ajuda a conversao).
- **Manter**: seletor de papel (essencial), nome, email, senha+confirmacao.

### Atencao nos testes

- `e2e/cadastro.spec.ts` testa o fluxo completo de signup. Verificar se ele marca os checkboxes de `code_of_conduct`, `image_consent`, `public_profile_consent`. Se marcar, o teste precisa ser atualizado.
- Se `public_profile_consent` for obrigatorio no backend (`registerAccount` em `actions.ts`), mover a verificacao para o onboarding, nao remover do backend.

---

## 5. EVENTOS LISTA (`/eventos`)

Arquivo: `src/app/eventos/(lista)/page.tsx` (167 linhas)

### Hoje

```
Tem um lugar para voce no proximo encontro.
Aprenda junto com quem ja fez o caminho.
                                            [Criar evento]
[Tabs] Descobrir | Inscritos | Meus eventos
[Segment] Proximos | Anteriores
[Chips] Todos | Online | Presencial | Hibrido
[FilterPanel expandivel]
  Modalidade ▼  Categoria ▼  Cidade ▼  [Filtrar] [Limpar]

[DayGroup] Hoje · 1 evento
  [EventCard]
[DayGroup] Amanha · 2 eventos
  [EventCard]
  [EventCard]
```

### Como deve ficar

```
┌─────────────────────────────────────────────────────────┐
│ Encontros                                [Criar evento] │
│                                                         │
│ [Tabs] Descobrir | Inscritos | Meus eventos             │
│                                                         │
│ [Segment] Proximos | Anteriores                         │
│                                                         │
│ [Chips] Todos | Online | Presencial | Hibrido           │
│                                                         │
│ [DayGroup] Hoje · 1 evento                              │
│   [EventCard]                                           │
│ [DayGroup] Amanha · 2 eventos                           │
│   [EventCard]                                           │
│   [EventCard]                                           │
└─────────────────────────────────────────────────────────┘
```

### Mudancas

- **Remover**: FilterPanel inteiro (Modalidade duplica os chips; Categoria e Cidade sao uteis com 50+ eventos, nao agora)
- **Remover**: headline longa "Tem um lugar para voce no proximo encontro." + subtitulo
- **Trocar por**: "Encontros" como h1 simples (1 palavra, estilo CV)
- **Manter**: Tabs, Segment, Chips, DayGroup, EventCard, botao Criar evento

---

## 6. EVENTO DETALHE — mobile first (`/eventos/[id]`)

Arquivo: `src/app/eventos/[id]/page.tsx` (294 linhas)

### Hoje (mobile)

```
← Eventos
[Capa quadrada 100% width — ocupa toda a tela]
[Avatar] Organizador
Quem vai: [avatares]
Site oficial
Denunciar

[Badges] Online · Meetup · Gratuito
Titulo do evento (so aparece aqui, depois de 2 scrolls)
Quando: ...
Onde: ...
Vagas: ...
Inscricao: ...
Descricao: ...
[barra fixa] Quero participar
```

### Como deve ficar (mobile)

```
┌─────────────────────────────────────────────────────────┐
│ ← Eventos                                               │
│                                                         │
│ [Badges] Online · Meetup · Gratuito                     │
│ Titulo do evento                                        │
│ Qua, 20 jan · 19:00–21:00                              │
│ Online                                                  │
│                                                         │
│ [Capa quadrada — menor, max 280px]                      │
│                                                         │
│ [Avatar] Organizador                                    │
│ Quem vai: [avatares]                                    │
│                                                         │
│ Sobre                                                   │
│ Descricao do evento...                                  │
│                                                         │
│ Quando: ...                                             │
│ Onde: ...                                               │
│ Vagas: 12/30 confirmadas                                │
│ Inscricao: Automatica                                   │
│                                                         │
│ [barra fixa] Quero participar                           │
└─────────────────────────────────────────────────────────┘
```

### Mudancas

- **Mobile**: titulo + badges + data/local ANTES da capa. Usar `order-last` no bloco visual `< lg`, `lg:order-none` no desktop.
- **Desktop**: manter layout 2 colunas como esta (visual a esquerda, info a direita).
- **Nao mudar**: nenhuma logica de backend. So ordem CSS.

---

## 7. PERFIL PUBLICO (`/pessoas/[id]`)

Arquivo: `src/app/pessoas/[id]/page.tsx` (313 linhas)

### Hoje

```
[Banner ColorBlock]
[Avatar] [Badge Mentor(a)]
[Botao Pedir mentoria]
[Botao Convidar para a rede]

Nome
Headline
Bio
Skills (chips)
Contato: email (ou texto explicativo)
[Bloquear] [Denunciar]
Mensagem/contato (details)

[Card] Impacto na Ponte (ImpactGrid)
[Card] Curriculo e arquivos
[Card] Contribuicoes (lista com endosso)
  "Nenhuma contribuicao publicada ainda."
[Card] Rede de mentorados (lista)
  "Nenhum mentorado ativo ainda."
[Card] Oportunidades publicadas
```

### Como deve ficar

```
┌─────────────────────────────────────────────────────────┐
│ [Banner ColorBlock]                                     │
│ [Avatar grande]           Nome                   [···]  │
│ [Badge]                   Headline                      │
│                           Bio                           │
│                           [Skills chips]                │
│                                                         │
│ [█ Pedir mentoria █]  [Enviar mensagem]                 │
│                                                         │
│ (so se houver dados:)                                   │
│ ┌─ Impacto ─────────────────────────────────────────┐  │
│ │ 12 sessoes · 480 min · 4.8 avaliacao              │  │
│ └───────────────────────────────────────────────────┘  │
│                                                         │
│ (so se houver:)                                         │
│ ┌─ Contribuicoes (3) ───────────────────────────────┐  │
│ │ [lista]                                           │  │
│ └───────────────────────────────────────────────────┘  │
│                                                         │
│ (so se houver:)                                         │
│ ┌─ Rede (5 mentorados) ────────────────────────────┐  │
│ │ [lista]                                           │  │
│ └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### Mudancas

- **Esconder secoes vazias**: se `contributions.length === 0`, nao renderizar o Card. Idem para rede, oportunidades, curriculo, impacto.
- **Bloquear/Denunciar**: mover para menu "..." (3 pontos) no canto superior direito do banner. Usar `<details>` com icone. Nao ficar inline com bio.
- **Acoes primarias**: "Pedir mentoria" e "Enviar mensagem" lado a lado, abaixo da bio. Nao enterrar mensagem em `<details>`.
- **Desktop**: manter banner + 2 colunas (info esquerda, acoes direita). Mobile: empilhar.

---

## 8. NAVEGACAO — sidebar

Arquivo: `src/components/app-sidebar.tsx` (45 linhas)

### Hoje

```
Sidebar (xl:block):
  Inicio
  Mentoria/Mentorados/Talentos
  Projetos
  Eventos
  Mensagens (N)
  Notificacoes (N)
  Meu perfil
  [Mais ▼]
    Oportunidades
    Talentos
    Empresas
    Sobre
    Duvidas frequentes
    Contatos
```

### Como deve ficar

```
Sidebar (xl:block):
  Inicio
  Mentoria (ou Mentorados / Talentos conforme papel)
  Eventos
  Mensagens (N)
  Meu perfil
```

### Mudancas

- **Remover**: Projetos (acessivel pelo header/hamburger/footer), Notificacoes (mover para icone de sino no header), "Mais" inteiro (links estao no footer e hamburger).
- **De 7+6 para 5 itens.** Sidebar fica minima como ADPList (Home, Explore, Bookings, More → Inicio, Mentoria, Eventos, Mensagens, Perfil).

### Bottom nav mobile

Arquivo: `src/components/bottom-nav.tsx` (44 linhas)

Manter como esta: 4 itens + hamburger (5o slot). Ja e parecido com ADPList.

---

## 9. CADASTRO → ONBOARDING (`/bem-vindo`)

Nova pagina. Ref: `05-definir-objetivo.png`, `06-etiquetas.png`

### Fluxo

```
Signup → redirect para /bem-vindo (em vez de /dashboard)

Etapa 1/3: Permissoes
  □ Autorizo perfil publico (obrigatorio)
  □ Autorizo uso de imagem (opcional)
  [Continuar]

Etapa 2/3: Sobre voce
  Headline: ______________________ (ex.: "UX Designer")
  O que voce quer aprender/ensinar? [chips selecionaveis]
  - React     - Python    - Design    - Dados
  - Mobile    - DevOps    - Gestao    - IA
  [Continuar]

Etapa 3/3: Pronto!
  Seu perfil esta no ar. Veja quem combina com voce.
  [█ Ir para o painel █]
```

### Implementacao

- Usar multi-step com estado no URL (`?etapa=1`, `?etapa=2`, `?etapa=3`) ou com `<details>` sequenciais.
- Etapa 1 salva `public_profile_consent` e `image_consent` via server action.
- Etapa 2 salva `headline` e skills via `saveDetailedProfile` (ja existe).
- Etapa 3 redireciona para `/dashboard`.
- **Backend**: na action `registerAccount`, apos criar a conta, nao redirecionar para `/dashboard` — redirecionar para `/bem-vindo`. Adicionar campo `onboarding_done` na tabela `users` (ou verificar se `headline` esta preenchido).
- **Nao quebrar** `/primeiro-acesso`: ele continua existindo para contas criadas pelo mentor (com `must_change_password`). O `/bem-vindo` aparece DEPOIS de `/primeiro-acesso`, se necessario.

---

## Resumo de implementacao

| Tela | Arquivo | Tipo de mudanca | Risco em testes |
|---|---|---|---|
| Dashboard mentor | `dashboard/page.tsx` | Reescrever render, manter queries | Alto — `e2e/cadastro.spec.ts` e `e2e/aprovacao.spec.ts` checam h1 e conteudo |
| Dashboard mentorado | Mesmo arquivo | Mesmo | Mesmo |
| Dashboard empresa | Mesmo arquivo | Mesmo | Mesmo |
| Cadastro | `signup/page.tsx` | Remover 3 checkboxes | Alto — `e2e/cadastro.spec.ts` marca esses checkboxes |
| Eventos lista | `eventos/(lista)/page.tsx` | Remover FilterPanel + headline | Baixo — testes nao usam o filtro |
| Evento detalhe | `eventos/[id]/page.tsx` | Reordenar com CSS (order) | Nenhum — so visual |
| Perfil publico | `pessoas/[id]/page.tsx` | Condicionar render, mover bloquear | Baixo |
| Sidebar | `app-sidebar.tsx` | Remover itens | Medio — testes que navegam pela sidebar |
| Onboarding | Nova pagina `/bem-vindo` | Nova rota + action | Medio — redirecionar pos-signup |

### Ordem sugerida

1. Dashboard (maior impacto visual, nenhuma rota nova)
2. Eventos lista (rapido, pouco risco)
3. Evento detalhe mobile (so CSS)
4. Perfil publico (condicionar render)
5. Sidebar (5 itens)
6. Cadastro simplificado
7. Onboarding `/bem-vindo` (precisa de backend)
