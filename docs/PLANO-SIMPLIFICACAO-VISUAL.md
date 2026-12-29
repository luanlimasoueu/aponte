# Plano: simplificação visual (escala de design + remoção de efeitos)

**Para quem vai executar:** este documento é auto-suficiente. Siga as fases **na ordem**.
Cada item traz o arquivo, o texto exato a procurar e o texto exato a colocar no lugar.
Não invente mudanças fora desta lista. Quando um item disser "apague o arquivo", apague mesmo.

**Repositório:** `aponte` · Next.js 16.4.6 · React 19 · Tailwind v4 · tema escuro.

---

## 0. Antes de começar

### 0.1 Contexto do problema

A interface não está "feia" — está **inconsistente**. Os valores foram escolhidos
um a um, no olho, em sessões diferentes. Hoje existem no código:

- **5 raios de canto** diferentes (`rounded-md` ×73, `rounded-xl` ×45, `rounded-full` ×42,
  `rounded-lg` ×38, `rounded-2xl` ×12) mais um valor mágico `rounded-[1.35rem]`.
- **~22 opacidades** diferentes (`accent/5`, `/10`, `/12`, `/15`, `/20`; borda accent
  em `/20`, `/30`, `/40`, `/45`, `/50`, `/60`; `muted/50`, `/60`, `/70`, `/80`; `fg/85`, `/90`…).
- **2 sistemas de botão** paralelos que já divergiram (CSS `.btn-primary` × TS `btnCls`).
- **4 efeitos de hover simultâneos** no mesmo elemento (sobe + borda + sombra + cor do título).
- Efeitos decorativos que não carregam informação (holofote que segue o cursor,
  número que conta sozinho, gradiente de fundo, capas com gradiente pastel sorteado).

O objetivo deste plano é trocar "valores escolhidos no olho" por **uma escala pequena e repetida**,
e remover decoração que não comunica nada. O resultado esperado é uma interface mais
silenciosa, mais rápida de ler e mais fácil de manter.

### 0.2 As 6 regras que valem para todo o plano

1. **Uma escala, não um olho.** 3 raios + pílula, 2 durações, 2 opacidades, 3 superfícies,
   2 níveis de texto. Qualquer valor fora disso é erro, não gosto pessoal.
2. **Um efeito por interação.** Hover muda **uma** propriedade, sempre a mesma no app inteiro.
3. **Cor é informação.** Neutro por padrão. `accent` só para ação principal e estado ativo.
   Semânticas: positivo (emerald), atenção (amber), crítico (red).
4. **Espaço no lugar de linha.** Separe por respiro, não por borda.
5. **O card inteiro é o botão.** Nada de CTA falso dentro de item clicável.
6. **Vidro é moldura, nunca conteúdo.** Cabeçalho, barras, menus e folhas podem ser de vidro.
   Card, lista, texto e formulário são opacos. Nunca vidro dentro de vidro.

### 0.3 O que NÃO fazer (importante)

- **Não** mude o tema escuro para claro.
- **Não** mude a cor `--color-accent` nem nenhuma cor do `@theme` (isso é decisão de marca).
- **Não** adicione bibliotecas. Nenhuma. Nada de `framer-motion`, `clsx`, `cva`.
- **Não** adicione novos efeitos (brilho, partícula, parallax, gradiente, sombra colorida).
- **Não** mexa em `src/lib/`, em `src/app/api/`, em `src/app/admin/` (exceto onde este plano citar
  explicitamente) nem em nada que não seja aparência.
- **Não** altere texto visível ao usuário, exceto nos dois pontos onde o plano manda.
- **Não** remova comentários existentes do código.
- **Não** "melhore" valores de contraste calculados na Fase 7 — a conta está no documento.
- Se um "Procure por" não bater exatamente com o arquivo, **pare e relate**; não adivinhe.

### 0.4 Regra do repositório

O `AGENTS.md` avisa: esta versão do Next.js tem convenções próprias e a documentação está em
`node_modules/next/dist/docs/`. Só a Fase 10 (opcional) depende disso. As fases 1 a 9 são
CSS/JSX comuns e não precisam da documentação do Next.

### 0.5 Comandos de verificação

Rode ao fim de **cada fase**:

```bash
npm run typecheck
npm run lint
```

Ao fim de **todo** o plano:

```bash
npm run build
npm test
npx playwright test
```

Para olhar com os olhos (opcional, precisa do servidor de produção local):

```bash
npm run build && npm start      # serve em localhost:3000
node scripts/tour-glass.mjs     # regera docs/screenshots/g01..g06
```

---

## Fase 1 — A escala (só `src/app/globals.css`)

Esta fase não toca em nenhum componente. Ela redefine os tokens do Tailwind, então
**as ~200 classes `rounded-*` já existentes passam a apontar para a escala nova sozinhas**.

### 1.1 Raios: colapsar 5 em 3 + pílula

**Arquivo:** `src/app/globals.css`

**Procure por** (bloco `@theme`, começa na linha 3):

```css
  --color-btn-text: #10142a;
  --font-sans: var(--font-geist), ui-sans-serif, system-ui, -apple-system, sans-serif;
}
```

**Troque por:**

```css
  --color-btn-text: #10142a;
  --font-sans: var(--font-geist), ui-sans-serif, system-ui, -apple-system, sans-serif;

  /* Escala de raio: 3 degraus + pilula (rounded-full). As classes existentes
     (rounded-md/lg/xl/2xl) passam a apontar para estes valores. */
  --radius-md: 0.5rem;
  --radius-lg: 0.5rem;
  --radius-xl: 0.875rem;
  --radius-2xl: 1.25rem;
}
```

Resultado: `rounded-md` e `rounded-lg` = 8px, `rounded-xl` = 14px, `rounded-2xl` = 20px,
`rounded-full` = pílula. Quatro valores, zero exceções.

