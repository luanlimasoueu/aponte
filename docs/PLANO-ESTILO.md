# Plano de Estilo — Ponte (referencia Luma)

Referencia visual: [lu.ma](https://lu.ma) em dark mode.
Arquivos de tokens: `docs/telas-dos-videos/`, `conversa-aponte-luma.zip` (tokens.json + badges-finos.css).

---

## 1. Principios (extraidos da conversa com o designer)

1. **Baixa saturacao nas superficies** — cor reservada a significado (estados, alertas, papeis).
2. **Bordas finas** — 1px com opacidade baixa (`rgba`), nunca solidas.
3. **Superficies translucidas** — fundo + borda em `rgba` em vez de cores solidas para badges e cards.
4. **Consistencia** — mesmo raio de canto, mesma altura, mesma tipografia em todos os componentes similares.
5. **1 acao primaria por tela** — botao primario so aparece uma vez; o resto e secundario ou link.

---

## 2. Tokens de superficie

| Token | Ponte hoje | Luma/tokens.json | Acao |
|-------|-----------|-------------------|------|
| `--color-ink` (app bg) | `#0b111b` | `#0B1020` | Mudar para `#0b1020` (mais azulado, menos esverdeado) |
| `--color-surface` (card bg) | `#171e2a` | `#131B2E` | Mudar para `#131b2e` (mais escuro, maior contraste com ink) |
| `--color-raised` (hover/chip bg) | `#222c3c` | — | Mudar para `#1c2640` (acompanha o escurecimento do surface) |
| `--color-fg` (texto primario) | `#f5f5f3` (amarelado) | `#F1F5F9` (slate-50) | Mudar para `#f1f5f9` (neutro frio) |
| `--color-muted` (texto secundario) | `#a8b2c3` | `#94A3B8` (slate-400) | Mudar para `#94a3b8` (mais sutil) |
| `--color-line` (bordas) | `rgba(255,255,255,0.12)` | `rgba(255,255,255,0.08)` | Mudar para `0.08` (mais fina, mais "ar") |

**Arquivo**: `src/app/globals.css` linhas 4-9.

**Gradiente de fundo** (linha 131): atualizar de `#222340` para algo proximo de `#141a35` (acompanha o tom mais frio do novo ink).

---

## 3. Badges — forma e cores

### 3.1 Forma

| Propriedade | Ponte hoje | Luma | Acao |
|-------------|-----------|------|------|
| border-radius | `rounded-full` (pilula) | `6px` (`rounded-md`) | Mudar para `rounded-md` |
| padding | `px-2.5 py-0.5` | `2px 8px` | Mudar para `px-2 py-0.5` |
| font-size | `text-xs` (12px) | 12px | Manter |
| font-weight | `font-medium` (500) | 500 | Manter |

**Arquivo**: `src/components/ui.tsx` linha 38 — trocar `rounded-full` por `rounded-md` e `px-2.5` por `px-2`.

### 3.2 Paleta de estados (tokens.json)

Cada estado usa o padrao `rgba` com 3 valores: **borda** (opacidade ~0.32), **fundo** (opacidade ~0.14), **texto** (cor clara).

| Kind | Ponte hoje | Luma/tokens | Acao |
|------|-----------|-------------|------|
| `mentor` | accent/30, accent/10, accent | Azul: `rgba(59,130,246)` / `#93c5fd` | Trocar para azul Luma |
| `mentee` | emerald-400 | Verde: `rgba(34,197,94)` / `#86efac` | Ja proximo, padronizar rgba |
| `company` | amber-400 | Ambar: `rgba(245,158,11)` / `#fcd34d` | Ja proximo, padronizar rgba |
| `pending` | **cinza** (`border-line bg-raised text-muted`) | **Ambar** translucido | **Corrigir** — pending deve ser ambar, nao cinza |
| `requested` | amber-400 | Ambar | Padronizar rgba |
| `approved` / `active` | emerald-400 | Verde: `rgba(34,197,94)` / `#86efac` | Padronizar rgba |
| `waitlist` | **cinza** | **Roxo**: `rgba(139,92,246)` / `#c4b5fd` | **Corrigir** — "talvez/espera" e roxo no Luma |
| `declined` | **nao existe** | **Vermelho**: `rgba(244,63,94)` / `#fda4af` | **Adicionar** |
| `cancelled` | **nao existe** | **Vermelho**: `rgba(244,63,94)` / `#fda4af` | **Adicionar** |
| `revoked` | red-400 | Vermelho | Padronizar rgba |
| `online` | sky-400 | Ciano | Padronizar rgba |
| `in_person` | pink | Rosa: `rgba(244,114,182)` / `#f9a8d4` | Padronizar rgba |
| `hybrid` | violet | Roxo: `rgba(139,92,246)` / `#c4b5fd` | Padronizar rgba |
| `open_source` | sky-400 | Ciano: `rgba(14,165,233)` / `#7dd3fc` | Padronizar rgba |
| `evento` | rose-400 | Rosa: `rgba(244,63,94)` / `#fda4af` | Padronizar rgba |
| `vaga` | amber-400 | Ambar | Padronizar rgba |
| `projeto` | cinza | Cinza (manter — neutro por design) | Manter |

**Arquivo**: `src/components/ui.tsx` linhas 3-20 — reescrever `BADGE_COLORS` com valores `rgba` explicitos.

### 3.3 CSS de referencia (badges-finos.css)

```css
.badge-info {
  background: rgba(59, 130, 246, 0.14);
  border: 1px solid rgba(59, 130, 246, 0.32);
  color: #93C5FD;
  font-size: 12px; font-weight: 500;
  padding: 2px 8px; border-radius: 6px;
}
.badge-success {
  background: rgba(34, 197, 94, 0.14);
  border: 1px solid rgba(34, 197, 94, 0.32);
  color: #86EFAC;
}
.badge-pending {
  background: rgba(245, 158, 11, 0.14);
  border: 1px solid rgba(245, 158, 11, 0.32);
  color: #FCD34D;
}
```

No Tailwind, o equivalente usa classes arbitrarias:
```
border-[rgba(59,130,246,0.32)] bg-[rgba(59,130,246,0.14)] text-[#93c5fd]
```

---

## 4. Outros componentes a alinhar

### 4.1 SkillChips

| Propriedade | Ponte hoje | Alvo |
|-------------|-----------|------|
| bg | `bg-raised` (solido) | `bg-raised` (manter — chip neutro) |
| border-radius | `rounded-lg` (8px) | `rounded-md` (6px, consistencia com badges) |

**Arquivo**: `src/components/ui.tsx` linha 56.

### 4.2 Flash (mensagens de sucesso/erro)

Ja usa o padrao `rgba` correto (`border-emerald-400/30 bg-emerald-400/10`). Padronizar os valores exatos do tokens.json para consistencia.

**Arquivo**: `src/components/ui.tsx` linhas 132-136.

### 4.3 Inputs

| Propriedade | Ponte hoje | Alvo |
|-------------|-----------|------|
| bg | `bg-ink/75` | `bg-ink` (sem transparencia — mais limpo) |
| border | `border-line` | Manter (vai ficar mais sutil com o novo `0.08`) |

**Arquivo**: `src/components/ui.tsx` linha 148 (`inputCls`).

### 4.4 Cards (`.ponte-card`)

| Propriedade | Ponte hoje | Alvo |
|-------------|-----------|------|
| border-radius | `1.25rem` (20px) | `1rem` (16px) — mais proximo do Luma |
| border | `border-line` | Manter (fica mais sutil com `0.08`) |
| bg | `bg-surface` | Manter (fica mais escuro com `#131b2e`) |

**Arquivo**: `src/app/globals.css` linha 137.

### 4.5 Botoes

| Propriedade | Ponte hoje | Alvo |
|-------------|-----------|------|
| border-radius | `0.875rem` (14px) | `0.75rem` (12px) — mais limpo |
| btn-primary bg | `var(--color-fg)` (branco) | Manter — Luma tambem usa branco |
| btn-secondary hover border | `rgba(255,255,255,0.25)` | `rgba(255,255,255,0.16)` — mais sutil |

**Arquivo**: `src/app/globals.css` linhas 136, 62.

### 4.6 Segment control (`.ponte-segment`)

| Propriedade | Ponte hoje | Alvo |
|-------------|-----------|------|
| bg | `var(--color-raised)` | Manter (acompanha o novo raised) |
| active bg | `rgba(255,255,255,.12)` | `rgba(255,255,255,.08)` — mais sutil |
| border-radius | `.95rem` / `.7rem` | `.75rem` / `.5rem` — consistencia |

**Arquivo**: `src/app/globals.css` linhas 142-145.

---

## 5. Gradiente de fundo do body

```css
/* Hoje */
background-image: radial-gradient(ellipse 1050px 520px at 25% 0%, #222340 0%, transparent 80%);

/* Alvo — acompanha o tom mais frio */
background-image: radial-gradient(ellipse 1050px 520px at 25% 0%, #141a35 0%, transparent 80%);
```

**Arquivo**: `src/app/globals.css` linha 131.

---

## 6. Resumo de arquivos a editar

| Arquivo | O que muda |
|---------|-----------|
| `src/app/globals.css` | 6 tokens de cor, gradiente, raios de canto, opacidades |
| `src/components/ui.tsx` | `BADGE_COLORS` (19 entradas), Badge `rounded-md`, SkillChips `rounded-md`, inputCls bg |

**Nenhuma outra pagina precisa mudar** — todas usam `Badge`, `Card`, `inputCls`, `btnCls` e os tokens CSS. A mudanca e centralizada.

---

## 7. Riscos em E2E

Nenhum spec testa cores, border-radius ou opacidades — so texto, fluxo e visibilidade. As 39 specs devem passar sem ajuste. Verificar com `npx playwright test` apos aplicar.

---

## 8. Ordem de aplicacao (Fase 1 — tokens e badges)

1. `globals.css` — tokens de superficie (6 linhas)
2. `globals.css` — gradiente, raios, opacidades (4 linhas)
3. `ui.tsx` — `BADGE_COLORS` com rgba + estados faltantes
4. `ui.tsx` — Badge shape `rounded-md`, SkillChips, inputCls
5. `npm run build` + `npx playwright test`
6. Commit

---

# Fase 2 — Modernizacao visual (alem dos tokens)

O que tornaria a Ponte visualmente no nivel do Luma/Linear/Vercel. Tudo implementavel sem dependencias novas, usando Tailwind + React puro.

---

## 9. Micro-interacoes nos cards (impacto alto, esforco 1h)

Hoje a Ponte tem **8 `group-hover`** no codigo inteiro. Apps modernos tem em todo card/link.

| Onde | Hoje | Alvo |
|------|------|------|
| Cards de evento (`event-card.tsx`) | So borda muda de cor (`group-hover:border-accent/45`) | Adicionar `hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/20 transition-all duration-200` — card "levanta" ao hover |
| Cards de mentor/pessoa (`mentores/page`, `pessoas/[id]`) | Sem hover | Mesmo lift sutil + brilho na borda |
| Botoes (`btn-primary`, `btn-secondary`) | `hover:opacity-0.9` (quase invisivel) | `active:scale-[0.98] transition-transform` — feedback tatil de "apertou" |
| Links da sidebar (`app-sidebar.tsx`) | So cor muda | `transition-all duration-150` no background |
| Avatar dentro de cards | Estatico | `group-hover:ring-2 ring-accent/30 transition-all` — anel aparece ao hover do card pai |

**Arquivos**: `src/components/event-card.tsx` (linha 25), `src/app/globals.css` (`.btn-primary`, `.btn-secondary`), `src/components/app-sidebar.tsx` (linha 30).

**Risco E2E**: zero — specs nao testam CSS visual.

---

## 10. Toasts em vez de Flash (impacto alto, esforco 2h)

Hoje o feedback e um `<Flash>` inline que exige recarregar a pagina e rolar ate o topo. Apps modernos usam **toast** (notificacao flutuante que some sozinha).

| Hoje | Alvo |
|------|------|
| `?msg=Evento publicado` na URL → `<Flash>` no topo da pagina | Toast no canto inferior direito que entra, fica 4s, e sai com animacao |
| Usuario perde o feedback se rolar | Toast fica visivel sobre qualquer scroll |

**Como implementar**:
- Componente `<Toast>` client-side (~40 linhas) que le `searchParams.msg` e `searchParams.error`
- Posicao `fixed bottom-6 right-6 z-50` com `animate-in` / `animate-out`
- Sem biblioteca — CSS `@keyframes slideIn` e `setTimeout` para auto-dismiss
- O `<Flash>` atual continua como fallback para JS desabilitado

**Arquivos**: novo `src/components/toast.tsx`, editar `src/app/layout.tsx` (adicionar `<Toast />` ao lado do `<Flash />`).

**Risco E2E**: medio — specs que verificam `getByText("Evento publicado")` precisam de `.toBeVisible()` no toast em vez do Flash. Testar apos.

---

## 11. Skeletons em todas as paginas (impacto medio, esforco 1h)

So 3 de ~20 paginas autenticadas tem `loading.tsx` (dashboard, eventos, mensagens). O resto mostra tela branca ate carregar.

| Pagina | Prioridade | Motivo |
|--------|-----------|--------|
| `/meus-eventos` | Alta | Queries pesadas (eventos + inscricoes + certificados) |
| `/minha-rede` | Alta | Duas abas com mentores + mentorados |
| `/perfil` | Media | Formulario grande com muitas queries |
| `/projetos` | Media | Lista com filtros |
| `/mentores` | Media | Grid de cards com matching |
| `/notificacoes` | Baixa | Lista simples |

**Como implementar**: cada `loading.tsx` e ~15 linhas com divs `animate-pulse`. Copiar o padrao do `src/app/dashboard/loading.tsx`.

**Arquivos**: criar 6 novos `loading.tsx` nos diretorios das paginas listadas.

**Risco E2E**: zero.

---

## 12. Empty states com personalidade (impacto medio, esforco 2h)

| Hoje | Alvo |
|------|------|
| `<Empty>Nenhuma pessoa inscrita ainda.</Empty>` = texto cinza italico, 1 linha | Icone SVG grande (48px) + titulo + subtexto + CTA opcional |

Exemplo do alvo:
```
     [icone calendario 48px, cor muted]
     Nenhum evento ainda
     Crie seu primeiro evento e compartilhe com sua rede.
     [Criar evento →]
```

**Como implementar**: reescrever `<Empty>` em `ui.tsx` para aceitar `icon`, `title`, `children` e `action` (link/botao opcional). Os SVGs ja existem no projeto (sidebar usa icones inline).

**Arquivo**: `src/components/ui.tsx` (componente `Empty`, linha 143). As paginas que usam `<Empty>` passam a enviar props extras — mudanca gradual.

**Risco E2E**: baixo — specs que verificam texto de empty state continuam funcionando se o texto nao mudar.

---

## 13. Timestamps relativos (impacto medio, esforco 1h)

| Hoje | Alvo |
|------|------|
| "26/12/2026, 10:52" (data absoluta em todo lugar) | "ha 2 horas" com tooltip mostrando a data completa |

**Como implementar**:
- Helper `relativeTime(date: string): string` usando `Intl.RelativeTimeFormat("pt-BR")` (~20 linhas)
- Componente `<RelativeTime date={...} />` que renderiza `<time datetime={iso} title={absoluto}>{relativo}</time>`
- Usar em: notificacoes, mensagens, eventos passados, certificados

**Arquivo**: novo `src/lib/relative-time.ts` + novo `src/components/relative-time.tsx`. Substituir gradualmente nos lugares que mostram datas.

**Risco E2E**: baixo — specs verificam texto exato de datas em poucos lugares.

---

## 14. Timeline de eventos como o Luma (impacto alto, esforco 2h)

A tela do Luma mostra: **data a esquerda + card a direita + linha vertical pontilhada**. A Ponte hoje mostra cards empilhados sem referencia temporal.

```
Luma:                              Ponte hoje:
┌──────────┬─────────────────┐     ┌─────────────────────────┐
│ 2 jan.   │ ● Founders Club │     │ sab, 2 jan · 8:30 · SP │
│ sabado   │   8:30 · SP     │     │ Founders Running Club   │
│          │   [Convite]     │     │ [Ver evento]            │
├──────────┼─────────────────┤     ├─────────────────────────┤
│ 9 jan.   │ ● Tech Summit  │     │ sab, 9 jan · 9:30 · SP │
│ sabado   │   9:30 · AWS    │     │ Tech Summit Cafe        │
│          │   [Vou]         │     │ [Ver evento]            │
└──────────┴─────────────────┘     └─────────────────────────┘
```

**Como implementar**:
- Agrupar eventos por data no `src/app/eventos/(lista)/page.tsx`
- Layout CSS: `grid grid-cols-[auto_1fr] gap-x-6` com `border-l border-dashed border-line` como linha vertical
- Bolinha `w-2.5 h-2.5 rounded-full bg-accent` no ponto de cada data
- Data fica `sticky top-20` para acompanhar o scroll

**Arquivo**: `src/app/eventos/(lista)/page.tsx` e `src/components/event-card.tsx` (remover a data do card — ela vai no coluna lateral).

**Risco E2E**: medio — specs de eventos verificam texto dentro dos cards; se a data sair do card, os locators podem quebrar.

---

## 15. Fotos de avatar e capa de evento (maior impacto, esforco 6h)

A maior diferenca visual entre a Ponte e o Luma. Hoje tudo e **iniciais em circulo** e **gradientes solidos**. Nenhuma foto real.

| Componente | Hoje | Alvo |
|-----------|------|------|
| `Avatar` (`ui.tsx`) | Circulo com iniciais "JP" em `bg-accent/20` | Foto de perfil com `<img>` + fallback para iniciais |
| `ColorBlock` (`color-block.tsx`) | Gradiente com iniciais do titulo | Imagem de capa com `next/image` + fallback para gradiente |

**Como implementar**:

1. **Banco**: adicionar coluna `avatar_url TEXT` na tabela `profiles` e `cover_url TEXT` na tabela `events`
2. **Upload**: rota API `POST /api/upload` que salva no disco (`public/uploads/`) ou S3/R2 — aceitar JPG/PNG/WebP ate 2MB, redimensionar para 256px (avatar) ou 800px (capa) com `sharp`
3. **Avatar**: `<Avatar name={...} src={avatarUrl} />` — se tem `src`, renderiza `<img>` com `rounded-full object-cover`; senao, iniciais
4. **ColorBlock**: `<ColorBlock id={...} coverUrl={coverUrl} />` — se tem `coverUrl`, renderiza `next/image` com `placeholder="blur"`; senao, gradiente atual
5. **Formulario**: em `/perfil`, campo de upload de foto. Em `/meus-eventos/[id]/editar`, campo de upload de capa

**Arquivos**:
- Migracao SQL (1 `ALTER TABLE`)
- `src/lib/upload.ts` (validacao + resize)
- `src/app/api/upload/route.ts` (endpoint)
- `src/components/ui.tsx` (Avatar)
- `src/components/color-block.tsx` (ColorBlock)
- `src/app/perfil/page.tsx` (campo de upload)
- `src/app/meus-eventos/[id]/editar/page.tsx` (campo de upload)

**Dependencia**: `sharp` (ja e dependencia do Next.js para otimizacao de imagens).

**Risco E2E**: medio — specs que verificam `Avatar` ou `ColorBlock` nao devem quebrar (fallback mantem o comportamento atual).

---

## 16. View Transitions — navegacao suave (impacto alto, esforco 30min)

Em vez de "piscar" branco entre paginas, o conteudo faz crossfade suave.

**Como implementar**: adicionar ao `next.config`:
```js
experimental: { viewTransition: true }
```

E nos `Link` principais adicionar a prop de transicao.

**Arquivo**: `next.config.ts` (1 linha).

**Limitacao**: Chrome 111+, Safari 18+. Browsers antigos ignoram — sem quebra.

**Risco E2E**: baixo — Playwright usa Chromium recente.

---

## 17. Contadores animados no dashboard (impacto baixo, esforco 1h)

Os stats do mentor ("12 sessoes", "5 pessoas") hoje aparecem estaticos. Apps modernos animam de 0 ate o valor real.

**Como implementar**:
- Componente `<AnimatedNumber value={12} />` (~30 linhas)
- Usa `useEffect` + `requestAnimationFrame` para interpolar de 0 ate `value` em ~600ms
- Easing: `easeOutExpo` para desacelerar no final

**Arquivo**: novo `src/components/animated-number.tsx`. Usar no dashboard onde os numeros grandes aparecem.

**Risco E2E**: zero — specs verificam texto, e o numero final e o mesmo.

---

## 18. Hover glow nos cards — efeito premium (impacto alto desktop, esforco 2h)

Cards com um brilho sutil que segue o cursor. E o "toque premium" do Luma e do Linear.

**Como implementar**:
- Componente `<GlowCard>` que envolve o `<Card>` atual
- CSS: `::before` com `radial-gradient(600px circle at var(--x) var(--y), rgba(178,194,255,0.06), transparent 40%)`
- JS: `onMouseMove` atualiza `--x` e `--y` via `style.setProperty`
- Proteger mobile: `@media (hover: hover)` — so ativa com mouse

**Arquivo**: novo `src/components/glow-card.tsx` (~25 linhas). Substituir `<Card>` por `<GlowCard>` nos cards principais (dashboard, eventos, mentores).

**Risco E2E**: zero.

---

## 19. Priorizacao geral

| Fase | # | Item | Impacto | Esforco | Risco E2E |
|------|---|------|---------|---------|-----------|
| **1** | 2-6 | Tokens + badges (secoes 2-6 acima) | Alto | 1h | Zero |
| **2a** | 9 | Micro-interacoes nos cards | Alto | 1h | Zero |
| **2b** | 13 | Timestamps relativos | Medio | 1h | Baixo |
| **2c** | 11 | Skeletons em todas as paginas | Medio | 1h | Zero |
| **2d** | 12 | Empty states com personalidade | Medio | 2h | Baixo |
| **3a** | 10 | Toasts em vez de Flash | Alto | 2h | Medio |
| **3b** | 14 | Timeline de eventos (Luma) | Alto | 2h | Medio |
| **3c** | 17 | Contadores animados | Baixo | 1h | Zero |
| **3d** | 18 | Hover glow nos cards | Alto (desktop) | 2h | Zero |
| **3e** | 16 | View Transitions | Alto | 30min | Baixo |
| **4** | 15 | **Fotos de avatar e capa** | **Maior impacto** | 6h | Medio |

**Fases 1+2 (5h, risco zero)** dao o maior retorno imediato — a Ponte ja parece outra.
**Fase 3 (8h)** adiciona polish de app premium.
**Fase 4 (6h)** e a maior diferenca visual (fotos reais vs iniciais/gradientes) mas exige backend.
