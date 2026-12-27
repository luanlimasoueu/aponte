# Plano: Liquid Glass + correções visuais

Repositório: `luanlimasoueu/aponte` — branch `melhorias-ux` (merge ff para `main`).
Stack: Next.js 16.4.6, React 19, Tailwind v4, SQLite local / Neon prod.

## Estado atual do Liquid Glass

O material `.ponte-glass` já existe em `src/app/globals.css` (linhas ~106-123):
- `backdrop-filter: blur(18px) saturate(160%)`
- Specular: `box-shadow: inset 0 1px 0 rgba(255,255,255,0.10)`
- Borda via `--glass-edge` (customizável por instância)
- Fallback opaco via `@supports`

Já aplicado em:
- Bottom nav mobile (pílula flutuante) — `src/components/bottom-nav.tsx`
- Toast (`Flash`) — `src/components/flash-toast.tsx`
- Dropdown da conta desktop (`#menu-usuario`) — `src/app/layout.tsx:173`
- Menu mobile (`#menu-mobile`) — `src/app/layout.tsx:215`
- Help widget (botão + painel de chat) — `src/components/help-widget.tsx`
- Header: blur+saturate + solidifica no scroll via `animation-timeline`

---

## Bug 1: Erro de senha não aparece na caixa de login

### Problema
Quando o usuário erra a senha, a action `login` em `src/lib/actions.ts` redireciona com `?error=Email ou senha incorretos.`. O componente `Flash` em `src/components/flash-toast.tsx` renderiza esse erro — mas como **toast flutuante fixo** (`position: fixed`, canto inferior da tela). Na página de login (`src/app/login/page.tsx`), o `<Flash>` está dentro do `<Card>` (linha 24), porém o `fixed` faz ele escapar do card e aparecer longe do formulário.

O usuário espera ver o erro **dentro do card de login**, ao lado dos campos.

### Solução

Criar uma variante **inline** do Flash para formulários de autenticação. Duas opções:

**Opção A (recomendada):** Adicionar uma prop `inline` ao `Flash` que troca `fixed` por layout estático:

```tsx
// src/components/flash-toast.tsx
export function Flash({ params, inline = false }: { params: { msg?: string; error?: string }; inline?: boolean }) {
  // ... lógica existente ...
  if (inline) {
    return (
      <div role={isError ? "alert" : "status"}
        className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm animate-[toastIn_.25s_ease-out] ${
          isError ? "border-red-400/30 bg-red-400/10 text-red-200" : "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
        }`}>
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{message}</span>
        <button ...fechar... />
      </div>
    );
  }
  // return toast flutuante existente (ponte-glass fixed ...)
}
```

Depois, nas páginas de login e signup, passar `inline`:
- `src/app/login/page.tsx` linha 24: `<Flash params={sp} inline />`
- `src/app/signup/page.tsx` (se tiver Flash): idem
- `src/app/esqueci-senha/page.tsx`: idem

**Opção B:** Componente separado `InlineFlash` — mais simples mas duplica código.

### Arquivos a alterar
- `src/components/flash-toast.tsx` — adicionar prop `inline` + render condicional
- `src/app/login/page.tsx` — `<Flash params={sp} inline />`
- `src/app/signup/page.tsx` — verificar se usa Flash, aplicar `inline`
- `src/app/esqueci-senha/page.tsx` — idem

### Verificação
- Errar senha no login → erro aparece **dentro** do card, não no canto da tela
- Toast normal (ex: `?msg=Evento atualizado`) em outras páginas continua flutuante
- E2E: `npx playwright test e2e/senha.spec.ts e2e/cadastro.spec.ts`

---

## Bug 2: Capa do mentor sobrepõe o avatar em /pessoas/[id]

### Problema
No perfil público (`src/app/pessoas/[id]/page.tsx`, linhas 117-123):
```tsx
<div className="overflow-hidden rounded-xl border border-line bg-surface">
  <ColorBlock id={profile.id} className="h-24 rounded-none sm:h-32" />
  <div className="grid gap-6 p-5 lg:grid-cols-[1fr_2fr]">
    <div className="flex flex-col items-center gap-3 lg:items-start">
      <div className="-mt-14 rounded-full ring-4 ring-surface sm:-mt-16">
        <Avatar name={profile.name} big />
      </div>
```

O `ColorBlock` (`src/components/color-block.tsx`) tem `position: relative` no className, o que cria um stacking context. O avatar usa `-mt-14` para subir sobre a capa, mas como o ColorBlock tem `relative` e o avatar não tem `z-index`, a capa pinta por cima do avatar.

### Solução
Adicionar `relative z-10` no wrapper do avatar para garantir que fique acima da capa:

```tsx
// src/app/pessoas/[id]/page.tsx, linha ~121
<div className="relative z-10 -mt-14 rounded-full ring-4 ring-surface sm:-mt-16">
  <Avatar name={profile.name} big />