Agora as durações. Elas vão no `:root`, **não** no `@theme` (o Tailwind pode descartar
variável de tema que nenhum utilitário usa; no `:root` isso nunca acontece).

**Procure por** (linhas ~18-20):

```css
:root {
  color-scheme: dark;
}
```

**Troque por:**

```css
:root {
  color-scheme: dark;
  /* Duracao: so dois tempos no app inteiro. */
  --t-fast: 120ms;
  --t-base: 200ms;
}
```

### 1.2 Botões: um raio e um tempo só

**Procure por** (linha ~38, dentro de `.btn-primary`):

```css
  transition: opacity 0.15s, transform 0.1s;
```

**Troque por:**

```css
  transition: opacity var(--t-fast), transform var(--t-fast);
```

**Procure por** (linha ~58, dentro de `.btn-secondary`):

```css
  transition: background 0.15s, border-color 0.15s, transform 0.1s;
```

**Troque por:**

```css
  transition: background var(--t-fast), border-color var(--t-fast), transform var(--t-fast);
```

**Procure por** (linha ~219):

```css
.btn-primary, .btn-secondary { border-radius: 0.75rem; }
```

**Troque por:**

```css
.btn-primary, .btn-secondary { border-radius: var(--radius-xl); }
```

Observação: existem **outras duas** declarações `border-radius: 0.75rem;` dentro dos blocos
`.btn-primary` (linha ~32) e `.btn-secondary` (linha ~51). Troque as duas por
`border-radius: var(--radius-xl);` também.

### 1.3 Card e segmento na mesma escala

**Procure por** (linha ~220):

```css
.ponte-card { border-radius: 1rem; }
```

**Troque por:**

```css
.ponte-card { border-radius: var(--radius-2xl); }
```

**Procure por** (linhas ~237-240, bloco `.ponte-segment`):

```css
.ponte-segment { display: inline-flex; flex-wrap: wrap; gap: .25rem; border-radius: .75rem; padding: .3rem; background: var(--color-raised); }
.ponte-segment a { display: inline-flex; align-items: center; min-height: 40px; padding: .4rem 1rem; border-radius: .5rem; color: var(--color-muted); font-size: .875rem; font-weight: 550; }
.ponte-segment a[aria-current] { background: rgba(255,255,255,.08); color: var(--color-fg); font-weight: 650; }
```

**Troque por:**

```css
.ponte-segment { display: inline-flex; flex-wrap: wrap; gap: .25rem; border-radius: var(--radius-xl); padding: .3rem; background: var(--color-raised); }
.ponte-segment a { display: inline-flex; align-items: center; min-height: 40px; padding: .4rem 1rem; border-radius: var(--radius-md); color: var(--color-muted); font-size: .875rem; font-weight: 500; }
.ponte-segment a[aria-current] { background: var(--color-line); color: var(--color-fg); font-weight: 600; }
```

(Pesos 550 e 650 saem: a escala de peso passa a ser 400 / 500 / 600 / 700.)

### 1.4 Vidro na duração padrão

**Procure por** (linha ~117, dentro de `.ponte-glass`):

```css
  transition: box-shadow 0.2s, border-color 0.2s;
```

**Troque por:**

```css
  transition: box-shadow var(--t-base), border-color var(--t-base);
```

### 1.5 Verificação da Fase 1

```bash
npm run typecheck && npm run lint
```

Depois abra qualquer tela: os botões ficam levemente mais arredondados (14px) e os cards
mais arredondados (20px). Nenhum layout deve quebrar — só o raio muda.

---

## Fase 2 — Matar o zoológico de opacidades

Troca mecânica, em `src/**/*.tsx`. **Duas opacidades sobrevivem: `/10` para fundo tingido e
`/40` para borda tingida.** Texto nunca tem opacidade.

### 2.1 Tabela de substituição (aplicar em todos os arquivos `.tsx` de `src/`)

| Procure por | Troque por | Ocorrências esperadas |
|---|---|---|
| `text-muted/50` | `text-muted` | 2 |
| `text-muted/60` | `text-muted` | 7 |
| `text-muted/70` | `text-muted` | 6 |
| `text-muted/80` | `text-muted` | 7 |
| `text-fg/85` | `text-fg` | 4 |
| `text-fg/90` | `text-fg` | 5 |
| `text-amber-300/90` | `text-amber-300` | 2 |
| `bg-accent/5` | `bg-accent/10` | 5 |
| `bg-accent/12` | `bg-accent/10` | 1 |
| `bg-accent/15` | `bg-accent/10` | 14 |
| `bg-accent/20` | `bg-accent/10` | 1 |
| `border-accent/20` | `border-accent/40` | 1 |
| `border-accent/30` | `border-accent/40` | 4 |
| `border-accent/45` | `border-accent/40` | 3 |
| `border-accent/50` | `border-accent/40` | 4 |
| `border-accent/60` | `border-accent/40` | 2 |
| `border-fg/30` | `border-fg/40` | 1 |
| `ring-accent/50` | `ring-accent/40` | 1 |
| `bg-surface/50` | `bg-surface` | 1 |
| `bg-surface/95` | `bg-surface` | 2 |
| `bg-ink/35` | `bg-ink` | 1 |
| `border-red-400/30` | `border-red-400/40` | todas |
| `border-emerald-400/30` | `border-emerald-400/40` | todas |
| `border-amber-400/30` | `border-amber-400/40` | todas |
| `bg-amber-400/15` | `bg-amber-400/10` | todas |
| `bg-emerald-400/15` | `bg-emerald-400/10` | todas |

Se a contagem real divergir da esperada, tudo bem — substitua todas as ocorrências
encontradas. A tabela serve só de referência.

**Não** troque: `bg-ink/95` em `src/app/perfil/page.tsx` (sai na Fase 7) nem
`bg-black/20` dentro de `shadow-black/20` (essas classes somem na Fase 3).

### 2.2 Verificação da Fase 2

