# Tarefas: Histórico de atividades

**Entrada**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/banco-rpc.md](contracts/banco-rpc.md), [contracts/cobertura.md](contracts/cobertura.md), [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md), [quickstart.md](quickstart.md).

**Formato**: `- [ ] T### [P?] [História?] Descrição com caminho`. `[P]` = pode andar em paralelo (arquivos diferentes, sem depender de tarefa aberta). `[USn]` = história da spec (US1 descobrir quem fez o quê … US10 celular e computador).

**Ordem das fases**: Preparação → Fundação (o banco que grava e protege) → US2 (cobertura de gravação em todas as tabelas) → US7 (segurança) → US1 (tela) → US3 (líder) → US4 (filtros) → US5 (botão do item) → US6 (planilha) → US8 (privacidade) → US9 (cobertura futura) → US10 (celular/computador e e2e) → Polishing. Os testes de banco e de acesso são escritos **antes ou junto** do código (constituição IV). Migrações novas só (nunca editar as aplicadas). Docker precisa estar de pé para pgTAP e integração.

## Fase 1: Preparação

- [x] T001 Subir o Docker e o Supabase local (`npx supabase start`, `npx supabase db reset`) e rodar a linha de base (`npm run typecheck`, `npm run lint`, `npm test`, `npm run test:db`, `npm run test:integracao`); registrar o resultado em `specs/029-historico-atividades/relatorio-final.md` (seção "Antes")
- [x] T002 Levantar do banco real, para cada tabela de `contracts/cobertura.md`, as colunas, a chave primária, a coluna do nome do item, a coluna do ministério e os valores das colunas de situação (publicar/cancelar/aprovar/recusar/arquivar), lendo as migrações em `supabase/migrations/` (`grep` por `create table` e `check`); gravar o resultado em `specs/029-historico-atividades/contracts/colunas-reais.md` (usado pela T016 e pela T017)
- [x] T003 Ler `supabase/migrations/20261213120002_relatorios_acesso.sql`, `20261214120007_agenda_meus_dados.sql` (modelo de `meus_dados()`), `20261209120008_avisos_lembretes.sql` e `20261216120001_vocabulario_avisos_notificacoes.sql` (modelo de limpeza com `pg_cron`) e a RPC de gerar escalas do Louvor, para a T015 e a T017

## Fase 2: Fundação — o banco grava e protege (RF-002, RF-007, RF-008, RF-021, RF-022)

- [x] T004 Escrever o teste pgTAP `supabase/tests/179_historico_tabela.test.sql` (**antes**): a tabela existe com as colunas do `data-model.md`; `anon`, `authenticated` e `service_role` não têm nenhum privilégio; RLS ligada; `update`, `delete` e `truncate` falham como dono do banco comum; `check`s de `area`, `acao`, `autor_tipo`, `aparelho`
- [x] T005 Criar `supabase/migrations/20261216130001_historico_tabela.sql`: extensões `unaccent` e `pg_trgm`; papel `historico_manutencao` (`NOLOGIN`); tabela `historico_atividades`, índices e restrições do `data-model.md`; `revoke all` para `public`, `anon`, `authenticated`, `service_role`; RLS ligada sem políticas; gatilhos de bloqueio `BEFORE UPDATE OR DELETE` (linha) e `BEFORE TRUNCATE` que levantam `historico_imutavel` salvo `current_user = 'historico_manutencao'`
- [x] T006 Escrever `supabase/tests/180_historico_gravar.test.sql` (**antes**): `historico_gravar` usa `auth.uid()` como autor e o papel da hora (administrador, líder, membro); sem identidade vira Sistema; `criado_em` é a hora do servidor; limite de 40 campos e 160 caracteres; erro interno vira `historico_falhou`; ninguém além do dono executa a função
- [x] T007 Criar `supabase/migrations/20261216130002_historico_gravar.sql`: `historico_gravar(...)`, `historico_gatilho()` (genérico, argumento JSON conforme `contracts/banco-rpc.md`: ignorar, ocultas, pessoas, texto longo, `acao_fixa`, `transicoes`, supressão por `historico.lote` e por `pg_trigger_depth() > 1` em `DELETE`, sem registro se só colunas ignoradas mudaram; opção `cascata: true` para a tabela registrar também a exclusão por cascata, usada em `perfis` para que excluir a conta deixe rastro), `historico_cobrir(tabela, config)` idempotente, `historico_lote_iniciar` e `historico_lote_resumir`; `revoke execute` de todos
- [x] T008 Escrever `supabase/tests/181_historico_gatilho.test.sql` (**antes**), com uma tabela de teste coberta por `historico_cobrir` dentro do próprio teste: insert/update/delete geram `criou`/`alterou`/`excluiu`; o `excluiu` guarda o nome; update só de coluna ignorada não gera; coluna oculta grava só `{oculto: true}`; texto > 160 vira `{texto: true}`; coluna de pessoa guarda o id e não o nome; `transicoes` troca a ação; lote e cascata geram um único registro; falha de gravação desfaz a ação (atomicidade)

