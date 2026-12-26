# A Ponte — identidade visual e experiência de uso

**Versão:** proposta de redesign · 25/12/2026
**Referência do código:** branch `melhorias-ux` do repositório original, commit `635a8e44be865aba28fb9c19af06ad17849a0c0d`.

## 1. Propósito

A Ponte é uma comunidade de mentoria que conecta profissionais experientes, pessoas
em início de carreira ou transição, empresas, projetos e eventos. A interface deve
ajudar cada perfil a encontrar seu próximo passo, participar de experiências reais
e construir uma trajetória profissional com evidências de aprendizado.

A direção proposta é **uma comunidade acolhedora, simples e contemporânea**.
A identidade visual deve dar ritmo às informações e destacar ações importantes,
sem disputar atenção com o conteúdo.

## 2. Referências e direção criativa

- **Cerebral Valley:** inspiração na navegação direta, menu lateral no aplicativo,
  páginas orientadas a tarefas e organização cronológica dos eventos.
- **Luma:** inspiração em capas de eventos, informações de data e local, apresentação
  dos organizadores e caminhos claros de inscrição.
- **Imagem de referência fornecida pelo usuário:** fundo escuro com gradiente azul
  e violeta, títulos fortes, cartões arredondados e capas pequenas com cores pastel.
- **UX Pilot:** referência de organização da especificação de design (aparência,
  interação, estado, responsividade e condições de uso).
- **A Ponte:** preservação da proposta de comunidade, mentoria explicável, acesso
  à educação, construção em público e controle de privacidade.

As referências orientam princípios de design; a interface criada tem sua própria
identidade e não deve ser uma reprodução visual das plataformas externas.

## 3. Design visual

| Elemento | Direção |
| --- | --- |
| Fundo | `#0B111B` com gradiente radial discreto `#222340` |
| Superfícies | `#171E2A`, camada elevada `#222C3C` |
| Texto principal | `#F5F5F3` |
| Texto secundário | `#A8B2C3` |
| Cor de interação | `#B2C2FF`; destaque forte `#D1DCFF` |
| Bordas | Branco com opacidade de 12% |
| Capas dos eventos | Paletas pastel de amarelo/coral, violeta/azul, verde/azul e rosado |
| Tipografia | Geist, com fontes de sistema como fallback, títulos de peso forte e entrelinha curta |
| Cartões | Bordas discretas, raio de 20 px e espaçamento interno de 20 a 24 px |
| Botões | Raio de 14 px, área de toque confortável, ação principal de alto contraste |
| Espaçamento | Escala de 4 px, agrupamento por proximidade e respiro entre seções |

A cor serve para orientar e dar identidade. Estados importantes também usam
rótulos textuais, por exemplo “Já concluiu mentoria” ou “Ver lista de espera”.

## 4. Princípios de interação

1. **Mostrar o essencial primeiro.** Uma tela deve permitir começar a tarefa
   sem percorrer listas longas ou blocos institucionais.
2. **Revelar opções quando necessárias.** Catálogos grandes usam busca, seleção
   compacta, área com rolagem própria e etiquetas de remoção.
3. **Dar controle ao usuário.** Os critérios de compatibilidade são preferências,
   exceto quando o usuário exige ferramentas ou disponibilidade em comum.
4. **Informar estados.** Seleção, foco, resultado vazio e disponibilidade precisam
   ser claros. O matching continua usando o algoritmo existente; o redesign não
   substitui sua lógica.
5. **Mobile first.** A navegação inferior permanece no celular; o menu lateral
   entra no desktop a partir de 1280 px. Os cartões se adaptam à largura.
6. **IA como apoio.** O assistente continua disponível, mas com botão menor e menos
   dominante. No celular, o rótulo visual é reduzido para evitar obstrução.
7. **Privacidade.** Só aparecem na vitrine as pessoas que autorizaram divulgação
   do perfil. Mentorias concluídas são reconhecidas com dados existentes; não
   inferimos disponibilidade, identidade ou histórico ausente.

## 5. Mudanças implementadas nesta versão