Busque no código por `(bg|text|border|ring)-<cor>/<número>`. O conjunto de números
encontrados deve ser **apenas `/10` e `/40`** (fora os casos citados acima que ainda
vão sair nas fases seguintes). Depois:

```bash
npm run typecheck && npm run lint
```

---

## Fase 3 — Remover os efeitos que não comunicam nada

### 3.1 Apagar o holofote que segue o cursor

**Arquivo:** `src/app/globals.css` — **procure por** (linhas ~89-101) e **apague o bloco inteiro**:

```css
/* Brilho radial que segue o cursor — so ativa com mouse (hover: hover). */
@media (hover: hover) {
  .ponte-glow { position: relative; }
  .ponte-glow::after {
    content: "";
    position: absolute;
    inset: 0;
    z-index: 2;
    pointer-events: none;
    border-radius: 1rem;
    background: radial-gradient(480px circle at var(--gx, 50%) var(--gy, 0%), rgba(178, 194, 255, 0.08), transparent 45%);
  }
}
```

**Apague o arquivo:** `src/components/glow-card.tsx`.

**Arquivo:** `src/app/dashboard/page.tsx`

- Apague a linha 14: `import { GlowCard } from "@/components/glow-card";`
- Troque **as duas** ocorrências de `<GlowCard>` por `<Card>` (linhas ~111 e ~143).
- Troque **as duas** ocorrências de `</GlowCard>` por `</Card>` (linhas ~129 e ~164).
- Confira que `Card` está importado de `@/components/ui` no bloco de import grande
  (linhas 18+). Se não estiver, adicione `Card` à lista.

### 3.2 Apagar o número que conta sozinho

**Apague o arquivo:** `src/components/animated-number.tsx`.

**Arquivo:** `src/app/dashboard/page.tsx`

- Apague a linha 13: `import { AnimatedNumber } from "@/components/animated-number";`

**Procure por** (linha ~116):

```tsx
            <AnimatedNumber value={i.value} className="block text-2xl font-bold tabular-nums" />
```

**Troque por:**

```tsx
            <span className="block text-2xl font-bold tabular-nums">{i.value.toLocaleString("pt-BR")}</span>
```

**Procure por** (linha ~123):

```tsx
            <p className="text-2xl font-bold tabular-nums"><AnimatedNumber value={Math.round(avg * 10) / 10} /></p>
```

**Troque por:**

```tsx
            <p className="text-2xl font-bold tabular-nums">{(Math.round(avg * 10) / 10).toLocaleString("pt-BR")}</p>
```

### 3.3 Um efeito de hover por elemento (4 → 1)

A regra nova: **hover em card muda só a borda**.

**Arquivo:** `src/components/event-card.tsx` — **procure por** (linha 25):

```tsx
      <article className="ponte-card flex h-full items-start gap-4 border border-line bg-surface p-4 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-accent/45 group-hover:shadow-lg group-hover:shadow-black/20 sm:gap-5 sm:p-5">
```

**Troque por:**

```tsx
      <article className="ponte-card flex h-full items-start gap-4 border border-line bg-surface p-4 transition-colors group-hover:border-accent/40 sm:gap-5 sm:p-5">
```

**Arquivo:** `src/app/mentores/page.tsx` — **procure por** (linha 168):

```tsx
    <Card className="transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/45 hover:shadow-lg hover:shadow-black/20">
```

**Troque por:**

```tsx
    <Card className="transition-colors hover:border-accent/40">
```

**Arquivo:** `src/app/talentos/page.tsx` — **procure por** (linha 137):

```tsx
                  <Card className="transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/45 hover:shadow-lg hover:shadow-black/20">
```

**Troque por:**

```tsx
                  <Card className="transition-colors hover:border-accent/40">
```

**Arquivo:** `src/app/admin/page.tsx` — **procure por** (linha 41):

```tsx
          return c.href ? <Link key={c.label} href={c.href} className="block transition-transform hover:-translate-y-0.5">{body}</Link> : <div key={c.label}>{body}</div>;
```

**Troque por:**

```tsx
          return c.href ? <Link key={c.label} href={c.href} className="block">{body}</Link> : <div key={c.label}>{body}</div>;
```

**Arquivo:** `src/app/eventos/[id]/page.tsx` — **procure por** (linha 112):

```tsx
                  <Link key={a.id} href={`/pessoas/${a.id}`} title={a.name} className="rounded-full ring-2 ring-ink transition-transform hover:z-10 hover:-translate-y-0.5">
```

**Troque por:**

```tsx
                  <Link key={a.id} href={`/pessoas/${a.id}`} title={a.name} className="rounded-full ring-2 ring-ink">
```

### 3.4 Tirar o botão falso de dentro do card de evento

O card inteiro já é um `<Link>`. O "chip" dentro dele parece um botão e não é.

**Arquivo:** `src/components/event-card.tsx` — **procure por** (linhas 28-33):

```tsx
          <h2 className="mt-2 text-lg font-bold leading-tight tracking-tight transition-colors group-hover:text-accent sm:text-xl">{event.title}</h2>
          {(event.organizer || event.owner_name) && <p className="mt-1 text-sm text-muted">{event.organizer || event.owner_name}</p>}
          <p className="mt-1 text-xs text-muted">{[event.category, (event.price_cents ?? 0) > 0 ? formatPrice(event.price_cents!) : "Gratuito"].filter(Boolean).join(" · ")}</p>
          <span className={`mt-3 inline-flex rounded-lg px-3 py-1.5 text-xs font-semibold ${live ? "bg-emerald-400/15 text-emerald-300" : "bg-accent/12 text-accent"}`}>
            {live ? "Acontecendo agora" : ended ? "Ver encontro" : full ? "Ver lista de espera" : "Ver evento"}
          </span>
```

**Troque por:**