**Ponto de controle**: `npx supabase db reset && npm run test:db` passam; nenhuma tela mudou.

## Fase 3: História 2 — Nada acontece sem deixar rastro (RF-001, RF-005, RF-006, RF-010 a RF-013)

**Meta**: todas as tabelas de `contracts/cobertura.md` classificadas e com o tratamento certo; entrada no app e lotes registrados; privacidade respeitada na gravação.
**Teste independente**: uma ação em cada área gera exatamente um registro; a varredura de privacidade não acha valor proibido; gerar escala gera um registro.

- [x] T009 [US2] Escrever `supabase/tests/182_historico_cobertura_banco.test.sql` (**antes**): para cada tabela `registrada` há os três gatilhos com o argumento esperado; para cada `no_pai`/`nao_registrada` não há gatilho; uma ação por área gera um registro com área, ação, item e ministério corretos; mudança de papel e de liderança aparecem em `mudancas`; excluir a conta (cascata a partir de `auth.users`) gera registro mesmo assim
- [x] T010 [US2] Criar `supabase/migrations/20261216130003_historico_cobertura.sql` aplicando `historico_cobrir` a cada tabela `registrada` com os argumentos de `contracts/cobertura.md` e `contracts/colunas-reais.md` (área, tipo de item, coluna do nome, coluna do ministério, ignoradas, ocultas, pessoas, `transicoes`); ministério via função auxiliar quando a tabela só tem a escala/estudo/consulta (`vagas_escala`, `respostas_escala`, `pedidos_troca`, `quizzes`)
- [x] T011 [US2] Escrever `supabase/tests/183_historico_privacidade_gravacao.test.sql` (**antes**): alterar telefone e sexo grava só "alterou", sem valor antes nem depois; alterar a senha/e-mail em `perfis` não grava valor; reagir, confirmar presença, concluir estudo, responder quiz e responder disponibilidade **não** geram registro; nenhum registro tem IP ou User-Agent (colunas inexistentes); enviar notificação não gera registro
- [x] T012 [US2] Escrever `supabase/tests/184_historico_lotes.test.sql` (**antes**): gerar escala do Louvor gera **um** registro `gerou` com a contagem de vagas e **nenhum** por vaga; excluir um ministério com escalas e funções gera um registro com a contagem do que foi junto; salvar um estudo com muitos blocos gera um registro `alterou`
- [x] T013 [US2] Criar `supabase/migrations/20261216130006_historico_lotes.sql`: nas RPCs de lote (gerar escala do Louvor, salvar estudo e quiz, criar ministério, limpeza de notificações antigas) ligar `historico_lote_iniciar` e gravar o resumo no fim; **sem alterar a regra de negócio** (`create or replace` copiando o corpo atual); autor "Sistema" na limpeza de notificações
- [x] T014 [US2] Criar `supabase/migrations/20261216130004_historico_acoes.sql` com `historico_registrar_entrada(p_aparelho)` (valida `celular|computador|desconhecido`, grava `entrou` para `auth.uid()`, exige conta aprovada) e `historico_registrar_download_relatorio(p_ministerio, p_de, p_ate)` (porta de `exigir_acesso_relatorio`); teste `supabase/tests/185_historico_acoes_explicitas.test.sql` junto
- [x] T015 [P] [US2] Criar `src/lib/historico/dispositivo.ts` (deduz `celular|computador|desconhecido` do `User-Agent` e **descarta** o texto) e `src/lib/historico/erros.ts` (mensagens: "Não foi possível registrar esta atividade, então nada foi alterado. Tente de novo."); teste `tests/unit/historico/dispositivo.test.ts` e `erros.test.ts`
- [ ] T016 [US2] No tradutor de erros compartilhado das ações (localizar com `grep -rn "sem_permissao" src/lib/*/erros.ts src/lib/auth`), mapear `historico_falhou` para a mensagem da T015 em todas as áreas que traduzem erros de banco; teste unitário que varre as tradutoras
- [x] T017 [US2] Registrar a entrada no login: no formulário de entrada (`src/app/(publico)/entrar/`, localizar a ação) e no retorno do Google (`src/app/auth/`), chamar `historico_registrar_entrada` com `dispositivo.ts`; se falhar, `signOut` e mensagem "Não foi possível entrar agora. Tente de novo."; renovação de sessão (`src/proxy.ts`) **não** chama
- [x] T018 [US2] Registrar o download dos relatórios: em `src/app/(app)/relatorios/planilha/route.ts` chamar `historico_registrar_download_relatorio` antes de montar o CSV (falha = 500 sem arquivo); atualizar o comentário do cabeçalho do arquivo ("Nada é gravado" deixa de valer) e o teste `tests/unit/relatorios-*.test.ts` afetado
- [x] T019 [P] [US2] Criar `tests/integration/historico-concorrencia.test.ts` (várias pessoas agindo ao mesmo tempo: cada ação gera seu registro, sem perda nem duplicação) e `tests/integration/historico-gravacao-api.test.ts`: fazer, pela API e com perfis reais, uma ação em cada área (criar estudo, publicar aviso, criar evento, aprovar conta, entrar em ministério, escalar, etc.) e conferir o registro via `historico_listar` como administrador; e a **varredura de privacidade** (valores-armadilha de telefone, sexo, senha, chave não aparecem em nenhum campo de nenhum registro)

