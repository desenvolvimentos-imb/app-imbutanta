# Tarefas: Reorganizar a página do ministério (Escalas, Equipe e Ajustes)

**Entrada**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/rotas.md](contracts/rotas.md), [quickstart.md](quickstart.md)

**Formato**: `- [ ] T### [P?] [História?] Descrição com caminho`. `[P]` = pode andar em paralelo (arquivos diferentes, sem depender de tarefa aberta).

**Ordem das fases**: as telas de destino nascem **antes** de a raiz do ministério perder o que vai para elas. Por isso a ordem é Equipe (US4), Ajustes (US5), Escalas (US1), Gerar (US2), Resultado (US3) e, por último, os redirecionamentos e a remoção das telas antigas (US6). Nada é removido antes de existir o substituto. Não há mudança de banco: **nenhuma tarefa mexe em `supabase/`**.

## Fase 1: Preparação

- [x] T001 Reler `docs/navegacao-e-padroes.md`, `src/components/padroes/ListaDePessoas.tsx` e `src/components/base/FolhaDeAcoes.tsx`; ler em `node_modules/next/dist/docs/` a seção de `redirects` do `next.config` (comportamento da query string e do status) e anotar o achado em `specs/027-reorganizar-ministerio/research.md` (D4)
- [x] T002 Rodar a linha de base (`npm run typecheck`, `npm run lint`, `npm test`) e registrar o resultado em `specs/027-reorganizar-ministerio/relatorio-final.md` (seção "Antes")

## Fase 2: Fundação (bloqueia todas as histórias)

- [x] T003 [P] Criar `src/lib/ministerios/organizacao.ts` com as funções puras do `data-model.md`: `abasVisiveis`, `atencaoDoMinisterio`, `etiquetasDeAptidao`, `secoesDoPainel`, `consultaPreEscolhida`
- [x] T004 [P] Criar `tests/unit/ministerio-organizacao.test.ts` cobrindo T003: Ajustes só para quem gere; quem não participa não tem abas; atenção sem itens zerados; "Sem aptidões"; painel sem Louvor em ministério sem geração e tudo em leitura se desativado; consulta aberta mais recente, e `null` sem consulta aberta
- [x] T005 Em `src/lib/navegacao/definicao.ts`, acrescentar `ABAS_DO_MINISTERIO` (Escalas, Equipe, Ajustes, com `rotuloCurto` se precisar) e a função que monta os endereços a partir do id; comentar a regra de no máximo 3 abas
- [x] T006 Criar `src/components/AbasDoMinisterio.tsx` (servidor) usando `Segmentado`, recebendo `ministerioId`, `atual` e `abasVisiveis` (T003/T005); nome acessível completo, sem aba "Ajustes" para quem não gere
- [x] T007 [P] Criar `src/components/FaixaDeAtencao.tsx`: lista curta de links (vagas abertas, pedidos pendentes, consultas abertas), nada quando vazia, sem contador zero

**Ponto de controle**: `npm run typecheck && npm test` passam; nenhuma tela mudou ainda.

## Fase 3: História 4 — Equipe (uma tela para as pessoas)

**Meta**: gerenciar aptidões, papel, contato, remoção, pedidos e os dados do Louvor de cada pessoa sem sair da aba.
**Teste independente**: como líder do Louvor, marcar uma aptidão, promover alguém, criar um grupo familiar e aprovar um pedido, tudo em `/ministerios/[id]/equipe`; como participante, ver só leitura.