```tsx
          <h2 className="mt-2 text-lg font-bold leading-tight tracking-tight sm:text-xl">{event.title}</h2>
          {(event.organizer || event.owner_name) && <p className="mt-1 text-sm text-muted">{event.organizer || event.owner_name}</p>}
          <p className="mt-1 text-xs text-muted">{[event.category, (event.price_cents ?? 0) > 0 ? formatPrice(event.price_cents!) : "Gratuito"].filter(Boolean).join(" · ")}</p>
          {(live || full) && (
            <p className={`mt-3 text-xs font-semibold ${live ? "text-emerald-300" : "text-amber-300"}`}>
              {live ? "Acontecendo agora" : "Lista de espera"}
            </p>
          )}
```

Por quê: "Ver evento" e "Ver encontro" não são informação — o card inteiro já leva lá.
"Acontecendo agora" e "Lista de espera" são estado real, e viram texto em vez de chip.

**Testes E2E:** na data em que este plano foi escrito, nenhum arquivo de `e2e/` usava
`Ver evento`, `Ver encontro` nem `Ver lista de espera` — a troca é segura. Confirme mesmo
assim com uma busca nesses três textos dentro de `e2e/`. Se algum teste depender deles,
**relate no fim** em vez de alterar o teste por conta própria.

### 3.5 Verificação da Fase 3

```bash
npm run typecheck && npm run lint
```

Não pode sobrar nenhuma referência a `GlowCard`, `AnimatedNumber` ou `ponte-glow` no projeto.

---

## Fase 4 — Um sistema de botão só

Hoje existem dois conjuntos quase iguais: `.btn-primary`/`.btn-secondary` (CSS) e
`btnCls`/`btnSecondaryCls` (TS, usados em 47 arquivos). **Não reescreva os 47 arquivos.**
Transforme as constantes em apelidos das classes CSS — uma linha cada.

**Arquivo:** `src/components/ui.tsx` — **procure por** (linhas 151-155):

```tsx
export const btnCls =
  "touch-target inline-flex items-center justify-center rounded-xl bg-fg px-4 py-2 text-sm font-semibold text-btn-text hover:opacity-90 transition-opacity cursor-pointer";

export const btnSecondaryCls =
  "touch-target inline-flex items-center justify-center rounded-xl border border-line bg-transparent px-4 py-2 text-sm font-medium text-fg hover:border-fg/40 hover:bg-raised transition-colors cursor-pointer";
```

**Troque por:**

```tsx
/* Apelidos das classes do globals.css: um botao so, definido em um lugar so. */
export const btnCls = "btn-primary";

export const btnSecondaryCls = "btn-secondary";
```

Efeito colateral esperado e desejado: os botões passam a ter altura mínima de 44px
também no desktop (hoje só no celular) e ganham o `active: scale(.98)` do CSS.
Isso é consistência, não regressão.

**Verificação:** abra `/login`, `/contatos` e `/perfil`. Os botões devem continuar com a
mesma cor e virar um pouco mais altos no desktop. Depois:

```bash
npm run typecheck && npm run lint
```

---

## Fase 5 — Cor como informação (badges, match, capas)

### 5.1 Badges: de 8 matizes para 4 papéis

**Arquivo:** `src/components/ui.tsx` — **procure por** (linhas 3-22, o objeto inteiro):

```tsx
const BADGE_COLORS: Record<string, string> = {
  mentor: "border-[rgba(59,130,246,0.32)] bg-[rgba(59,130,246,0.14)] text-[#93c5fd]",
  mentee: "border-[rgba(34,197,94,0.32)] bg-[rgba(34,197,94,0.14)] text-[#86efac]",
  company: "border-[rgba(245,158,11,0.32)] bg-[rgba(245,158,11,0.14)] text-[#fcd34d]",
  open_source: "border-[rgba(14,165,233,0.32)] bg-[rgba(14,165,233,0.14)] text-[#7dd3fc]",
  evento: "border-[rgba(244,63,94,0.32)] bg-[rgba(244,63,94,0.14)] text-[#fda4af]",
  vaga: "border-[rgba(245,158,11,0.32)] bg-[rgba(245,158,11,0.14)] text-[#fcd34d]",
  projeto: "border-line bg-raised text-muted",
  pending: "border-[rgba(245,158,11,0.32)] bg-[rgba(245,158,11,0.14)] text-[#fcd34d]",
  active: "border-[rgba(34,197,94,0.32)] bg-[rgba(34,197,94,0.14)] text-[#86efac]",
  online: "border-[rgba(14,165,233,0.32)] bg-[rgba(14,165,233,0.14)] text-[#7dd3fc]",
  in_person: "border-[rgba(244,114,182,0.32)] bg-[rgba(244,114,182,0.14)] text-[#f9a8d4]",
  hybrid: "border-[rgba(139,92,246,0.32)] bg-[rgba(139,92,246,0.14)] text-[#c4b5fd]",
  requested: "border-[rgba(245,158,11,0.32)] bg-[rgba(245,158,11,0.14)] text-[#fcd34d]",
  approved: "border-[rgba(34,197,94,0.32)] bg-[rgba(34,197,94,0.14)] text-[#86efac]",
  waitlist: "border-[rgba(139,92,246,0.32)] bg-[rgba(139,92,246,0.14)] text-[#c4b5fd]",
  declined: "border-[rgba(244,63,94,0.32)] bg-[rgba(244,63,94,0.14)] text-[#fda4af]",
  cancelled: "border-[rgba(244,63,94,0.32)] bg-[rgba(244,63,94,0.14)] text-[#fda4af]",
  revoked: "border-[rgba(244,63,94,0.32)] bg-[rgba(244,63,94,0.14)] text-[#fda4af]",
};
```

**Troque por:**

