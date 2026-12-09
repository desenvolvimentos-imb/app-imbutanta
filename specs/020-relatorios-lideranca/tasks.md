---

description: "Lista de tarefas da funcionalidade Relatórios para a Liderança"
---

# Tarefas: Relatórios para a Liderança

**Entrada**: documentos de design em `specs/020-relatorios-lideranca/`

**Pré-requisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Testes**: INCLUÍDOS e obrigatórios (permissões e privacidade são áreas de teste obrigatório, princípio IV). Cada teste de banco novo é escrito **antes** da regra e visto **vermelho** antes de ficar verde. As regras são **R-T1 a R-T12** e as sabotagens **S1 a S5** de [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md).

**Organização**: por história de usuário ([spec.md](spec.md)). A Fase 2 (fundação do banco e da tela) bloqueia todas.

## Formato: `[ID] [P?] [História] Descrição`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[USn]**: história a que a tarefa pertence
- Texto de código, comentários e commits em pt-BR; comentários explicam o porquê
- **Antes de escrever página, rota ou componente**, consultar `node_modules/next/dist/docs/` (regra do `AGENTS.md`): `params` e `searchParams` são `Promise`
- **Dados fictícios apenas** (o repositório é público)
- Comandos: `npm test`, `npm run test:db`, `npm run test:integracao`, `npm run test:e2e`, `npm run typecheck`, `npm run lint`

## Migrações (nunca editar uma existente)

| Arquivo | Conteúdo | Tarefa |
|---|---|---|
| `20261213120001_relatorios_saidas.sql` | `saidas_ministerio`, gatilho, RLS fechada | T005 |
| `20261213120002_relatorios_acesso.sql` | `exigir_acesso_relatorio`, `validar_periodo_relatorio` | T006 |
| `20261213120003_relatorios_escalas.sql` | `relatorio_resumo`, `relatorio_pendencias` | T011 |
| `20261213120004_relatorios_detalhes.sql` | `relatorio_equilibrio`, `relatorio_disponibilidade`, `relatorio_estudos` | T016, T024, T026 |
| `20261213120005_relatorios_visao_geral.sql` | `relatorio_visao_geral` | T028 |

Se a execução mostrar que uma migração precisa de ajuste **antes de qualquer commit com ela aplicada em produção**, ela pode ser reescrita; depois de mesclada, só migração nova.

## Fase 1: Preparação

- [X] T001 Ler `src/lib/navegacao/definicao.ts` (`ITENS_DO_MENU`, `ROTAS`), `src/lib/auth/sessao.ts`, `src/lib/supabase/server.ts`, `src/lib/progresso/{consultas,limites}.ts`, `src/components/padroes/{Pagina,GradeDeCartoes,TabelaDeTrabalho}.tsx`, `src/components/casco/MenuDaPessoa*.tsx`, `src/app/(app)/aprovacoes/page.tsx`, `src/lib/meus-dados/registro.ts`, `src/app/(legal)/privacidade/page.tsx`, `docs/navegacao-e-padroes.md` e as migrações `20261123120009_pedidos_troca.sql` e `20261120120003_acesso_ministerios.sql` (só leitura; nada a editar)
- [X] T002 [P] Criar `src/lib/relatorios/periodo.ts` (`PERIODOS`, `calcularPeriodo(chave, hoje, personalizado?)` devolvendo `{de, ate}` em `AAAA-MM-DD` no fuso `America/Sao_Paulo`; "Últimos 3 meses" = mês atual e dois anteriores; `validarPersonalizado` recusa datas inválidas, invertidas e mais de 366 dias com mensagem que diz o limite) e `tests/unit/relatorios-periodo.test.ts` escrito **antes** (vermelho) e depois verde (RF-022, CS-008)
- [X] T003 [P] Criar `src/lib/relatorios/percentual.ts` (`percentual(parte, total)` devolve `null` sem base; `formatarPercentual`) e `src/lib/relatorios/texto.ts` (nomes e fórmulas dos números: "vagas preenchidas ÷ vagas totais das escalas publicadas" etc., "nada neste período", "poucas pessoas para exibir totais", aviso "os números não comparam o valor dos ministérios", nota "saídas contadas desde a ativação dos relatórios", mensagens de erro) e `tests/unit/relatorios-texto.test.ts` (nunca "0%" sem base; todo número tem fórmula) (RF-023, RF-024)
- [X] T004 [P] Criar `src/lib/relatorios/tipos.ts` (tipos de `Resumo`, `Pendencia`, `ConsultaDisp`, `Estudos`, `Equilibrio`, `VisaoGeral`, `Escopo`) espelhando [contracts/banco-rpc.md](contracts/banco-rpc.md)

