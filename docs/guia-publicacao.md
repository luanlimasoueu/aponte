# Guia de publicação — passo a passo completo (do zero)

Guia detalhado para publicar a Ponte na sua própria Vercel com banco Neon,
tudo em plano gratuito. Não precisa de experiência anterior com deploy —
siga na ordem e marque cada etapa.

**O que você vai montar:**

```
Seu GitHub (luanlimasoueu/aponte)
        │  git push
        ▼
Sua Vercel  ──►  https://seu-app.vercel.app  (HTTPS + PWA instalável)
        │
        └──►  Seu Neon (PostgreSQL grátis)  ← dados persistentes
```

**Tempo total estimado:** 30–45 minutos.
**Custo:** R$ 0.

---

## FASE 1 — Criar a conta na Vercel e publicar o site

### 1.1 Criar conta

1. Abra https://vercel.com
2. Clique em **Sign Up** → **Continue with GitHub**
3. Autorize a Vercel a acessar sua conta do GitHub

### 1.2 Importar o projeto

1. No painel da Vercel, clique em **Add New...** → **Project**
2. Em "Import Git Repository", procure **luanlimasoueu/aponte**
   - Se não aparecer: clique em **Adjust GitHub App Permissions** e libere o acesso ao repositório
3. Clique em **Import**
4. Na tela de configuração:
   - **Framework Preset**: deve vir "Next.js" sozinho — se não vier, selecione
   - **Root Directory**: deixe `./`
   - **NÃO** preencha variáveis ainda — clique direto em **Deploy**
5. Aguarde 2–4 minutos. Quando aparecer 🎉, clique em **Continue to Dashboard**
6. Anote sua URL: aparece em "Domains", algo como `https://aponte-xxxx.vercel.app`

### 1.3 Testar no navegador

1. Abra a URL no navegador → o site deve carregar com a faixa amarela
   **"Modo demonstração"** (sem banco ainda, normal)
2. No rodapé aparece `Contas de demo: ana@ponte.dev / Ponte@2026`

✅ **Checkpoint:** site no ar. Se quiser já pode instalar o PWA no celular
(Fase 5) — mas os dados serão temporários até configurar o banco.

---

## FASE 2 — Criar o banco de dados (Neon, grátis)

### 2.1 Criar conta e projeto

1. Abra https://neon.tech → **Sign Up** → **Continue with GitHub**
2. Clique em **Create project** (ou **New Project**):
   - **Project name**: `ponte`
   - **Region**: escolha a mais próxima do Brasil (ex.: `AWS sa-east-1` / São Paulo, se disponível; senão `us-east-1`)
   - **Postgres version**: a mais recente
3. Clique em **Create project**

### 2.2 Pegar a connection string (banco de produção de teste)

1. No dashboard do projeto, clique em **Connect** (botão no topo)
2. Copie a string que aparece — formato:
   ```
   postgresql://usuario:senha@ep-algo-123.sa-east-1.aws.neon.tech/neondb?sslmode=require
   ```
3. Guarde num bloco de notas — **essa é a `DATABASE_URL`**

### 2.3 Criar o segundo banco (prévias)

1. No Neon, vá em **SQL Editor** (menu lateral)
2. Rode:
   ```sql
   CREATE DATABASE ponte_preview;
   ```
3. Volte em **Connect** → agora troque o banco no dropdown para `ponte_preview`
   → copie a nova string (só muda o final: `.../ponte_preview?sslmode=require`)
4. Guarde — **essa é a `STORAGE_DATABASE_URL`**

> Por que dois bancos? O código força: prévias (branches de teste) só usam
> `STORAGE_DATABASE_URL`. Assim testes nunca misturam com dados "sérios".

---

## FASE 3 — Configurar as variáveis na Vercel

1. Na Vercel, abra seu projeto → **Settings** (topo) → **Environment Variables** (menu lateral)
2. Para cada linha abaixo: preencha **Key** e **Value**, marque o ambiente certo e clique **Save**:

| Key | Value | Marcar |
|---|---|---|
| `DATABASE_URL` | a string do `ponte_test` (Fase 2.2) | **só Production** |
| `STORAGE_DATABASE_URL` | a string do `ponte_preview` (Fase 2.3) | **só Preview** |
| `ADMIN_EMAIL` | seu e-mail (você entra no admin com ele) | Production + Preview |
| `ADMIN_PASSWORD` | senha forte: 8+ caracteres, maiúscula, minúscula, número e símbolo — ex.: `Ponte@Admin26` | Production + Preview |
| `REQUIRE_APPROVAL` | `1` | só Production |
| `CRON_SECRET` | uma senha aleatória longa qualquer (ex.: gere em https://www.random.org/strings/) | só Production |
| `BASE_URL` | sua URL `https://aponte-xxxx.vercel.app` | só Production |

3. **Importante:** variáveis só valem depois de um novo deploy. Vá em
   **Deployments** → no último deploy clique em **⋯** → **Redeploy** → **Redeploy**

> ⚠️ Nunca coloque `DATABASE_URL` no ambiente Preview — é assim que testes
> ficam isolados.

✅ **Checkpoint:** abra a URL — a faixa "Modo demonstração" **sumiu** e os
dados agora persistem (banco real).

---

## FASE 4 — Seu primeiro acesso

1. Abra `https://seu-app.vercel.app/signup` → crie SUA conta (e-mail real)
2. Como `REQUIRE_APPROVAL=1`, a conta fica pendente → entre no admin:
   - `https://seu-app.vercel.app/admin/login` → use `ADMIN_EMAIL` + `ADMIN_PASSWORD`
   - Na primeira vez pede para configurar o **2FA** (app como Google Authenticator) — guarde os códigos de recuperação
   - Aprove seu cadastro na lista de contas pendentes
3. Entre com sua conta → leia e aceite os Termos → pronto, você está dentro

✅ **Checkpoint:** você logado na sua própria Ponte.

---

## FASE 5 — Instalar o PWA no celular

1. No celular, abra `https://seu-app.vercel.app`:
   - **Android/Chrome:** menu ⋮ → **Instalar app** (ou "Adicionar à tela inicial")
   - **iPhone/Safari:** botão **Compartilhar** (quadrado com seta) → **Adicionar à Tela de Início**
2. Abra pelo ícone "Ponte" na tela inicial → abre **sem barra de navegador**, em tela cheia
3. Teste: login, menu hambúrguer, criar um evento, enviar mensagem

---

## FASE 6 — E-mail de verdade (Brevo, opcional mas recomendado)

Sem isso, links de cadastro/senha só aparecem nos logs da Vercel.
Com Brevo free: 300 e-mails/dia de graça.

1. https://brevo.com → **Sign up** → crie a conta
2. **Verificar remetente:** menu → **Senders & IP** → **Add a sender** →
   cadastre SEU e-mail → confirme o e-mail que chega
3. **Gerar chave:** menu → **SMTP & API** → **API Keys** → **Generate a new API key** → copie (ela aparece uma vez só)
4. Na Vercel (Settings → Environment Variables), adicione:

| Key | Value | Marcar |
|---|---|---|
| `BREVO_API_KEY` | a chave copiada | Production + Preview |
| `BREVO_SENDER_EMAIL` | seu e-mail verificado no passo 2 | Production + Preview |

5. **Deployments → Redeploy**
6. Teste: cadastre uma conta nova → o e-mail de confirmação deve chegar de verdade

---

## FASE 7 — Backup automático (GitHub Actions)

O projeto já tem o workflow `.github/workflows/backup.yml` — falta só as senhas:

1. GitHub → repositório `luanlimasoueu/aponte` → **Settings** →
   **Secrets and variables** → **Actions** → **New repository secret**
2. Crie dois secrets:
   - `BACKUP_DATABASE_URL` = a string do `ponte_test` (mesma do Fase 2.2)
   - `BACKUP_PASSPHRASE` = uma senha que **você inventa** — criptografa o backup.
     **Guarde em local seguro** — sem ela não dá pra restaurar
3. O backup roda sozinho todo dia e a cada push na `main` (30 dias de retenção)

---

## FASE 8 — Play Store (quando quiser)

Siga `docs/play-store.md`: PWABuilder gera o pacote a partir da URL →
upload do `.aab` no Play Console (sua conta de dev já existe) →
eu gero o `assetlinks.json` quando você tiver o fingerprint SHA-256.

---

## Resumo visual

```
✅ Site no ar        → Fase 1 (Vercel)
✅ Dados persistentes → Fases 2+3 (Neon + variáveis)
✅ Você como admin   → Fase 4
✅ App no celular    → Fase 5 (instalação PWA)
✅ E-mail real       → Fase 6 (Brevo)
✅ Backup            → Fase 7 (secrets GitHub)
⬜ Play Store        → Fase 8 (docs/play-store.md)
```

## Problemas comuns

| Sintoma | Causa provável |
|---|---|
| Faixa "Modo demonstração" não some | `DATABASE_URL` não está marcada em Production, ou faltou o Redeploy |
| Cadastro fica "pendente" para sempre | `REQUIRE_APPROVAL=1` está ligado — aprove no `/admin` |
| E-mail não chega | `BREVO_SENDER_EMAIL` não é um e-mail verificado no Brevo, ou faltou Redeploy |
| Prévia mostra dados errados | `DATABASE_URL` foi marcada em Preview por engano — desmarque |
| Erro "senha fraca" no admin | `ADMIN_PASSWORD` precisa de maiúscula + minúscula + número + símbolo |
| Tudo quebrou depois de mexer nas variáveis | Sempre rode **Redeploy** após mudar variáveis |

## Regra de ouro

> **Nada de usuário real entra sem você aprovar** (`REQUIRE_APPROVAL=1`).
> Nenhuma chave de e-mail/IA dispara nada até você configurar.
> Você está no controle de tudo — pode testar à vontade.
