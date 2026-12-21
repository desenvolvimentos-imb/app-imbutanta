# Tarefas: Folha do culto

**Entrada**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/banco-rpc.md](contracts/banco-rpc.md), [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md), [contracts/rotas-e-telas.md](contracts/rotas-e-telas.md), [quickstart.md](quickstart.md).

**Formato**: `- [ ] T### [P?] [USn?] Descrição com caminho`. `[P]` = pode rodar em paralelo com as outras `[P]` do mesmo bloco (arquivos distintos, sem depender delas), **depois** das tarefas de que depende, que a descrição indica em "(depois da T###)" e a seção "Dependências e ordem de execução" detalha. `[USn]` = história da spec (US1 consultar, US2 montar/publicar a ordem, US3 ligar escalas ao culto, US4 imprimir/apresentar). Ao fim de cada descrição: `simples` (candidata a modelo barato) ou `complexa` (banco/RLS/acesso — modelo mais capaz, ver "Sugestão de modelos").

**Decisões registradas (Q2–Q8)**: Q2 pessoa escalada em culto 'só liderança' abre a folha (a visibilidade do evento na Agenda não muda; a entrada dela é a escala e "Minhas escalas"); Q3 responsável do momento NÃO entra em 'Meus dados'; Q4 administrador edita ordem de culto já passado; Q5 culto que deixa de ser 'culto' mantém ligação e ordem dormentes e reversíveis; Q6 ligar escala a culto de outra data é permitido com aviso; Q7 líder sem vaga não vê a folha; Q8 PDF pelo diálogo de imprimir do navegador, sem biblioteca nova.

**Autorização (Q1)**: o escopo foi autorizado para implementação em 2026-12-20 pelo usuário, no Conductor, depois de revisar Q1–Q10; o registro está em "Aprovação do escopo" no [spec.md](spec.md). Ela **não** inclui publicação, merge em `main`, envio de dados a terceiros nem mudança de orçamento (Fase 8 exige autorização própria).

**Decididas depois do analyze**: **Q9 = A** (o vínculo do responsável que perdeu a vaga é **conservado** ao salvar a ordem de novo; só nova seleção exige vaga) e **Q10 = A** (base legal: execução da finalidade declarada, como a 013; o administrador corrige ou apaga a pedido). Ver [research.md](research.md).

**Ordem**: Preparação → Fundação (fixtures + pgTAP 191–195 + integração escritos **antes** das migrações que testam) → US1 (consulta) → US2 (ordem) → US3 (ligação) → US4 (imprimir/apresentar) → Polishing → Publicação. Em cada história, os testes vêm antes das telas/funções que testam (vermelhos até a implementação). Migrações novas só (nunca editar as aplicadas). E2e sempre no build de produção (`npm run test:e2e`), nunca no servidor de desenvolvimento.

## Fase 1: Preparação

- [X] T001 Ler, antes de qualquer código, os docs do Next.js 16 em `node_modules/next/dist/docs/` indicados pelo AGENTS.md (grupos de rotas aninhados `(app)`/`(impressao)`/`(apresentacao)`, `not-found.tsx` por segmento e **não herdado entre grupos irmãos**, `params`/`searchParams` como Promises, status HTTP de `notFound()`) e os padrões existentes `src/app/(app)/notificacoes/[id]/not-found.tsx` e `src/app/(impressao)/relatorios/imprimir/page.tsx` (simples)
- [X] T002 [P] Registrar a área `folha-culto` em `.github/mapa-de-areas.json` (`codigo`: pastas das Fases 2–6 do plan; `banco`: `supabase/tests/191` a `195`; `e2e`: `tests/e2e/folha-culto-*`) e rodar `node scripts/ci/verificar-mapa.mjs`; declarar como previstos apenas os padrões de arquivos das fases seguintes (simples)
- [X] T003 [P] Criar `docs/decisions/0044-folha-do-culto.md` (ADR 0044: chave por ocorrência, coluna de ligação, tabelas fechadas e privilégios por objeto, acesso `pode_ver_folha`, ampliação de visibilidade de nomes entre ministérios, versão e ordem de travas, decisões Q2–Q10, incluindo a **base legal** (execução da finalidade declarada, como a 013) e a política "o administrador corrige ou apaga a pedido") (simples)

## Fase 2: Fundação — banco, acesso e testes antes das funções

**Meta**: tipo, tabelas fechadas, privilégios por objeto, regra única de acesso, leitura, escrita, ligação e histórico no banco, provados por pgTAP 191–195 e integração pela API escritos **antes** das 5 migrações. A prova **de rota** (status e página) fica nas fases das telas; o ponto de controle desta fase cobra só banco e API.