## Fase 2: Fundação (bloqueia todas as histórias)

- [X] T005 Escrever `supabase/tests/161_relatorios_acesso.test.sql` (R-T1 a R-T5, R-T9: participante, LA, LAB, ADM, LX, ministério desativado, `anon`; `saidas_ministerio` sem coluna de pessoa e ilegível pela API; erro igual para inexistente e alheio), ver **vermelho**; depois criar `supabase/migrations/20261213120001_relatorios_saidas.sql` (tabela `saidas_ministerio(id, ministerio_id, saiu_em date)` **sem pessoa**, índice, RLS ligada **sem política e sem grant**, gatilho `after delete` em `participacoes_ministerio` com `security definer` gravando `hoje_sp()`)
- [X] T006 Criar `supabase/migrations/20261213120002_relatorios_acesso.sql`: `exigir_acesso_relatorio(p_ministerio uuid)` e `validar_periodo_relatorio(p_de, p_ate)` conforme [contracts/banco-rpc.md](contracts/banco-rpc.md); `revoke … from public, anon`; deixar T005 **verde** (a parte que depende das funções de dados fica para as migrações seguintes: marcar no teste com `skip` o que ainda não existe e retirar o `skip` ao fim da respectiva história)
- [X] T007 [P] Criar `src/lib/relatorios/consultas.ts`: funções `buscarResumo`, `buscarPendencias`, `buscarDisponibilidade`, `buscarEstudos`, `buscarEquilibrio`, `buscarVisaoGeral` (chamam as funções `relatorio_*` pelo cliente do servidor, mapeiam o erro `sem_permissao`/`nao_encontrado` para uma classe `ErroSemAcessoRelatorio` e o resto para `ErroConsultaRelatorios`); **sem regra de acesso aqui** (o banco decide); `buscarEquilibrio` fica **sozinha em `src/lib/relatorios/equilibrio.ts`** (RF-014, R3 do plano)
- [X] T008 Criar `src/app/(app)/relatorios/dados/route.ts` (GET): lê `escopo`, `periodo`, `de`, `ate`, `bloco`; calcula o período com `periodo.ts`; para um ministério, `resumo` chama `buscarResumo` e `detalhes` chama pendências, disponibilidade, estudos e equilíbrio; para o escopo `todos` (só administrador), `resumo` chama `buscarVisaoGeral` (a tabela é o resumo) e `detalhes` devolve vazio; `Cache-Control: no-store`; 404 igual para sem permissão e inexistente, 400 para período inválido, 500 genérico; **nenhum log** de escopo, pessoa ou período (RF-002, RF-026)
- [X] T009 [P] Criar `src/lib/relatorios/escolha.ts` (`lerEscolha`, `gravarEscolha`, `validarEscolha(escolha, escoposPermitidos)` com `localStorage` e chave `imbutanta:relatorios:escolha`; escolha não permitida ou corrompida volta ao padrão) e `tests/unit/relatorios-escolha.test.ts` (liderança perdida, JSON inválido, escopo `todos` para não administrador) (RF-022, D7)
- [X] T010 Registrar a navegação: em `src/lib/navegacao/definicao.ts` acrescentar o item "Relatórios" em `ITENS_DO_MENU` (`quem: "decide"`, depois de "Pedidos e aprovações") e a rota `/relatorios` em `ROTAS` (rótulo "Relatórios", área `null`, pai `/inicio`; as filhas `imprimir`); **não** acrescentar regra em `src/lib/auth/permissoes.ts` (a página usa `notFound()`); ajustar os testes de navegação existentes que contam itens/rotas **somente se falharem por contagem** e rodar `npm test` (RF-001, D10)