- [x] T008 [US4] Extrair de `src/components/EditorAptidoes.tsx` o formulário de uma pessoa (`FormularioDaPessoa`) como componente exportado sem o `<details>`, mantendo a ação `salvarAptidoes` e os nomes acessíveis; o editor antigo continua funcionando até T040
- [x] T009 [P] [US4] Exportar de `src/components/EditorGruposFamiliares.tsx` o `FormularioGrupo`, de `EditorDependencias.tsx` e de `EditorExcecoesAcumulo.tsx` os formulários reutilizáveis (pessoa fixa) sem alterar as ações de `louvor/acoes.ts`; trocar em `EditorExcecoesAcumulo` o texto "Cadastre as aptidões na tela de funções" por "no painel da pessoa, na Equipe"
- [x] T010 [P] [US4] Criar `src/components/SeloSexoInformado.tsx` ("Sexo informado" / "Sexo não informado"; nunca mostra o valor) com ícone e texto, sem depender só de cor
- [x] T011 [US4] Criar `src/components/PainelDaPessoa.tsx` (cliente): seções recolhíveis Aptidões, Papel e contato (promover/rebaixar, WhatsApp), Remover e, com geração, Grupo familiar, Dependências, Exceções de acúmulo e o selo de sexo, conforme `secoesDoPainel` (T003); botões que gravam usam `BotaoEnviar`/`AcaoComConfirmacao`
- [x] T012 [US4] Criar `src/components/ListaDaEquipe.tsx` (cliente) sobre `ListaDePessoas`: coluna de aptidões em etiquetas, coluna de contato (só gestão), filtros "Líderes" e (com geração) "Sem sexo informado", ações = `PainelDaPessoa`; só leitura sem `acoes` para participante
- [x] T013 [US4] Criar `src/components/PedidosDoMinisterio.tsx`: aviso "N pedidos de entrada" em `<details>` com `PedidosDeEntrada` de `src/app/(app)/aprovacoes/pedidos.tsx`; sem pedidos, nada aparece
- [x] T014 [US4] Criar `src/components/GerenciarFuncoes.tsx` (`<details>` "Gerenciar funções") envolvendo `EditorFuncoes`, e reaproveitar `BuscaPessoa` como "Adicionar pessoa"
- [x] T015 [US4] Criar `src/app/(app)/ministerios/[id]/equipe/page.tsx`: `exigirAcesso`, mesmas leituras de hoje em paralelo (`listarParticipantes`, `listarFuncoes`, `listarAptidoes`, contatos e pedidos só para quem gere, `listarDadosApoio` só com geração e gestão), `AbasDoMinisterio`, aviso de "sem sexo informado" (texto de `PainelLouvor`), `PedidosDoMinisterio`, `ListaDaEquipe`, `GerenciarFuncoes`; metadata "Equipe do ministério"
- [x] T016 [US4] Ajustar `revalidatePath` em `src/app/(app)/ministerios/[id]/funcoes/acoes.ts`, `.../actions.ts`, `.../louvor/acoes.ts` e `.../disponibilidade/acoes.ts` para incluir `/ministerios/${id}/equipe`
- [x] T017 [US4] Em `src/lib/navegacao/definicao.ts`, acrescentar a linha de `/ministerios/[id]/equipe` em `ROTAS` (rótulo "Equipe", área ministerios, pai `/ministerios`) e a forma do esqueleto em `src/lib/navegacao/forma-esqueleto.ts` (lista)
- [x] T018 [P] [US4] Criar `tests/e2e/equipe-painel.spec.ts` (celular): marcar aptidão e ver a etiqueta; promover/rebaixar; criar grupo, dependência e exceção pelo painel; aprovar pedido; selo de sexo; participante só lê; ministério sem geração sem campos do Louvor; ministério desativado só leitura (usar `tests/e2e/ajuda/listas.ts`)
- [x] T019 [P] [US4] Criar `tests/e2e/equipe.computador.spec.ts`: tabela com colunas, painel centralizado, teclado no painel

## Fase 4: História 5 — Ajustes

**Meta**: nome, descrição, regras de geração, exceções gerais e desativar em um só lugar.
**Teste independente**: administrador renomeia e desativa; líder não vê "Desativar"; participante não vê a aba.