- [X] T004 Criar a fixture `supabase/tests/fixtures/folha_culto.inc` (culto X do tipo `culto` + culto Y de outro domingo; culto Z marcado "só liderança" com escala publicada de Pessoa 01 ligada; culto P **já passado** com escala publicada de Pessoa 02; ministérios A e B; escalas publicadas de A e B ligadas a X com vagas de Pessoa 01/02/06, Pessoa 07 com **duas** vagas publicadas ligadas a X em escalas diferentes, escala de Pessoa 05 só em rascunho; administrador **sem vaga**; cálculo de `quem eh quem` da matriz, tudo fictício `@teste.local`) reutilizada pelos pgTAP 191–195 (complexa)
- [X] T005 [P] Criar `tests/e2e/apoio/folha-culto.ts` (depois da T004, mesmos personagens): semeia pelo banco o **culto típico** (10 momentos com títulos de até 40 caracteres e observações de até 120, 4 escalas), a **ordem longa** (25 momentos), a ordem em edição e a publicada, o culto restrito Z, e fornece, em builds de teste separados, um catálogo com **versão sintética publicada** e um catálogo **vazio**, sem mudar o catálogo no Supabase (simples)
- [X] T006 [P] Escrever `supabase/tests/191_folha_tabelas_e_rls.test.sql` (**antes** da migração `20261220120001`; depois da T004): `situacao_ordem_culto`, `ordens_culto`, `momentos_culto` e `escalas.culto_ocorrencia_id` de [data-model.md](data-model.md) existem; RLS ligada e nenhuma política; **privilégios por objeto**: `has_table_privilege` falso para `public`, `anon`, `authenticated` **e `service_role`** nas duas tabelas (F11), e `has_function_privilege` conforme a tabela de [contracts/banco-rpc.md](contracts/banco-rpc.md) para os quatro papéis, com `eh_culto` sem execute para ninguém do app (F22) (complexa)
- [X] T007 [P] Escrever `supabase/tests/192_folha_acesso.test.sql` (**antes** das funções de leitura; depois da T004): matriz completa F1–F9 de [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md) — visitante/pendente/recusada/removido, membro e líder sem vaga (Q7), **controle positivo**: administrador sem vaga abre; escala em rascunho/cancelada e transições publicar/cancelar/remover vaga/excluir conta; outro culto (F4); quem recusou mantém acesso (F5/FR-025); culto "só liderança" abre a escalada (Q2); varredura de chaves proibidas no jsonb (F7); **F6 em culto passado**: culto P com vaga atual abre, perda efetiva da última vaga fecha, outra vaga publicada ligada (Pessoa 07) mantém, e desativar ministério só cancela escalas de hoje em diante (a regra de acesso não olha a data); funções auxiliares `cultos_das_minhas_escalas` e `culto_da_escala` por papel e recurso (F21). Teste separado do da edição pelo administrador (Q4) (complexa)
- [X] T008 [P] Escrever `supabase/tests/193_folha_ordem_escrita.test.sql` (**antes** das funções de escrita; depois da T004): **F10 com todas as operações** (`salvar`, `publicar`/despublicar, `copiar`) recusadas a cada papel não administrador, com controle positivo do administrador; ordem em edição invisível e edição salva de publicada visível sem republicar (F8); conflito de versão em salvar, publicar e copiar, e **cada transição efetiva soma 1** (F12); limites (F12), incluindo responsável texto com 100 aceito e 101 recusado e cópia integral de nome de perfil com 100; responsável pessoa `responsavel_invalido` para quem nunca foi escalada no culto e nome atual após sair da escala/conta excluída na **leitura** (F13); **Q9-A**: depois da perda da vaga o vínculo é **conservado** ao salvar outro momento (item com o `id` do momento e a mesma pessoa), a mesma pessoa em outro momento ou sem `id`, ou outra pessoa sem vaga, recusa com `responsavel_invalido`, renomear a conta muda o nome exibido, excluir a conta deixa o momento sem responsável, e `ler_folha_culto` informa `escalada = false` ao administrador; cópia vira texto, nasce em edição sem mexer na origem, **destino já publicado volta a edição** com `p_versao_destino` e `p_substituir` (F14); `listar_ordens_para_copiar` só do administrador (F21); editar culto já passado é permitido (Q4) (complexa)
- [X] T009 [P] Escrever `supabase/tests/194_folha_ligacao_escala.test.sql` (**antes** de `ligar_escala_culto`; depois da T004): gestor do ministério liga, líder de outro ministério/membro/anônimo não, escala cancelada/encerrada e culto cancelado/outro tipo recusam, uma escala um culto, trocar, desligar e ligar ao mesmo culto (no-op), respostas e data intactas (F15); `listar_cultos_para_escala` e `divergencias_do_ministerio` só do gestor **daquele** ministério (F21); divergência é condição **atual**: culto muda data/horário ou cancela sem tocar a escala, ligar a culto de outra data diverge e coincidir de novo apaga o aviso (F16); culto deixa de ser 'culto' fica dormente e volta (Q5/F17); **cascata**: excluir evento e encurtar a série apagam a ordem e zeram `escalas.culto_ocorrencia_id`, a escala segue (F17) (complexa)
- [X] T010 [P] Escrever `supabase/tests/195_folha_historico_privacidade.test.sql` (**antes** da cobertura; depois da T004): criar/salvar/remover/publicar/despublicar da ordem na área `agenda`; cópia com `criou` (destino sem ordem) e `alterou` com `substituiu` (destino com momentos); **ligar/trocar/desligar na área `escalas`, item a escala**; excluir evento e encurtar série registram **só o evento** (a ordem apagada e a ligação zerada não geram registro, regra de cascata da 029) (F18); nenhum nome digitado, título de momento ou nome de pessoa no registro; classificação de dados pessoais conferida (complexa)
- [X] T011 [P] Escrever `tests/integration/folha-culto-acesso-api.test.ts` (**antes** de `ler_folha_culto`): cada perfil da matriz pela API (F1–F9); **cada operação de escrita × cada papel** (`salvar_ordem_culto`, `publicar_ordem_culto`, `copiar_ordem_culto`, `ligar_escala_culto`: F10/F15) com controle positivo; `listar_cultos_para_escala`, `divergencias_do_ministerio`, `listar_ordens_para_copiar`, `cultos_das_minhas_escalas`, `culto_da_escala` por papel, ministério e recurso, positivo e negativo (F21); `select`/`insert`/`update`/`delete` direto em `ordens_culto`/`momentos_culto` e chamada direta de `eh_culto` por `anon` e `authenticated` (F11/F22); varredura de chaves proibidas na resposta (F7) (complexa)
- [X] T012 [P] Escrever `tests/integration/folha-culto-concorrencia.test.ts` (**antes** de `salvar_ordem_culto`): duas gravações em paralelo com a mesma `ordens_culto.versao` — uma vence, a outra recebe `conflito_versao` sem gravar; **salvar×publicar**, **salvar×copiar** e **copiar×copiar** no mesmo destino (uma vence, a outra recebe `conflito_versao`); copiar sobre destino que mudou depois da leitura recusa (complexa)
- [X] T013 Criar `supabase/migrations/20261220120001_folha_tabelas.sql` com o tipo `situacao_ordem_culto`, `ordens_culto` (`ordens_culto.ocorrencia_id`, `ordens_culto.situacao`, `ordens_culto.publicada_em`, `ordens_culto.versao`, `ordens_culto.criado_por`, `ordens_culto.criado_em` e `ordens_culto.atualizado_em`), `momentos_culto` (`momentos_culto.id`, `momentos_culto.ocorrencia_id`, `momentos_culto.posicao`, `momentos_culto.titulo`, `momentos_culto.duracao_minutos`, `momentos_culto.responsavel_perfil_id`, `momentos_culto.responsavel_texto`, `momentos_culto.observacao`, check de no máximo um responsável), `escalas.culto_ocorrencia_id` (uuid `on delete set null`, índice parcial) e RLS fechada nas duas tabelas novas com `revoke all … from public, anon, authenticated, service_role`, conforme [data-model.md](data-model.md) (complexa)
- [X] T014 Criar `supabase/migrations/20261220120002_folha_acesso.sql`: `eh_culto` e `pode_ver_folha` (regra única de [contracts/banco-rpc.md](contracts/banco-rpc.md) §1) — conta aprovada, culto válido, administrador ou vaga em escala publicada com `escalas.culto_ocorrencia_id` igual à ocorrência; ignora `so_lideranca` (Q2) e não concede ao líder sem vaga (Q7); **privilégios por objeto** da tabela do contrato: `eh_culto` sem `grant` para ninguém, `pode_ver_folha` só a `authenticated`, `revoke` de `public`, `anon` e `service_role` (complexa)
- [X] T015 Criar `supabase/migrations/20261220120003_folha_leitura.sql`: `ler_folha_culto` (jsonb, `null` para sem acesso e para inexistente; só escalas publicadas; nunca resposta/motivo/telefone/sexo/e-mail), `culto_da_escala` (inválido/dormente em Q5 devolve `null`; divergência como condição atual), `divergencias_do_ministerio`, `cultos_das_minhas_escalas`, `listar_cultos_para_escala` e `listar_ordens_para_copiar` conforme [contracts/banco-rpc.md](contracts/banco-rpc.md) §2, com os privilégios da tabela do contrato (complexa)
- [X] T016 Criar `supabase/migrations/20261220120004_folha_escrita.sql`: `salvar_ordem_culto` (trava a ocorrência e depois a ordem com `for update`, versão inicial 1 e soma 1, conferência de `ordens_culto.versao`, limites de `momentos_culto.titulo`/`duracao_minutos`/`responsavel_texto`/`observacao` e ≤ 40 momentos; salvar publicada vale na hora; Q4 sem trava de data; **responsável**: a vaga é conferida só em **nova seleção**, a atribuição mantida (mesmo `id` de momento e mesma pessoa) é conservada mesmo sem vaga e o momento reaproveita o `id`, Q9-A), `publicar_ordem_culto` (mesmas travas, confere a versão, transição efetiva soma 1 e grava/zera `publicada_em`, idempotente), `copiar_ordem_culto(p_destino, p_origem, p_versao_destino, p_substituir)` (mesmas travas no destino, pessoa vira texto, destino nasce ou volta a `em_edicao`, versão do destino conferida) e `ligar_escala_culto` (trava a escala e lê a ocorrência com `for share`; só coluna `escalas.culto_ocorrencia_id`, sem tocar data/horário/respostas; outra data permitida com divergência em Q6; ligar ao mesmo culto é no-op) (complexa)
- [X] T017 Criar `supabase/migrations/20261220120005_folha_historico.sql`: `historico_cobrir` de `ordens_culto` (área `agenda`, tipo `ordem_culto`, transição `publicada`), `historico_cobrir_filho` de `momentos_culto`, lote da cópia com `historico_lote_resumir` de **7 argumentos** (`p_area, p_acao, p_tipo_item, p_item_id text, p_nome_item, p_ministerio_id uuid, p_resumo`, conferir em `20261216130002_historico_gravar.sql`; `criou` ou `alterou`), registro explícito da ligação na **área `escalas`, item a escala**; acrescentar `escalas.culto_ocorrencia_id` a `ignorar` na configuração de `escalas` (029); a cascata não ganha registro próprio (complexa)

