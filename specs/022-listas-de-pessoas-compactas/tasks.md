---

description: "Lista de tarefas da funcionalidade Listas de Pessoas Compactas e Fáceis de Gerenciar"
---

# Tarefas: Listas de Pessoas Compactas e Fáceis de Gerenciar

**Entrada**: documentos de design em `specs/022-listas-de-pessoas-compactas/`

**Pré-requisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/ui-listas.md](contracts/ui-listas.md), [inventario-telas.md](inventario-telas.md), [quickstart.md](quickstart.md) e o [guia visual](../../docs/design/guia-visual.md).

**Testes**: INCLUÍDOS: regras puras (unitário, escrito antes e vermelho), e2e novos (celular e computador) e **atualização** dos e2e existentes que dependem de cartões. Telas só visuais: conferência manual descrita no PR (constituição IV).

**Organização**: fundação (regras e peças compartilhadas) e depois uma fase por história da spec: **US1** Participantes · **US2** Meus ministérios · **US3** Usuários e aprovações · **US4** demais listas · **US5** teclado, leitor de tela e celular.

## Formato: `[ID] [P?] [História] Descrição`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência incompleta)
- Texto de código, comentários e commits em pt-BR; comentários explicam o porquê
- **Antes de escrever página ou componente de Next**, consultar `node_modules/next/dist/docs/` (`params` e `searchParams` são `Promise`)
- **Dados fictícios apenas** (repositório público); **só tokens** do guia visual; responsivo **só por CSS** (nunca `matchMedia`); **não mudar nomes acessíveis** ([contracts/ui-listas.md](contracts/ui-listas.md)); **nenhuma migração**
- Comandos: `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `node scripts/ci/verificar-mapa.mjs`

## Fase 1: Preparação

- [X] T001 Ler `src/components/{AcaoComConfirmacao,AcaoWhatsApp,ListaParticipantes,FiltroEmFolha}.tsx`, `src/components/casco/MenuDaPessoa.tsx`, `src/components/padroes/{TabelaDeTrabalho,GradeDeCartoes}.tsx`, `src/components/base/{Etiqueta,Cartao,Icone}.tsx` e `docs/navegacao-e-padroes.md` (só leitura)
- [X] T002 Registrar a linha de base: rodar `npm run lint`, `npm run typecheck`, `npm test` e, se o Supabase local estiver de pé, os e2e das telas afetadas; anotar em `specs/022-listas-de-pessoas-compactas/relatorio-final.md` (criar)

## Fase 2: Fundação (bloqueia todas as histórias)

- [X] T003 [P] Escrever o teste (vermelho) `tests/unit/pessoas-lista.test.ts`: `semAcento`, `buscar` (acento e maiúscula), `filtrar`, `paginar` (passo e "restante"), garantindo que busca e filtro valem para todas as pessoas
- [X] T004 [P] Escrever o teste (vermelho) `tests/unit/resumo-ministerio.test.ts`: `resumirLideres` (0, 1, 2, 3 e muitos líderes; "A, B e mais N")
- [X] T005 Implementar `src/lib/pessoas/lista.ts` (`semAcento`, `buscar`, `filtrar`, `paginar`, `PASSO_TABELA = 20`, `PASSO_FILA = 10`) até T003 ficar verde
- [X] T006 [P] Implementar `src/lib/ministerios/resumo.ts` (`resumirLideres`) até T004 ficar verde
- [X] T007 [P] Criar `src/components/base/FolhaDeAcoes.tsx`: `<dialog>` com `showModal()`, título com o nome da pessoa, botão "Fechar", toque fora fecha, de baixo no celular (`max-h-[80dvh]`, cantos 28 px) e central no computador; foco devolvido ao botão que abriu; só tokens
- [X] T008 Criar `src/components/padroes/ListaDePessoas.tsx` conforme [contracts/ui-listas.md](contracts/ui-listas.md): tabela (`lg:`) em `TabelaDeTrabalho` com caption, `scope`, cabeçalho fixo; linhas compactas (`lg:hidden`) com "Ações de {nome}"; busca, filtro com `aria-pressed`, "Mostrar mais pessoas", estado vazio, "ninguém encontrado" com "Limpar busca", região `role="status"` "Mostrando N de M"; fecha a folha quando a lista nova chega; conteúdo da folha só montado quando aberta; `acoes(p, { emFolha, prefixo })`
- [X] T009 [P] Criar `src/components/padroes/FilaDeCartoes.tsx`: cartões (`GradeDeCartoes`) com busca a partir de 6 itens, "Mostrar mais" com nome próprio por fila, região de status, e opção de garantir que um item pedido (âncora) esteja visível
- [X] T010 Portão: `npm run lint`, `npm run typecheck`, `npm test` verdes

## Fase 3: História 1 — Participantes do ministério (P1) 🎯 MVP

**Meta**: tabela no computador, linha compacta e folha no celular, busca, filtro, contagem e "Mostrar mais".
**Teste independente**: ministério com 60 pessoas aberto como líder, participante e administrador em 360, 1280 e 1920 px.

- [X] T011 [US1] Escrever `tests/e2e/listas-de-pessoas.spec.ts` (celular): ministério de teste com 60 pessoas criado pelo admin; líder vê 20 linhas e "Mostrar mais pessoas", busca acha pessoa fora das 20, filtro "Líderes", "Ações de X" abre a folha com "Promover X a líder"/"Remover X", Esc fecha e devolve o foco, remover pede confirmação, participante comum não vê "Ações" nem contato, sem rolagem horizontal
- [X] T012 [US1] Reescrever `src/components/ListaParticipantes.tsx` sobre `ListaDePessoas`: colunas Nome, Papel, Contato (só se `contatos` tem telefone), Ações (Promover/Rebaixar, Remover com `AcaoComConfirmacao`, `AcaoWhatsApp`); filtro Todos/Líderes; erro das ações também em `topoDaFolha`; sem ações para quem não gere
- [X] T013 [US1] Em `src/app/(app)/ministerios/[id]/page.tsx`, manter o título "Participantes (N)" com a contagem total e passar o necessário; adaptar `src/components/BuscaPessoa.tsx` para linhas compactas com "Adicionar {nome}" (mesmos nomes) e distinguir o rótulo da busca da lista (`Buscar nos participantes`; o rótulo da busca da lista é propriedade de `ListaDePessoas`, e a busca de adicionar mantém "Buscar pessoa por nome")
- [X] T014 [US1] Escrever `tests/e2e/listas-de-pessoas.computador.spec.ts`: em 1280 e 1920 px a tabela aparece com cabeçalho fixo, sem faixas vazias e sem rolagem da página, ações em linha com os mesmos nomes acessíveis; participante comum sem coluna de ações nem contato
- [X] T015 [US1] Atualizar `tests/e2e/participantes.spec.ts`, `papeis.spec.ts`, `visibilidade-ministerios.spec.ts`, `whatsapp-lider.spec.ts`, `centrais*.spec.ts`, `acessibilidade*.spec.ts`, `identidade-visual*.spec.ts` e `tarefas-de-referencia.computador.spec.ts` (só o que depender das listas) para a nova apresentação (abrir "Ações de X" no celular; linha da tabela no computador), sem enfraquecer as verificações
- [X] T016 [US1] Portão: lint, typecheck, `npm test` e os e2e de US1 verdes

## Fase 4: História 2 — Meus ministérios (P1)

**Meta**: cartão-resumo de tamanho constante.
**Teste independente**: ministérios de 3 e de 60 pessoas lado a lado.

- [X] T017 [US2] Criar `src/components/CartaoResumoMinisterio.tsx` (nome, descrição, etiqueta de papel, "N pessoas", líderes via `resumirLideres`, link "Abrir {nome}" esticado sobre o cartão) e usá-lo em `src/app/(app)/meus-ministerios/page.tsx`, enviando ao cartão só `{ quantidade, lideres }`
- [X] T018 [US2] Atualizar `tests/e2e/meus-ministerios.spec.ts` e acrescentar a esta o caso de 60 pessoas: mesma altura de cartão, "e mais N", link leva à página do ministério onde o colega aparece
- [X] T019 [US2] Portão: lint, typecheck, `npm test` e e2e de US2 verdes

## Fase 5: História 3 — Usuários e aprovações (P2)

**Meta**: Usuários em tabela/linha compacta; filas em cartão com busca e "Mostrar mais".

- [X] T020 [US3] Reescrever `src/app/(app)/usuarios/lista.tsx` sobre `ListaDePessoas` por grupo (contagem no título): Nome e email, Papel, Sexo, Contato, Ações (select "Papel de {nome}" + "Alterar papel de {nome}", "Remover acesso de {nome}", "Reaprovar {nome}", "Restaurar acesso de {nome}", WhatsApp); filtro de papel em "Aprovados"; ids com prefixo por contexto
- [X] T021 [P] [US3] Reescrever `src/app/(app)/aprovacoes/fila.tsx` e `src/app/(app)/aprovacoes/pedidos.tsx` sobre `FilaDeCartoes` (mesmo cartão, mesmos botões e textos, "Mostrar mais cadastros"/"Mostrar mais pedidos")
- [X] T022 [US3] Atualizar `tests/e2e/aprovacao.spec.ts`, `aprovacao-por-lider.spec.ts`, `ministerios-admin.spec.ts` `whatsapp-lider.spec.ts` e `papeis.spec.ts` (partes de Usuários); acrescentar a `listas-de-pessoas.spec.ts` o caso de 25 pendências (10 + Mostrar mais, busca) e de 80 usuários
- [X] T023 [US3] Portão: lint, typecheck, `npm test` e e2e de US3 verdes

## Fase 6: História 4 — Demais listas (P2)

- [X] T024 [P] [US4] Reescrever `src/components/ListaSexoLeitura.tsx` sobre `ListaDePessoas` (só leitura: Nome, Sexo/"ainda não informado pela pessoa") e ajustar `tests/e2e/louvor-cadastros.spec.ts`
- [X] T025 [P] [US4] Reescrever `src/components/EditorAptidoes.tsx` e `src/components/PreencherResposta.tsx` como linhas `<details>` dentro de `FilaDeCartoes` (nome na linha; formulário ao abrir; mesmos nomes "Salvar aptidões de {nome}" e "Salvar respostas de {nome}"); a fila expande para mostrar a pessoa do hash `#corrigir-<id>`; ajustar `tests/e2e/funcoes-aptidoes.spec.ts` e `disponibilidade-preencher.spec.ts`
- [X] T026 [US4] Em `src/components/TabelaDisponibilidade.tsx` (via `GradeDisponibilidade.tsx`), acrescentar busca por nome e "Mostrar mais" nas linhas de pessoas sem alterar totais por data/função (calculados sobre todas); ajustar `tests/e2e/disponibilidade-grade.spec.ts`
- [X] T027 [US4] Reexaminar o código à procura de outra tela que liste várias pessoas com o mesmo problema (`grep` por `participantes`, `.map` de pessoas em `src/app` e `src/components`); alterar o que achar e completar `inventario-telas.md`
- [X] T028 [US4] Portão: lint, typecheck, `npm test` e e2e de US4 verdes