- [x] T020 [US5] Criar `src/components/MaisDasRegras.tsx` (`<details>` "Mais" com Histórico, Importar, Exportar) e usá-lo em `src/app/(app)/ministerios/[id]/louvor/regras/page.tsx` no lugar dos três links da seção "Versão vigente"
- [x] T021 [US5] Criar `src/app/(app)/ministerios/[id]/ajustes/page.tsx`: só gestão (`notFound` para os demais), `AbasDoMinisterio`, `FormularioEditarMinisterio`, cartão "Regras de geração" (versão vigente, "Em edição", link para `/louvor/regras`) e `EditorExcecoesAcumulo` geral só com geração; para o administrador, desativar com o aviso de escalas futuras (mover a lógica de `page.tsx`) ou `FormularioReativarMinisterio`; ministério desativado em leitura
- [x] T022 [US5] Em `definicao.ts`, acrescentar `/ministerios/[id]/ajustes` em `ROTAS` e mudar `louvor/regras` (rótulo "Regras de geração", pai Ajustes); esqueleto de formulário em `forma-esqueleto.ts`
- [x] T023 [P] [US5] Criar `tests/e2e/ajustes-ministerio.spec.ts`: renomear, "Mais" nas regras, desativar e reativar como administrador, líder sem "Desativar", participante sem aba, ministério sem geração só com nome, descrição e desativar

## Fase 5: História 1 — Escalas (a raiz do ministério)

**Meta**: abrir o ministério e ver o que importa, com um único "Nova escala".
**Teste independente**: ministério com vaga aberta, pedido e consulta aberta; Louvor e outro sem geração.

- [x] T024 [US1] Criar `src/components/BotaoNovaEscala.tsx` (cliente): sem geração, link direto para `/escalas/nova`; com geração, abre `FolhaDeAcoes` com "Montar à mão" e "Gerar a partir da disponibilidade" (`/louvor/gerar`)
- [x] T025 [US1] Reescrever `src/app/(app)/ministerios/[id]/page.tsx` como aba Escalas: cabeçalho (nome, descrição, papel), `AbasDoMinisterio`, `FaixaDeAtencao`, `BotaoNovaEscala`, `Próximas | Passadas` e a grade de `CartaoEscala` (a lógica de `escalas/page.tsx`), link "Disponibilidade", cartão "Resultado do mês" (selo e vagas, só com geração); manter "Participar deste ministério" para quem não participa e o aviso de ministério desativado; **remover** da raiz participantes, pedidos e administração (já em Equipe e Ajustes)
- [x] T026 [US1] Ajustar os `revalidatePath` de `escalas/acoes.ts`, `disponibilidade/acoes.ts` e `pedidos-de-troca/acoes.ts` para a raiz do ministério (`/ministerios/${id}` já é revalidada; confirmar `?passadas`)
- [x] T027 [US1] Atualizar `ROTAS`: `/ministerios/[id]` rótulo "Escalas do ministério"; `escalas/nova` e `escalas/[escalaId]` com pai `MIN`; `disponibilidade` com pai `MIN`; a linha `${MIN}/escalas` só sai em T041 (junto com a página, para o teste `tests/unit/navegacao-rotas.test.ts` não falhar no meio)
- [x] T028 [P] [US1] Atualizar `.github/mapa-de-areas.json` (áreas "ministerios", "escalas" e "louvor": caminhos das telas novas e testes novos) e rodar `node scripts/ci/verificar-mapa.mjs`
- [x] T029 [US1] Criar `tests/e2e/ministerio-abas.spec.ts` (celular): faixa com três pendências e sem pendências; "Nova escala" com e sem geração; abas por papel (administrador, líder, participante, quem não participa); nenhum texto proibido (RF-005)
- [x] T030 [P] [US1] Atualizar os e2e que abrem a lista de escalas ou clicam nos cartões da central antiga: `tests/e2e/escala-montar-publicar.spec.ts`, `visibilidade-escalas.spec.ts`, `lider-acompanha.spec.ts`, `inicio-painel.spec.ts`, `disponibilidade-escala.spec.ts`, `ministerios-admin.spec.ts`, `participantes.spec.ts`, `visibilidade-ministerios.spec.ts`, `tarefas-de-referencia.computador.spec.ts`

## Fase 6: História 2 — Gerar a partir da disponibilidade