</div>
```

### Arquivos a alterar
- `src/app/pessoas/[id]/page.tsx` — adicionar `relative z-10` no wrapper do avatar

### Verificação
- Abrir `/pessoas/1` (ou qualquer mentor) — avatar visível sobre a capa gradiente
- O ring (anel branco) deve aparecer limpo ao redor do círculo
- Testar mobile (390px) e desktop (1280px)

---

## Melhorias do Liquid Glass

### 1. Barra de consentimento de eventos → vidro

**Arquivo:** `src/app/eventos/[id]/page.tsx`, linha ~282

Atualmente: `bg-ink/95 backdrop-blur` — quase glass mas sem specular/shadow.

Trocar:
```
className="fixed inset-x-0 z-30 border-t border-line bg-ink/95 px-5 py-3 backdrop-blur ..."
```
Por:
```
className="ponte-glass fixed inset-x-0 z-30 px-5 py-3 ..."
```

Manter os breakpoints `md:static md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-0` — no desktop a barra fica inline, não flutuante, então o glass só aparece no mobile.

Verificar: o `ponte-glass` no mobile não deve competir com `md:bg-transparent`. Pode precisar de override:
```
md:bg-transparent md:[backdrop-filter:none] md:[box-shadow:none] md:border-0
```

### 2. Sidebar desktop → vidro sutil

**Arquivo:** `src/components/app-sidebar.tsx`, linha 25

Atualmente: `bg-ink/40` — semitransparente sem blur.

Trocar `bg-ink/40` por `ponte-glass` e remover `border-r border-line` (o glass já tem borda):
```tsx
<aside className="ponte-sidebar ponte-glass hidden rounded-none border-y-0 border-l-0 px-3 py-7 xl:block">
```

Atenção: o glass tem `border-radius` vindo de outros usos — a sidebar é colada à esquerda, então precisa `rounded-none` ou `rounded-r-xl` (só arredonda o lado direito). Testar visualmente.

Pode ser que o blur na sidebar cause stacking issues com o conteúdo ao lado. Se causar, reverter e manter `bg-ink/40`.

### 3. Intensificar o specular

**Arquivo:** `src/app/globals.css`, bloco `.ponte-glass`

O highlight atual (`inset 0 1px 0 rgba(255,255,255,0.10)`) é sutil. Para ficar mais "iOS 26":

```css
.ponte-glass {
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.14),
    inset 0 0 0 0.5px rgba(255, 255, 255, 0.06),
    0 8px 32px rgba(0, 0, 0, 0.45);
}
```

O segundo `inset` cria uma borda interna uniforme de 0.5px — simula o brilho de refração nas bordas do vidro (Liquid Glass tem brilho em **todas** as bordas, não só no topo).

### 4. Hover glow nos elementos glass

Quando o mouse passa sobre um elemento `.ponte-glass`, o brilho do vidro deve reagir:

```css
@media (hover: hover) {
  .ponte-glass { transition: box-shadow 0.2s, border-color 0.2s; }
  .ponte-glass:hover {
    --glass-edge: rgba(255, 255, 255, 0.18);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.20),
      inset 0 0 0 0.5px rgba(255, 255, 255, 0.10),
      0 8px 32px rgba(0, 0, 0, 0.50);
  }
}
```

Não aplicar em elementos que já têm hover próprio (links dentro do nav, botões) — o seletor `:hover` no nav inteiro é ok (hover no container, não nos filhos).

### 5. Help chat — header + input com vidro

**Arquivo:** `src/components/help-chat.tsx`

O chat inteiro já está dentro de `ponte-glass` (via widget). Mas o header e o input ficam com `border-line bg-surface` — criando "caixas opacas dentro do vidro". Para coerência:

Linha 121 (form do input):
```tsx
<form onSubmit={send} className="flex gap-2 border-t border-white/5 p-3">
```
(trocar `border-line` por `border-white/5` — mais sutil dentro do vidro)

### 6. Toast de erro de login NÃO deve ser glass (após fix do Bug 1)

Depois de implementar o Bug 1 (inline), o `Flash` inline usa fundo sólido (`bg-red-400/10`), não glass — correto pois está dentro de um card. O toast flutuante glass continua funcionando nas outras páginas.

---

## Ordem de implementação sugerida

1. Bug 2 — capa/avatar (1 linha, risco zero)
2. Bug 1 — erro inline no login (meia hora, impacto direto na UX)
3. Melhoria 3 — specular mais forte (1 mudança no CSS)
4. Melhoria 4 — hover glow no glass (CSS puro)
5. Melhoria 1 — consent bar glass (testar no mobile)
6. Melhoria 5 — chat border sutil
7. Melhoria 2 — sidebar glass (testar stacking; reverter se causar problema)

## Verificação final

```bash
npx tsc --noEmit        # tipos
npm run lint             # lint
npm run build            # build de produção
npx playwright test      # 39 E2E (todos devem passar)
```

Testes mais relevantes:
- `e2e/senha.spec.ts` — login com erro, redefinição
- `e2e/cadastro.spec.ts` — signup
- `e2e/melhorias-ux.spec.ts` — barra inferior, menu mobile
- `e2e/contatos.spec.ts` — menu e rodapé
- `e2e/eventos.spec.ts` — inscrição (consent bar)

## Notas técnicas

- Tailwind v4: usar classes normais, não `@apply`. O `@utility` aceita variants.
- `ponte-glass` é CSS puro (não utility do Tailwind) — funciona com classes normais.
- `--glass-edge` é custom property no próprio elemento — override via `[--glass-edge:...]` do Tailwind ou `style`.
- O `animation-timeline: scroll()` do header é progressive enhancement — browsers que não suportam mostram o header opaco direto.
- O React bundled do Next 16.4.6 tem `ViewTransition` — o `node_modules/react` (19.2.8) não. O Next aliasa internamente.
- Seed demo desligado em produção (`VERCEL_ENV=production`) — ver `docs/ambiente-de-teste.md`.