## Fase 7: História 5 — Teclado, leitor de tela e celular (P2)

- [X] T029 [US5] Acrescentar às especificações novas: percurso só por teclado (busca → filtro → linhas → ações) com foco visível, Esc na folha devolvendo o foco, axe sem violações, nenhuma rolagem horizontal em 360 px em todas as telas do inventário e todo botão de ação a no máximo dois toques
- [X] T030 [US5] Conferir nomes acessíveis: teste que lista os nomes de [contracts/ui-listas.md](contracts/ui-listas.md) e falha se algum sumir; corrigir o que faltar

## Fase 8: Acabamento e registro

- [X] T031 [P] Registrar a área no `.github/mapa-de-areas.json` (código das telas e peças novas; e2e novos) e rodar `node scripts/ci/verificar-mapa.mjs`
- [X] T032 [P] Escrever `docs/decisions/0031-listas-de-pessoas-compactas.md` (contexto, decisão, consequências) e atualizar `docs/estrutura.md` (tabela de áreas e de tarefas) e `docs/navegacao-e-padroes.md` (como usar `ListaDePessoas`, `FilaDeCartoes`, `FolhaDeAcoes`)
- [X] T033 Conferência final: `npm run lint`, `npm run typecheck`, `npm test`, e2e das áreas tocadas (e completo se possível), testes `sem-cores-antigas` e `tokens-contraste`; preencher `relatorio-final.md` com resultados, o que não pôde ser verificado e a conferência manual por tela
- [X] T034 Verificar que nada no banco mudou (`git diff develop --stat -- supabase` vazio) e que nenhum nome acessível existente sumiu