**Meta**: iniciar a geração em 2 toques, com a consulta já escolhida.
**Teste independente**: duas consultas abertas (a mais recente vem escolhida), nenhuma (oferece criar).

- [x] T031 [US2] Em `src/app/(app)/ministerios/[id]/louvor/gerar/page.tsx`: sem `?consulta=`, se `consultaPreEscolhida` achar uma, `redirect` para `?consulta=<id>`; "Escolher outra consulta" leva a `?escolher=1` (lista); renomear título para "Gerar a partir da disponibilidade"; `pai` = raiz do ministério
- [x] T032 [US2] Em `src/components/ResultadoGeracao.tsx` e `FormularioGeracao.tsx`, trocar "Gerar escalas" por "Gerar a partir da disponibilidade" onde for rótulo de destino e mostrar ali o resumo das limitações da geração (data e motivo) com o link "Ver limitações" (`/resultado?visao=limitacoes`)
- [x] T033 [P] [US2] Atualizar `tests/e2e/louvor-gerar.spec.ts` e `louvor-gerar-ministros.spec.ts` (caminho de entrada pela aba Escalas, consulta pré-escolhida, nova consulta quando não há) e criar o caso "sem consulta aberta"
- [x] T034 [P] [US2] Teste unitário de `consultaPreEscolhida` com datas iguais e consultas fechadas em `tests/unit/ministerio-organizacao.test.ts`

## Fase 7: História 3 — Resultado do mês

**Meta**: conferência, relatório e limitações numa só tela.
**Teste independente**: ministério com geração (as três visões) e sem geração (sem a seção).

- [x] T035 [US3] Extrair os corpos de `louvor/conferencia/page.tsx`, `louvor/relatorio/page.tsx` e `louvor/limitacoes/page.tsx` para componentes de servidor (`src/components/resultado/ConferenciaDoMes.tsx`, `RelatorioDoMes.tsx`, `LimitacoesDaGeracao.tsx`) sem mudar o que mostram
- [x] T036 [US3] Criar `src/app/(app)/ministerios/[id]/resultado/page.tsx`: só gestão e com geração (`notFound` senão), `Segmentado` com as 3 visões por `?visao=`, aviso de "sem sexo informado" com link para `/equipe` filtrada, selo da situação do mês
- [x] T037 [US3] `definicao.ts`: linha de `/ministerios/[id]/resultado` em `ROTAS` (pai raiz) e esqueleto (lista/tabela); remover as de conferência, relatório, limitações, cadastros e do painel só em T041
- [x] T038 [P] [US3] Atualizar `tests/e2e/louvor-conferencia.spec.ts` e `louvor-limitacoes-relatorio.spec.ts` para `/resultado`; criar caso sem geração
- [x] T039 [P] [US3] Atualizar `tests/e2e/louvor-cadastros.spec.ts` para o painel da pessoa (grupo, dependência, exceção, selo de sexo) e `louvor-acesso.spec.ts`, `funcoes-aptidoes.spec.ts`, `regras-exportar.spec.ts`, `regras-editar.spec.ts`, `regras-publicar.spec.ts`, `regras-nova.spec.ts` e `regras-importar.spec.ts` para os endereços e nomes novos

## Fase 8: História 6 — Redirecionamentos e remoção das telas antigas

**Meta**: nenhum endereço antigo quebra; nenhuma tela fantasma.