- [X] T018 Depois da T017, cadastrar apenas `ordens_culto` e `momentos_culto` em `src/lib/historico/cobertura.ts` e classificar as duas tabelas e `escalas.culto_ocorrencia_id` em `src/lib/meus-dados/registro.ts` conforme o modelo de dados; as suítes existentes exigem ambos os catálogos no ponto de controle da Fundação (complexa)

**Ponto de controle**: `npx supabase db reset && npm run test:db && npm run test:integracao` passam (191–195 e integração pela API verdes: banco e API, sem rota); nenhuma tela mudou.

## Fase 3: História 1 — Consultar a folha do culto (P1) 🎯 MVP

**Meta**: pessoa escalada (e administrador) abre a folha pelos caminhos de entrada e vê horário, escalas publicadas de todos os ministérios e ordem publicada; sem acesso, inexistente e id malformado recebem a mesma página de indisponível, com status 404, na rota `/folha`.
**Teste independente**: culto X com escalas publicadas de dois ministérios e ordem publicada; Pessoa 01 abre a folha a partir da própria escala, da Agenda e de "Minhas escalas"; no culto restrito Z ela abre pela escala e por "Minhas escalas" (a Agenda continua 404 para o evento); Pessoa 03/04 e id inventado recebem "Folha do culto indisponível".

### Testes de US1 (antes das telas)

- [X] T019 [P] [US1] Criar `tests/unit/folha-culto/visao.test.ts`: `montarFolha` monta o mesmo modelo para tela/papel/telão, estados sem ordem publicada e sem escalas, e varredura de chaves proibidas (resposta, motivo, telefone, sexo, e-mail) que falham hoje (simples)
- [X] T020 [P] [US1] Criar `tests/unit/folha-culto/divergencia.test.ts`: textos de divergência (condição **atual**, "Data/horário diferente do culto") e de culto cancelado, comparação de data e de horário (dia inteiro só compara data), aviso que some quando coincidem (simples)
- [X] T021 [P] [US1] Criar `tests/e2e/folha-culto-consulta.spec.ts` (build de produção, projeto `celular`, helpers de `tests/e2e/apoio/` e da T005): **SC-001**: a partir do **Início**, para o próximo culto, ≤ 3 toques por "Minhas escalas" e ≤ 3 pela Agenda (evento visível); o atalho do detalhe da escala conferido à parte, fora da contagem; coluna única em 360 px; aviso "ordem ainda não publicada"; versão nova ao reabrir (simples)
- [X] T022 [P] [US1] Criar `tests/e2e/folha-culto-consulta.computador.spec.ts` (build de produção; o sufixo `.computador.spec.ts` o liga ao projeto `computador`, 1280 px definido em `playwright.config.ts`): ordem do culto e escalas lado a lado (simples)
- [X] T023 [P] [US1] Criar `tests/e2e/folha-culto-acesso.spec.ts`: na rota `/folha`, membro, líder sem vaga (Q7), escalada só em rascunho, só em outro culto, **id inventado e id malformado** recebem **status 404 e a mesma página** entre os casos; controle positivo: escalada que recusou e **administrador sem vaga** abrem; **culto restrito Z**: a Pessoa 01 chega à folha pela escala e por "Minhas escalas" (percurso real) enquanto o evento segue 404 na Agenda (simples)

