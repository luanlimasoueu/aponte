# Fluxos e funcionalidades — Ponte

Mapa dos fluxos do produto com as telas capturadas em `docs/screenshots/` (build de `main`, servidor local `:3000`, 2026-12-26). Prefixos: `d##` = desktop 1280px, `m##` = mobile/PWA 390px, `f##` = capturas de jornada (ação do usuário).

> **Dados:** as telas refletem o banco demo local (Ana, Carlos, Maria, eventos, mensagens). Produção serve o mesmo código com banco vazio — ver `docs/ambiente-de-teste.md` → "Dados: por que os screenshots ≠ produção".

**Visual:** `docs/screenshots/mapa-fluxos.html` — mapa interativo estilo wireframe com as telas conectadas por setas (abrir no browser, funciona via `file://`).

## Personas e entrada

| Papel | Como entra | Primeira tela |
|---|---|---|
| Visitante | `/` home | d01-home, m01-home |
| Mentor(a) | `/signup` papel "Sou Mentor" → login | d20-dash-mentor |
| Mentorado(a) | `/signup` papel "Sou Mentorado" → login | d40-dash-mentorada, m10 |
| Empresa | `/signup` papel "Sou Empresa" → login | d60-dash-empresa |

Cadastro: 1 checkbox de termos (d07-signup); consentimentos restantes pos-login em `/novos-termos`.
Login: d06-login, m02-login; demo `ana@ponte.dev / Ponte@2026` (so local/seed).

## Fluxo visitante (publico)

1. **Home** — hero + proximos encontros (d01, m01)
2. **Descobrir** — `/eventos` timeline Luma: data a esquerda, linha pontilhada, dot (d10, m03); `/eventos/[id]` detalhe (d11, m04); `/mentores` cards (d08); `/projetos` (d09)
3. **Institucional** — `/sobre` d02, `/quem-somos` d03, `/contatos` d04, `/duvidas-frequentes` d05, `/conduta` d12
4. **Menu** — mobile hamburger: Criar conta + Entrar + nav (m05); desktop: nav fixa, sem hamburger (F2 dedup)

## Fluxo mentor(a) — ana@ponte.dev

- `/dashboard` — Seu impacto (contadores animados), Sua rede, Meus eventos, Sugestoes (d20)
- `/minha-rede` / `?aba=mentorados` — mentorados ativos + pedidos (d21, d22)
- `/meus-eventos` — organizador: inscritos/vagas/check-in, Editar, Excluir (d23); toast flutuante "Evento atualizado." (d30)
- `/eventos/novo` — formulario minimo "o essencial agora" (d24); detalhes (preco, site, aprovacao) no editor `/meus-eventos/[id]/editar`
- `/encontros` — sessoes de mentoria agendadas (d25)
- `/mensagens` (d26), `/notificacoes` com timestamps relativos (d27), `/perfil` publico (d28), `/meus-dados` (d29)
- Dropdown "Ana" — 9 itens, sem duplicar a sidebar (d31)

## Fluxo mentorado(a) — maria@email.com

- `/dashboard` — Seus mentores, acoes rapidas: Buscar mentores / Minha evolucao / Meus projetos / Aprendizado (d40, m10)
- `/minha-rede` — mentores + Desconectar (d41, m11)
- `/minha-evolucao` — progresso da mentoria (d42, m12)
- `/aprendizado` — trilhas/materiais (d43)
- `/meus-eventos` aba Inscritos — inscricoes proprias (d44, m13)
- `/meus-projetos` (d45), `/perfil` (d46, m14), `/mensagens` (d47)
- Menu mobile: so itens fora da bottom nav (m15)

## Fluxo empresa — contato@techcorp.dev

- `/dashboard` — visao da empresa (d60)
- `/talentos` — banco de talentos/projetos (d61)
- `/encontros` — reunioes propostas (d62)
- `/oportunidades` — vagas publicadas (d63)
- `/perfil` (d64)

## Superficies transversais

- **Toasts**: `?msg=`/`?error=` -> toast flutuante (sucesso some em 6s, erro fixo) — d30
- **Empty states**: icone + titulo + CTA (meus-eventos sem inscritos, mensagens vazias)
- **Timestamps relativos**: "há 2 horas" + tooltip data completa (notificacoes)
- **Badges**: `rounded-md` translucidos rgba — Mentor(a) violeta, Mentorado(a) esmeralda, pendentes ambar
- **Skeletons**: `loading.tsx` em dashboard/eventos/mensagens/mentores/meus-eventos/minha-rede/notificacoes/perfil
- **PWA**: bottom nav 5 itens logado (Painel, Pessoas, Eventos, Mensagens, Menu); menu sem dups (m15)

## Gaps conhecidos

- Fotos reais de avatar/capa: Fase 4 pendente (precisa backend upload + `avatar_url`/`cover_url`)
- Skeleton ausente em `/projetos` de proposito: `notFound()` dentro de Suspense retornava 200
