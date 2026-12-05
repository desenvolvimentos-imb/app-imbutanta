---

description: "Lista de tarefas da funcionalidade Navegação e Layout para Computador"
---

# Tarefas: Navegação e Layout para Computador

**Entrada**: documentos de design em `specs/012-navegacao-layout-computador/`

**Pré-requisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Testes**: INCLUÍDOS. Esta funcionalidade mexe em **visibilidade por papel** (permissões de interface, princípio IV da constituição) e muda a estrutura de **todas** as telas, então: (1) a definição da navegação é coberta por testes unitários **escritos antes** e vistos falhando; (2) cada área ganha teste e2e de celular **e** de computador (quality gate da constituição); (3) a regressão de acesso (pgTAP e integração) roda **inteira** sem alteração, provando que nenhuma permissão mudou.

**Organização**: tarefas agrupadas por história de usuário (ver [spec.md](spec.md)).

## Formato: `[ID] [P?] [História] Descrição`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[USn]**: história de usuário a que a tarefa pertence
- Código, comentários e commits em pt-BR (constituição VII); comentários explicam o porquê
- **Antes de escrever qualquer layout, página ou componente de navegação**, consultar o guia do Next.js 16 em `node_modules/next/dist/docs/` (regra do `AGENTS.md`): `params` e `searchParams` são `Promise`.
- **Dados só fictícios** ("Pessoa NN", `@teste.local`): o repositório é público (ADR 0004).
- **Regras gerais da funcionalidade**: nenhum endereço muda; nenhum arquivo de `src/app/` é movido; nenhum texto de conteúdo muda; nenhuma migração; nenhuma dependência nova; responsivo **só por CSS** (nada de `matchMedia` trocando a árvore).

## Convenções de caminho

Projeto único Next.js na raiz: `src/`, `tests/`, `docs/`, `playwright.config.ts` (estrutura em [plan.md](plan.md)). Definição em `src/lib/navegacao/`, casca em `src/components/casco/`, padrões em `src/components/padroes/`.

---

## Fase 1: Preparação

