# Decisões e plano — versão mobile e ambiente de teste

Registro dos questionamentos e das propostas discutidas ao preparar a versão
mobile (PWA) e o ambiente de teste deste fork. Para o passo a passo operacional,
ver `docs/ambiente-de-teste.md`.

## Origem do código

**P. O projeto veio do projeto da Monica?**

O repositório `luanlimasoueu/aponte` é original (não é fork), criado em
12/09/2026. Os primeiros commits são do Luan (MVP), mas `Monica prupst` é autora
de 104 dos 114 commits — praticamente todo o desenvolvimento depois do MVP.
A produção oficial (https://aponte-eight.vercel.app) publica a `main` do fork
`monica1602/aponte`, que estava ~30 commits à frente do repo original.

## Estratégia de branches e preservação

**P. Como preservar o trabalho antigo e adicionar a versão mobile, testando em
outro lugar sem publicar onde a Monica publicou?**

Decisão:

- `main` = espelho da produção oficial + melhorias próprias (merge de `monica/main`).
- remote `monica` configurado: `git fetch monica && git merge monica/main` traz
  atualizações dela a qualquer momento.
- O deploy oficial continua sendo dela — este fork nunca publica lá; só via PR.
- O ambiente de teste é um projeto Vercel **separado**, importando este repo.

## PWA

**P. Como fazer um PWA?**

Aplicado o patch oficial da auditoria mobile (`entrega-ponte.zip`) mais o
service worker do roteiro:

- `src/app/manifest.ts`, ícones do logo em `public/icons/` + `apple-touch-icon.png`
- `layout.tsx`: `themeColor`, `viewportFit: cover`, `appleWebApp`, `icons.apple`
- `globals.css`: safe-area, campos a 16px em <768px, classe `.touch-target`
- `public/sw.js` + `src/components/pwa-register.tsx`: cache só de estáticos;
  rotas privadas nunca são cacheadas

**P. Onde publicar o PWA?**

PWA não vai pra loja — é o próprio site com HTTPS. Publica-se na Vercel (ou
Docker em Railway/Render/VPS). O usuário instala pela tela inicial do celular.
Lojas só entram na fase Capacitor, se necessário.

## Verificação

- Typecheck, lint e build: ok.
- 174 testes unitários e 31 E2E Playwright: passando.
- Auditoria PWA em iPhone emulado (14 checks: manifesto, SW ativo, ícones,
  meta tags, login, sem rolagem horizontal, campos ≥16px): 14/14.

## Ambientes e fluxo de dados

**P. Como fazer deploy em cada ambiente e controlar os dados?**

O app decide sozinho por `VERCEL_ENV` (preenchida pela Vercel):

| Ambiente | Como sobe | Banco | Demo |
|---|---|---|---|
| Local | `npm run dev` | SQLite (`DATABASE_PATH`) | sim |
| Prévia | push de branch ≠ `main` | **só** `STORAGE_DATABASE_URL` — nunca toca produção (guarda em `postgresUrl()`, `src/lib/sql.ts`) | sim |
| Produção de teste | push na `main` | `DATABASE_URL` | nunca |
| Produção oficial | PR → `monica1602/aponte` | Neon real (dela) | nunca |

Sem banco configurado, roda em modo demonstração (SQLite em `/tmp`).

**P. As variáveis já estão setadas?**

Não. `VERCEL_ENV`, `VERCEL` e `VERCEL_PROJECT_PRODUCTION_URL` a Vercel preenche
sozinha; as demais (`DATABASE_URL`, `STORAGE_DATABASE_URL`, `ADMIN_*`,
`REQUIRE_APPROVAL`, `CRON_SECRET`, chaves de e-mail/IA) se configuram em
Settings → Environment Variables, marcando o escopo Production/Preview.

## Custos

**P. Quanto custa cada chave (Brevo, Resend, Gemini, Google)?**

- Brevo: grátis 300 e-mails/dia; Starter $9/mês.
- Resend: grátis 3.000/mês (100/dia); Pro $20/mês.
- Gemini: tokens grátis nos modelos Flash (conteúdo pode ser usado para treino);
  pago $0,75/M entrada e $3,75/M saída (gemini-3.8-flash, até 31/12/2026).
- Google OAuth: grátis.

**P. E o app, como faz sem as chaves?**

Tudo degrada com elegância, nada quebra:

- Sem e-mail: links de verificação/reset vão para os logs da Vercel; admin
  confirma e-mail manualmente; formulário de contato pede e-mail direto.
- Sem Gemini: o chat cai na fila humana do Admin.
- Sem Google OAuth: só login por e-mail e senha.
- Sem CallMeBot: sem WhatsApp, sino do admin segue.

**P. Proposta 100% gratuita:**

```
Vercel Hobby   → app + HTTPS + prévias + cron diário
Neon Free      → ponte_test (DATABASE_URL) + ponte_preview (STORAGE_DATABASE_URL)
Brevo Free     → 300 e-mails/dia, remetente = BREVO_SENDER_EMAIL (e-mail próprio verificado)
Gemini Free    → chat (opcional)
GitHub Actions → backup diário GPG (secrets BACKUP_DATABASE_URL + BACKUP_PASSPHRASE)
Domínio        → *.vercel.app
Total: R$ 0/mês
```

Vira pago só se: >300 e-mails/dia, >0,5 GB de banco, ou uso comercial na Vercel
Hobby. Remetente do Brevo virou `BREVO_SENDER_EMAIL` (fallback mantém o atual).

## Roadmap (o que foi adiado de propósito)

1. ~~PWA instalável~~ ✅
2. Subir ambiente de teste próprio na Vercel + Neon (contas do Luan)
3. Testar instalação e fluxos em celular real
4. Polling incremental das mensagens (`?desde=id` a cada ~5s)
5. Web Push (SW + tabela de assinaturas + job)
6. Aplicar `.touch-target` nos alvos <44px
7. Headers `Strict-Transport-Security` e `Content-Security-Policy`
8. Migrar anexos para object storage quando o volume crescer
9. Play Store via PWABuilder/TWA (sem código nativo; roteiro em `docs/play-store.md`)
10. Capacitor + API `/api/v1` + Bearer/refresh token (nunca desligar CSRF) — só se o PWA não atender