```tsx
/* Quatro papeis, nao oito matizes: neutro e o padrao; cor so quando o estado exige acao.
   Papel (mentor/mentee/empresa) e tipo (evento/vaga/projeto) sao neutros — a palavra ja informa. */
const NEUTRAL = "border-line bg-raised text-muted";
const POSITIVE = "border-emerald-400/40 bg-emerald-400/10 text-emerald-300";
const WARNING = "border-amber-400/40 bg-amber-400/10 text-amber-300";
const CRITICAL = "border-red-400/40 bg-red-400/10 text-red-300";

const BADGE_COLORS: Record<string, string> = {
  mentor: NEUTRAL,
  mentee: NEUTRAL,
  company: NEUTRAL,
  open_source: NEUTRAL,
  evento: NEUTRAL,
  vaga: NEUTRAL,
  projeto: NEUTRAL,
  online: NEUTRAL,
  in_person: NEUTRAL,
  hybrid: NEUTRAL,
  pending: WARNING,
  requested: WARNING,
  waitlist: WARNING,
  active: POSITIVE,
  approved: POSITIVE,
  declined: CRITICAL,
  cancelled: CRITICAL,
  revoked: CRITICAL,
};
```

Nada mais muda: as chaves são as mesmas, então nenhuma chamada de `<Badge>` precisa ser tocada.

### 5.2 Match: tirar o semáforo, manter o número

**Arquivo:** `src/components/ui.tsx` — **procure por** (linhas 219-232):

```tsx
export function MatchMeter({ percent }: { percent: number }) {
  const tone = percent >= 75 ? "bg-emerald-400" : percent >= 50 ? "bg-accent" : "bg-amber-400";
  return (
    <div className="min-w-[120px]">
      <p className="text-right text-2xl font-bold tabular-nums text-fg">
        {percent}%<span className="sr-only"> de compatibilidade</span>
      </p>
      <div className="mt-1 h-1.5 rounded-full bg-raised" aria-hidden="true">
        <div className={`h-1.5 rounded-full ${tone}`} style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-1 text-right text-[11px] uppercase tracking-wider text-muted">compatibilidade</p>
    </div>
  );
}
```

**Troque por:**

```tsx
/** Compatibilidade em uma linha: o numero basta, sem barra nem semaforo de cor. */
export function MatchMeter({ percent }: { percent: number }) {
  return (
    <p className="shrink-0 text-sm font-medium tabular-nums text-muted">
      {percent}% compatível
    </p>
  );
}
```

As duas chamadas (`src/app/mentores/page.tsx:180` e `src/app/talentos/page.tsx:146`)
continuam iguais — a assinatura não mudou.

### 5.3 Capas: cor chapada em vez de gradiente pastel sorteado

Seis pares de gradiente pastel a 135°, sorteados pelo id, são "miniatura falsa".
Além do visual, eles são a **pior situação de contraste do vidro**: quando uma capa clara
passa por baixo da barra inferior, o texto da barra some. Trocar por tons escuros da
própria paleta resolve as duas coisas.

**Arquivo:** `src/components/color-block.tsx` — **substitua o arquivo inteiro** por:

```tsx
/* Capa decorativa (aria-hidden): quatro tons escuros da propria paleta, escolhidos pelo id.
   Sem gradiente e sem cor sorteada — a capa identifica, nao decora. */
const COVER_COLORS = ["#1b2440", "#1d2b3a", "#241f3d", "#202a33"];

export function ColorBlock({ id, className = "", label }: { id: number; className?: string; label?: string }) {
  const color = COVER_COLORS[Math.abs(Number(id) || 0) % COVER_COLORS.length];
  const initials = label?.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]).join("").toUpperCase();
  return <div aria-hidden="true" className={`relative flex items-center justify-center overflow-hidden rounded-2xl border border-line ${className}`} style={{ background: color }}>
    {initials && <span className="relative text-2xl font-semibold tracking-tight text-muted sm:text-3xl">{initials}</span>}
  </div>;
}
```

Repare: `font-black` virou `font-semibold`, `text-ink` virou `text-muted`, e entrou uma
borda discreta para a capa não "flutuar" sobre o card.

### 5.4 Verificação da Fase 5

```bash
npm run typecheck && npm run lint
```

Abra `/eventos` e `/mentores`: as etiquetas coloridas devem ter sumido quase todas
(sobram só estado positivo/atenção/crítico) e as capas devem estar escuras e discretas.

---

## Fase 6 — Tipografia e fundo

### 6.1 Título: menos tamanho, menos aperto

**Arquivo:** `src/app/globals.css` — **procure por** (linha ~221):

```css
.ponte-page-title { font-size: clamp(2rem, 4.5vw, 3.25rem); line-height: 1.08; letter-spacing: -.045em; }
```

**Troque por:**

```css
.ponte-page-title { font-size: clamp(1.75rem, 3.5vw, 2.5rem); line-height: 1.12; letter-spacing: -.02em; }
```

**Arquivo:** `src/app/page.tsx` — **procure por** (linha 17):

```tsx
        <h1 className="max-w-2xl text-4xl font-bold leading-[1.05] tracking-[-0.045em] sm:text-6xl lg:text-[4.5rem]">Experiência se constrói <span className="text-accent">em comunidade.</span></h1>
```

**Troque por:**

```tsx
        <h1 className="max-w-2xl text-4xl font-bold leading-[1.1] tracking-[-0.02em] sm:text-5xl">Experiência se constrói em comunidade.</h1>
```

Por quê: `-0.045em` em 4,5rem é estética de landing page de 2023; e metade do título
pintada de `accent` gasta a cor que deveria significar "ação".

### 6.2 Fundo chapado

**Arquivo:** `src/app/globals.css` — **procure por** (linhas ~212-217):

```css
/* A Ponte — identidade visual e escala de interface compartilhada */
body {
  background-image: radial-gradient(ellipse 1050px 520px at 25% 0%, #141a35 0%, transparent 80%);
  background-repeat: no-repeat;
  background-attachment: fixed;
}
```

**Troque por:**

```css
/* A Ponte — identidade visual e escala de interface compartilhada */
```

