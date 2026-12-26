# Ambiente de teste e versão mobile (PWA)

Documentação do ambiente **deste fork** (`luanlimasoueu/aponte`), separado do
deploy oficial da Ponte. Para o deploy oficial, ver `AGENTS.md` e `README.md`.

## Dois ambientes, dois repositórios

| | Produção oficial (Monica) | Ambiente de teste (este repo) |
|---|---|---|
| Repositório | `monica1602/aponte` | `luanlimasoueu/aponte` |
| Branch que publica | `main` | `main` (ou qualquer branch → prévia) |
| Site | https://aponte-eight.vercel.app | projeto Vercel próprio (a criar) |
| Banco | Neon de produção (dados reais) | Neon próprio ou modo demonstração |
| E-mail/WhatsApp/IA | configurados | **deixar sem** — nada dispara de verdade |

Remote `monica` aponta para o fork oficial. Para trazer novidades dela:

```bash
git fetch monica
git checkout main
git merge monica/main
git push origin main
```

## Versão mobile (PWA)

O site é instalável como app sem passar por loja. Arquivos:

- `src/app/manifest.ts` → serve `/manifest.webmanifest` (nome, ícones, cores, `display: standalone`, `start_url: /dashboard`)
- `public/icons/` → `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`
- `public/apple-touch-icon.png` → ícone do iOS
- `public/sw.js` → service worker; cacheia **só arquivos estáticos**; rotas privadas (`/api`, `/dashboard`, `/mensagens`, `/perfil`, `/meus-*`) nunca entram no cache
- `src/components/pwa-register.tsx` → registra o SW no cliente
- `src/app/layout.tsx` → `themeColor`, `viewportFit: cover`, `appleWebApp`, `icons.apple`
- `src/app/globals.css` → `env(safe-area-inset-*)` no `body`, campos a 16px em telas <768px (evita zoom do Safari), classe `.touch-target` (44px)

### Instalar no celular

- **Android/Chrome:** abrir o site → menu → "Instalar app" ou "Adicionar à tela inicial"
- **iPhone/Safari:** abrir o site → Compartilhar → "Adicionar à Tela de Início"

## Subir o ambiente de teste (Vercel)

1. vercel.com → login com GitHub → **Add New Project** → importar `luanlimasoueu/aponte` → Deploy.
2. Cada push de branch gera uma **prévia** com HTTPS (ideal pra testar o PWA no celular). Push na `main` publica a "produção" de teste.
3. Sem `DATABASE_URL` o site sobe em **modo demonstração** (SQLite temporário, dados não persistem). Para dados persistentes, criar um PostgreSQL grátis no Neon e configurar:

| Variável | Valor no teste |
|---|---|
| `DATABASE_URL` | `postgres://...?sslmode=require` (Neon próprio, ex.: `ponte_staging`) |
| `STORAGE_DATABASE_URL` | banco das prévias (ex.: `ponte_preview`), separado do real |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | seu acesso de administrador |
| `SEED_DEMO` | `1` só se quiser contas de demo na "produção" de teste |
| `BASE_URL` | URL do projeto (em produção o site fixa os links nela) |
| `CRON_SECRET` | opcional, para o cron de lembretes |
| `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` | opcional — e-mail de verdade no plano grátis (300/dia); o remetente precisa ser um e-mail **seu verificado** no Brevo |
| `RESEND_API_KEY` | alternativa ao Brevo (3.000/mês); se ambos existirem, o Brevo vence |
| `GEMINI_API_KEY` | opcional — chat "Tire sua dúvida"; sem ela as perguntas caem na fila da equipe no Admin |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | opcional — login com Google |

Stack toda no plano gratuito: Vercel Hobby + Neon Free (2 bancos: `ponte_test`/`ponte_preview`) + Brevo Free + Gemini Free + GitHub Actions (backup). Total: R$ 0/mês.

## Dados: por que os screenshots ≠ produção

Os prints em `docs/screenshots/` (e o `mapa-fluxos.html`) foram capturados no
**servidor local** (`npm start`, `localhost:3000`) com o banco demo SQLite
(`/tmp/ponte-test.db`). Ana, Carlos, Maria, eventos, mensagens — tudo isso é
dado de demonstração que **só existe localmente**.

A produção (`aponte-lime.vercel.app`, Neon) mostra o **mesmo código** com
**banco vazio**: sem Ana, sem eventos — só os empty states. Isso é por design:

```ts
// src/lib/db.ts — seedIfEmpty() e seedEducation()
if (process.env.SEED_DEMO === "0" || process.env.VERCEL_ENV === "production") return;
const { n } = SELECT COUNT(*) FROM users;
if (n > 0) return;  // so roda com tabela vazia
```

Duas travas impedem contas fake em produção: `VERCEL_ENV=production` desliga o
seed, e ele só rodaria num banco totalmente vazio. O `scripts/remover-demo.mjs`
existe para limpar as contas demo depois de demonstrações.

### Como fazer produção parecer os prints

| Opcao | Como | Quando usar |
|---|---|---|
| Deixar limpa | nada a fazer | produção real — empty states sao o comportamento correto |
| Forcar seed no Neon | `vercel env pull` → rodar script com `DATABASE_URL` de prod inserindo as 7 contas demo (pula a trava `n>0` via INSERT direto); limpar depois com `scripts/remover-demo.mjs` | demo/apresentação |
| Conteudo minimo real | criar sua conta + 1 evento/projeto pela UI | produção real que precisa parecer viva |

Importante: merge/push levam **codigo**, nunca dados. O banco local nunca vai
para a Vercel por `git push`.

## O que está mantido e o que foi adiado

Mantido (mínimo de segurança): HTTPS, login, senha com hash, cookie `httpOnly`,
CSRF, autorização, rate limit, banco separado, backup.

Adiado até o MVP estar validado:

- polling/tempo real das mensagens (`?desde=id` a cada ~5s é a opção mais simples)
- Web Push (service worker + tabela de assinaturas + job de envio)
- Capacitor/Android: exige API versionada `/api/v1` + Bearer token + refresh token
  (não desligar o CSRF nem usar cookie `SameSite=Lax` fora do site)
- object storage para anexos (hoje ficam na tabela `attachments`, ok no piloto)
- headers `Strict-Transport-Security` e `Content-Security-Policy`
- aplicar `.touch-target` nos alvos de toque menores que 44px

## Comandos de verificação

```bash
npm install        # Node 24+
npm run typecheck  # tipos
npm run lint       # lint
npm test           # 174 testes unitários (SQLite)
npm run test:e2e   # 31 testes E2E Playwright (precisa: npx playwright install chromium)
npm run build && npm start   # modo produção em localhost:3000
```