| Tela ou componente | Mudança |
| --- | --- |
| Home pública | Título editorial, chamada para participar, três caminhos por perfil, próximos encontros, vitrine de mentores e projetos públicos quando existentes |
| Navegação | Cabeçalho público com quatro links principais; menu lateral autenticado no desktop e entrada “Mais”; navegação móvel existente preservada |
| Eventos | Capas quadradas com cores pastel, cartões compactos horizontais e guia de próximos/anteriores; acesso aos detalhes e inscrições existente |
| Detalhes do evento | Capa quadrada, título mais forte e melhor espaçamento; fluxos de pagamento, privacidade, organização e inscrição preservados |
| Mentores e talentos | Campos longos de ferramentas, áreas, níveis e ajuda substituídos por seletores pesquisáveis, mantendo nomes/valores usados pelo servidor; filtro para mentores com mentorias concluídas |
| Perfil e criação de projetos | Mesmo seletor de catálogo; opções menores de disponibilidade continuam com checkboxes |
| Painel autenticado | Saudação direta, destaque da jornada e navegação lateral |
| Demais telas | Atualização da paleta, componentes compartilhados, botões, cartões, campos e cabeçalhos; as estruturas específicas de telas administrativas e fluxos complexos foram preservadas |
| Assistente | Botão mais discreto, com nome acessível e menor presença visual no celular |

## 6. Arquivos e manutenção

- `src/app/globals.css`: tokens da identidade, gradiente, espaçamento, cartões, guias e estrutura do aplicativo.
- `src/components/ui.tsx`: componentes comuns (cards, campos, títulos, avatar, badges).
- `src/app/layout.tsx`, `src/components/app-sidebar.tsx`: estrutura e navegação.
- `src/app/page.tsx`: home pública.
- `src/components/event-card.tsx`, `color-block.tsx`, `day-group.tsx`,
  `eventos-tabs.tsx`: linguagem dos eventos.
- `src/app/eventos/(lista)/page.tsx`, `src/app/eventos/[id]/page.tsx`: agenda e detalhe.
- `src/components/choice-field.tsx`: seletor reutilizável, com busca sem acentos,
  checkboxes nativos, etiquetas e integração com restauração de formulários.
- `src/components/form-keeper.tsx`: sincronização visual dos campos restaurados.
- `src/app/mentores/page.tsx`, `talentos/page.tsx`, `perfil/page.tsx`,
  `projetos/novo/page.tsx`: adoção do seletor.
- `src/app/dashboard/page.tsx`, `src/components/trajectory-card.tsx`,
  `src/components/help-widget.tsx`: experiência autenticada e IA.

## 7. Validação e próximos passos

Validação automatizada nesta sessão:

- TypeScript passou.
- ESLint passou sem erros; há um aviso preexistente de importação não utilizada em `e2e/melhorias-ux.spec.ts`.
- 167 testes unitários/de integração passaram sem falhas, excluindo as suítes `help.test.mjs` e `mail.test.mjs`, que exigem um servidor HTTP local.
- As duas suítes acima não puderam executar devido à restrição de portas (EPERM), confirmada em execução isolada.
- A compilação de produção com Webpack e a fonte Geist do cache existente passou, incluindo TypeScript e geração de páginas. A compilação normal tentou acessar o Google Fonts, sem acesso à rede neste ambiente. O build alternativo apresentou avisos de rastreamento standalone em razão da ligação simbólica de dependências na cópia; não serve como pacote standalone de implantação.

O ambiente impediu a abertura de um servidor local (erro EPERM), incluindo
localhost. Assim, a interface não foi validada visualmente no navegador nem
por E2E nesta sessão. Antes de publicar, validar manualmente desktop e celular:
home, busca de mentores, seleção e remoção de ferramentas, formulário de perfil,
criação de projeto, eventos anteriores/próximos, inscrição, menu por papel,
leitura por teclado e foco.

O código foi preparado em uma cópia Git local baseada na branch `melhorias-ux`. O repositório original permanece inalterado, pois estava fora da área gravável. Nenhum push ou publicação foi realizado.

A versão é uma evolução de identidade global com redesign das telas prioritárias,
não uma revisão visual individual de cada rota. O restante deve ser revisado
com o mesmo padrão, especialmente fluxos administrativos e modais complexos.

## 8. Referências

- [Cerebral Valley](https://cerebralvalley.ai/)
- [Luma — exemplo de evento](https://luma.com/g4lgjals)
- [UX Pilot — Design Specifications](https://uxpilot.ai/blogs/design-specifications)
- Imagem conceitual da A Ponte fornecida pelo usuário nesta conversa.
