# Melhorias de UX: especificação para continuar

Documento para outro modelo (ou pessoa) terminar o trabalho. Leia inteiro antes de editar.

## 1. Pedido do dono

Melhorar a usabilidade, principalmente no celular, **movendo e ajustando o que já existe**. Ele já testou o app e quer colocar em uso rápido.

- Não mudar banco, rotas existentes, regras de negócio nem arquitetura. Não instalar dependências.
- Trabalhar só na branch `melhorias-ux`. **Não fazer merge na `main` nem push sem ele pedir**: a `main` publica o site.
- Ele prefere que os testes rodem sem pedir permissão a cada passo.
- Responder em português do Brasil, simples e direto.
- Ler `AGENTS.md`. Esta versão do Next.js tem mudanças: consultar `node_modules/next/dist/docs/` antes de usar uma API dele.

## 2. Estado atual

- Repositório: `/Users/luanlima/Desktop/github/aponte`, branch `melhorias-ux`, criada a partir de `d98d2f2`.
- **Nada foi commitado.** Há 55 arquivos alterados e 6 novos, mais este documento. Não rodar `git checkout .`, `git restore .`, `git stash` ou `git clean`.
- Passam: `npm run typecheck`, `npm run lint` e `npm test` (174 de 174).
- **Ainda não rodaram depois das mudanças:** `npm run build`, os testes E2E e a conferência visual. Tudo na seção 3 está escrito, mas não foi visto funcionando no navegador.

Para ver o que mudou: `git diff` e `git status`.

## 3. O que já está escrito (conferir, não refazer)

### Erros corrigidos

| Erro | Solução | Onde |
|---|---|---|
| "Entrar com Google" dava erro | Só aparece com `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` | `login/page.tsx` |
| Eventos encerrados na lista e aceitando inscrição | Filtro por `ends_at` e bloqueio na tela e em `requestEventAccess` | `eventos/`, `lib/actions.ts` |
| Evento sumia da inicial 3 h antes de acabar | `eventNow()` em horário de Brasília | `lib/event-time.ts`, `app/page.tsx` |
| Notificações 3 h adiantadas | `messageTime()`; fuso também em oportunidades, projetos e certificado | várias |
| Login levava ao Painel, não à página de origem | `?next=` em eventos, projetos e mentores; passa também por Google e `/novos-termos` | `login`, `auth/google`, `novos-termos`, `proxy.ts` |
| Cadastro prometia liberação na hora | Texto muda com `REQUIRE_APPROVAL=1` | `signup/page.tsx` |
| Sem internet, tela de erro do navegador | `public/offline.html` e cache `ponte-static-v2` | `public/sw.js` |

`safeReturn` também passou a recusar `/\site.com`, que alguns navegadores tratam como outro site.

### Telas

- **Painel:** ordem "Precisa da sua atenção" → encontros e eventos → rede e sugestões → impacto → "Criar e organizar". Os formulários ficam em `FoldCard`, fechados. "Desconectar" pede confirmação.
- **Perfil:** recebeu do Painel as permissões de perfil público e imagem (`updateProfilePrivacy`) e, para empresas, o campo Especialidades. "Salvar perfil" fica fixo embaixo.
- **Navegação:** `BottomNav` no celular (abaixo de 768 px) com 4 atalhos; o quinto espaço é o próprio `#menu-mobile` do cabeçalho, posicionado por CSS. O menu não repete os atalhos.
- **Filtros:** `FilterPanel` recolhe os filtros abaixo de 1024 px em mentores, talentos, eventos e projetos.
- **Formulários:** `SubmitButton` mostra "Enviando..."; `PasswordInput` mostra e oculta a senha. O atributo `data-secret` impede o `FormKeeper` de guardar a senha visível: **não remover**.
- **Notificações:** o aviso inteiro é um botão que marca só ele como lido (`openNotification`).
- **Mensagens:** `MessageList` abre na última mensagem.
- **Inicial:** saiu a seção repetida "Quem participa"; contadores só aparecem a partir de 10.
- **Outros:** `Avatar` com iniciais e alvos de toque de 44 px em `ui.tsx` e `globals.css`.

## 4. O que falta, na ordem

### Passo 1: build e E2E

```bash
npm run build
npm run test:e2e
```

Falhas esperadas, por mudança intencional:

- **Formulários do Painel agora começam fechados.** Testes que preenchem "Criar evento", "Publicar oportunidade" ou "Minhas contribuições" precisam abrir o quadro antes. Criar em `e2e/helpers.ts`:

  ```ts
  /** Abre um quadro recolhido do Painel. */
  export async function openFold(page: Page, title: string) {
    const fold = page.locator("details").filter({ has: page.getByRole("heading", { name: title }) });
    if ((await fold.getAttribute("open")) === null) await fold.locator("summary").first().click();
  }
  ```

  Afeta `eventos`, `eventos-rede`, `eventos-mentorados`, `evento-site`, `evento-pago`, `contribuicao-link` e `oportunidades-avisos`. Chamar de novo depois de cada `goto("/dashboard")`. Após um erro, o `FormKeeper` deve reabrir o quadro sozinho; confirmar isso.