## Fase 3: História 1 - Líder acompanha as escalas (P1) 🎯 MVP

**Meta**: a tela "Relatórios" para um ministério mostra escalas, vagas, respostas, trocas e pendências dos próximos 14 dias.

**Teste independente**: com dados fictícios do pgTAP e do e2e, conferir cada número contra a contagem esperada e o atalho para a escala.

- [X] T011 [US1] Escrever `supabase/tests/162_relatorios_escalas.test.sql` (R-T11, R-T12: dados mínimos e conhecidos: escalas publicadas/canceladas/rascunho, vagas preenchidas e vazias, respostas confirmadas/pendentes/recusadas, pedidos de todas as situações, escala fora do período, escala sem vagas, percentual sem base `null`, 367 dias `periodo_invalido`, mesmos números para LA e ADM, pendências nos próximos 14 dias e nenhuma além), ver **vermelho**; depois criar `supabase/migrations/20261213120003_relatorios_escalas.sql` com `relatorio_resumo` (escalas, vagas, respostas, trocas, pessoas: ativos, pedidos pendentes, entradas por `desde`, saídas por `saidas_ministerio`, `saidas_desde`) e `relatorio_pendencias`, regras de contagem do [data-model.md](data-model.md); `stable`, `security definer`, porta e período no início
- [X] T012 [P] [US1] Criar `src/components/CartaoNumero.tsx` (nome, valor, texto da fórmula, estado "nada neste período"; símbolo + texto para variações e alertas, nunca só cor) e `src/components/BarraPercentual.tsx` (barra em CSS com `role="img"` e texto, sempre ao lado do número) (RF-023, RF-028, RF-030)
- [X] T013 [P] [US1] Criar `src/components/TabelaEmpilhavel.tsx` (tabela no computador; lista empilhada no celular via CSS, sem rolagem horizontal, com `<caption>` e cabeçalhos) usado por pendências, disponibilidade, estudos e visão geral (RF-029)
- [X] T014 [US1] Criar `src/components/PainelRelatorios.tsx` (cliente): estado de escopo e período, `fetch` do bloco `resumo` e depois `detalhes`, contador de pedidos (resposta antiga descartada), `aria-live="polite"` na troca, falha mantém a tela anterior com "Tentar de novo", esqueleto enquanto carrega; seções Escalas (cartões + barras + tabela de pendências com link `/ministerios/[id]/escalas/[escalaId]`) (RF-011, RF-022, RF-026)
- [X] T015 [US1] Criar `src/components/FiltrosRelatorio.tsx` (escopo em `select` com rótulo, período em `select` e, no "Personalizado", dois `input type="date"` com rótulo e mensagem do limite de 12 meses; carrega e grava a escolha por `escolha.ts`) e `src/app/(app)/relatorios/page.tsx` (servidor: `notFound()` para quem não decide; lista os escopos permitidos com `ministerios_que_lidero()` ou todos os ministérios ativos para o administrador; renderiza `PainelRelatorios`) (RF-001, RF-002, RF-022)

## Fase 4: História 2 - Equilíbrio das escalas (P1)

**Meta**: lista nominal em ordem alfabética só na tela, nunca nas saídas.

**Teste independente**: lista correta e ordenada, ausente da planilha, impressão e visão geral.