- [x] T040 [US6] Em `next.config.ts`, adicionar `redirects()` conforme `contracts/rotas.md` (307; query preservada, conferir no build)
- [x] T041 [US6] Remover `src/app/(app)/ministerios/[id]/escalas/page.tsx`, `funcoes/page.tsx`, `louvor/page.tsx`, `louvor/cadastros/page.tsx`, `louvor/conferencia/page.tsx`, `louvor/relatorio/page.tsx`, `louvor/limitacoes/page.tsx`; remover as linhas correspondentes de `ROTAS` e de `forma-esqueleto.ts`; remover `src/components/PainelLouvor.tsx`, `ListaSexoLeitura.tsx` (se sem uso), `EditorAptidoes.tsx` (a fila antiga) e `ListaParticipantes.tsx` quando nada mais os importar; ajustar `tests/unit/esqueletos-cobertura.test.ts`, `botoes-gravacao.test.ts` e `permissoes.test.ts` se citarem o que saiu; buscar em `src/` links e destinos de notificação (`href`, `destino`) para as telas removidas e apontar direto para as novas
- [x] T042 [US6] Criar `tests/e2e/ministerio-redirecionamentos.spec.ts`: cada endereço antigo como líder (chega ao destino, com `?passadas` e `?visao`) e como participante (destino de gestão responde "não encontrado")
- [x] T043 [P] [US6] Teste de varredura `tests/unit/ministerio-vocabulario.test.ts`: as frases proibidas do contrato não aparecem em `src/` (exceto comentários históricos e `next.config.ts`)

## Fase 9: Acabamento e documentação

- [x] T044 [P] Escrever `docs/decisions/0037-ministerio-em-abas.md` (contexto, decisão das 3 abas, endereços que ficam e a exceção à regra "mesmo nome na tela e por baixo", consequências)
- [x] T045 [P] Atualizar `docs/estrutura.md` (tabela de áreas e de tarefas), `docs/navegacao-e-padroes.md` (seção 1: Ministérios e abas do ministério; regra de agrupamento) e `README.md` se citar as telas antigas
- [ ] T046 Rodar `npm run lint`, `npm run typecheck`, `npm test`; `npm run test:db` e `npm run test:integracao` **inteiros** (sem mudança esperada); `npm run test:e2e` no build de produção; conferir 360, 1280 e 1920 px, zoom 200% e teclado nas abas, no painel e no "Mais"
- [ ] T047 Executar o `quickstart.md` ponta a ponta e registrar o resultado, os tempos e o que não foi verificado em `specs/027-reorganizar-ministerio/relatorio-final.md`

## Dependências

- Fase 2 antes de tudo. US4 (T008–T019) e US5 (T020–T023) antes de US1 (T025 remove da raiz o que elas assumem).
- US3 (T035–T039) antes de T041; US2 e US3 antes de US6.
- T040 só depois de existirem os destinos (T015, T021, T025, T036); T041 só depois de T040.
- T046 e T047 por último.

## Paralelismo

- Fase 2: T003, T004, T007 ao mesmo tempo (T005 antes de T006).
- US4: T009 e T010 ao mesmo tempo; T018 e T019 ao mesmo tempo.
- Atualização de testes e2e (T030, T033, T038, T039) é separável por arquivo.
- Documentação (T044, T045) em paralelo com os testes finais.

## Estratégia

1. Fundação, depois Equipe e Ajustes (as telas novas já funcionam com a central antiga ainda ali).
2. Trocar a raiz (US1), Gerar (US2) e Resultado (US3).
3. Redirecionar e remover (US6) só com tudo verde.
4. Escopo mínimo entregável: Fundação + US4 + US5 + US1 + US6 (as três abas e os redirecionamentos); US2 e US3 refinam o fluxo do Louvor e podem entrar logo em seguida no mesmo PR.

## Resumo

47 tarefas: preparação 2, fundação 5, US4 12, US5 4, US1 7, US2 4, US3 5, US6 4, acabamento 4.

## Phase 9: Convergence

- [x] T048 Repetir `npm run test:db`, `npm run test:integracao` e `npm run test:e2e:completo` num banco novo (`supabase db reset`, só com o aval de quem usa o banco local) e confirmar que as falhas de 177/178, avisos fixados/públicos, `seguranca-api`, notificações e `agenda-mes` não vêm desta feature per T046 (partial)
- [ ] T049 Conferir no navegador as três abas, o painel da pessoa e o Resultado do mês a 360, 1280 e 1920 px, com teclado e zoom de 200%, e registrar em `relatorio-final.md` per SC (visual) e T047 (partial)
- [ ] T050 Executar o `quickstart.md` ponta a ponta e anotar tempos e toques no `relatorio-final.md` per T047 (partial)