- **"Abrir" nas notificações virou botão.** Em `eventos-rede` e `oportunidades-avisos`, trocar `getByRole("link", { name: "Abrir" })` por `getByRole("button", { name: /Abrir/ })`.

Outra falha pode ser um defeito real. Investigar antes de alterar o teste.

### Passo 2: testes novos

Unitários, no estilo de `tests/*.test.mjs`:
- `eventNow()`: às 17:30 de Brasília, um evento das 18:00 às 20:00 ainda não terminou.
- `safeReturn()`: aceita `/eventos/1`; recusa `//x.com`, `/\x.com` e `https://x.com`.

`presencePending()` fica em um `.tsx`; cobrir por E2E ou mover para `lib/`.

E2E, em um arquivo novo `e2e/melhorias-ux.spec.ts`:
1. Evento encerrado não aparece em `/eventos`, e a página dele não mostra o formulário de inscrição.
2. Visitante abre um evento, faz login e volta para o mesmo evento.
3. O botão do Google não aparece sem configuração.
4. Em 390×844, a barra inferior aparece e o Menu abre e fecha.
5. "Desconectar" não remove no primeiro toque.
6. Tocar em um aviso marca só aquele como lido.
7. "Mostrar senha" funciona, e a senha não vai para o `sessionStorage`.
8. Sem rede (`context.setOffline(true)`, com o service worker já ativo), aparece "Você está sem conexão".
9. Com `APROV` (porta 3101), o cadastro não promete liberação na hora.

### Passo 3: conferência visual

Em 390×844, 768×1024 e 1280×800, com mentor, mentorado, empresa e visitante. Contas de demonstração locais: `ana@ponte.dev`, `maria@email.com` e `contato@techcorp.dev`, senha `Ponte@2026`.

Pontos de maior risco:
- O item Menu alinhado com a barra inferior, e a lista sem passar da tela.
- "Salvar perfil" acima da barra, sem cobrir campos.
- "Tire sua dúvida" sem cobrir botões. Ele some no celular em `/mensagens` e `/perfil`.
- Conversa: campo de escrever visível acima da barra, inclusive com o teclado aberto.
- Checkboxes de 20 px e botões de 44 px sem quebrar linhas compactas, como participantes de eventos e encontros.
- Nenhuma rolagem lateral (`expectFitsMobile`).

### Passo 4: acentos

Ainda não começou. São textos como "voce", "nao" e "inscricao" nas telas do usuário e nas mensagens de `lib/actions.ts` e `lib/edu-actions.ts`.

- **Não usar buscar-e-substituir global.** Alterar só textos visíveis: conteúdo JSX, `title`, `placeholder`, `label`, `hint`, `aria-label` e mensagens de `back()`, `notify()` e `emailUser()`.
- **Não alterar:** SQL, URLs, nomes de campo, chaves, classes CSS, imports ou valores comparados no código.
- **Não alterar os valores de `lib/catalog.ts`** ("Terca", "Manha", "Analise de Dados" etc.). Eles estão gravados no banco e são usados na compatibilidade. Se quiser acentuá-los, criar uma função só de exibição e manter o `value` original.
- **Não alterar `terms-text`, `privacy-text` e `conduct-text`.** São textos legais versionados.
- Palavras que dependem do contexto: e/é, esta/está, publico/público, publica/pública, media/média, analise/análise, ate/até. Conferir uma a uma.
- Deixar `/admin` para depois.
- Atualizar os testes que procuram o texto antigo, em `e2e/` e `tests/`.

Esta etapa é a que mais gera conflito com novidades da Monica (`git merge monica/main`). Fazer em commit separado.

### Passo 5: finalizar

1. Rodar `npm run typecheck && npm run lint && npm test && npm run build && npm run test:e2e`.
2. Corrigir a indentação dos blocos movidos em `src/app/dashboard/page.tsx` ("Minhas tarefas", "Solicitações enviadas" e contribuições).
3. Commitar na branch, em português: um commit para correções e telas, outro para acentos.
4. Mostrar o resultado ao dono e perguntar se pode fazer push. O push da branch gera uma prévia na Vercel para ele testar no celular.

## 5. Decisão pendente do dono

A Política de Privacidade diz que a visibilidade do perfil "pode ser revogada no painel". Esse controle foi para `/perfil`, com um link no topo do Painel. Perguntar se ele quer uma nova versão da política, o que obriga todos a aceitar de novo, ou se o link basta.

## 6. Fora do escopo

Mensagens em tempo real, notificações push, animações, redesenho visual, foto de perfil e mudanças no `/admin`.

## 7. Pronto quando

- Todos os comandos do passo 5 passam.
- Os 7 erros da seção 3 foram conferidos no navegador.
- Não há rolagem lateral nem botão encoberto em 390 px.
- Tudo está commitado em `melhorias-ux`, e a `main` não mudou.