### Implementação de US1

- [X] T024 [US1] Criar `src/lib/folha-culto/tipos.ts` (formas do jsonb de `ler_folha_culto` e dos momentos, conforme [contracts/banco-rpc.md](contracts/banco-rpc.md) §2; **interface compartilhada**: as libs e componentes abaixo a importam, por isso vem antes deles) (simples)
- [X] T025 [P] [US1] Criar `src/lib/folha-culto/visao.ts` com `montarFolha()` — modelo único de tela, papel e telão, sem banco (depois da T024) (simples)
- [X] T026 [P] [US1] Criar `src/lib/folha-culto/divergencia.ts` (rótulos e textos de divergência atual/cancelado sobre `escalas.culto_ocorrencia_id` resolvido por `culto_da_escala`; depois da T024) (simples)
- [X] T027 [P] [US1] Criar `src/lib/folha-culto/erros.ts` (código do banco → mensagem em português, nunca o código cru) (simples)
- [X] T028 [P] [US1] Criar `src/lib/folha-culto/consultas.ts` (depois da T024): `lerFolha` **valida o formato do id (UUID) antes do banco** e devolve `null` para id malformado, inexistente e sem acesso (a mesma função serve às três rotas); chama `ler_folha_culto`, `culto_da_escala`, `cultos_das_minhas_escalas` e `pode_ver_folha`; sem regra de acesso própria (complexa)
- [X] T029 [P] [US1] Acrescentar a rota "Folha do culto" (área `igreja`, pai o detalhe da Agenda) em `src/lib/navegacao/definicao.ts`; **sem** regra em `src/lib/auth/permissoes.ts` (simples)
- [X] T030 [P] [US1] Acrescentar a forma do esqueleto em `src/lib/navegacao/forma-esqueleto.ts`; **sem** `loading.tsx` em rota nenhuma (ADR 0032) (simples)
- [X] T031 [P] [US1] Criar `src/components/folha-culto/FolhaIndisponivel.tsx` (**componente compartilhado** pelos três `not-found.tsx`: "Folha do culto indisponível", "Esta folha aparece só para quem está escalado neste culto…", botão "Voltar para Minhas escalas"; sem revelar a existência do culto e sem depender do casco do app) (simples)
- [X] T032 [P] [US1] Criar `src/components/folha-culto/CabecalhoDoCulto.tsx` (depois da T026: nome, data/horário, local, etiquetas "Cancelado" e "Data/horário diferente do culto") (simples)
- [X] T033 [P] [US1] Criar `src/components/folha-culto/OrdemDoCulto.tsx` (depois da T024: referências via `TextoComReferencias` de `src/components/biblia/TextoComReferencias.tsx`, texto comum com catálogo vazio; etiqueta "Sua parte") (simples)
- [X] T034 [P] [US1] Criar `src/components/folha-culto/EscalasDoCulto.tsx` (depois da T024: só escalas publicadas; nenhum dado de contato) (simples)
- [X] T035 [P] [US1] Criar `src/components/folha-culto/AvisoDeDivergencia.tsx` (depois da T026: selo de divergência atual e de culto cancelado) (simples)
- [X] T036 [US1] Criar `src/components/folha-culto/FolhaDoCulto.tsx` compondo cabeçalho, ordem e escalas (depois da T032, T033, T034 e T035; coluna única no celular, lado a lado no computador) (simples)
- [X] T037 [P] [US1] Criar `src/app/(app)/agenda/[ocorrenciaId]/folha/not-found.tsx` (só renderiza a T031; depois da T031) (simples)
- [X] T038 [US1] Criar `src/app/(app)/agenda/[ocorrenciaId]/folha/page.tsx` (depois da T028, T036 e T037: lê `lerFolha` de `consultas.ts`; `notFound()` quando `null`: sem acesso, inexistente e id malformado) (complexa)
- [X] T039 [P] [US1] Criar `src/components/folha-culto/BotaoFolhaDoCulto.tsx` ("Ver folha do culto", só renderiza com `pode_ver_folha`) (simples)
- [X] T040 [US1] Ligar o botão no detalhe em `src/app/(app)/agenda/[ocorrenciaId]/page.tsx` (via `BotaoFolhaDoCulto`; **só aparece a quem vê o evento**: a página já responde 404 a quem não vê, e a regra de visibilidade do evento não muda) (simples)
- [X] T041 [US1] Ligar o botão no cartão em `src/app/(app)/minhas-escalas/page.tsx` (via `BotaoFolhaDoCulto` e `cultos_das_minhas_escalas`; entrada garantida inclusive em culto restrito) (simples)
- [X] T042 [US1] Ligar "Ver folha do culto" no detalhe da escala em `src/app/(app)/ministerios/[id]/escalas/[escalaId]/page.tsx` (via `culto_da_escala`; entrada garantida inclusive em culto restrito; o aviso de divergência entra na T059, mesma página, fase posterior) (simples)

**Ponto de controle**: US1 testável sozinha — T019–T023, `npm run test:integracao` (folha) e `npm run test:e2e` (consulta e matriz de acesso em `/folha`) verdes. A extensão da matriz para papel e telão é da Fase 6.

## Fase 4: História 2 — Montar e publicar a ordem do culto (P2)

**Meta**: administrador monta a ordem (adicionar, editar, remover, reordenar), copia de culto anterior e publica/despublica; pessoa escalada só vê a publicada.
**Teste independente**: como administrador, copiar a ordem de culto anterior, editar dois momentos (um com referência "João 3:16" virando link), publicar e conferir como Pessoa 01; salvar de novo aparece sem republicar; despublicar esconde.

### Testes de US2 (antes do editor)