- [X] T001 Criar a branch `012-navegacao-layout-computador` a partir de `origin/develop` (que já traz a constituição 1.4.0, PR #26); feito, sem upstream configurado para não empurrar para `develop` por engano
- [ ] T002 [P] Ler no guia do Next 16 (`node_modules/next/dist/docs/01-app/`) layouts persistentes, `usePathname`, `use()` com promessas dentro de `<Suspense>` em componente cliente, e o efeito de `revalidatePath` sobre layouts; anotar as conclusões como comentário de abertura em `src/lib/navegacao/pendencias.ts` (criado na T013)
- [ ] T003 [P] Medir a **base** antes de qualquer mudança: rodar `npx tsx scripts/auditoria/medir-telas.ts` (dados fictícios) e guardar o JSON em `docs/auditoria/navegacao-base.json`; anotar em `docs/auditoria/navegacao-medicoes.md` o tempo da última CI verde (a referência de CS-011)
- [ ] T004 [P] Listar os testes e2e que dependem dos caminhos e rótulos que vão mudar (`grep -rln "Trocas\|Aprovações\|Gerenciar informativos\|Gerenciar estudos\|Gerenciar usuários\|name: \"Conta\"" tests/`) e registrar a lista em `docs/auditoria/navegacao-medicoes.md`, para a Fase 4 atualizá-los

---

## Fase 2: Fundação (bloqueia todas as histórias)

**Objetivo**: a definição única da navegação, as pendências e a infraestrutura de teste de computador.

### Testes (escrever primeiro; ver falhando)

- [X] T005 [P] Teste unitário dos cinco destinos (ordem, rótulos, endereços, iguais para os três perfis, nenhum item de administração) em `tests/unit/navegacao-destinos.test.ts`, conforme [contracts/navegacao.md](contracts/navegacao.md) §1
- [X] T006 [P] Teste unitário do menu da pessoa por perfil (membro, líder, administrador, sem pendências e com pendências) em `tests/unit/navegacao-menu.test.ts`, conforme §3
- [X] T007 [P] Teste unitário do mapa de rotas (`areaDe`, `abasDe`, `paiDe`, `trilhaDe`; endereço antigo ativa a área correta; rota desconhecida cai em trilha genérica sem erro) e das invariantes (≤ 7 opções por nível; toda cadeia de pais termina em uma central ou em `/inicio`; toda `page.tsx` de `src/app/(app)/` tem entrada no mapa, listando o disco) em `tests/unit/navegacao-rotas.test.ts`, conforme §6
- [X] T008 [P] Teste unitário das linhas do painel de atenção por perfil (some quando zero; "nada esperando"; "não foi possível verificar" quando `null`; pedidos de entrada só para quem decide, contas novas só para administrador) e do mapeamento pendência → indicador (Escalas = sem resposta + trocas + consultas) em `tests/unit/navegacao-painel.test.ts`, conforme §4 e [data-model.md](data-model.md)

### Implementação

- [X] T009 Criar os tipos e os dados da definição (destinos, abas, ações da área, itens do menu, mapa de rotas) em `src/lib/navegacao/definicao.ts` conforme [data-model.md](data-model.md) e [contracts/navegacao.md](contracts/navegacao.md) §1, §2, §3 e §6
- [X] T010 [P] Implementar `areaDe`, `abasDe`, `paiDe`, `trilhaDe` (com casamento de padrões como `/ministerios/[id]/escalas` e rótulos genéricos para segmentos dinâmicos) em `src/lib/navegacao/rotas.ts` até os testes da T007 passarem
- [X] T011 [P] Implementar `itensDoMenu(contexto, pendencias)` e `acoesDaArea(area, contexto)` em `src/lib/navegacao/menu.ts` até os testes da T006 passarem
- [X] T012 [P] Implementar `linhasDoPainel(pendencias, contexto)` e `indicadoresDaNavegacao(pendencias)` em `src/lib/navegacao/painel.ts` até os testes da T008 passarem
- [X] T013 Implementar `obterPendencias()` em `src/lib/navegacao/pendencias.ts`: `cache` do React, consultas em paralelo (`contarPendencias`, `contarConsultasPendentes`, `contarPedidosPendentes` só para quem decide, contagem de contas novas só para administrador, movida de `src/app/(app)/inicio/page.tsx`), devolve `null` em caso de falha sem lançar erro
- [X] T014 [P] Criar `atualizarPendencias()` (`revalidatePath("/", "layout")`) em `src/lib/navegacao/atualizar.ts`, **sem aplicar ainda**; a decisão de usá-lo é da T040 (pesquisa R-06)
- [X] T015 Atualizar `src/lib/auth/permissoes.ts`: remover `atalhosPorPapel`, `ATALHOS_MINISTERIOS` e o tipo `Atalho` (as regras de rota e `destinoPara` ficam), e ajustar `tests/unit/permissoes.test.ts` para não referenciá-los
- [X] T016 [P] Adicionar o projeto Playwright `computador` (Desktop Chrome, 1280×800, `testMatch: /\.computador\.spec\.ts$/`) em `playwright.config.ts` e fazer o projeto `celular` ignorar esses arquivos (`testIgnore`); criar a ajuda `tests/e2e/apoio/tamanhos.ts` com as larguras 360, 768, 1280 e 1920
- [X] T017 [P] Criar a ajuda `tests/e2e/apoio/navegacao.ts` com funções reutilizáveis: `semRolagemHorizontal(page)`, `contarCliquesAte(page, rotas)` (conta cliques desde `/inicio`), `navegacaoPrincipal(page)` e `abrirMenuDaPessoa(page)`

**Ponto de verificação**: `npm test` passa com a definição pronta; nenhuma tela mudou ainda.

---

## Fase 3: História 1 — Navegação principal (Prioridade: P1) 🎯 MVP

**Objetivo**: cinco destinos iguais para todos, sempre visíveis (barra inferior < 1024 px, coluna lateral ≥ 1024 px), tela atual marcada, indicadores.

**Teste independente**: contas de cada perfil, em 360 e 1280 px, conferem destinos, nomes, marcação e indicador.

### Testes (escrever primeiro)

- [X] T018 [P] [US1] e2e de celular: cinco destinos com rótulos inteiros em 360 px, sem rolagem horizontal, com fonte maior; atual com `aria-current` e marcador; indicador em Escalas com texto para leitor de tela; endereço antigo (`/ministerios/<id>/louvor/regras`) ativa Ministérios, em `tests/e2e/navegacao-principal.spec.ts`
- [X] T019 [P] [US1] e2e de computador: coluna lateral fixa, sem barra inferior, mesmos destinos e nomes, conteúdo ≤ 90 rem em 1920 px, zoom 200% (viewport 640) vira barra inferior sem corte, em `tests/e2e/navegacao-principal.computador.spec.ts`

### Implementação

- [X] T020 [P] [US1] Criar `src/components/casco/Indicador.tsx` (bolinha ou contagem com texto `sr-only`, como "2 pendências"; some quando 0; acima de 99 mostra "99+" para não estourar o botão, mantendo o número exato no texto para leitor de tela)
- [X] T021 [US1] Criar `src/components/casco/NavegacaoPrincipal.tsx` (cliente): uma só `<nav aria-label="Principal">`, `usePathname()` + `areaDe` para o destino ativo, `aria-current="page"`, barra + negrito além da cor, `grid-cols-5` abaixo de `lg` e coluna `w-56` a partir de `lg`; indicadores lidos com `use()` da promessa dentro de `<Suspense>` (fallback sem indicadores); sem larguras em `px` nos rótulos (pesquisa R-13)
- [X] T022 [US1] Criar `src/components/casco/CascoApp.tsx` (servidor): monta navegação, área de conteúdo (`max-w-[90rem]`, reserva de altura da barra inferior em telas menores, link "Pular para o conteúdo") e entrega a promessa de `obterPendencias()` sem esperá-la
- [X] T023 [US1] Trocar `src/app/(app)/layout.tsx` para montar o `CascoApp` (mantendo `exigirAcesso("/inicio")` como está) e remover `src/components/Cabecalho.tsx` junto com qualquer import restante
- [X] T024 [US1] Ajustar `src/app/globals.css` com apenas as variáveis de medida do casco (largura da coluna lateral, altura da barra inferior, largura máxima), sem estilos novos de tela
- [X] T025 [US1] Atualizar os e2e existentes que clicam nos rótulos da barra antiga ("Trocas", "Aprovações", "Conta") para os novos caminhos, conforme a lista da T004, e rodar `npm run test:e2e` filtrando esses arquivos até passarem

**Ponto de verificação**: o app navega inteiro pelos cinco destinos, em celular e computador. Atenção: Trocas, Aprovações, Conta e Sair já saem da barra aqui, então **a US1 não vai sozinha para produção**: só é publicada junto com a US2 (menu da pessoa) e a US3.

---

## Fase 4: História 2 — Menu da pessoa e orientação (Prioridade: P1)

**Objetivo**: botão com as iniciais, menu por perfil, nome da seção, voltar e trilha.

**Teste independente**: contas de administrador, líder e membro abrem o menu por toque, clique e teclado e navegam até uma tela interna.

### Testes (escrever primeiro)

- [X] T026 [P] [US2] e2e de celular: itens do menu por perfil; indicador no botão e quantidade no item com pendências; Esc fecha e devolve o foco ao botão; clique fora fecha; Tab que sai fecha; `aria-expanded`; "Sair" funciona; Voltar em tela interna leva à tela-pai, em `tests/e2e/navegacao-menu.spec.ts`
- [X] T027 [P] [US2] e2e de computador: trilha visível (`Início › Ministérios › Ministério › Louvor`) e clicável, menu só por teclado, ordem de foco (pular → navegação → cabeçalho → abas → conteúdo), em `tests/e2e/navegacao-menu.computador.spec.ts`

### Implementação

- [X] T028 [P] [US2] Criar `src/components/casco/MenuDaPessoa.tsx` (cliente, padrão "botão que revela links", pesquisa R-04): iniciais do nome, `aria-expanded`/`aria-controls`, Esc, clique fora, foco de volta ao botão, indicador e contagem, "Sair" reutilizando o formulário/ação de `src/components/BotaoSair.tsx`
- [X] T029 [US2] Criar `src/components/casco/CabecalhoApp.tsx`: nome da seção (de `areaDe`/mapa), botão **Voltar** em telas internas (`paiDe`), **trilha** a partir de `lg` (`trilhaDe`, `<nav aria-label="Trilha">` com `aria-current` no último), menu da pessoa à direita
- [X] T030 [US2] Encaixar o `CabecalhoApp` no `CascoApp` e passar `nome`, `papel`, `lidera` e a promessa de pendências; remover o link "Termos e privacidade" duplicado se existir no rodapé da área logada (o item agora está no menu)
- [X] T031 [US2] Garantir que `/conta`, `/aprovacoes` e `/usuarios` (sem destino ativo) mostram o nome da tela e Voltar para `/inicio`, ajustando o mapa em `src/lib/navegacao/definicao.ts` se faltar entrada

**Ponto de verificação**: nenhum acesso perdido: Conta, Pedidos e aprovações e Usuários alcançáveis pelo menu.

---

## Fase 5: História 3 — Tela inicial com painel de atenção (Prioridade: P1)

**Objetivo**: saudação, painel de atenção e informativos recentes; sem blocos de botões.

**Teste independente**: contas com e sem pendências conferem o painel e os atalhos.

### Testes (escrever primeiro)

- [X] T032 [P] [US3] e2e de celular: tela inicial só com saudação, painel e informativos; cada linha do painel leva à tela da ação; "Nada esperando por você agora." sem pendências; pedidos de entrada só para quem decide e contas novas só para administrador; nenhum bloco de botões, em `tests/e2e/inicio-painel.spec.ts`
- [X] T033 [P] [US3] e2e de computador: **tarefas de referência** contadas a partir de `/inicio`, contando toques de **navegação e o toque que conclui a ação**, sem contar preenchimento de campos ou escolha de datas (regra registrada nas Premissas da spec) (ler informativo ≤ 3, abrir estudo ≤ 3, ver escala ≤ 3, responder troca ≤ 3, responder consulta ≤ 3; criar escala ≤ 4, publicar informativo ≤ 4, publicar estudo ≤ 4, aprovar pedido ≤ 4, gerar escala do Louvor ≤ 4), em `tests/e2e/tarefas-de-referencia.computador.spec.ts`, usando `contarCliquesAte` (T017)

### Implementação

- [X] T034 [P] [US3] Criar `src/components/PainelDeAtencao.tsx` (lista de linhas de `linhasDoPainel`, `role="status"` só para a mensagem de vazio/falha, linhas como links com alvo grande)
- [X] T035 [US3] Reescrever `src/app/(app)/inicio/page.tsx`: saudação, `PainelDeAtencao` com `obterPendencias()` (o resultado é reaproveitado do casco na mesma requisição), `SecaoInformativosInicio`; remover todos os blocos de botões e a função `contarContasNovas` (movida na T013)
- [X] T036 [US3] Conferir o quadro de §5 de [contracts/navegacao.md](contracts/navegacao.md) (acesso por acesso) e corrigir qualquer destino que tenha ficado sem caminho; registrar o resultado no PR
- [X] T037 [US3] Rodar `npm run test:e2e` nos testes de tela inicial existentes (`informativos-inicio`, `papeis`, `entrar`, `lider-acompanha`) e atualizá-los para o novo conteúdo

---

## Fase 6: História 4 — Abas de seção e gerenciar dentro da área (Prioridade: P2)

**Objetivo**: abas em Escalas, Ministérios, Informativos e Estudos; "Novo" e "Gerenciar" dentro da própria área para quem gerencia.

**Teste independente**: contas de membro, líder e administrador percorrem as abas e conferem quem vê as ações.

### Testes (escrever primeiro)

- [X] T038 [P] [US4] e2e de celular: abas das quatro áreas com a atual destacada (`aria-current`), indicadores por aba (Minhas escalas, Pedidos de troca, Disponibilidade), endereços idênticos aos de antes, ações "Novo …" e "Gerenciar" só para quem gerencia, em `tests/e2e/navegacao-abas.spec.ts`
- [X] T039 [P] [US4] e2e de computador: abas por teclado (Tab/Enter) e ações da área, em `tests/e2e/navegacao-abas.computador.spec.ts`

### Implementação

- [X] T040 [US4] Verificar se os `revalidatePath` já usados em `src/app/(app)/minhas-escalas/acoes.ts`, `pedidos-de-troca/acoes.ts`, `disponibilidade/acoes.ts` e `aprovacoes/actions.ts` atualizam o indicador do casco sem recarregar; se **não**, aplicar `atualizarPendencias()` (T014) nessas ações; incluir o teste e2e "indicador diminui depois de responder" em `tests/e2e/navegacao-abas.spec.ts`
- [X] T041 [P] [US4] Criar `src/components/casco/AbasDeSecao.tsx` (cliente): `<nav aria-label>` com `abasDe(pathname)`, `aria-current="page"` + negrito e sublinhado de forma, `Indicador` por aba, rolagem lateral só da faixa em tela pequena; ações da área à direita (`acoesDaArea`)
- [X] T042 [US4] Encaixar `AbasDeSecao` no `CascoApp` abaixo do cabeçalho (só aparece nas telas que são aba, conforme o mapa)
- [X] T043 [P] [US4] Remover dos arquivos `src/app/(app)/minhas-escalas/page.tsx`, `src/app/(app)/informativos/page.tsx`, `src/app/(app)/informativos/arquivados/page.tsx`, `src/app/(app)/estudos/page.tsx` e `src/app/(app)/estudos/arquivados/page.tsx` os links manuais para a aba irmã ("Arquivados" etc.), agora feitos pelas abas; o seletor Próximas/Passadas de Minhas escalas **permanece**
- [X] T044 [US4] Garantir que as telas `/informativos/gerenciar` e `/estudos/gerenciar` não são mais caminho a partir da tela inicial nem do menu (só pela ação "Gerenciar" da área) e atualizar `tests/e2e/informativos-gestao.spec.ts` e `tests/e2e/estudos-gestao.spec.ts` para entrarem por essa ação

---

## Fase 7: História 5 — Centrais de ministério e do Louvor (Prioridade: P2)

**Objetivo**: páginas de ministério e do Louvor como centrais com poucas opções agrupadas.

**Teste independente**: contas de participante, líder e administrador conferem as opções e a profundidade.

### Testes (escrever primeiro)

- [X] T045 [P] [US5] e2e: página do ministério mostra só o que cada perfil pode usar (participante, líder do ministério, líder de outro ministério, administrador, quem não participa), grupos nomeados; central do Louvor com "Montar a escala" (Gerar, Conferência, Relatório) e "Configurar" (Regras, Limitações, Cadastros); regras mantêm ações secundárias dentro; em celular e computador, em `tests/e2e/centrais.spec.ts` e `tests/e2e/centrais.computador.spec.ts`

### Implementação

- [X] T046 [P] [US5] Criar `src/components/padroes/CentralDeArea.tsx` conforme [contracts/padroes-de-tela.md](contracts/padroes-de-tela.md) §2 (grupos com `h2`, cartões em grade, selos com texto)
- [X] T047 [US5] Reorganizar o topo de `src/app/(app)/ministerios/[id]/page.tsx` em grupos (Escalas, Escalas automáticas, Pessoas, Administração, Participar) conforme [contracts/navegacao.md](contracts/navegacao.md) §7, incluindo as opções diretas "Nova escala" (grupo Escalas) e "Gerar escalas" (grupo Louvor), que garantem as tarefas de referência de quem gerencia em ≤ 4 toques, mantendo as mesmas condições de visibilidade (`podeGerir`, `participa`, `temGeracao`) e **sem mudar nenhuma regra**
- [X] T048 [US5] Reorganizar `src/components/PainelLouvor.tsx` e `src/app/(app)/ministerios/[id]/louvor/page.tsx` em dois grupos (Montar a escala; Configurar) usando `CentralDeArea`, mantendo selos ("Em edição") e o aviso de participantes sem sexo
- [X] T049 [US5] Substituir os links "← Ministério" escritos à mão nas telas do Louvor, de regras e de escalas pelo botão Voltar do cabeçalho (T029) em `src/app/(app)/ministerios/[id]/louvor/**/page.tsx` e `src/app/(app)/ministerios/[id]/escalas/**/page.tsx`, sem alterar as ações secundárias de cada tela
- [X] T050 [US5] Conferir que nenhuma área passa de 7 opções no mesmo nível e que nenhuma tela fica a mais de 2 níveis abaixo de uma central sem trilha (testes da T007) e atualizar `tests/e2e/louvor-*.spec.ts` e `tests/e2e/regras-*.spec.ts` que dependem do painel antigo

---

## Fase 8: História 6 — Aproveitar a tela larga com padrões de tela (Prioridade: P1)

**Objetivo**: grade, tabela de trabalho, formulário em seções, leitura com lateral e confirmações com largura adequada; telas existentes migradas.

**Teste independente**: abrir as telas principais de cada área em 360, 768, 1280 e 1920 px.

### Testes (escrever primeiro)

- [X] T051 [P] [US6] e2e de computador (1280 e 1920 px): grade com mais de uma coluna nas listas de cartões; cabeçalho de tabela visível ao rolar (grade do Louvor, relatório, disponibilidade, usuários, aprovações); formulário em duas colunas; leitura com lateral e texto ≤ 44 rem; **sem rolagem horizontal** em nenhuma; em `tests/e2e/padroes-de-tela.computador.spec.ts`
- [X] T052 [P] [US6] e2e de celular e computador: redimensionar 1280 → 360 → 1280 com formulário de informativo preenchido preserva os valores; zoom 200% sem corte nem sobreposição, em `tests/e2e/padroes-de-tela.spec.ts`
- [X] T053 [P] [US6] Teste de texto que falha se aparecer largura de contêiner (`max-w-sm|md|lg|xl|2xl…|[…]`) em `src/` fora de `src/components/padroes/` e `src/components/casco/` (regra do contrato §3); ficam permitidos `max-w-none`, `max-w-full` e `max-w-prose`, que não definem coluna de página, em `tests/unit/sem-larguras-proprias.test.ts`

### Implementação dos padrões

- [X] T054 [P] [US6] Criar `src/components/padroes/Pagina.tsx` (variantes `padrao`, `estreita`, `leitura`)
- [X] T055 [P] [US6] Criar `src/components/padroes/GradeDeCartoes.tsx` (`ul` com `sm:grid-cols-2 xl:grid-cols-3`)
- [X] T056 [P] [US6] Criar `src/components/padroes/TabelaDeTrabalho.tsx` (rolagem própria e cabeçalho/primeira coluna fixos só a partir de `lg`; `scope`, `caption`)
- [X] T057 [P] [US6] Criar `src/components/padroes/FormularioEmSecoes.tsx` (`lg:grid-cols-2`, seções largas com `lg:col-span-2`)
- [X] T058 [P] [US6] Criar `src/components/padroes/LeituraComLateral.tsx` (coluna de texto ≤ 44 rem, lateral e mídia em `col-span-2`)
- [X] T059 [US6] Ajustar `src/components/AcaoComConfirmacao.tsx`, `MensagemErro.tsx` e os avisos (`AvisoSair.tsx`, `AvisoLimiteFixados.tsx`, `AvisoAfrouxar.tsx`) para texto com `max-w-prose` e botões empilhados em < `sm`, lado a lado a partir de `sm`, sem mudar textos nem comportamento

### Migração das telas (cada tarefa: trocar ajustes próprios pelo padrão; conferir em 360, 768, 1280 e 1920 px)

- [X] T060 [P] [US6] Listas de cartões em grade: `src/app/(app)/informativos/page.tsx`, `informativos/arquivados/page.tsx`, `estudos/page.tsx`, `estudos/arquivados/page.tsx`, `meus-ministerios/page.tsx`, `ministerios/page.tsx`, `minhas-escalas/page.tsx`, `pedidos-de-troca/page.tsx`, e `src/components/ListaParticipantes.tsx`
- [X] T061 [P] [US6] Tabelas e grades de trabalho com `TabelaDeTrabalho`: `src/components/TabelaDisponibilidade.tsx`, `GradeDisponibilidade.tsx`, `TabelaRelatorio.tsx`, `TabelaLimitacoes.tsx`, `ListaConferencia.tsx`, `VisaoPorData.tsx`, e as telas `src/app/(app)/usuarios/lista.tsx` e `src/app/(app)/aprovacoes/fila.tsx`; a grade de escalas do Louvor em `src/app/(app)/ministerios/[id]/louvor/gerar/page.tsx` e `src/components/ResultadoGeracao.tsx`
- [X] T062 [P] [US6] Formulários em seções: `src/components/FormularioInformativo.tsx`, `FormularioEstudo.tsx`, `EditorQuiz.tsx`, `FormularioRegra.tsx`, `FormularioRegraNova.tsx`, `FormularioEscala.tsx`, `FormularioConsulta.tsx` e o formulário de `src/app/(app)/ministerios/novo/formulario.tsx`, sem alterar campos, validações nem estado (o estado não pode ser perdido ao redimensionar)
- [X] T063 [P] [US6] Leitura com lateral: `src/components/LeituraInformativo.tsx`, `LeituraEstudo.tsx`, `QuizResponder.tsx`, `ResultadoQuiz.tsx` (metadados, selos e ações na lateral; vídeo e fotos de estudo em largura maior que o texto)
- [ ] T064 [P] [US6] Telas restantes da área logada (`conta`, `disponibilidade/[consultaId]`, `ministerios/[id]` seções de participantes, `estudos/gerenciar`, `informativos/gerenciar`, `louvor/regras/*`, `louvor/cadastros`) migradas para `Pagina` e os padrões que couberem
- [X] T065 [US6] Rodar `npm test` (inclui T053) e corrigir qualquer largura de contêiner restante em `src/` (hoje: `app/error.tsx`, `AvisoSair.tsx`, `TelaSituacao.tsx`, `CabecalhoPublico.tsx`, `informativos-publicos/layout.tsx`, `(legal)/layout.tsx`, `(publico)/layout.tsx`) até a lista ficar vazia fora de `padroes/` e `casco/`

---

## Fase 9: História 7 — Entrada, páginas públicas e telas de conta (Prioridade: P2)

**Objetivo**: telas de visitante e de situação da conta boas em computador.

**Teste independente**: como visitante e com contas pendente/recusada, em 360 e 1280 px.

### Testes (escrever primeiro)

- [X] T066 [P] [US7] e2e de computador: `/entrar`, `/cadastrar`, `/recuperar-senha`, `/redefinir-senha`, telas de situação, `/privacidade`, `/termos`, `/informativos-publicos` e um informativo público aproveitam a largura (duas áreas ou leitura com lateral), sem rolagem horizontal; axe sem violações sérias, em `tests/e2e/publicas.computador.spec.ts`
- [ ] T067 [P] [US7] Atualizar `tests/e2e/paginas-legais.spec.ts`, `entrar.spec.ts`, `cadastro.spec.ts`, `informativos-publicos-lista.spec.ts` e `informativos-publicos-leitura.spec.ts` se algum seletor depender da estrutura antiga

### Implementação

- [X] T068 [US7] `src/app/(publico)/layout.tsx`: a partir de `lg`, painel de marca à esquerda (nome da igreja e frase já existentes) e formulário à direita; em `xl`, `FormularioEmSecoes` no cadastro (`src/app/(publico)/cadastrar/formulario.tsx`)
- [X] T069 [P] [US7] `src/app/(situacao)/layout.tsx` e `src/components/TelaSituacao.tsx`: apresentação em computador (centralizada com limite, mesma hierarquia)
- [X] T070 [P] [US7] `src/app/(legal)/layout.tsx`, `privacidade/page.tsx` e `termos/page.tsx`: `LeituraComLateral` com a lateral levando à outra página legal e "Voltar ao app"
- [X] T071 [P] [US7] `src/app/informativos-publicos/layout.tsx`, `page.tsx`, `[id]/page.tsx`, `src/components/CabecalhoPublico.tsx`, `ItemInformativoPublico.tsx` e `LeituraInformativoPublico.tsx`: grade na lista pública e leitura com lateral; **sem alterar** o que é público, o cache nem o comportamento de retirada (ADR 0015)

---

## Fase 10: História 8 — Guia do projeto e verificação (Prioridade: P2)

**Objetivo**: documentação, ADR e verificação automática dentro do orçamento.

### Implementação

- [X] T072 [P] [US8] Escrever o guia curto `docs/navegacao-e-padroes.md`: o que é cada destino, regras de agrupamento (cabe no menu, na aba ou na central?), tabela padrão × tamanho de tela, como acrescentar uma tela nova na definição (onde mexer) e checklist de PR para tela nova
- [X] T073 [P] [US8] Registrar `docs/decisions/0020-navegacao-e-padroes-de-tela.md` (contexto, decisão e consequências das decisões R-01 a R-04 e R-10 de [research.md](research.md))
- [X] T074 [US8] Atualizar `docs/estrutura.md`: nova linha na tabela de pastas (`components/casco`, `components/padroes`, `lib/navegacao`), nova linha em "Onde fica cada área" (Navegação e casca) e nova linha em "Para esta tarefa, leia isto" (criar tela nova / mudar navegação), apontando para o guia; ajustar a frase "sem pasta por área" de `src/components/`
- [ ] T075 [US8] Atualizar `README.md` e `CONTRIBUTING.md` com o projeto Playwright de computador e a regra "tela nova ou alterada verificada em celular e computador"
- [ ] T076 [US8] Medir de novo (`scripts/auditoria/medir-telas.ts`, dados fictícios), salvar em `docs/auditoria/navegacao-depois.json` e comparar com a base (T003) em `docs/auditoria/navegacao-medicoes.md`; se o casco acrescentar tempo perceptível, abrir tarefa da função `resumo_pendencias()` (pesquisa R-07) **antes** de fechar a funcionalidade
- [ ] T077 [US8] Conferir o tempo total da CI contra a referência da T003 (teto +25%, CS-011); se passar, reduzir cenários duplicados entre os projetos em `tests/e2e/*.computador.spec.ts`

---

## Fase 11: Fechamento e itens transversais

- [X] T078 [P] Passar o axe (`@axe-core/playwright`) nas telas-chave em celular e computador (início, escalas, ministérios, informativos, estudos, quiz, menu aberto, entrar) e corrigir violações sérias, em `tests/e2e/acessibilidade.spec.ts` e `tests/e2e/acessibilidade.computador.spec.ts`
- [ ] T079 [P] Conferir só pelo teclado em computador (Tab, Shift+Tab, Enter, Esc): ordem lógica, foco visível, sem armadilha; resposta ao passar o mouse e descrição acessível em todos os clicáveis; alvos de toque ≥ 44 px (CS-008)
- [ ] T080 Rodar tudo: `npm run lint && npm run typecheck && npm test && npm run test:db && npm run test:integracao && npm run test:e2e` e anexar os resultados ao PR (pgTAP e integração **sem alteração**, como prova de que nenhuma permissão mudou, CS-007)
- [ ] T081 Executar o roteiro manual de [quickstart.md](quickstart.md) (13 passos e a tabela de tarefas de referência) com contas de administrador, líder e membro, e registrar o resultado na descrição do PR
- [ ] T082 Revisar o PR contra a constituição (princípios I a VII) e explicar de forma didática o conceito de teste usado (*teste de contrato da definição*) na descrição, conforme o princípio IV

---

## Dependências e ordem de execução

- **Fase 1** (T001–T004) → **Fase 2** (T005–T017) bloqueia todas as histórias.
- **US1** (casca e navegação) depende só da Fase 2. É o **MVP**: já entrega a navegação para celular e computador.
- **US2** (menu, voltar e trilha) depende de US1 (compartilham o `CascoApp`).
- **US3** (tela inicial) depende de US1 e US2 (os acessos que saem da tela inicial precisam já estar no menu e na navegação).
- **US4** (abas e gerenciar) depende de US1; deve vir antes do fim de US3 para o painel apontar às abas, mas os links funcionam sem elas.
- **US5** (centrais) depende da Fase 2 e do botão Voltar de US2 (T049).
- **US6** (padrões) depende de US1 (contêiner de largura) e pode andar em paralelo com US4 e US5, **exceto** nos arquivos em comum (`ministerios/[id]/page.tsx`, `minhas-escalas/page.tsx`, `informativos/page.tsx`, `estudos/page.tsx`, `louvor/gerar/page.tsx`): migrar esses depois de US4 e US5.
- **US7** depende dos componentes de US6 (T057, T058).
- **US8** e a Fase 11 vêm por último.

Dentro de cada história: testes primeiro (vistos falhando) → componentes → telas → atualização dos testes existentes.

## Oportunidades de paralelismo

- Fase 1: T002, T003 e T004 juntas.
- Fase 2: T005–T008 (testes) juntos; depois T010, T011, T012, T014, T016 e T017 juntas (arquivos diferentes), com T009 e T013 antes.
- US1: T018 e T019 juntas; T020 em paralelo com o início da T021.
- US6: T054–T058 (componentes) juntas; T060–T064 (migração de telas, grupos de arquivos disjuntos) juntas depois dos componentes.
- US7: T069, T070 e T071 juntas.
- US8: T072 e T073 juntas.

## Estratégia de implementação

1. **MVP** = Fases 1 a 4 (US1 + US2): cinco destinos fixos e menu da pessoa. A US1 sozinha **não** é publicável (Conta, Aprovações, Usuários e Sair ficariam sem caminho); o menu da US2 fecha essa lacuna.
2. **Entrega incremental sugerida (PRs pequenos, constituição)**: PR 1 = Fases 1–2 (definição, sem mudar tela); PR 2 = US1+US2+US3 (casca, menu, painel; não se separam sem perder acesso); PR 3 = US4+US5; PR 4 = US6; PR 5 = US7+US8+fechamento.
3. Cada PR passa lint, tipos, testes, pgTAP, integração e e2e, e confere **celular e computador** nas telas alteradas (quality gate).
4. Se a medição (T076) ou a CI (T077) estourarem o orçamento, tratar **antes** de abrir o PR final.

## Phase 9: Convergence

- [X] T083 Aplicar `atualizarPendencias()` nas ações que mudam pendências (responder escala, trocas, disponibilidade, decidir cadastros e pedidos) e cobrir com e2e "indicador diminui sem recarregar" per T040 (partial)
- [X] T084 Converter `FormularioInformativo` e `FormularioEstudo` ao padrão `FormularioEmSecoes` per T062 (partial)
- [X] T085 Escrever `tests/e2e/padroes-de-tela.computador.spec.ts` (grade em 1280/1920 px e redimensionar sem perder o digitado) per T051/T052 (missing)
- [X] T086 Escrever `tests/e2e/publicas.computador.spec.ts` (entrada em dois painéis, sem rolagem horizontal) per T066 (missing)
- [ ] T087 Converter os demais formulários longos (quiz, regra, cadastro em seções a partir de `xl`) ao padrão `FormularioEmSecoes` per T062/T068 (partial)
- [X] T088 Passar o axe (`tests/e2e/acessibilidade.computador.spec.ts`) nas telas-chave em celular e computador per T078 (missing)
- [ ] T089 Medir a base e o depois (`medir-telas`) e o tempo da CI per T003/T076/T077 (missing)