**Ponto de controle**: `npm run test:db` e `npm run test:integracao` passam.

## Fase 4: História 7 — Ninguém altera nem apaga (RF-021, RF-022)

**Meta**: a regra "só se lê" provada por sabotagem.
**Teste independente**: administrador e `service_role` não conseguem alterar, apagar, truncar nem criar registros por nenhum caminho.

- [x] T020 [US7] Escrever `supabase/tests/186_historico_imutavel.test.sql`: como dono comum, administrador e `service_role` (via `set role`), `update`/`delete`/`insert`/`truncate` falham; `historico_limpar` e `historico_anonimizar` funcionam e mais nada; chamar as funções internas como `authenticated` falha
- [x] T021 [P] [US7] Criar `tests/integration/historico-imutavel-api.test.ts`: tentativas pela API REST e RPC como administrador, líder, participante, anônimo e `service_role` (sabotagens 1, 3 e 5 de `contracts/matriz-permissoes.md`); nenhuma tem sucesso e o registro permanece igual

## Fase 5: História 1 — Descobrir quem fez o quê (RF-014, RF-015)

**Meta**: a tela "Histórico de atividades" e o detalhe, com a frase em português, agrupada por dia.
**Teste independente**: excluir um estudo como uma pessoa; o administrador vê a linha e o detalhe.

