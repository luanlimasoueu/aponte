# Ponte — Especificacao de Design

Documento para uma IA implementar o redesign visual da Ponte sem alterar
arquitetura, banco de dados, server actions, rotas ou regras de negocio.

A Ponte e **um unico codigo** que roda como site (desktop), site mobile e
PWA instalavel. O celular instalado (PWA) e a versao de referencia — o
visual e o comportamento dele devem ser identicos ao de um app nativo,
porque depois sera convertido em app real (Play Store / App Store via
TWA ou Capacitor). Tudo que funcionar na PWA tem de funcionar igual na web.

Referencia visual: Luma (luma.com), mockups em `/imagens/` do zip de design,
e o guia de estilo (`estilo.md`).

---

## 1. Principios

1. **Uma acao por tela.** Cada pagina tem UM botao principal (claro, grande).
   O resto e secundario (outline ou texto).
2. **Menos e mais.** Reduzir texto auxiliar, hints longos e paragrafos
   explicativos. Usar tooltips ou textos curtos.
3. **Hierarquia pelo espacamento, nao pela decoracao.** Sem sombras, sem
   bordas decorativas, sem icones ilustrativos. Separar blocos por espaco.
4. **Celular primeiro.** Toda decisao parte da tela de 390px. Desktop amplia
   com colunas, nao com elementos extras.
5. **Feedback imediato.** Toda acao mostra estado: enviando, sucesso, erro.
   Usar `SubmitButton` em todos os formularios.
6. **Acentos corretos.** Todo texto visivel deve ter acentuacao correta do
   portugues ("voce" → "voce" e erro; "e" vs "e" depende do contexto).

---

## 2. Tokens de design (globals.css)

Ajustar os valores existentes no `@theme`. NAO criar variaveis novas sem
necessidade. NAO mudar a estrutura do Tailwind 4.

```css
@theme {
  /* Fundo e superficies */
  --color-ink: #08101A;           /* era #071018 — alinhar com estilo.md */
  --color-surface: #0f1923;       /* levemente mais claro pra card se destacar */
  --color-raised: #151f2b;        /* hover / card ativo */

  /* Texto */
  --color-fg: #F5F5F2;            /* principal — era #f3f5f5 */
  --color-muted: #AAB2C3;         /* secundario — era #9ba6a7, mais quente */

  /* Bordas */
  --color-line: rgba(255,255,255,0.10);  /* 10% branco, nao 18% */

  /* Destaque */
  --color-accent: #9DB5FF;        /* periwinkle — manter */
  --color-accent-strong: #c3d0ff; /* hover — manter */

  /* Cores que faltam (bug atual: pink/violet undefined) */
  --color-pink: #f9a8d4;          /* pink-300 — presencial */
  --color-violet: #c4b5fd;        /* violet-300 — hibrido */

  /* Raio padrao */
  --radius-card: 12px;            /* estilo.md diz 12px; hoje e rounded-lg = 8px */

  /* Tipografia — manter Geist, ajustar escala */
  /* Hero: 32px mobile / 48px desktop (hoje e 36/60 — grande demais) */
  /* Titulo de pagina: 24px mobile / 32px desktop */
  /* Subtitulo: 18px */
  /* Corpo: 15px (hoje 14 — um pouco apertado) */
  /* Apoio: 13px minimo */
}
```

### Regras CSS a adicionar/ajustar

```css
/* Botao principal: fundo claro, texto escuro (estilo.md) */
.btn-primary {
  background: var(--color-fg);     /* #F5F5F2 */
  color: #10142A;                  /* escuro */
  border-radius: var(--radius-card);
  min-height: 44px;
  font-weight: 600;
  transition: opacity 0.15s;
}
.btn-primary:hover { opacity: 0.9; }
.btn-primary:disabled { opacity: 0.5; }

/* Botao secundario: outline ou ghost */
.btn-secondary {
  background: transparent;
  color: var(--color-fg);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-card);
  min-height: 44px;
}
```

### O que muda visualmente so com tokens