(Apaga o bloco `body` inteiro. O fundo passa a ser o `bg-ink` chapado já aplicado no `<body>`
em `src/app/layout.tsx:113`.)

### 6.3 Caixa alta: um padrão só, e fora dos menus

Hoje convivem `tracking-wide`, `tracking-wider`, `tracking-widest` e `tracking-[0.18em]`.
**Padrão único: `uppercase tracking-wider`, peso `font-medium`.**

Substitua em `src/**/*.tsx`:

| Procure por | Troque por |
|---|---|
| `uppercase tracking-wide ` | `uppercase tracking-wider ` |
| `uppercase tracking-widest ` | `uppercase tracking-wider ` |
| `font-semibold uppercase tracking-wider` | `font-medium uppercase tracking-wider` |

Exceção a **não** mexer: `src/app/certificados/[code]/page.tsx` (`tracking-[0.18em]`) — ali o
espaçamento largo é proposital, é um certificado.

E nos dois rótulos de grupo do menu, tire a caixa alta (menu não é rótulo de dado):

**Arquivo:** `src/app/layout.tsx` — **procure por** (linha ~219):

```tsx
                        <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted/70">{user.name}</p>
```

**Troque por:**

```tsx
                        <p className="px-3 pb-1 pt-2 text-xs font-medium text-muted">{user.name}</p>
```

**Procure por** (linha ~226):

```tsx
                        <p className="px-3 pb-1 pt-1 text-xs font-semibold uppercase tracking-wide text-muted/70">Explorar</p>
```

**Troque por:**

```tsx
                        <p className="px-3 pb-1 pt-1 text-xs font-medium text-muted">Explorar</p>
```

(Se a Fase 2 já tiver trocado `text-muted/70` por `text-muted`, ajuste o "procure por"
na hora — o resto da linha é igual.)

### 6.4 Verificação da Fase 6

```bash
npm run typecheck && npm run lint
```

---

## Fase 7 — Vidro: contraste, consistência e custo

O vidro em si está bem aplicado (só no "cromo": cabeçalho, barras, menus, folhas, toast).
Esta fase corrige três problemas reais, sem aumentar a dose.

### 7.1 Tokens do vidro

**Arquivo:** `src/app/globals.css` — **procure por** (linhas ~106-134, do comentário até o
fim do bloco `@supports`):

```css
/* Liquid Glass — material das camadas flutuantes (nav, toasts, menus, paineis).
   Translucido + blur saturado + highlight specular na borda + sombra profunda.
   Sem blur, o fallback e uma superficie quase opaca (--glass-edge customiza a borda). */
.ponte-glass {
  --glass-edge: rgba(255, 255, 255, 0.10);
  border: 1px solid var(--glass-edge);
  background: color-mix(in srgb, var(--color-surface) 84%, transparent);
```

**Troque as duas primeiras declarações do bloco por** (mantenha o resto do bloco como está):

```css
/* Liquid Glass — material das camadas flutuantes (nav, toasts, menus, paineis).
   Translucido + blur saturado + highlight specular na borda + sombra profunda.
   Sem blur, o fallback e uma superficie quase opaca (--glass-edge customiza a borda).

   Dois niveis: painel (menu, toast, folha) e barra (nav inferior, barra de acao).
   A barra e a MENOS transparente de todas porque carrega o texto menor do app. */
.ponte-glass {
  --glass-edge: rgba(255, 255, 255, 0.10);
  --glass-blur: 18px;
  --glass-sat: 160%;
  border: 1px solid var(--glass-edge);
  background: color-mix(in srgb, var(--color-surface) 88%, transparent);
```

E, no bloco `@supports` logo abaixo (linhas ~128-134), **procure por**:

```css
  .ponte-glass {
    background: color-mix(in srgb, var(--color-surface) 55%, transparent);
    -webkit-backdrop-filter: blur(18px) saturate(160%);
    backdrop-filter: blur(18px) saturate(160%);
  }
```

**Troque por:**

```css
  .ponte-glass {
    background: color-mix(in srgb, var(--color-surface) 65%, transparent);
    -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-sat));
    backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-sat));
  }
```

### 7.2 Barras mais opacas + texto de alto contraste

**A conta (não "melhore" estes valores):** a barra inferior tem rótulos de 11px. Se um
botão claro (`bg-fg`, luminância ≈ 0,90) passar por baixo de um vidro com 92% de tinta
escura, o fundo composto fica com luminância ≈ 0,084. Nesse fundo:

- `text-muted` (#94a3b8) → **2,5:1 — reprova**
- `text-fg` (#f1f5f9) → **7:1 — aprova**
- `text-accent` (#b2c2ff) → **4,5:1 — aprova no limite**

Por isso a barra usa tinta 92% **e** texto `fg`/`accent`. Texto `muted` sobre vidro é proibido.

**Arquivo:** `src/app/globals.css` — **procure por** (dentro de `.ponte-glass-bar`, linha ~152):

```css
    background: color-mix(in srgb, var(--color-ink) 62%, transparent);
```

**Troque por:**

```css
    background: color-mix(in srgb, var(--color-ink) 92%, transparent);
```

A barra inferior usa `.ponte-glass` (não `.ponte-glass-bar`), então precisa da própria
regra. **Arquivo:** `src/app/globals.css` — adicione logo **depois** do bloco `@supports`
do `.ponte-glass` (aquele que você editou em 7.1):

```css
/* Barra inferior: o vidro menos transparente do sistema — ela carrega texto de 11px. */
nav[aria-label="Atalhos"].ponte-glass {
  background: color-mix(in srgb, var(--color-ink) 92%, transparent);
}
```

Não precisa repetir o `@supports`: sem blur, a tinta de 92% continua sendo a resposta certa.

**Arquivo:** `src/components/bottom-nav.tsx` — **procure por** (linha 35):

```tsx
            className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${active ? "text-accent" : "text-muted"}`}>
```

**Troque por:**

```tsx
            className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${active ? "text-accent" : "text-fg"}`}>
```

A linha 29 (o `<nav>`) **não muda**.

**Arquivo:** `src/app/layout.tsx` — nos **dois menus de vidro**, troque o texto dos links de
`text-muted` para `text-fg`. São 4 lugares (linhas ~175, ~221, ~236, ~242): em cada um,
dentro de um `className` que contém `hover:bg-raised hover:text-fg`, troque `text-muted`
por `text-fg`. O `hover:text-fg` vira redundante — pode ficar.

### 7.3 O painel do chat não deve ser de vidro

O painel de ajuda é **conteúdo** (texto corrido, rolagem, formulário), não moldura.
No celular ele ocupa a tela inteira — não há nada atrás para mostrar.

**Arquivo:** `src/components/help-widget.tsx` — **procure por** (linha 23):

```tsx
        className="ponte-glass fixed inset-0 z-50 sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[560px] sm:max-h-[calc(100dvh-2.5rem)] sm:w-[380px] sm:rounded-2xl">
```

**Troque por:**

```tsx
        className="fixed inset-0 z-50 border border-line bg-surface shadow-2xl shadow-black/40 sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[560px] sm:max-h-[calc(100dvh-2.5rem)] sm:w-[380px] sm:rounded-2xl">
```

O **botão** flutuante (linha 18) continua de vidro — ele é moldura. Não mexa nele.

### 7.4 Menu lateral: tirar o blur que não aparece

O menu lateral é uma **coluna de grid** (`.ponte-auth-shell`): nada rola por baixo dele.
O `backdrop-filter` ali só custa pintura a cada frame de rolagem, sem efeito visível.

**Arquivo:** `src/app/globals.css` — **procure por** (linhas ~141-146):

```css
@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .ponte-glass-rail {
    -webkit-backdrop-filter: blur(18px) saturate(140%);
    backdrop-filter: blur(18px) saturate(140%);
  }
}
```

**Apague esse bloco inteiro.** A tinta e a borda do `.ponte-glass-rail` continuam.

### 7.5 Barra "Salvar" do perfil com o mesmo material da barra do evento

Duas barras com a mesma função usavam materiais diferentes.

**Arquivo:** `src/app/perfil/page.tsx` — **procure por** (linha 198):

```tsx
          <div className="sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 -mx-5 mt-6 border-t border-line bg-ink/95 px-5 py-3 group-has-[[value=conta]:checked]:hidden md:bottom-0">
```

**Troque por:**

```tsx
          <div className="ponte-glass-bar sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 -mx-5 mt-6 px-5 py-3 group-has-[[value=conta]:checked]:hidden md:bottom-0 md:border-t md:border-line md:bg-ink">
```

### 7.6 Respeitar quem pediu menos transparência

**Arquivo:** `src/app/globals.css` — adicione, logo **antes** do bloco
`@media (prefers-reduced-motion: reduce)` (linha ~170):

```css
/* Quem liga "reduzir transparencia" no sistema recebe superficies opacas.
   Hoje so Chrome/Edge expoem essa preferencia; por isso as tintas acima ja sao
   altas o bastante por conta propria — isto e um reforco, nao a protecao principal. */
@media (prefers-reduced-transparency: reduce) {
  .ponte-glass, .ponte-glass-rail, .ponte-glass-bar, .ponte-header::before {
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    background: var(--color-surface);
  }
}

/* Alto contraste do Windows: sem vidro, sem sombra. */
@media (forced-colors: active) {
  .ponte-glass, .ponte-glass-rail, .ponte-glass-bar, .ponte-header::before {
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    background: Canvas;
    box-shadow: none;
  }
}
```

### 7.7 Verificação da Fase 7

```bash
npm run typecheck && npm run lint
npx playwright test e2e/melhorias-ux.spec.ts
```

No celular (390×844), abra um evento com capa, role a página e confirme que os rótulos da
barra inferior continuam legíveis o tempo todo.

---

## Fase 8 — Painel de inscrição fixo no desktop

Hoje o painel de inscrição gruda no rodapé **só no celular**; no desktop ele rola e some.

**Arquivo:** `src/app/eventos/[id]/page.tsx` — **procure por** (linhas 251-252):

```tsx
      {/* Inscricao — sticky no mobile, inline no desktop */}
      <div className="mt-8">
```

**Troque por:**

```tsx
      {/* Inscricao — barra fixa no mobile, painel grudado no topo no desktop */}
      <div className="mt-8 md:sticky md:top-24">
```

**Verificação:** em 1280×800, abra um evento publicado, role até o fim da descrição e
confirme que o bloco de inscrição continua visível. Se o bloco "pular" ou cortar, desfaça
só este item e relate.

---

## Fase 9 — Teste que impede a volta do zoológico

Crie o arquivo `tests/estilo.test.mjs` com este conteúdo:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const SRC = path.resolve(import.meta.dirname, "../src");

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return files(full);
    return full.endsWith(".tsx") ? [full] : [];
  });
}

const sources = files(SRC).map((file) => ({ file, code: readFileSync(file, "utf8") }));

test("so existem as opacidades /10 e /40 nas classes de cor", () => {
  const bad = [];
  for (const { file, code } of sources) {
    for (const m of code.matchAll(/\b(?:bg|text|border|ring)-[a-z0-9-]+\/(\d+)\b/g)) {
      if (m[1] !== "10" && m[1] !== "40") bad.push(`${path.relative(SRC, file)}: ${m[0]}`);
    }
  }
  assert.deepEqual(bad, [], `Use /10 para fundo e /40 para borda:\n${bad.join("\n")}`);
});