## Dependências

- Fase 2 bloqueia todas as outras. T005 depende de T003; T006 de T004; T008 de T005 e T007; T009 de T005.
- US1 e US2 são independentes entre si; US3 e US4 dependem só da Fase 2; US5 depende de US1 a US4; Fase 8 por último.
- Paralelos: T003/T004; T007/T009 (após T005); T021/T024/T025; T031/T032.

## Estratégia

MVP = Fase 2 + US1 (a tela onde o problema é maior). Depois US2, US3, US4 e US5 em sequência, cada uma com portão verde antes da seguinte.

## Phase 9: Convergence

- [X] T035 Acrescentar a `tests/e2e/listas-de-pessoas.spec.ts` o caso de 25 cadastros pendentes e 25 pedidos de entrada (10 cartões, "Mostrar mais cadastros"/"Mostrar mais pedidos", busca por nome) per US3/AC3 (partial)
- [X] T036 Acrescentar a `tests/e2e/listas-de-pessoas.spec.ts` busca e "Mostrar mais" no sexo dos participantes do Louvor e nas linhas da grade de disponibilidade (≥ 21 pessoas) per US4/AC1 e US4/AC2 (partial)
- [X] T037 Acrescentar a `tests/e2e/listas-de-pessoas.spec.ts` que o toque fora da folha de ações a fecha e devolve o foco, e a medição da altura da seção de participantes no celular (SC-002) per RF-015 e SC-002 (partial)