- [X] T043 [P] [US2] Criar `tests/unit/folha-culto/limites.test.ts`: espelho de `limites.ts` conferido contra o banco (40 momentos; faixas de `momentos_culto.titulo`, `momentos_culto.duracao_minutos`, `momentos_culto.responsavel_texto`, `momentos_culto.observacao`) (simples)
- [X] T044 [P] [US2] Criar `tests/unit/folha-culto/validacao.test.ts`: rascunho do editor nos mesmos limites, responsável pessoa **ou** texto, nunca os dois; atribuição mantida (com `id`) não é tratada como nova seleção (Q9-A) (simples)
- [X] T045 [P] [US2] Criar `tests/e2e/folha-culto-ordem.spec.ts` (build de produção; fixtures da T005): copiar (com confirmação e versão do destino), editar, publicar, salvar publicada sem republicar, despublicar, conflito preserva o digitado e aviso fixo "salvar já vale para todos"; **referência bíblica**: link válido no build com versão sintética publicada, "João 99:1" como texto comum e **catálogo vazio** como texto comum no segundo build, sem alterar o catálogo no Supabase (FR-012); aviso do editor sobre o que não digitar e para que serve o responsável; **responsável**: escolher pessoa escalada e digitar nome, e com a vaga da pessoa retirada o editor marca "não está mais escalada", salvar **outro** momento conserva o vínculo e escolher essa pessoa de novo em outro momento é recusado (Q9-A) (simples)

### Implementação de US2

- [X] T046 [P] [US2] Criar `src/lib/folha-culto/limites.ts` (40 momentos, 80/600/100 caracteres, duração 1–600 min, espelhando `momentos_culto` de [data-model.md](data-model.md); **interface compartilhada** que a T047 importa) (simples)
- [X] T047 [US2] Criar `src/lib/folha-culto/validacao.ts` (depois da T046; valida o rascunho do editor; o banco decide) (simples)
- [X] T048 [US2] Criar `src/app/(app)/agenda/[ocorrenciaId]/folha/acoes.ts` (depois da T027 e da T028; ações de servidor para `salvar_ordem_culto`, `publicar_ordem_culto` e `copiar_ordem_culto` com `p_versao_destino`, com mensagens de `erros.ts` e sem vazar código cru; **porta única que os três componentes abaixo consomem**) (complexa)
- [X] T049 [P] [US2] Criar `src/components/folha-culto/SeletorDeResponsavel.tsx` (depois da T048; cliente: escolher **pessoa escalada naquele culto** (`edicao.pessoas`) ou **digitar um nome** (até 100 caracteres), nunca os dois; mostra a pessoa já gravada que perdeu a vaga como seleção atual rotulada "não está mais escalada" (`edicao.responsaveis[].escalada = false`) e a **conserva** até o administrador trocá-la ou limpá-la; o texto fixo diz que o responsável aparece para quem está escalado neste culto e pede só o nome) (complexa)
- [X] T050 [P] [US2] Criar `src/components/folha-culto/EditorDaOrdem.tsx` (depois da T046, T047, T048 e T049; cliente: adicionar/editar/remover/mover para cima/baixo acessível por teclado, contador de caracteres; **aviso fixo** do que o responsável faz e do que não digitar — só o nome, sem telefone, e-mail nem dado sensível; usa o seletor de responsável; ao salvar, envia o `id` de cada momento existente) (complexa)
- [X] T051 [P] [US2] Criar `src/components/folha-culto/CopiarOrdem.tsx` (depois da T048: lista de `listar_ordens_para_copiar`, confirmação se já houver momentos, reenvio com `p_substituir` e a mesma versão do destino) (simples)
- [X] T052 [P] [US2] Criar `src/components/folha-culto/PublicarOrdem.tsx` (depois da T048: publicar/despublicar com a versão lida) (simples)
- [ ] T053 [US2] Integrar o editor em `src/app/(app)/agenda/[ocorrenciaId]/folha/page.tsx` só para administrador (depois da T050, T051, T052 e da T038; pessoa escalada nunca recebe o componente nem o bloco `edicao`); o botão "Editar ordem" fica **no bloco do administrador da própria página**, sem editar `CabecalhoDoCulto.tsx` (que a T073 também toca) (complexa)

**Ponto de controle**: US1 + US2 independentes — pgTAP 193, concorrência (T012) e e2e de ordem verdes.

## Fase 5: História 3 — Ligar as escalas ao culto (P3)

**Meta**: ao criar/editar escala, escolher o culto da Agenda; escala publicada ligada aparece na folha; divergência e cancelamento visíveis sem tocar a escala; **editar outro campo nunca desliga o culto por engano**.
**Teste independente**: criar escala escolhendo culto (data/horário sugeridos, Q6), publicar e vê-la na folha; editar escala antiga sem culto e ligá-la; editar só a observação de escala ligada a culto já passado/cancelado e ver o vínculo mantido; mudar o culto na Agenda e conferir escala e respostas intactas com aviso ao líder.

### Testes de US3 (antes do formulário)

- [ ] T054 [US3] Criar `tests/e2e/folha-culto-ligacao.spec.ts` (build de produção): campo "Culto" sugere data/horário **só ao escolher de propósito** (nunca ao abrir a edição) e, em escala publicada, mantém o aviso de que mudar data/horário apaga as respostas; escala aparece na folha ao publicar; escala sem culto não aparece; **reedição**: editar só a observação mantém o vínculo, inclusive de culto cancelado, passado ou fora da janela do seletor (aparece como opção atual); **troca malsucedida** conserva o vínculo anterior e a mensagem informa o estado persistido; **desligamento** só ao escolher "Sem culto" de propósito; falha só na criação mostra "Escala salva, mas não foi possível ligar ao culto" (simples)

### Implementação de US3