- [X] T016 [US2] Escrever `supabase/tests/163_relatorios_equilibrio.test.sql` (R-T6, R-T7, S3: só `nome` e `vezes`, ordem alfabética sem acento, pessoa com 0, ministério obrigatório, escalas não publicadas não contam, quem saiu do ministério não aparece, varredura de colunas devolvidas sem sexo/telefone/id), ver **vermelho**; depois acrescentar `relatorio_equilibrio` em `supabase/migrations/20261213120004_relatorios_detalhes.sql` (criar o arquivo aqui; T021 e T024 acrescentam as demais funções)
- [X] T017 [US2] Criar `src/components/EquilibrioEscalas.tsx` (lista alfabética "Nome — N vezes"; texto de finalidade "para conferir se a distribuição está justa"; sem ordenação por coluna, sem destaque, sem "mais/menos"; ausente no escopo "Todos") e ligá-lo ao `PainelRelatorios` a partir do bloco `detalhes` (RF-012, RF-013)
- [X] T018 [P] [US2] Criar `tests/unit/relatorios-sem-nomes.test.ts`: lê o código-fonte e confere que `csv.ts`, `src/app/(app)/relatorios/planilha/route.ts` e `src/app/(app)/relatorios/imprimir/page.tsx` **não importam** `equilibrio.ts` nem `EquilibrioEscalas` (R3, RF-014)

## Fase 5: História 6 - Escolher, lembrar, baixar e imprimir (P1)

**Meta**: trocar período, lembrar a escolha, planilha e impressão sem nomes.

**Teste independente**: baixar o CSV e imprimir e conferir que os números batem com a tela e que não há nomes.

- [X] T019 [P] [US6] Criar `src/lib/relatorios/csv.ts` (`montarCsv(dados)`: UTF-8 com BOM, separador `;`, aspas duplicadas, célula iniciada por `= + - @` protegida; seções Escalas, Pendências (data, evento e contagens), Disponibilidade, Pessoas, Estudos/Trilhas/Quiz e Visão geral; nota das saídas) e `tests/unit/relatorios-csv.test.ts` (sem nomes, proteção de fórmula, acentos) (RF-025)
- [X] T020 [US6] Criar `src/app/(app)/relatorios/planilha/route.ts` (GET, mesmas funções e período; 404 igual ao de `dados`; `Content-Disposition` com `relatorio-<escopo>-<de>-<ate>.csv`) e `src/app/(app)/relatorios/imprimir/page.tsx` (+ `src/components/BotoesSaidaRelatorio.tsx` com "Baixar planilha" e "Imprimir / salvar em PDF"; a impressão usa `@media print`, sem casco, sem equilíbrio, mesmos números; como a página fica sob o layout `(app)`, ocultar casco, menus e botões em `@media print` e na própria tela mostrar só o conteúdo do relatório; conferir no e2e que nenhum item do casco é visível) (RF-025, RF-027)

## Fase 6: História 7 - Quem vê o quê e privacidade (P1)

**Meta**: acesso fechado no banco, nada novo sobre pessoas, privacidade atualizada.

**Teste independente**: contas fictícias tentam cada escopo por tela e pelo servidor; `meus_dados()` igual ao de antes.

- [X] T021 [US7] Escrever `tests/integration/relatorios-acesso-api.test.ts` (sessões reais de P, LA, LAB, ADM, LX: cada função por `rpc`, mesmo erro para inexistente e alheio, `anon` negado, `saidas_ministerio` ilegível, S1 a S5 descritos como comentário e verificados nos pgTAP) e `tests/e2e/relatorios-acesso.spec.ts` (participante vê página inexistente em `/relatorios`, `/relatorios/dados`, `/relatorios/planilha`, `/relatorios/imprimir`; menu sem o item; líder sem o ministério alheio no seletor; líder perde a liderança e a escolha lembrada é ignorada) (RF-002, RF-003)
- [X] T022 [P] [US7] Atualizar `src/lib/meus-dados/registro.ts` classificando `saidas_ministerio` como não pessoal (justificativa: só ministério e data, sem pessoa), rodar `tests/unit/meus-dados/registro*.test.ts` e criar `supabase/tests/166_relatorios_sem_pessoas.test.sql` (R-T9, R-T10: `meus_dados()` igual ao de antes para uma conta de teste; nenhuma tabela nova com coluna `perfil_id`/`pessoa_id`; nenhuma função `relatorio_*` devolve sexo/telefone; nenhum log de consulta) (RF-004, RF-005)
- [X] T023 [US7] Atualizar `src/app/(legal)/privacidade/page.tsx` com duas frases: finalidade do "equilíbrio das escalas" (conferir se a distribuição das escalas é justa, visível só a quem já vê essas escalas) e "o app não registra quem consultou relatórios"; **nada mais muda** na página; ajustar o teste da página de privacidade, se houver (RF-006)