- [x] T022 [US1] Criar `supabase/migrations/20261216130007_historico_consulta.sql` com `exigir_acesso_historico()`, `historico_listar`, `historico_detalhe`, `historico_inicio` e `historico_opcoes` conforme `contracts/banco-rpc.md` (admin tudo; líder só `ministerios_que_lidero()`; mesmo erro `sem_permissao` para inexistente; nome do autor lido de `perfis`, ausente = "Conta excluída"; cursor por `(criado_em, id)`; `nome_busca` para o texto)
- [x] T023 [US1] Escrever `supabase/tests/187_historico_leitura.test.sql` (**antes** da T022): admin vê tudo; participante, pendente e visitante recebem `sem_permissao`; detalhe de item excluído continua legível; ordem e cursor sem repetir nem pular; `historico_inicio` devolve a data do primeiro registro
- [x] T024 [P] [US1] Criar `src/lib/historico/tipos.ts` (tipos de linha, detalhe e filtro) e `src/lib/historico/rotulos.ts` (rótulos em português de áreas, ações, tipos de item e campos por tabela/coluna; "Conta excluída", "Sistema")
- [x] T025 [P] [US1] Criar `src/lib/historico/frase.ts` (monta "Maria Souza excluiu o estudo 'Romanos 8'", "gerou a escala de dezembro: 35 vagas", "alterou o telefone", "alterou o texto"; usa só dados estruturados) e `tests/unit/historico/frase.test.ts` cobrindo cada ação, Sistema, Conta excluída, nome longo e lote
- [x] T026 [P] [US1] Criar `src/lib/historico/consultas.ts` (chama as funções com o cliente do servidor, transforma erros `sem_permissao` em "não existe") e `src/lib/historico/acesso.ts` (quem decide: reaproveita `decide`/`administra` de `src/lib/navegacao/definicao.ts`)
- [x] T027 [US1] Acrescentar em `src/lib/navegacao/definicao.ts` o item de menu "Histórico de atividades" (`quem: "decide"`, logo depois de Relatórios), a rota `/historico` e `/historico/[id]` (pai `/inicio`) e a forma do esqueleto em `src/lib/navegacao/forma-esqueleto.ts`; em `src/lib/auth/permissoes.ts` a regra da rota; atualizar `tests/unit` que contam itens do menu e rotas
- [x] T028 [US1] Criar `src/app/(app)/historico/page.tsx` (lista agrupada por dia em Brasília, período padrão de 30 dias, "Mostrar mais" por cursor, estado vazio "Nenhuma atividade encontrada", cabeçalho com "histórico desde <data>" e os 24 meses) usando `CartaoDeAtividade`, `TabelaDoHistorico` e o esqueleto padrão; quem não decide recebe `notFound()`
- [x] T029 [US1] Criar `src/app/(app)/historico/[id]/page.tsx` e `src/components/historico/DetalheDaAtividade.tsx` (antes e depois campo a campo, "alterou o texto", "alterou o telefone", pessoa resolvida; item excluído continua legível; `notFound()` se `sem_permissao`)
- [x] T030 [P] [US1] Criar `src/components/historico/CartaoDeAtividade.tsx` (celular) e `src/components/historico/TabelaDoHistorico.tsx` (computador, usando `EnvelopeDeTabela`/`padroes`), com hora, área e ministério; sem larguras próprias; só tokens de cor

## Fase 6: História 3 — Líderes veem o seu ministério (RF-019)

**Teste independente**: duas líderes e um administrador veem conjuntos diferentes; perder a liderança corta o acesso na hora.