- [ ] T055 [US3] Estender `src/lib/folha-culto/consultas.ts` com `listarCultosParaEscala` e `divergenciasDoMinisterio` (depois da T028; wrappers de `listar_cultos_para_escala` e `divergencias_do_ministerio`; sem mudar `ler_escala`/`listar_escalas_ministerio`) (complexa)
- [ ] T056 [US3] Acrescentar o campo "Culto da Agenda (opcional)" em `src/components/FormularioEscala.tsx` (depois da T055; select "Sem culto" + próximos cultos **+ vínculo atual como opção extra** rotulada se cancelado/passado; envia se o campo foi **alterado** de propósito; sugere data e horário apenas no `onChange`, com o aviso existente de respostas em escala publicada; outra data com aviso em Q6) (simples)
- [ ] T057 [US3] Alimentar o formulário na criação em `src/app/(app)/ministerios/[id]/escalas/nova/page.tsx` (depois da T056 e da T055: carrega as opções de `listar_cultos_para_escala` e as passa ao formulário) (simples)
- [ ] T058 [US3] Em `src/app/(app)/ministerios/[id]/escalas/acoes.ts`, chamar `ligar_escala_culto` depois de `criar_escala`/`editar_escala` **só quando o campo foi trocado ou desligado de propósito** (campo omitido ou igual ao vínculo gravado não chama; assinaturas intactas); falha na 2ª chamada deixa a escala salva **com o vínculo anterior** (na criação, sem ligação) e a mensagem informa o estado persistido; campo continua editável (complexa)
- [ ] T059 [US3] Em `src/app/(app)/ministerios/[id]/escalas/[escalaId]/page.tsx`, mostrar aviso de divergência/cancelamento vindo de `culto_da_escala` (depois da T042, mesma página; sem alterar data, horário nem respostas da escala) (simples)
- [ ] T060 [US3] No mesmo `src/app/(app)/ministerios/[id]/escalas/[escalaId]/page.tsx`, carregar para o formulário de edição o **vínculo real** (`culto_da_escala`) e as opções (`listar_cultos_para_escala`), para o editor mostrar o estado persistido (depois da T059: mesmo arquivo, em sequência) (simples)
- [ ] T061 [US3] Em `src/app/(app)/ministerios/[id]/page.tsx` (lista de escalas do ministério), mostrar etiquetas "Data/horário diferente do culto"/"Culto cancelado" via `divergencias_do_ministerio`, só para o gestor (simples)

**Ponto de controle**: US3 independente — pgTAP 194 e e2e de ligação verdes; escalas sem culto seguem como antes.

## Fase 6: História 4 — Imprimir, salvar em PDF e projetar (P4)

**Meta**: quem acessa a folha imprime/PDF (layout próprio A4) e apresenta momento a momento em tela limpa; quem não acessa é impedido igual (F20).
**Teste independente**: o **culto típico** da T005 (10 momentos, 4 escalas) imprime em uma página A4 com as mesmas informações da tela; apresentação avança/volta por todos os momentos com teclado e toque.

### Testes de US4 (antes das telas)

- [ ] T062 [P] [US4] Criar `tests/unit/folha-culto/apresentacao.test.ts` (navegação pura de `apresentacao.ts`: anterior/próximo, limites, "3 de 9", posição `?m=N`) (simples)
- [ ] T063 [P] [US4] Criar `tests/e2e/folha-culto-impressao.spec.ts` (build de produção; **fixture típica**: 10 momentos e 4 escalas da T005): `page.pdf({ format: "A4" })` conta 1 página no culto típico e 2 na ordem longa (25 momentos) sem cortar momento; **mesmas informações**: o texto de momentos, funções e pessoas da tela e de `/imprimir` coincide; **tema efetivo do app**: com `data-tema="escuro"` no `<html>` (preferência de Conta, como em `tests/e2e/tema-escuro.spec.ts`) a tela está escura e `/imprimir` tem fundo branco — `emulateMedia` sozinho não prova isso (simples)
- [ ] T064 [P] [US4] Criar `tests/e2e/folha-culto-apresentacao.spec.ts`: tela 0, um momento por tela, ←/→/espaço/toque, texto longo rolável, "Sair" volta, ordem em edição do administrador vinda da fixture com a etiqueta "Em edição"; ampliar a matriz da T023 em `tests/e2e/folha-culto-acesso.spec.ts` para `/folha/imprimir` e `/folha/apresentar`, com os mesmos perfis negados, UUID inexistente, id malformado e controles positivos, comparando status 404 e conteúdo de indisponível nas três rotas (simples)

### Implementação de US4

- [ ] T065 [P] [US4] Criar `src/lib/folha-culto/apresentacao.ts` (navegação pura: posição, limites e indicador textual; **interface compartilhada** que a T069 importa) (simples)
- [ ] T066 [P] [US4] Criar `src/components/folha-culto/ImpressaoDaFolha.tsx` (depois da T025: mesmo `montarFolha` da tela; referências como texto no papel) (simples)
- [ ] T067 [P] [US4] Criar `src/app/(impressao)/agenda/[ocorrenciaId]/folha/imprimir/not-found.tsx` (só renderiza a T031; o `not-found.tsx` de `(app)` **não** vale aqui) (simples)
- [ ] T068 [US4] Criar `src/app/(impressao)/agenda/[ocorrenciaId]/folha/imprimir/page.tsx` e o CSS de papel em `src/app/globals.css` (depois da T066, T028 e T067; **mesma `lerFolha` e `notFound()` quando `null`**, igual à folha; `@page` A4, `break-inside: avoid`, duas colunas; PDF pelo diálogo de imprimir do navegador em Q8, sem biblioteca nova) (complexa)
- [ ] T069 [US4] Criar `src/components/folha-culto/ApresentacaoDoCulto.tsx` (depois da T065; cliente: um momento por tela, texto grande com `clamp()`, observação rolável, teclado/toque, `aria-live`, tela cheia se houver, sem links nas referências) (complexa)
- [ ] T070 [P] [US4] Criar `src/app/(apresentacao)/layout.tsx` (sem casco para não vazar menu/foco) (simples)
- [ ] T071 [P] [US4] Criar `src/app/(apresentacao)/agenda/[ocorrenciaId]/folha/apresentar/not-found.tsx` (só renderiza a T031, sem casco) (simples)
- [ ] T072 [US4] Criar `src/app/(apresentacao)/agenda/[ocorrenciaId]/folha/apresentar/page.tsx` (depois da T069, T070, T028 e T071; **mesma `lerFolha` e `notFound()` quando `null`** da folha; botão "Atualizar" mantém a posição) (complexa)
- [ ] T073 [US4] Ligar "Imprimir / salvar em PDF" e "Apresentar" em `src/components/folha-culto/CabecalhoDoCulto.tsx` (depois da T032, mesmo arquivo; em sequência com ela) (simples)