test("nenhum texto apagado (text-muted) sobre vidro", () => {
  const bad = [];
  for (const { file, code } of sources) {
    for (const m of code.matchAll(/className=[{`"][^`"]*ponte-glass[^`"]*[`"]/g)) {
      if (m[0].includes("text-muted")) bad.push(`${path.relative(SRC, file)}: ${m[0].slice(0, 90)}`);
    }
  }
  assert.deepEqual(bad, [], `Sobre vidro use text-fg ou text-accent:\n${bad.join("\n")}`);
});

test("hover muda uma propriedade so (sem elevar nem sombrear card)", () => {
  const bad = [];
  for (const { file, code } of sources) {
    if (/(?:group-)?hover:-translate-y/.test(code)) bad.push(`${path.relative(SRC, file)}: hover:-translate-y`);
    if (/(?:group-)?hover:shadow-/.test(code)) bad.push(`${path.relative(SRC, file)}: hover:shadow-`);
  }
  assert.deepEqual(bad, [], `Hover deve mudar so a borda:\n${bad.join("\n")}`);
});

test("sem valores magicos de raio", () => {
  const bad = sources
    .filter(({ code }) => /rounded-\[/.test(code))
    .map(({ file }) => path.relative(SRC, file));
  assert.deepEqual(bad, [], `Use rounded-md/xl/2xl/full:\n${bad.join("\n")}`);
});
```

**Verificação:**

```bash
npm test
```

Os quatro testes devem passar. Se algum falhar, ele aponta exatamente o arquivo e a classe
que ficaram para trás nas fases anteriores — corrija o código, **não** o teste.

---

## Fase 10 — OPCIONAL: capa que acompanha a navegação

Faça **só** se as fases 1 a 9 estiverem passando e commitadas. Se der qualquer trabalho,
**pule e relate** — é melhoria, não correção.

`ViewTransition` do React já está ligado em `src/app/eventos/(lista)/page.tsx:89` e
`src/app/dashboard/page.tsx:245`, mas nenhum elemento tem nome de transição, então hoje a
animação é um fade genérico. Dar nome à capa faz ela "voar" da lista para o detalhe.

1. **Leia antes:** `node_modules/next/dist/docs/` — procure por `view transition`.
   Esta versão do Next tem convenções próprias; não presuma a API.
2. Em `src/components/color-block.tsx`, aceite uma prop opcional
   `transitionName?: string` e aplique `style={{ viewTransitionName: transitionName }}`
   junto com o `background` já existente.
3. Em `src/components/event-card.tsx`, passe `transitionName={`capa-${event.id}`}`.
4. Na capa do detalhe (`src/app/eventos/[id]/page.tsx`), passe o **mesmo** nome.
5. Confirme que `@media (prefers-reduced-motion: reduce)` continua desligando a animação.

**Verificação:** navegar de `/eventos` para um evento deve mover a capa, não piscar.
Se o nome se repetir na mesma tela (duas capas com o mesmo id), o navegador aborta a
transição — garanta que o nome é único por página.

---

## Verificação final (obrigatória)

```bash
npm run typecheck
npm run lint
npm run build
npm test
npx playwright test
```

Tudo deve passar. O `npm run lint` pode trazer **um** aviso preexistente de import não usado
em `e2e/melhorias-ux.spec.ts` — esse já existia antes, pode ignorar.

### Checklist do que deve ter mudado

- [ ] `globals.css` tem `--radius-md/lg/xl/2xl` e `--t-fast/--t-base` no `@theme`
- [ ] Nenhuma classe de cor com opacidade fora de `/10` e `/40`
- [ ] `src/components/glow-card.tsx` e `src/components/animated-number.tsx` **apagados**
- [ ] Nenhuma ocorrência de `ponte-glow`, `GlowCard`, `AnimatedNumber`, `hover:-translate-y`, `hover:shadow-`
- [ ] `btnCls === "btn-primary"` e `btnSecondaryCls === "btn-secondary"`
- [ ] `BADGE_COLORS` com 4 papéis (neutro/positivo/atenção/crítico)
- [ ] `MatchMeter` é uma linha de texto, sem barra
- [ ] `ColorBlock` usa cor chapada escura, sem gradiente
- [ ] `body` sem `background-image`
- [ ] Barra inferior com tinta 92% e texto `text-fg`
- [ ] Painel do chat opaco; botão do chat ainda de vidro
- [ ] `.ponte-glass-rail` sem `backdrop-filter`
- [ ] Barra "Salvar" do perfil usando `.ponte-glass-bar`
- [ ] `prefers-reduced-transparency` e `forced-colors` tratados
- [ ] Inscrição do evento com `md:sticky md:top-24`
- [ ] `tests/estilo.test.mjs` criado e passando

### Como commitar

Dois commits, nesta ordem:

```bash
git add -A && git commit -m "$(cat <<'EOF'
Escala de design: raios, duracoes e opacidades em tokens

Troca valores escolhidos caso a caso por uma escala pequena e repetida:
3 raios + pilula, 2 duracoes, 2 opacidades, um sistema de botao so.

Generated with [Devin](https://devin.ai)

Co-Authored-By: Devin <158243242+devin-ai-integration[bot]@users.noreply.github.com>
EOF
)"
```

```bash
git add -A && git commit -m "$(cat <<'EOF'
Remove decoracao sem informacao e corrige contraste do vidro

Sai o holofote do cursor, o numero animado, o CTA falso do card, o
gradiente de fundo e o semaforo de compatibilidade. Barras de vidro
ficam mais opacas e com texto de alto contraste.

Generated with [Devin](https://devin.ai)

Co-Authored-By: Devin <158243242+devin-ai-integration[bot]@users.noreply.github.com>
EOF
)"
```

**Não** dê `git push` — deixe para quem pediu o trabalho.

### O que relatar no fim

1. Fases concluídas e fases puladas (com o motivo).
2. Qualquer "Procure por" que não bateu com o arquivo.
3. Testes E2E que quebraram por causa de texto removido (Fase 3.4).
4. Qualquer item onde você discordou da instrução — descreva, não execute diferente.