- [x] T031 [US3] Em `supabase/tests/188_historico_lider.test.sql`: líder do ministério A só lê A; atividade de B, de conta, de entrada e de ministério nulo retorna `sem_permissao` em `historico_detalhe`; `historico_opcoes` só lista autores do que ela vê; sem liderança = `sem_permissao` na chamada seguinte; `historico_exportar` falha para líder
- [x] T032 [P] [US3] Criar `tests/integration/historico-acesso-api.test.ts` com as sabotagens 2 e 6 de `contracts/matriz-permissoes.md` pela API (líder A × B, participante, pendente, perda de liderança)
- [x] T033 [US3] Em `src/app/(app)/historico/page.tsx` e `[id]/page.tsx`, esconder o botão de planilha e as opções de filtro fora do alcance da líder (já filtradas por `historico_opcoes`); teste e2e `tests/e2e/historico-lider.spec.ts` (líder A, endereço de atividade de B = "não existe", menu some ao perder a liderança)

## Fase 7: História 4 — Filtrar e achar rápido (RF-016, RF-020)

**Teste independente**: combinar autor, área e período; limpar; buscar um título; o endereço guarda os filtros.

- [x] T034 [P] [US4] Criar `src/lib/historico/filtro.ts` (lê e escreve os filtros no endereço: autor, área, ação, ministério, período com atalhos 7/30/90 dias e tudo, texto, item; valores inválidos caem no padrão) e `tests/unit/historico/filtro.test.ts`
- [x] T035 [US4] Escrever `supabase/tests/189_historico_filtros.test.sql`: cada filtro e a combinação de todos; texto sem acento e sem caixa; `item_tipo`+`item_id`; período em datas de Brasília; limite máximo de 100; `filtro_invalido` para valores fora do conjunto; desempenho com 50 mil registros de massa (`supabase/tests/fixtures/historico_massa.inc`, primeira página < 2 s)
- [x] T036 [US4] Criar `src/components/historico/FiltrosDoHistorico.tsx` (usa `SeletorDeFiltro` para autor, área, ação, ministério, período; campo de texto e datas; "Limpar filtros") e `src/components/historico/FolhaDeFiltros.tsx` (celular: botão "Filtros" abre `FolhaDeAcoes`; computador: coluna fixa ao lado); ligar em `page.tsx`
- [x] T037 [P] [US4] Criar `tests/e2e/historico-filtros.spec.ts`: combinar filtros, recarregar mantém, vazio mostra a mensagem, "Mostrar mais" carrega a próxima página, cabeçalho mostra "histórico desde"

## Fase 8: História 5 — "Ver histórico deste item" (RF-017)

- [x] T038 [P] [US5] Criar `src/components/historico/BotaoHistoricoDoItem.tsx` (link para `/historico?item=<tipo>:<id>`; só renderiza quando recebe `podeVer`, calculado no servidor com `decide`/`administra` e o ministério do item) e `tests/unit/historico/botao-item.test.ts`
- [x] T039 [US5] Colocar o botão nas gestões: estudo (`src/app/(app)/estudos/gerenciar/[id]/`), escala (`src/app/(app)/ministerios/[id]/escalas/`), evento (`src/app/(app)/agenda/gerenciar/`), aviso (`src/app/(app)/avisos/gerenciar/`), trilha (`src/app/(app)/estudos/trilhas/gerenciar/`) e ministério (`src/app/(app)/ministerios/[id]/ajustes/`); líder só vê o botão se lidera o ministério do item; item geral só para administrador
- [x] T040 [P] [US5] Criar `tests/e2e/historico-item.spec.ts`: abrir um estudo, tocar no botão, só aparecem atividades dele, o filtro de item pode ser removido; item excluído continua com histórico

## Fase 9: História 6 — Planilha para administradores (RF-018)

- [x] T041 [US6] Em `supabase/migrations/20261216130007_historico_consulta.sql`, acrescentar `historico_exportar` (só administrador; até 10 000 linhas; grava o registro `baixou` com o resumo do filtro **na mesma chamada**; acima do limite `limite_excedido`) e acrescentar o caso em `supabase/tests/187_historico_leitura.test.sql`
- [x] T042 [P] [US6] Criar `src/lib/historico/csv.ts` (mesmas colunas da tabela do computador, hora de Brasília, frase pronta; neutraliza valores que começam com `=`, `+`, `-`, `@`; UTF-8 com BOM) e `tests/unit/historico/csv.test.ts`
- [x] T043 [US6] Criar `src/app/(app)/historico/planilha/route.ts` (mesmo padrão de `relatorios/planilha/route.ts`: `Cache-Control: no-store`, 404 para quem não é administrador, mensagem clara para `limite_excedido`); botão "Baixar planilha" na tela, só administrador; `tests/e2e/historico-planilha.spec.ts` (linhas batem com o filtro, aparece "baixou a planilha do histórico")