**Ponto de controle**: US4 independente — Vitest de apresentação e e2e de impressão/apresentação e matriz de acesso nas três rotas verdes; SC-004/SC-005 conferidos.

## Fase 7: Polishing e cuidados transversais

- [ ] T074 [P] Em `src/lib/historico/rotulos.ts` registrar o tipo `ordem_culto` e conferir a frase de `copiada_de`/`culto` e da ligação em `src/lib/historico/frase.ts` (sem nome de pessoa) (complexa)
- [ ] T075 [P] Rodar novamente o teste `registro-dados-pessoais` existente para confirmar as entradas de `src/lib/meus-dados/registro.ts` adicionadas na T018 (complexa)
- [ ] T076 [P] Atualizar a página de privacidade em `src/app/(legal)/privacidade/page.tsx` com os **quatro itens** da seção "Dados pessoais e privacidade" do spec: quem vê nome e função de outros ministérios na folha, nomes digitados pelo administrador, a escolha de pessoa como responsável (e a conversão em texto na cópia) e o texto livre de título e observação, com o limite de cada um; mais o trecho da **base legal** (execução da finalidade declarada, como a 013) e da política de correção/retirada (o administrador corrige ou apaga a pedido) (simples)
- [ ] T077 [P] Avisar na confirmação de exclusão de evento do tipo culto em `src/components/AcoesDoEvento.tsx` que a ordem do culto será apagada e as escalas ligadas voltarão a ficar sem culto, **e** avisar no formulário de edição da repetição (`src/components/FormularioEvento.tsx` e `src/components/CampoRepeticao.tsx`), quando o evento é um culto, que **encurtar a série apaga a ordem e a ligação das datas retiradas** (risco R3 do plan; texto fixo, sem contar ocorrências) (simples)
- [ ] T078 [P] Conferir `specs/031-folha-do-culto/contracts/matriz-permissoes.md` contra o implementado (F1–F22, incluindo Q2/Q7): se a **implementação** divergir de uma regra aprovada (spec, decisões Q2–Q8, Constituição), corrigir a implementação e os testes; ajustar o contrato **só quando ele for a fonte da divergência**, nunca para afrouxar a regra (simples)
- [ ] T079 [P] Acrescentar a linha da área "Folha do culto" em `docs/estrutura.md` (§2 e, se aplicável, §3), conferir a menção às áreas em `CONTRIBUTING.md` e retirar os padrões já materializados de `previstos` em `.github/mapa-de-areas.json` da T002 e reconferir o mapa com `node scripts/ci/verificar-mapa.mjs` (simples)
- [ ] T080 [P] Criar `tests/e2e/folha-culto-acessibilidade.spec.ts` (projeto `celular`, 360 px) **e** `tests/e2e/folha-culto-acessibilidade.computador.spec.ts` (projeto `computador`, 1280 px; o sufixo liga o arquivo ao projeto): axe nas três telas; foco visível; alvos ≥ 44 px; sem informação só por cor (simples)
- [ ] T081 Executar as **14 sabotagens** S1–S14 de [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md) §3 (dobrar cada regra de propósito, confirmar o teste correspondente vermelho — F2/F3/F4/F7/F8/F10/F11/F12/F13/F14/F15/F16/F21/F22 — restaurar e confirmar verde); registrar cada uma com data em `specs/031-folha-do-culto/validacao-sabotagens.md` (complexa)
- [ ] T082 Rodar os portões nesta ordem: `npx supabase db reset`, `npm run test:db`, `npm run test:integracao` (inteiros), `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e` (build de produção, áreas tocadas) e `node scripts/ci/verificar-mapa.mjs`; corrigir o que falhar (complexa)
- [ ] T083 Validar manualmente em **ambiente de teste**, não em produção, os 13 cenários de [quickstart.md](quickstart.md) (`npm run build && npm start`, dados fictícios "Pessoa NN"/`@teste.local`): inclui o cenário 11 (**SC-003 cronometrado**: da folha do culto novo sem ordem até a ordem copiada, com dois momentos editados e publicada, ≤ 5 min numa ordem de 8 a 10 momentos; registrar o tempo, a contagem e quem executou), o 7 (fixture típica; telas lado a lado; tema do app em escuro) e o 8 (legibilidade a ~3 m, SC-005); registrar no PR cenários verificados, omitidos, riscos residuais (R3/R5/R6) e capturas em 360/1280 px (simples)

## Fase 8: Publicação em produção (release)

Cada tarefa desta fase exige **autorização separada de Arthur** para publicar/mesclar; a autorização para implementar não a inclui (Constituição).

- [ ] T084 (release) Conferir que o histórico de migrações do projeto de produção está registrado e bate com o repositório (5 migrações `2026122012000[1-5]`) (simples)
- [ ] T085 (release) Depois do merge em `main`: aprovar o workflow `Migracoes` (ambiente `producao`) e conferir que a simulação lista só as migrações novas (simples)
- [ ] T086 (release) **Smoke test somente de leitura** em produção, conforme a seção "Produção: verificação de leitura (release)" de `specs/031-folha-do-culto/quickstart.md`: como administrador (conta real do próprio Arthur), abrir a folha de **um culto que já existe** sem editar nada e conferir 404 com id inventado; **nenhum cenário mutável** (publicar, cancelar, trocar tipo, excluir, ligar, copiar) em produção, esses ficam em ambiente de teste (T083) (simples)

## Dependências e ordem de execução