- Fundo fica um tom mais profundo (#08101A vs #071018)
- Bordas ficam mais sutis (10% vs 18%)
- Texto secundario fica mais quente e legivel
- Cards ganham cantos de 12px (mais moderno)
- Botao principal inverte: fundo claro, texto escuro (como Luma)

---

## 3. Componentes novos

Criar em `src/components/`. Todos sao componentes de **apresentacao** — nao
chamam server actions, nao fazem fetch, so recebem props.

### 3.1 `ColorBlock`

Bloco colorido com gradiente gerado pelo ID. Substitui fotos de capa
que a Ponte nao tem.

```tsx
// Props: id: number, className?: string
// Gera gradiente deterministico a partir do ID
// Altura padrao: 200px mobile, 280px desktop
// Cantos: var(--radius-card)
// Usado em: EventCard, ProjectCard, card de mentor

function gradient(id: number) {
  const h = (id * 137) % 360;
  return `linear-gradient(135deg, hsl(${h},55%,68%), hsl(${(h+45)%360},45%,62%))`;
}
```

### 3.2 `EventCard`

Card de evento com visual tipo Luma.

```
┌─────────────────────────┐
│  ┌───────────────────┐  │
│  │                   │  │   ← ColorBlock (gradiente)
│  │                   │  │
│  └───────────────────┘  │
│  Titulo do evento       │   ← text-lg font-semibold
│  Quinta, 19h · Online   │   ← text-muted, data formatada
│                         │
│  [ Quero participar ]   │   ← btn-primary (so se couber)
└─────────────────────────┘
```

- Mobile: largura total, bloco colorido 180px
- Desktop: grid de 2 colunas, bloco 220px
- Badges de modalidade/categoria em cima do ColorBlock (absolute, top-right)
- Sem mostrar vagas/organizador no card — isso vai na pagina de detalhe

### 3.3 `DayGroup`

Agrupa eventos por dia, como o Luma.

```
Quinta · 2 eventos
─────────────────────
[EventCard]
[EventCard]

Sabado · 1 evento
─────────────────────
[EventCard]
```

- Recebe `events: Event[]`, agrupa por `toLocaleDateString('pt-BR', { weekday })`
- Separador e titulo do dia em text-sm font-semibold text-muted uppercase
- Usado em: `/eventos`, home (proximos eventos), `/dashboard` (minhas inscricoes)

### 3.4 `TimelineStep`

Os 4 passos da "travessia" da home (mockup ponte-home-conceito.png).

```
  ●  Ponto de partida
  │  Marina quer trabalhar com dados, mas nunca
  │  teve um emprego na area.
  │
  ●  Quem atravessa junto
  │  Um mentor a ajuda a escolher o primeiro projeto.
  │
  ●  O que ela construiu
  │  Um painel com dados publicos do bairro.
  │
  ◉  Marco no caminho                    ← cor diferente (accent/amber)
     O projeto entra no perfil dela, com a
     recomendacao do mentor.
```

- Linha vertical 2px, bolinhas 12px, ultima e accent/amber
- Fonte do titulo: font-semibold
- Fonte da descricao: text-muted text-sm
- Usado em: home (visitante)

### 3.5 `TrajectoryCard`

Substitui "Meu impacto" no dashboard. Mostra marcos da pessoa.

```
  Sua trajetoria
  ─────────────
  Proximo passo
  Marcar um encontro com sua mentora
  [ Escolher horario ]           ← btn-primary

  ✓  Primeiro projeto publicado    Marco no caminho
  ✓  Mentoria iniciada             Com Ana Souza
  ✓  Voce chegou a Ponte           Comeco da travessia
```

- Cada marco e uma linha com ColorBlock pequeno (32x32) + titulo + subtitulo
- O "Proximo passo" aparece no topo com acao principal
- Marcos sao derivados dos dados existentes: tem mentoria? tem projeto? fez check-in?
  NAO criar tabela nova — calcular a partir do que ja existe no `me()` e `getProfile()`
- Usado em: `/dashboard`

### 3.6 `TwoColumn`

Layout de duas colunas no desktop para paginas de detalhe (evento, projeto, mentor).

```
Desktop (lg+):
┌──────────────────┬──────────────────────┐
│  ColorBlock      │  Titulo              │
│                  │  Data, local         │
│  Organizador     │  Descricao           │
│  Avatar + nome   │                      │
│                  │  [ Quero participar ]│
└──────────────────┴──────────────────────┘

Mobile:
┌──────────────────────────┐
│  ColorBlock              │
│  Titulo                  │
│  Data, local             │
│  Descricao               │
│  Organizador             │
│  [ Quero participar ]    │  ← sticky bottom
└──────────────────────────┘
```

- `lg:grid-cols-[2fr_3fr]` com gap-8
- No mobile, o botao de acao fica sticky no bottom (como Luma)
- Usado em: `/eventos/[id]`, `/projetos/[id]`, `/pessoas/[id]`

### 3.7 `TabNav`

Abas horizontais para paginas com secoes (perfil, configuracoes).

```
  [ Perfil ]  [ Conhecimentos ]  [ Disponibilidade ]  [ Conta ]
  ─────────
  (conteudo da aba ativa)
```

- Implementar com query param `?aba=perfil` (server component, sem JS client)
- Aba ativa: `border-b-2 border-accent text-fg`
- Aba inativa: `text-muted hover:text-fg`
- Mobile: scroll horizontal se nao couber (`overflow-x-auto flex gap-4`)
- Usado em: `/perfil`, possivelmente `/meus-dados`

### 3.8 `SocialField`

Campo de link social com prefixo visual (como Luma settings).

```
  🔗  linkedin.com/   [ in/luanlima        ]
  🐙  github.com/     [ luanlima            ]
  🌐                   [ seusite.com         ]
```

- Recebe: icon, prefix (readonly inline), name, defaultValue
- O prefixo e um `span` dentro do input wrapper, nao editavel
- O valor salvo continua sendo a URL completa — a action monta
- Usado em: `/perfil` aba "Perfil"

---

## 4. Paginas — o que muda em cada uma

### 4.1 Home (`/`) — visitante nao logado

**Antes:** hero com titulo grande + animacao SVG orbital + 3 cards de papel +
"Como funciona" numerado + eventos + estatisticas.

**Depois:**

```
Mobile (390px):
┌──────────────────────────┐
│  Ponte            Entrar │
│                          │
│  Experiencia se          │   ← text-[32px] font-bold
│  constroi. E nao         │
│  precisa ser sozinho.    │
│                          │
│  Encontre quem ja fez    │   ← text-muted
│  o caminho e construa    │
│  algo que mostre do que  │
│  voce e capaz.           │
│                          │
│  [ Comecar minha         │   ← btn-primary, full width
│    travessia ]           │
│                          │
│  Como e uma travessia    │   ← TimelineStep (4 passos)
│  ● Ponto de partida     │
│  │ ...                   │
│  ● Quem atravessa junto  │
│  │ ...                   │
│  ● O que ela construiu   │
│  │ ...                   │
│  ◉ Marco no caminho      │
│    ...                   │
│                          │
│  Proximo encontro        │   ← 1 EventCard em destaque
│  ┌────────────────────┐  │
│  │ [gradiente]        │  │
│  │ Meu primeiro       │  │
│  │ projeto de dados   │  │
│  │ Quinta, 19h, online│  │
│  └────────────────────┘  │
│                          │
│  [ Ver todos os          │   ← btn-secondary
│    encontros ]           │
└──────────────────────────┘

Desktop (1280px):
┌──────────────────────────────────────────┐
│  Hero em 2 colunas:                      │
│  Texto esquerda | Animacao direita       │
│  (manter NetworkVisual, mas menor)       │
│                                          │
│  Timeline + Proximo encontro lado a lado │
│  lg:grid-cols-2                          │
└──────────────────────────────────────────┘
```

**O que sai:** os 3 cards de "Sou mentor/mentorado/empresa" viram links
dentro do texto ou na navegacao. Os numeros de estatistica saem do hero
(so aparecem se >=50 cada). O "Como funciona" numerado (01, 02, 03) vira
a Timeline narrativa.

**O que NAO muda:** a rota `/`, as queries de eventos, os links de /signup.

### 4.2 Eventos (`/eventos`) — lista

**Antes:** filtros no topo (4 selects em grid) + cards em lista com badges,
vagas, formulario de inscricao inline.

**Depois:**

```
  Proximos encontros                      ← titulo mais curto
  [ Filtrar (3) ]                         ← FilterPanel, recolhido no mobile

  Quinta
  ──────
  [EventCard] [EventCard]                 ← lg:grid-cols-2

  Sabado
  ──────
  [EventCard]

  Anteriores                              ← tab ou link separado
```

- Eventos agrupados por dia (`DayGroup`)
- Formulario de inscricao SAI do card — vai pra pagina de detalhe
- Card mostra so: ColorBlock, titulo, horario, modalidade badge
- Tabs "Proximos" / "Anteriores" (como mockup ponte-encontros-luma.png)

### 4.3 Evento detalhe (`/eventos/[id]`)

**Antes:** coluna unica, badges, dl grid, formulario de inscricao no fim.

**Depois:** layout `TwoColumn`:

```
Desktop:
┌──────────────────┬──────────────────────────┐
│  ColorBlock      │  Titulo                  │
│  (gradiente)     │  Quinta, 19h · Online     │
│                  │  Gratuito, com um mentor  │
│  Organizador     │  da comunidade            │
│  ● Nome          │                           │
│                  │  Descricao...              │
│  Consentimentos  │                           │
│  ☐ LGPD          │                           │
│  ☐ Comunicacoes  │                           │
│                  │  [ Quero participar ]      │
└──────────────────┴──────────────────────────┘

Mobile:
  ColorBlock (full width, 200px)
  Titulo
  Data, local
  Descricao
  Organizador
  Consentimentos
  ─────────── sticky bottom ───────────
  [ Quero participar ]
```

- Botao de inscricao e o unico btn-primary (acao principal da tela)
- Consentimentos LGPD ficam ACIMA do botao, nao em formulario separado
- Se ja inscrito, mostrar status em vez do botao
- "Voltar" com seta ← no topo

### 4.4 Mentores (`/mentores`) — busca

**Antes:** sidebar de filtros lg + cards com MatchMeter e explicacao de
compatibilidade.

**Depois:**

```
  Encontre seu mentor
  [ Filtrar (5) ]                        ← recolhido no mobile

  12 mentores encontrados
  ─────────────────────

  ┌────────┬──────────────────────────┐
  │ Iniciais│  Ana Souza              │
  │  AS    │  Engenheira de software  │
  │        │  96% compativel          │
  │        │  Python · React · SQL    │
  │        │  [ Pedir mentoria ]      │   ← btn-primary
  └────────┴──────────────────────────┘
```

- Card de mentor mais compacto: avatar de iniciais, nome, headline,
  % compatibilidade (numero grande + barra fina), skills como chips,
  UM botao "Pedir mentoria"
- A explicacao detalhada (pesos, calculo) vai pra dentro de um
  `<details>` "Ver calculo" — nao polui o card
- No mobile: cards full-width, 1 coluna
- No desktop: `lg:grid-cols-2`

### 4.5 Dashboard (`/dashboard`) — logado

**Antes:** header + "Precisa da sua atencao" + 2-col grids de rede +
impacto + "Criar e organizar" (FoldCards).

**Depois:**

```
  Ola, Luan                               ← nome, sem "Perfil de mentorado"

  ┌──────────────────────────────────────┐
  │  Sua trajetoria                      │   ← TrajectoryCard
  │  Proximo passo: ...                  │
  │  [ Acao principal ]                  │
  │  ✓ marcos anteriores                 │
  └──────────────────────────────────────┘

  Precisa da sua atencao (3)              ← manter, so se houver items
  [pedidos] [encontros pra responder]

  Proximos encontros                      ← ate 3, com EventCard pequeno
  [EventCard mini] [EventCard mini]

  Sua rede                                ← mentores/mentorados compacto
  [Avatar] [Avatar] [Avatar] + "Ver todos"

  ┌──────────────────────────────────────┐
  │  Criar e organizar                   │   ← FoldCard, como esta
  │  ▸ Novo encontro                     │
  │  ▸ Novo evento                       │
  │  ▸ Nova oportunidade                 │
  └──────────────────────────────────────┘
```

- "Meu impacto" sai do dashboard → vira secao dentro de `/perfil` aba "Conta"
- TrajectoryCard substitui o impacto como visao principal
- Ordem fixa: Trajetoria → Atencao → Encontros → Rede → Criar
- "Editar perfil" nao aparece como card separado — ja esta no menu

### 4.6 Perfil (`/perfil`) — edicao

**Antes:** pagina longa com tudo empilhado.

**Depois:** `TabNav` com 4 abas:

| Aba | Conteudo |
|---|---|
| **Perfil** | Iniciais/avatar, nome, headline, bio, cidade/UF, links sociais (`SocialField`), mostrar email, assinatura |
| **Conhecimentos** | Ferramentas (CheckGroup), areas, tipos de ajuda, nivel, objetivos |
| **Disponibilidade** | Dias, periodos, horas, duracao, modalidade |
| **Conta** | Privacidade, curriculo/arquivos, impacto, excluir conta |

Cada aba:
- Um formulario com UM "Salvar" no fim (nao sticky — a aba e curta o suficiente)
- Campos lado a lado quando faz sentido (`grid-cols-2`)
- Sem paragrafos de explicacao — hints curtos de 1 linha
- A barra de completude (%) vira uma barra fina no topo, nao um paragrafo

Layout da aba "Perfil" (inspirado no Luma settings):

```
  ┌─────────────────────────────────────────┐
  │  [ Perfil ]  Conhecimentos  Dispon...   │  ← TabNav
  │─────────────────────────────────────────│
  │                                         │
  │  ┌────────────────┐  Iniciais/foto      │
  │  │                │  (circulo 80px)      │
  │  │      LS        │                     │
  │  └────────────────┘                     │
  │                                         │
  │  Nome ____________  Headline __________ │  ← grid-cols-2
  │  Bio                                    │
  │  __________________________________     │
  │                                         │
  │  Cidade __________  Estado [UF ▾]       │  ← grid-cols-2
  │                                         │
  │  Links sociais                          │
  │  🔗 linkedin.com/ [___________]         │
  │  🐙 github.com/   [___________]         │  ← SocialField
  │  🌐               [___________]         │
  │                                         │
  │  ☐ Mostrar e-mail para cadastrados      │
  │                                         │
  │  [ Salvar ]                             │  ← btn-primary
  └─────────────────────────────────────────┘
```

### 4.7 Login (`/login`)

**Ja esta bom.** Ajustes finos:
- Botao "Entrar" vira btn-primary (claro)
- Link "Criar conta" mais visivel (btn-secondary em vez de texto)
- Manter `PasswordInput` e condicional do Google

### 4.8 Cadastro (`/signup`)

**Antes:** 3 radio pills + formulario longo.

**Depois:**

```
  Como voce quer chegar?

  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
  │ Quero       │  │ Quero       │  │ Quero abrir │
  │ aprender    │  │ orientar    │  │ portas      │
  │ Sou         │  │ Sou mentor  │  │ Sou empresa │
  │ mentorado   │  │             │  │             │
  └─────────────┘  └─────────────┘  └─────────────┘
       ↑ selecionado = borda accent

  Nome ____________
  E-mail __________
  Senha ___________
  Confirmar ________

  ☐ Termos
  ☐ Conduta
  ☐ Imagem (opcional)

  [ Criar minha conta ]        ← btn-primary
```

- Os 3 cards (do mockup ponte-fluxo.png) com titulo + subtitulo
- Formulario so aparece DEPOIS de escolher o papel
- Menos checkboxes visiveis — "Li os termos" com link, nao o texto inteiro

### 4.9 Pessoa (`/pessoas/[id]`) — perfil publico

**Antes:** Card com avatar, badges, bio, skill chips, impacto, rede,
formulario de mensagem.

**Depois:** `TwoColumn`:

```
  Esquerda:              Direita:
  Iniciais (grande)      Nome
  ou ColorBlock          Headline
                         Bio
                         Skills (chips)

                         [ Pedir mentoria ]    ← btn-primary
                         ou status

                         Impacto (se ativo)
                         Rede (avatares)
```

- Uma acao principal: "Pedir mentoria" ou "Enviar mensagem"
- Formulario de mensagem em modal/details, nao inline

### 4.10 Mensagens (`/mensagens`)

**Ja esta bem estruturado** (2 panes). Ajustes:
- Bolhas de mensagem com cantos mais arredondados (12px)
- Timestamp mais sutil
- Campo de mensagem com btn-primary "Enviar"

### 4.11 Notificacoes (`/notificacoes`)

**Ja funcional.** Ajustes:
- Cada notificacao vira um card inteiro clicavel (nao so o "Abrir")
- Nao lidas: borda-left accent 3px
- Lidas: sem borda, opacidade reduzida

---

## 5. Navegacao

### Header (desktop, >=1280px)

```
  Ponte          Mentores  Eventos  Projetos  Sobre     [Criar evento]  🔔  (avatar)
```

- Reduzir de 9 itens pra 4-5 principais
- "Criar evento" como botao CTA (mentor/empresa logado)
- Avatar com iniciais no lugar do menu dropdown

### Header (mobile, <1280px)

```
  Ponte                                            🔔  ☰
```

- Manter hamburger como esta (5o slot do bottom nav)

### Bottom nav (mobile, logado)

Manter como esta:
```
  Painel | [Papel] | Eventos | Mensagens | Menu
```

Ajuste: o icone ativo muda pra filled (nao so cor).

### Bottom nav — visitante (nao logado)

Considerar adicionar uma barra simplificada:
```
  Inicio | Mentores | Eventos | Entrar
```

Nao e obrigatorio na primeira fase.

---

## 6. PWA — comportamento de app nativo

A PWA e a versao que sera testada e publicada como app. O objetivo e que
o usuario nao perceba diferenca entre a Ponte instalada e um app nativo.

### 6.1 Arquivos atuais (nao reescrever — estender)

| Arquivo | O que faz |
|---|---|
| `public/sw.js` | Service worker: cache de assets estaticos, navegacao network-first, offline fallback |
| `src/app/manifest.ts` | Web App Manifest: nome, icones, start_url, display standalone |
| `src/components/pwa-register.tsx` | Registra o SW no primeiro load |
| `public/offline.html` | Tela de "Sem conexao" com botao "Tentar de novo" |
| `public/icons/` | icon-192, icon-512, icon-maskable-512, apple-touch-icon |

### 6.2 Regras de ouro

1. **Standalone = sem barra do navegador.** `display: "standalone"` ja esta
   no manifest. Toda navegacao acontece DENTRO do app — sem `target="_blank"`
   exceto links externos reais (WhatsApp, LinkedIn, etc.).

2. **Safe areas.** O app roda em tela cheia com notch/barra de gestos.
   TODO conteudo deve respeitar `env(safe-area-inset-*)`:
   - Bottom nav: `pb-[env(safe-area-inset-bottom)]` — ja esta
   - Header: `pt-[env(safe-area-inset-top)]` — verificar
   - Botoes sticky bottom: posicionar acima da safe area + bottom nav
   - Modais/sheets: margem inferior acima da safe area

3. **Nao cachear paginas autenticadas.** O SW atual ja bloqueia
   `/dashboard`, `/mensagens`, `/perfil`, `/meus-*` e `/api/`. Manter
   essa regra. NUNCA guardar dados pessoais em cache.

4. **Offline honesto.** Se nao tem rede, mostrar `/offline.html` —
   nao inventar conteudo offline nem mostrar dados velhos do cache
   como se fossem atuais.

5. **Splash screen coerente.** `background_color` no manifest deve
   bater com `--color-ink` (#08101A). Se mudar o token, mudar o manifest.

6. **Transicoes suaves.** Num app nativo nao tem "flash branco" entre
   paginas. Garantir:
   - `body { background: var(--color-ink) }` — ja esta
   - Nenhuma pagina com fundo diferente durante o carregamento
   - `loading.tsx` em rotas lentas (dashboard, mensagens) com skeleton
     na mesma cor de fundo

### 6.3 O que falta pra parecer app nativo

| Item | Prioridade | Como |
|---|---|---|
| **Splash / loading skeletons** | Alta | Criar `loading.tsx` nas rotas principais (`/dashboard`, `/eventos`, `/mensagens`) com blocos cinza pulsando sobre `bg-ink` |
| **Pull-to-refresh visual** | Media | CSS `overscroll-behavior-y: contain` no body impede o bounce do Chrome. Se quiser refresh, adicionar hint visual no topo |
| **Transicao entre telas** | Media | `viewTransition` API (Next.js experimental) ou fade simples via CSS |
| **Haptic feedback** | Baixa | `navigator.vibrate(10)` em acoes importantes (aceitar mentoria, check-in) — so funciona no Android |
| **Status bar** | Alta | `<meta name="theme-color">` dinamico: `#08101A` nas paginas normais. Ja existe no layout — confirmar que acompanha o token |
| **Gestos de voltar** | Automatico | O navegador no standalone ja trata swipe-back no iOS e botao back no Android |
| **Notificacoes push** | Futura | Precisa de backend (web-push). NAO implementar agora — so preparar o manifest com `"permissions": []` vazio |
| **Icones adaptativos** | Alta | `icon-maskable-512.png` ja existe. Conferir que tem padding suficiente (safe zone 80% do centro) |

### 6.4 Layout mobile como app

Toda tela no celular (<=768px) deve seguir esta estrutura fixa:

```
┌──────────────────────────────┐
│  ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄  │  ← status bar do sistema (fora do app)
├──────────────────────────────┤
│  Ponte            🔔    ☰   │  ← header fixo, h-14 (56px)
├──────────────────────────────┤
│                              │
│                              │
│      Conteudo rolavel        │  ← main, padding-bottom: 5rem + safe area
│      (uma coluna)            │
│                              │
│                              │
├──────────────────────────────┤
│  ☐    ☐    ☐    ☐    ☰     │  ← bottom nav fixo, h-16 (64px) + safe area
└──────────────────────────────┘
```

Regras:
- **Header**: `fixed top-0`, altura 56px, fundo `bg-ink/95 backdrop-blur`
  com borda inferior `border-line`. Logo + acoes. No standalone, adicionar
  `pt-[env(safe-area-inset-top)]`.
- **Main**: `pt-14` (abaixo do header) + `pb-20` (acima do bottom nav).
  `overflow-y: auto`, scroll suave. UMA coluna sempre.
- **Bottom nav**: `fixed bottom-0`, altura 64px + safe area. 5 slots.
  Icone ativo = filled + accent. Inativo = outline + muted.
- **Botoes de acao sticky**: quando existirem (ex.: "Quero participar"
  no evento), ficam ACIMA do bottom nav:
  `fixed bottom-[calc(4rem+env(safe-area-inset-bottom))]`, full width,
  fundo `bg-ink/95 backdrop-blur`, borda superior.
- **Nenhum scroll horizontal**: `overflow-x: hidden` no body.
- **Sem hover no mobile**: usar `@media (hover: hover)` pra efeitos hover.
  No touch, usar `:active` com `opacity: 0.8` ou `scale(0.98)`.

### 6.5 Consistencia web ↔ PWA

A mesma tela, nos 3 contextos:

| Aspecto | Desktop (1280px) | Mobile web (390px) | PWA instalada (390px) |
|---|---|---|---|
| Header | Menu horizontal completo | Logo + bell + hamburger | Igual ao mobile web |
| Navegacao | Menu no header | Bottom nav + hamburger | Igual ao mobile web |
| Layout | 2 colunas onde faz sentido | 1 coluna sempre | Igual ao mobile web |
| Botao principal | Inline no conteudo | Sticky bottom | Igual ao mobile web |
| Safe areas | Nao se aplica | Nao se aplica | `env(safe-area-inset-*)` |
| Status bar | Nao se aplica | Barra do navegador | `theme-color` meta |
| Offline | Nunca acontece (tem URL bar) | Raro | `offline.html` |
| Scroll | Normal | `-webkit-overflow-scrolling: touch` | Mesmo + `overscroll-behavior` |

A unica diferenca visivel entre mobile web e PWA e a ausencia da barra
de URL e a presenca das safe areas. O layout, as cores, a navegacao e as
interacoes sao **exatamente iguais**.

### 6.6 Manifest — ajustes necessarios

```ts
// src/app/manifest.ts
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ponte — mentoria entre gerações",    // acento correto
    short_name: "Ponte",
    description: "Conecta profissionais experientes a pessoas em início de carreira.",
    lang: "pt-BR",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#08101A",               // alinhar com --color-ink
    theme_color: "#08101A",                    // alinhar com --color-ink
    categories: ["education", "social"],       // NOVO: categorias da Play Store
    icons: [ /* manter os 3 existentes */ ],
    shortcuts: [                                // NOVO: atalhos no long-press
      { name: "Eventos", url: "/eventos", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Mensagens", url: "/mensagens", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
```

### 6.7 Service worker — evolucao futura (nao implementar agora)

O SW atual e simples e seguro. Futuras melhorias (so depois do app estavel):
- Cache de assets estaticos (CSS/JS bundles) com estrategia stale-while-revalidate
- Background sync pra mensagens escritas offline
- Push notifications (precisa de servidor web-push)
- Periodic background sync pra badge de notificacoes

---

## 7. O que NAO mudar (regras de seguranca)

- **Rotas**: manter todas as URLs atuais (`/eventos`, `/mentores`, `/dashboard`, etc.)
- **Server actions**: `saveDetailedProfile`, `requestEventAccess`, `requestMentorship`, etc. — nenhuma muda
- **Banco de dados**: nenhuma coluna nova, nenhuma tabela nova
- **Proxy e auth**: `src/proxy.ts`, `src/lib/session.ts`, `src/lib/auth.ts` — intocaveis
- **Regras de negocio**: compatibilidade, aprovacao, privacidade, LGPD, certificados
- **Textos legais**: termos, privacidade, conduta — sao documentos juridicos
- **Componentes de logica**: `SubmitButton`, `FormKeeper`, `PwaRegister`, `MobileMenuCloser` — manter
- **Testes E2E**: os testes existentes devem continuar passando. Se um texto muda, o teste correspondente muda junto
- **Admin**: `/admin/*` fica como esta — nao e visivel pro usuario final

---

## 8. Ordem de execucao

Fase 1 e 2 sao as mais impactantes e as mais seguras.

### Fase 1: Tokens + componentes base
1. Atualizar `globals.css` com os novos tokens
2. Corrigir bug pink/violet em `ui.tsx`
3. Ajustar `btnCls` pra usar btn-primary (claro) e `btnSecondaryCls` pra outline
4. Ajustar `Card` pra usar `rounded-xl` (12px)
5. Criar `ColorBlock`
6. Criar `TabNav`
7. Criar `SocialField`
8. Rodar typecheck + lint + build

### Fase 2: Home + Eventos
1. Reescrever home do visitante com Timeline + EventCard em destaque
2. Criar `EventCard` e `DayGroup`
3. Refatorar `/eventos` pra usar DayGroup + EventCard
4. Ajustar `/eventos/[id]` pra TwoColumn + sticky register
5. Rodar testes E2E — ajustar os que quebrarem por mudanca de texto

### Fase 3: Busca + Perfis
1. Compactar card de mentor em `/mentores`
2. Ajustar `/pessoas/[id]` pra TwoColumn
3. Ajustar `/projetos` com EventCard-like cards
4. Rodar testes

### Fase 4: Dashboard + Perfil
1. Criar `TrajectoryCard`
2. Reorganizar dashboard (trajetoria no topo, impacto sai)
3. Separar `/perfil` em abas com `TabNav`
4. Adicionar `SocialField` nos links
5. Rodar testes

### Fase 5: Polish
1. Acentos corretos em todas as telas
2. Reduzir texto auxiliar (hints → tooltips ou 1 linha)
3. Revisar contraste WCAG AA em todas as combinacoes
4. Testar em 390px, 768px e 1280px
5. Rodar suite completa: typecheck, lint, unit, build, E2E

---

## 9. Verificacao

Depois de cada fase, rodar:

```bash
npx tsc --noEmit                    # typecheck
npx next lint                       # lint
node --test tests/                  # unit tests
npx next build                     # build
npx playwright test                # E2E (precisa de servidor rodando)
```

Se um teste E2E quebrar por mudanca de texto/layout, ajustar o teste —
mas nunca deletar um teste sem substituir por equivalente.

---

## 10. Resumo visual das mudancas

```
ANTES                              DEPOIS
─────                              ──────
Hero gigante com SVG orbital  →    Titulo + subtitulo + Timeline narrativa
Cards de texto puro           →    ColorBlock com gradiente
Lista corrida de eventos      →    Agrupados por dia (DayGroup)
Inscricao inline no card      →    Pagina de detalhe com TwoColumn
Formulario de perfil infinito →    4 abas curtas (TabNav)
"Meu impacto" no topo         →    "Sua trajetoria" com marcos
Botao escuro com texto claro  →    Botao claro com texto escuro (invertido)
Bordas 18% branco             →    Bordas 10% branco (mais sutil)
Cantos 8px                    →    Cantos 12px (mais moderno)
Links sociais com placeholder →    SocialField com prefixo fixo
9 itens no nav desktop        →    4-5 itens principais
```

---

## 11. Prompt para a IA que vai implementar

```
Leia docs/design-spec.md inteiro.
Trabalhe na branch melhorias-ux (ou crie uma nova branch a partir dela).
Execute uma fase por vez, na ordem do documento.
Depois de cada fase, rode typecheck, lint, build e testes.
Nao mude server actions, banco, rotas ou regras de negocio.
Nao faca push sem perguntar ao usuario.
Use os componentes existentes de ui.tsx sempre que possivel.
Crie componentes novos so os listados no documento.
Mantenha todos os acentos corretos no portugues.
```