## Fase 10: História 8 — Privacidade (RF-024 a RF-027)

- [x] T044 [US8] Escrever `supabase/tests/190_historico_privacidade.test.sql` (**antes**): excluir uma conta zera `autor_id`/`alvo_id` e `pessoa` das mudanças e marca `autor_tipo = 'excluida'`; a tela mostra "Conta excluída"; registros de outras pessoas não mudam; `historico_limpar` apaga só com mais de 24 meses (datas forçadas em teste) e grava o registro do Sistema; `meus_dados()` traz só as atividades da própria pessoa
- [x] T045 [US8] Criar `supabase/migrations/20261216130005_historico_privacidade.sql`: `historico_anonimizar(uuid)` e `historico_limpar()` (dono `historico_manutencao`), gatilho `BEFORE DELETE` em `perfis` chamando a anonimização, agendamento diário `pg_cron` às 03:30 de Brasília, `meus_dados()` atualizado (`create or replace` copiando a versão atual) com a seção `atividades`
- [x] T046 [P] [US8] Em `src/lib/meus-dados/registro.ts`, classificar `historico_atividades` em `LOCAIS` (colunas conforme o fim de `data-model.md`), a seção nova `atividades` em `src/lib/meus-dados/tipos.ts` e `secoes.ts`, `documento.ts` e os arquivos de `arquivo-leitura.ts`/`arquivo-estruturado.ts`; rodar `tests/integration/registro-dados-pessoais.test.ts`
- [x] T047 [P] [US8] Atualizar a página de privacidade (`src/app/(legal)/`, localizar com `grep -rn "Meus dados" src/app/\(legal\)`): o histórico, a finalidade (segurança e prestação de contas da igreja), quem consulta, o que não é registrado, os 24 meses, "Conta excluída" e o limite sobre textos digitados; ajustar o teste de texto da privacidade se houver
- [x] T048 [P] [US8] Criar `tests/integration/historico-privacidade-api.test.ts`: excluir conta pela API e conferir o histórico; baixar "Meus dados" e conferir as atividades próprias (e nenhuma alheia)

## Fase 11: História 9 — Cobertura das funcionalidades futuras (RF-028, RF-029)

- [x] T049 [US9] Criar `src/lib/historico/cobertura.ts` com `COBERTURA` (toda tabela de `contracts/cobertura.md`: tratamento, área, item, argumentos do gatilho, motivo) e `ACOES_EXPLICITAS`; comentário de cabeçalho no molde de `src/lib/meus-dados/registro.ts` com a regra para quem cria funcionalidade
- [x] T050 [US9] Criar `tests/integration/historico-cobertura.test.ts` (no molde de `registro-dados-pessoais.test.ts`): lê o catálogo e os argumentos dos gatilhos; falha para tabela sem classificação, `registrada` sem gatilho, gatilho sem classificação, `nao_registrada` sem motivo, argumentos diferentes do arquivo, ação explícita sem função `historico_registrar_*`; função pura `verificarCobertura` reutilizada pelo teste de sabotagens `tests/unit/historico/cobertura-sabotagem.test.ts`
- [x] T051 [P] [US9] Descrever a regra em `CONTRIBUTING.md` (seção "Passo a passo de uma funcionalidade" e "Migrações do banco") e em `docs/estrutura.md` (linha da área, linha em "Para esta tarefa, leia isto" e a seção 4); acrescentar a área `historico` em `.github/mapa-de-areas.json` e rodar `node scripts/ci/verificar-mapa.mjs`