- **Fase 1** sem dependências. **Fase 2** depende da T001–T003 e bloqueia todas as histórias: fixture T004 → bloco `[P]` de testes e helper (T005–T012, vermelhos; só os pgTAP dependem da fixture `.inc`) → migrações T013–T017 em ordem, depois os catálogos da T018. Ponto de controle da fase: banco e API.
- **US1** depende da Fase 2; é o MVP. Dentro de US1: testes T019–T023 → **interface compartilhada T024** → libs `[P]` T025, T026, T027, T028 (as que importam tipos esperam a T024) → navegação T029/T030 e T031 → componentes `[P]` (T032 e T035 esperam a T026; T033 e T034 esperam a T024) → T036 (compõe os quatro) → T037 → T038 → T039 → entradas T040, T041, T042.
- **US2** depende de US1 (mesma página e consultas), mas é testável sozinha pela folha do administrador. Dentro de US2: testes → T046 → T047 → T048 (porta única) → componentes `[P]` T049 (seletor, depois da T048), T051, T052 (esperam a T048) → T050 (editor: espera a T046, T047, T048 e o seletor) → T053.
- **US3** depende da Fase 2 (banco) e, de US1, só de T024, T026, T028 e da página da escala (T042). Dentro de US3: teste T054 → T055 → T056 → T057 → T058 → T059 → T060 → T061.
- **US4** depende de US1 (modelo `montarFolha`, `lerFolha`, regra de acesso e T031). Suas partes **puras** (T062, T065) só esperam a Fase 2. **US4 não depende de US2**: os cenários com ordem em edição ou publicada vêm da fixture do banco (T005), não do editor; a integração "editar no editor e depois imprimir/apresentar" é provada na validação manual (T083), depois de US2. Dentro de US4: testes → T065 e T066 → T067 → T068; T065 → T069 → T070/T071 → T072 → T073.
- **Interfaces antes dos consumidores** (regra para os blocos `[P]`): tipos (T024), limites (T046), navegação da apresentação (T065) e ações (T048) são escritos antes de qualquer lib, componente ou página que os importe; a composição de componentes (T036, T053, T072) só começa com os blocos que ela compõe prontos.
- **Arquivos tocados em mais de uma fase** são editados em sequência, nunca em paralelo, e entre branches depois que a anterior estiver mesclada: `folha/page.tsx` (T038 em US1, T053 em US2); `[escalaId]/page.tsx` (T042 em US1, depois T059 e T060 em US3); `CabecalhoDoCulto.tsx` (T032 em US1, T073 em US4; a US2 **não** o toca); `consultas.ts` (T028 em US1, T055 em US3).
- US2, US3 e US4 podem andar em paralelo **depois** de US1, em branches/worktrees separados (arquivos distintos pelas regras acima), respeitando o limite de paralelismo do AGENTS.md.

### Exemplos de paralelismo ([P] reais)

```text
Fase 2 (depois da fixture T004, antes das migrações): T005 + T006 + T007 + T008 + T009 + T010 + T011 + T012 — arquivos distintos, nenhum depende do outro.
US1: T019 + T020 + T021 + T022 + T023 (testes); T024; depois T025 + T026 + T027 + T028; depois T031 + T032 + T033 + T034 + T035 + T039; depois T037.
US2: T043 + T044 + T045 (testes); T046; T047; T048; depois T049 + T051 + T052; depois T050.
US3: sem tarefas `[P]` — as tarefas compartilham `consultas.ts`, o formulário e a página da escala, então andam em sequência.
US4: T062 + T063 + T064 (testes); depois T065 + T066 + T067 + T070 + T071; T069 só depois da T065.
Polishing: T074 + T075 + T076 + T077 + T078 + T079 + T080 — histórico, registro, privacidade, avisos da Agenda, matriz, estrutura e acessibilidade em arquivos distintos.
```

## Estratégia de implementação

### MVP primeiro (US1)

1. Fase 1 + Fase 2 (banco provado por pgTAP 191–195 e integração pela API, escritos antes das migrações).
2. Fase 3 (US1) → validar T019–T023 e os pontos de controle. Parar e validar antes de US2+
3. US2 → US3 → US4 incrementalmente, cada uma com seu ponto de controle.
4. Fase 7 (histórico 029, privacidade, sabotagens S1–S14, portões) antes do PR; Fase 8 só no release e com autorização separada.

## Sugestão de modelos (simples × complexa)

Marcadas nas tarefas como `(simples)` e `(complexa)`. Resumo por fase (gerado a partir das marcações):

| Fase | Simples — modelo barato | Complexa — banco/RLS/acesso |
|---|---|---|
| 1 Preparação (T001–T003) | T001–T003 | — |
| 2 Fundação (T004–T018) | T005 | T004, T006–T018 |
| 3 US1 (T019–T042) | T019–T027, T029–T037, T039–T042 | T028, T038 |
| 4 US2 (T043–T053) | T043–T047, T051–T052 | T048–T050, T053 |
| 5 US3 (T054–T061) | T054, T056–T057, T059–T061 | T055, T058 |
| 6 US4 (T062–T073) | T062–T067, T070–T071, T073 | T068–T069, T072 |
| 7 Polishing (T074–T083) | T076–T080, T083 | T074–T075, T081–T082 |
| 8 Release (T084–T086) | T084–T086 | — |

Recomendação de roteamento (AGENTS.md): tarefas `simples` com modelo barato (Ember/low–medium, conforme a fase); tarefas `complexa` — fixture, pgTAP de acesso, integração, migrações, `pode_ver_folha`/`ler_folha_culto`, escrita da ordem, ligação, histórico/privacidade e as sabotagens — com o modelo do `implement` (Sonnet/medium). Nunca paralelizar duas tarefas `complexa` que toquem o mesmo arquivo.

## Pontos de atenção

- **Acesso é decisão do banco, não da tela**: `pode_ver_folha`/`ler_folha_culto` na Fase 2; `permissoes.ts` não muda. Toda negação (F1–F22) provada **no banco (pgTAP), na API (integração) e na rota (e2e)**, cada regra na camada que a aplica, com as 14 sabotagens S1–S14 executadas (T081).
- **Autorização de escopo registrada (Q1, 2026-12-20)** no spec; a implementação pode começar pela Fase 1. Ela não cobre publicação em produção nem merge em `main`.
- **R4 (ligação não atômica)**: T058 — falha só na ligação não desfaz a escala nem troca o vínculo anterior; mensagem com o estado persistido e campo editável.
- **R1 (acesso depende de `escalas.situacao`)**: nada de cache/coluna de acesso; pgTAP 192 percorre publicar/cancelar/remover vaga/desativar/excluir conta, inclusive culto passado.
- **Sem `loading.tsx`** (ADR 0032), só tokens de cor, sem largura de contêiner fora de `padroes/`/`casco/`; e2e só no build de produção.
- **Ordem publicada salva na hora** (FR-014): um indicador, não duas cópias — o editor avisa (R8) e `conflito_versao` preserva o digitado (T048/T050).
- **Produção é só leitura**: cenários mutáveis ficam em ambiente de teste; a publicação tem autorização própria.