## Fase 7: História 3 - Disponibilidade e pessoas (P2)

**Meta**: consultas abertas e encerradas com percentual e faltantes; pessoas do ministério.

**Teste independente**: consultas e movimentação fictícias, totais e atalhos conferidos.

- [X] T024 [US3] Escrever `supabase/tests/164_relatorios_disponibilidade_pessoas.test.sql` (R-T11: consulta aberta e encerrada, percentual respondido, faltam só nas abertas, consulta criada antes e fechada dentro do período, ativos, pedidos pendentes, entradas por `desde`, saída registrada pelo gatilho ao remover participante), ver **vermelho**; depois acrescentar `relatorio_disponibilidade` em `20261213120004_relatorios_detalhes.sql`
- [X] T025 [US3] Em `PainelRelatorios.tsx`, acrescentar as seções Disponibilidade (tabela com consulta, aberta/encerrada, % respondido, faltam e link `/ministerios/[id]/disponibilidade/[consultaId]`) e Pessoas do ministério (cartões: ativos, pedidos pendentes, entradas, saídas com a nota "contadas desde a ativação") (RF-015, RF-016)

## Fase 8: História 4 - Estudos, trilhas e quiz (P2)

**Meta**: totais por estudo, trilha e quiz com limiar de 5, sem nomes.

**Teste independente**: estudos, trilhas e quizzes com menos e com mais de cinco pessoas com acesso.

- [X] T026 [US4] Escrever `supabase/tests/165_relatorios_estudos.test.sql` (R-T8, S4: menos de 5 → só `suficiente:false`; 5 ou mais → totais; arquivado e rascunho fora; quiz exige 5 com acesso e as regras do `resumo_quiz`; estudos da igreja fora do relatório de ministério; nenhuma lista de pessoas), ver **vermelho**; depois acrescentar `relatorio_estudos` (volátil, chama `totais_conclusao_estudo`, `totais_conclusao_trilha`, `resumo_quiz`; máximo 100 de cada) em `20261213120004_relatorios_detalhes.sql`
- [X] T027 [US4] Em `PainelRelatorios.tsx`, acrescentar a seção Estudos, trilhas e quiz (tabelas "N de M concluíram" ou "poucas pessoas para exibir totais"; quiz com tentativas e pontuação média) (RF-017, RF-018, RF-019)

## Fase 9: História 5 - Visão geral (P2)

**Meta**: tabela de todos os ministérios, alfabética, ordenável por escolha da pessoa, sem destaque.

**Teste independente**: vários ministérios fictícios; ordem inicial alfabética; ordenar por coluna; aviso visível.

- [X] T028 [US5] Escrever `supabase/tests/167_relatorios_visao_geral.test.sql` (R-T2, R-T3, R-T11: só administrador; um ministério ativo por linha, alfabética, desativados fora; números conferem), ver **vermelho**; depois criar `supabase/migrations/20261213120005_relatorios_visao_geral.sql` com `relatorio_visao_geral`
- [X] T029 [US5] Criar `src/components/VisaoGeralMinisterios.tsx` (tabela alfabética inicial; botões de ordenar por coluna dentro do cabeçalho, com `aria-sort`, e "Voltar à ordem alfabética"; sem destaque, sem posição, sem cor de melhor/pior; aviso "os números não comparam o valor dos ministérios") e ligar ao `PainelRelatorios` quando o escopo é `todos`; o bloco `detalhes` do escopo `todos` chama `buscarVisaoGeral` (RF-020, RF-021)

