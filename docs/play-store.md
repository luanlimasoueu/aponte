# Passo a passo — da web à Play Store (via PWA/TWA)

Roteiro para publicar a Ponte na Google Play **sem reescrever o app**: o PWA é
empacotado como TWA (Trusted Web Activity), que abre o próprio site em tela
cheia. Cookie, sessão e CSRF continuam funcionando — nenhuma mudança de backend.

Pré-requisito já cumprido: conta Google Play Developer ativa (taxa única de
US$ 25 já paga).

## Os 3 caminhos possíveis

| Caminho | Esforço | Quando usar |
|---|---|---|
| **PWABuilder → TWA** | nenhuma linha de código | padrão — publica o PWA na loja |
| Bubblewrap (CLI) | médio | controle fino do TWA sem Capacitor |
| Capacitor + Android Studio | alto — exige API `/api/v1` + Bearer token | só quando precisar de recurso nativo (push nativo, câmera, integrações) |

Recomendação: **PWABuilder**. O Capacitor só se justifica se o PWA não atender.

## Passo a passo

### 1. Publicar o site (pré-requisito)

1. vercel.com → login com GitHub → **Add New Project** → importar `luanlimasoueu/aponte` → Deploy.
2. Anotar a URL gerada: `https://<projeto>.vercel.app`.
3. (Opcional) configurar `DATABASE_URL` de um Neon para dados persistentes — sem ela roda em modo demonstração.
4. Validar no celular: abrir a URL → instalar pela tela inicial → conferir que abre em tela cheia.

### 2. Gerar o pacote Android no PWABuilder

1. Abrir [pwabuilder.com](https://pwabuilder.com) → colar a URL do site → **Start**.
2. O site deve passar nas checagens de PWA (manifesto, ícones 192/512, service worker) — a Ponte já atende.
3. Em **Package for Android** escolher:
   - **Package ID**: único na Play, ex.: `app.pontebrasil.twa` (definir e anotar).
   - **App name**: Ponte.
   - **Signing key**: deixar o PWABuilder gerar (ou usar uma própria).
4. Baixar o pacote gerado: contém o `.aab` e instruções.

### 3. Subir no Play Console

1. [play.google.com/console](https://play.google.com/console) → **Create app**.
2. Preencher: nome, idioma padrão (pt-BR), tipo (app), gratuito.
3. Completar o checklist inicial do console: política de privacidade (usar a URL pública `https://<projeto>.vercel.app/privacidade`), classificação de conteúdo, público-alvo, declaração de segurança de dados.
4. **Release → Testing → Internal testing** → **Create new release** → upload do `.aab`.
5. Aceitar o **Play App Signing** (o Google gera e guarda a chave final — recomendado: não perde a keystore).

### 4. Liberar o full-screen (assetlinks.json)

O TWA só abre sem a barra do navegador quando o domínio prova que é seu:

1. No Play Console: **Release → Setup → App integrity** → copiar o **SHA-256 certificate fingerprint** do certificado de assinatura do app.
2. Criar `public/.well-known/assetlinks.json` com o package id e o fingerprint:

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "<PACKAGE_ID>",
      "sha256_cert_fingerprints": ["<SHA256_DO_APP_SIGNING>"]
    }
  }
]
```

3. Commit + push → o arquivo passa a responder em `https://<projeto>.vercel.app/.well-known/assetlinks.json`.
4. Reinstalar/atualizar o app → abre 100% em tela cheia.

### 5. Testar no celular de verdade

1. Internal testing → adicionar o próprio e-mail como tester → abrir o link de opt-in no celular.
2. Instalar pelo Play Store (build interno).
3. Validar: abre sem barra de URL, login funciona, menu mobile, formulários, upload, certificados, offline mostra o que o service worker cacheou.
4. Iterar: qualquer `git push` na `main` atualiza o app — **o TWA serve o site ao vivo**, sem precisar republicar na loja a cada mudança.

## O que muda (e o que não muda) na loja

- **Sem república a cada deploy**: o TWA mostra o site ao vivo; só republicar se mudar package id, ícone nativo ou nome.
- Atualizações de conteúdo/funcionalidade = deploy normal na Vercel.
- A revisão da Play pede: política de privacidade pública (já existe em `/privacidade`), formulário de segurança de dados e conta de teste para o revisor (usar `REQUIRE_APPROVAL` com conta liberada).

## Cronograma de custos

| Item | Custo |
|---|---|
| Google Play Developer | US$ 25 (já pago) |
| Vercel + Neon + Brevo + PWABuilder | R$ 0 |
| Apple Developer (iOS, quando chegar) | US$ 99/ano — adiado |