## Fase 12: História 10 — Celular e computador (RF-030, RF-031)

- [x] T052 [US10] Conferir `/historico` e o detalhe em 320, 360, 768, 1024 e 1920 px, tema claro e escuro, sem rolagem horizontal; ajustar `CartaoDeAtividade`, `TabelaDoHistorico`, `FolhaDeFiltros`; esqueleto de carregamento padrão (sem `loading.tsx`)
- [x] T053 [P] [US10] Criar `tests/e2e/historico-layout.spec.ts` (celular: cartões e folha de filtros; computador: tabela e filtros fixos; sem rolagem horizontal; foco por teclado) e `tests/e2e/historico-acesso.spec.ts` (participante: item de menu ausente e endereço "não existe"; administrador: tudo); atender aos testes `sem-larguras-proprias` e `sem-cores-antigas`
- [x] T054 [P] [US10] Criar `tests/e2e/historico-fluxo.spec.ts` com o cenário 1 a 3 do `quickstart.md` (excluir estudo → achar a linha → abrir o detalhe com o título) e o cenário de nada novo ao reagir a evento

## Fase 13: Acabamento

- [x] T055 Atualizar `docs/navegacao-e-padroes.md` (item de menu, rota e botão de item), `docs/estrutura.md` (linha "Histórico de atividades" na tabela da seção 2), `README.md` se citar lista de funcionalidades, e a memória do projeto não (fora do repo)
- [x] T056 Rodar tudo: `npm run lint`, `npm run typecheck`, `npm test`, `npx supabase db reset && npm run test:db`, `npm run test:integracao`, `npm run test:e2e:completo`; corrigir o que falhar e registrar tempos e resultados em `specs/029-historico-atividades/relatorio-final.md`
- [ ] T057 Medir SC-006 e SC-011 (`historico_listar` com 50 mil registros e custo de uma ação com gatilho) com script pontual em `scripts/auditoria/medir-historico.ts` e anotar no relatório final
- [ ] T058 Seguir o `quickstart.md` do começo ao fim no navegador (celular e computador), registrar capturas e diferenças no relatório final; marcar tarefas concluídas

## Dependências e paralelismo

- **Fundação (T004–T008)** bloqueia tudo. T006/T008 escritos antes de T007; T004 antes de T005.
- **US2** depende da Fundação; T010 depende de T002 e T007; T013 de T003; T017/T018 dependem de T014 e T015.
- **US7** depende da Fundação (pode rodar junto da US2).
- **US1** depende de T022 (leitura); `[P]` T024, T025, T026, T030 podem andar juntas; T028/T029 dependem delas e de T027.
- **US3, US4, US5, US6** dependem da US1; entre si são independentes (arquivos diferentes), exceto que T036 e T033 mexem em `page.tsx` (sequenciais).
- **US8** depende de T045 antes de T046–T048; **US9** depende de T010 (as tabelas cobertas); **US10** depende de US1 e US4.
- **Estratégia**: MVP = Fundação + US2 + US7 + US1 (registro correto, protegido e legível); depois as demais por ordem.

## Phase 12: Convergence

- [ ] T059 Mapear `historico_falhou` para a mensagem de `MENSAGEM_HISTORICO_FALHOU` nos tradutores de erro das ações compartilhadas (hoje só existe a constante em `src/lib/historico/erros.ts` e a entrada/planilha tratam a falha) per FR de "se o registro falhar, a ação não acontece" (partial)
- [ ] T060 Atalhos de período 7/30/90 dias nos filtros de `/historico` (hoje só datas "De/Até") per T034 (partial)
- [ ] T061 Conferir `/historico` no navegador em tema claro e escuro e registrar capturas no relatório final per T052/T058 (missing: só verificado por e2e de layout)
- [ ] T062 Script pontual `scripts/auditoria/medir-historico.ts` para SC-006/SC-011 (hoje medido à mão, números no relatório final) per T057 (partial)