## Fase 10: História 8 - Celular, computador, acessibilidade e desempenho (P2)

- [X] T030 [US8] Revisar o CSS de `PainelRelatorios`, `CartaoNumero` e `TabelaEmpilhavel`: cartões empilhados no celular e em grade no computador, tabelas sem esticar linhas, foco visível, alvos de toque ≥ 48 px, sem rolagem horizontal a 360 px (RF-029, RF-030)
- [X] T031 [US8] Escrever `tests/e2e/relatorios-uso.spec.ts` (líder: abrir pelo menu em 2 toques, trocar período sem recarregar, "Personalizado" com mais de 12 meses recusado, escolha lembrada após recarregar, falha simulada mantém a tela e "Tentar de novo", planilha sem nomes, impressão sem nomes, administrador na visão geral com ordenar por coluna, celular 360 px sem rolagem lateral, axe sem violações, só teclado) (CS-001, CS-005, CS-009)
- [X] T032 [P] [US8] Medir com `scripts/auditoria/` ou `console.time` o tempo do bloco `resumo` com 12 meses de dados fictícios gerados no teste (CS-008: ≤ 2 s) e registrar o número em `specs/020-relatorios-lideranca/relatorio-final.md`

## Fase 11: Acabamento

- [X] T033 [P] Criar `docs/decisions/0029-relatorios-para-a-lideranca.md` (decisões D1 a D11, **a exceção da tabela de saídas anônima** com as alternativas rejeitadas, limiar 5 do quiz) e acrescentar a linha "Relatórios" na tabela da seção 2 e a tarefa "Mexer em relatórios" na seção 3 de `docs/estrutura.md`
- [X] T034 [P] Registrar a área `relatorios` em `.github/mapa-de-areas.json` (`codigo`: `src/app/(app)/relatorios/`, `src/lib/relatorios/`, componentes novos; `e2e`: `tests/e2e/relatorios-*.spec.ts`) e rodar `node scripts/ci/verificar-mapa.mjs`
- [X] T035 Rodar tudo: `npm run lint`, `npm run typecheck`, `npm test`, `npx supabase db reset && npm run test:db`, `npm run test:integracao`, `npm run test:e2e -- relatorios` e a simulação de escopo da CI; corrigir o que falhar (CS-010)
- [X] T036 Criar `specs/020-relatorios-lideranca/relatorio-final.md` (o que foi entregue, números medidos, desvios do plano, pontos que dependem de revisão: tabela de saídas anônima) e marcar as tarefas concluídas

## Dependências e ordem

- Fase 1 → Fase 2 (bloqueia) → histórias. **US1** primeiro (MVP). US2 e US6 dependem do painel (T014/T015). US7 depende da Fase 2 e das funções (T021 só passa por inteiro depois de T011, T016, T024, T026 e T028: escrever o esqueleto cedo e completar ao fim). US3, US4, US5 só acrescentam função SQL e seção ao painel (podem ser feitas em qualquer ordem depois de US1).
- Mesmo arquivo de migração (`…0004`) é acrescentado em T016, T024 e T026: **não** paralelizar essas três; mesmo arquivo `PainelRelatorios.tsx` em T014, T017, T025, T027, T029: sequenciais.
- Paralelas: T002, T003, T004, T009, T012, T013, T018, T019, T022, T032, T033, T034.

## Estratégia

MVP = Fases 1, 2 e 3 (escalas de um ministério), depois US7 e US2 (acesso e equilíbrio), US6 (saídas), e então US3, US4, US5, US8. Cada fase termina com seus testes verdes e um commit `feat:`/`test:` em português.

## Fase 12: Convergência

- [X] T037 Medir o tempo do resumo de 12 meses e da visão geral em `tests/integration/relatorios-tempo.test.ts` (≤ 2 s) per T030–T032 (partial)
