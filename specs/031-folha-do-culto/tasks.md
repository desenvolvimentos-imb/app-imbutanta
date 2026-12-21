# Tarefas: Folha do culto

**Entrada**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/banco-rpc.md](contracts/banco-rpc.md), [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md), [contracts/rotas-e-telas.md](contracts/rotas-e-telas.md), [quickstart.md](quickstart.md).

**Formato**: `- [ ] T### [P?] [USn?] Descrição com caminho`. `[P]` = pode rodar em paralelo com as outras `[P]` do mesmo bloco (arquivos distintos, sem depender delas), **depois** das dependências da fase indicadas em "Dependências e ordem de execução". `[USn]` = história da spec (US1 consultar, US2 montar/publicar a ordem, US3 ligar escalas ao culto, US4 imprimir/apresentar). Ao fim de cada descrição: `simples` (candidata a modelo barato) ou `complexa` (banco/RLS/acesso — modelo mais capaz, ver "Sugestão de modelos").

**Decisões registradas (Q2–Q8)**: Q2 pessoa escalada em culto 'só liderança' abre a folha; Q3 responsável do momento NÃO entra em 'Meus dados'; Q4 administrador edita ordem de culto já passado; Q5 culto que deixa de ser 'culto' mantém ligação e ordem dormentes e reversíveis; Q6 ligar escala a culto de outra data é permitido com aviso; Q7 líder sem vaga não vê a folha; Q8 PDF pelo diálogo de imprimir do navegador, sem biblioteca nova. Q1 (autorização de escopo para implementar) continua **pendente** — não registrar.

**Ordem**: Preparação → Fundação (fixture + pgTAP 191–195 + integração escritos **antes** das migrações que testam) → US1 (consulta) → US2 (ordem) → US3 (ligação) → US4 (imprimir/apresentar) → Polishing → Publicação. Em cada história, os testes vêm antes das telas/funções que testam (vermelhos até a implementação). Migrações novas só (nunca editar as aplicadas). E2e sempre no build de produção (`npm run test:e2e`), nunca no servidor de desenvolvimento.

## Fase 1: Preparação

- [ ] T001 Ler, antes de qualquer código, os docs do Next.js 16 em `node_modules/next/dist/docs/` indicados pelo AGENTS.md (grupos de rotas aninhados `(app)`/`(impressao)`/`(apresentacao)`, `not-found.tsx` por segmento, `params`/`searchParams` como Promises) e os padrões existentes `src/app/(app)/notificacoes/[id]/not-found.tsx` e `src/app/(impressao)/relatorios/imprimir/page.tsx` (simples)
- [ ] T002 [P] Registrar a área `folha-culto` em `.github/mapa-de-areas.json` (`codigo`: pastas das Fases 2–6 do plan; `banco`: `supabase/tests/191` a `195`; `e2e`: `tests/e2e/folha-culto-*`) e rodar `node scripts/ci/verificar-mapa.mjs` (simples)
- [ ] T003 [P] Criar `docs/decisions/0044-folha-do-culto.md` (ADR 0044: chave por ocorrência, coluna de ligação, tabelas fechadas, acesso `pode_ver_folha`, ampliação de visibilidade de nomes entre ministérios e decisões Q2–Q8) (simples)

## Fase 2: Fundação — banco, acesso e testes antes das funções

**Meta**: tipo, tabelas fechadas, regra única de acesso, leitura, escrita, ligação e histórico no banco, provados por pgTAP 191–195 e integração escritos **antes** das 5 migrações.

- [ ] T004 Criar a fixture `supabase/tests/fixtures/folha_culto.inc` (culto X do tipo `culto` + culto Y de outro domingo; ministérios A e B; escalas publicadas de A e B ligadas a X com vagas de Pessoa 01/02/06, escala de Pessoa 05 só em rascunho; cálculo de `quem eh quem` da matriz, tudo fictício `@teste.local`) reutilizada pelos pgTAP 191–195 (complexa)
- [ ] T005 [P] Escrever `supabase/tests/191_folha_tabelas_e_rls.test.sql` (**antes** da migração `20261220120001`): `situacao_ordem_culto`, `ordens_culto`, `momentos_culto` e `escalas.culto_ocorrencia_id` de [data-model.md](data-model.md) existem; RLS ligada, `revoke all` de `anon`/`authenticated`, nenhuma política; `has_table_privilege` falso para leitura/escrita direta (F11) (complexa)
- [ ] T006 [P] Escrever `supabase/tests/192_folha_acesso.test.sql` (**antes** das funções de leitura): matriz completa F1–F9 de [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md) — visitante/pendente/recusada/removido, membro e líder sem vaga (Q7), escala em rascunho/cancelada e transições publicar/cancelar/remover vaga/desativar ministério/excluir conta, outro culto (F4), quem recusou mantém acesso (F5/FR-025), culto só liderança abre a escalada (Q2), varredura de chaves proibidas no jsonb (F7) (complexa)
- [ ] T007 [P] Escrever `supabase/tests/193_folha_ordem_escrita.test.sql` (**antes** das funções de escrita): só administrador grava (F10), ordem em edição invisível e edição salva de publicada visível sem republicar (F8), conflito de versão e limites (F12), responsável pessoa `responsavel_invalido` e nome após sair da escala/conta excluída (F13), cópia vira texto e nasce em edição sem mexer na origem (F14), editar culto já passado é permitido (Q4) (complexa)
- [ ] T008 [P] Escrever `supabase/tests/194_folha_ligacao_escala.test.sql` (**antes** de `ligar_escala_culto`): gestor do ministério liga, líder de outro ministério não, escala cancelada/encerrada e culto cancelado/outro tipo recusam, uma escala um culto, desligar, respostas e data intactas (F15), culto muda data/horário ou cancela sem tocar a escala (F16), culto deixa de ser 'culto' fica dormente e volta (Q5/F17), culto excluído zera a ligação (complexa)
- [ ] T009 [P] Escrever `supabase/tests/195_folha_historico_privacidade.test.sql` (**antes** da cobertura): criar/salvar/remover/publicar/despublicar/copiar ordem e ligar/desligar escala geram registro na área `agenda` (F18), nenhum nome digitado, título de momento ou nome de pessoa no registro; classificação de dados pessoais conferida (complexa)
- [ ] T010 [P] Escrever `tests/integration/folha-culto-acesso-api.test.ts` (**antes** de `ler_folha_culto`): cada perfil da matriz pela API (F1–F9), tentativa de `select`/`insert`/`update` direto em `ordens_culto`/`momentos_culto` (F11) e URL digitada sem acesso (complexa)
- [ ] T011 [P] Escrever `tests/integration/folha-culto-concorrencia.test.ts` (**antes** de `salvar_ordem_culto`): duas gravações em paralelo com a mesma `ordens_culto.versao` — uma vence, a outra recebe `conflito_versao` sem gravar (complexa)
- [ ] T012 Criar `supabase/migrations/20261220120001_folha_tabelas.sql` com o tipo `situacao_ordem_culto`, `ordens_culto` (`ordens_culto.ocorrencia_id`, `ordens_culto.situacao`, `ordens_culto.publicada_em`, `ordens_culto.versao`, `ordens_culto.criado_por`, `ordens_culto.criado_em` e `ordens_culto.atualizado_em`), `momentos_culto` (`momentos_culto.id`, `momentos_culto.ocorrencia_id`, `momentos_culto.posicao`, `momentos_culto.titulo`, `momentos_culto.duracao_minutos`, `momentos_culto.responsavel_perfil_id`, `momentos_culto.responsavel_texto`, `momentos_culto.observacao`, check de no máximo um responsável), `escalas.culto_ocorrencia_id` (uuid `on delete set null`, índice parcial) e RLS fechada nas duas tabelas novas conforme [data-model.md](data-model.md) (complexa)
- [ ] T013 Criar `supabase/migrations/20261220120002_folha_acesso.sql`: `eh_culto` e `pode_ver_folha` (regra única de [contracts/banco-rpc.md](contracts/banco-rpc.md) §1) — conta aprovada, culto válido, administrador ou vaga em escala publicada com `escalas.culto_ocorrencia_id` igual à ocorrência; ignora `so_lideranca` (Q2) e não concede ao líder sem vaga (Q7); `grant execute` só a `authenticated` (complexa)
- [ ] T014 Criar `supabase/migrations/20261220120003_folha_leitura.sql`: `ler_folha_culto` (jsonb, `null` para sem acesso e para inexistente; só escalas publicadas; nunca resposta/motivo/telefone/sexo/e-mail), `culto_da_escala` (inválido/dormente em Q5 devolve `null`), `divergencias_do_ministerio`, `cultos_das_minhas_escalas`, `listar_cultos_para_escala` e `listar_ordens_para_copiar` conforme [contracts/banco-rpc.md](contracts/banco-rpc.md) §2 (complexa)
- [ ] T015 Criar `supabase/migrations/20261220120004_folha_escrita.sql`: `salvar_ordem_culto` (`for update`, conferência de `ordens_culto.versao`, limites de `momentos_culto.titulo`/`duracao_minutos`/`responsavel_texto`/`observacao` e ≤ 40 momentos; salvar publicada vale na hora; Q4 sem trava de data), `publicar_ordem_culto` (idempotente), `copiar_ordem_culto` (pessoa vira texto, destino nasce `em_edicao`) e `ligar_escala_culto` (só coluna `escalas.culto_ocorrencia_id`, sem tocar data/horário/respostas; outra data permitida com divergência em Q6) (complexa)
- [ ] T016 Criar `supabase/migrations/20261220120005_folha_historico.sql`: `historico_cobrir` de `ordens_culto` (área `agenda`, tipo `ordem_culto`, transição `publicada`), `historico_cobrir_filho` de `momentos_culto`, lote da cópia e registro explícito da ligação; acrescentar `escalas.culto_ocorrencia_id` a `ignorar` na configuração de `escalas` (029) (complexa)

**Ponto de controle**: `npx supabase db reset && npm run test:db && npm run test:integracao` passam (191–195 e integração verdes); nenhuma tela mudou.

## Fase 3: História 1 — Consultar a folha do culto (P1) 🎯 MVP

**Meta**: pessoa escalada (e administrador) abre a folha pelos três caminhos e vê horário, escalas publicadas de todos os ministérios e ordem publicada; sem acesso recebe a mesma página de indisponível.
**Teste independente**: culto X com escalas publicadas de dois ministérios e ordem publicada; Pessoa 01 abre a folha a partir da própria escala, da Agenda e de "Minhas escalas"; Pessoa 03/04 e id inventado recebem "Folha do culto indisponível".

### Testes de US1 (antes das telas)

- [ ] T017 [P] [US1] Criar `tests/unit/folha-culto/visao.test.ts`: `montarFolha` monta o mesmo modelo para tela/papel/telão, estados sem ordem publicada e sem escalas, e varredura de chaves proibidas (resposta, motivo, telefone, sexo, e-mail) que falham hoje (simples)
- [ ] T018 [P] [US1] Criar `tests/unit/folha-culto/divergencia.test.ts`: textos de divergência e de culto cancelado, comparação de data e de horário (dia inteiro só compara data) (simples)
- [ ] T019 [P] [US1] Criar `tests/e2e/folha-culto-consulta.spec.ts` (build de produção, reutilizando os helpers de `tests/e2e/apoio/`): três caminhos de entrada em ≤ 3 toques, coluna única em 360 px, aviso "ordem ainda não publicada", versão nova ao reabrir (simples)
- [ ] T020 [P] [US1] Criar `tests/e2e/folha-culto-consulta-computador.spec.ts` (build de produção): ordem do culto e escalas lado a lado em 1280 px (simples)
- [ ] T021 [P] [US1] Criar `tests/e2e/folha-culto-acesso.spec.ts`: membro, líder sem vaga (Q7), escalada só em rascunho, só em outro culto e id inventado recebem a mesma página; escalada que recusou abre (simples)

### Implementação de US1

- [ ] T022 [P] [US1] Criar `src/lib/folha-culto/tipos.ts` (formas do jsonb de `ler_folha_culto` e dos momentos, conforme [contracts/banco-rpc.md](contracts/banco-rpc.md) §2) (simples)
- [ ] T023 [P] [US1] Criar `src/lib/folha-culto/visao.ts` com `montarFolha()` — modelo único de tela, papel e telão, sem banco (simples)
- [ ] T024 [P] [US1] Criar `src/lib/folha-culto/divergencia.ts` (rótulos e textos de divergência/cancelado sobre `escalas.culto_ocorrencia_id` resolvido por `culto_da_escala`) (simples)
- [ ] T025 [P] [US1] Criar `src/lib/folha-culto/erros.ts` (código do banco → mensagem em português, nunca o código cru) (simples)
- [ ] T026 [P] [US1] Criar `src/lib/folha-culto/consultas.ts` (chama `ler_folha_culto`, `culto_da_escala`, `cultos_das_minhas_escalas` e `pode_ver_folha`; sem regra de acesso própria) (complexa)
- [ ] T027 [P] [US1] Acrescentar a rota "Folha do culto" (área `igreja`, pai o detalhe da Agenda) em `src/lib/navegacao/definicao.ts`; **sem** regra em `src/lib/auth/permissoes.ts` (simples)
- [ ] T028 [P] [US1] Acrescentar a forma do esqueleto em `src/lib/navegacao/forma-esqueleto.ts`; **sem** `loading.tsx` em rota nenhuma (ADR 0032) (simples)
- [ ] T029 [P] [US1] Criar `src/components/folha-culto/CabecalhoDoCulto.tsx` (nome, data/horário, local, etiquetas "Cancelado" e "Data/horário alterados") (simples)
- [ ] T030 [P] [US1] Criar `src/components/folha-culto/OrdemDoCulto.tsx` (referências via `TextoComReferencias` de `src/components/biblia/TextoComReferencias.tsx`; etiqueta "Sua parte") (simples)
- [ ] T031 [P] [US1] Criar `src/components/folha-culto/EscalasDoCulto.tsx` (só escalas publicadas; nenhum dado de contato) (simples)
- [ ] T032 [P] [US1] Criar `src/components/folha-culto/AvisoDeDivergencia.tsx` (selo de divergência e de culto cancelado) (simples)
- [ ] T033 [US1] Criar `src/components/folha-culto/FolhaDoCulto.tsx` compondo cabeçalho, ordem e escalas (coluna única no celular, lado a lado no computador) (simples)
- [ ] T034 [P] [US1] Criar `src/app/(app)/agenda/[ocorrenciaId]/folha/not-found.tsx` ("Esta folha aparece só para quem está escalado neste culto…", sem revelar a existência do culto) (simples)
- [ ] T035 [US1] Criar `src/app/(app)/agenda/[ocorrenciaId]/folha/page.tsx` (lê `ler_folha_culto` via `consultas.ts`; `notFound()` para sem acesso, inexistente e id inválido) (complexa)
- [ ] T036 [P] [US1] Criar `src/components/folha-culto/BotaoFolhaDoCulto.tsx` ("Ver folha do culto", só renderiza com `pode_ver_folha`) (simples)
- [ ] T037 [US1] Ligar o botão no detalhe em `src/app/(app)/agenda/[ocorrenciaId]/page.tsx` (via `BotaoFolhaDoCulto` da T036) (simples)
- [ ] T038 [US1] Ligar o botão no cartão em `src/app/(app)/minhas-escalas/page.tsx` (via `BotaoFolhaDoCulto` da T036 e `cultos_das_minhas_escalas`) (simples)
- [ ] T039 [US1] Ligar "Ver folha do culto" no detalhe da escala em `src/app/(app)/ministerios/[id]/escalas/[escalaId]/page.tsx` (via `culto_da_escala`; o aviso de divergência entra na T054, mesma página, fase posterior) (simples)

**Ponto de controle**: US1 testável sozinha — T017–T021, `npm run test:integracao` (folha) e `npm run test:e2e` (consulta/acesso) verdes.

## Fase 4: História 2 — Montar e publicar a ordem do culto (P2)

**Meta**: administrador monta a ordem (adicionar, editar, remover, reordenar), copia de culto anterior e publica/despublica; pessoa escalada só vê a publicada.
**Teste independente**: como administrador, copiar a ordem de culto anterior, editar dois momentos (um com referência "João 3:16" virando link), publicar e conferir como Pessoa 01; salvar de novo aparece sem republicar; despublicar esconde.

### Testes de US2 (antes do editor)

- [ ] T040 [P] [US2] Criar `tests/unit/folha-culto/limites.test.ts`: espelho de `limites.ts` conferido contra o banco (40 momentos; faixas de `momentos_culto.titulo`, `momentos_culto.duracao_minutos`, `momentos_culto.responsavel_texto`, `momentos_culto.observacao`) (simples)
- [ ] T041 [P] [US2] Criar `tests/unit/folha-culto/validacao.test.ts`: rascunho do editor nos mesmos limites, responsável pessoa **ou** texto, nunca os dois (simples)
- [ ] T042 [P] [US2] Criar `tests/e2e/folha-culto-ordem.spec.ts` (build de produção): copiar, editar, publicar, salvar publicada sem republicar, despublicar, conflito preserva o digitado e aviso fixo "salvar já vale para todos" (simples)

### Implementação de US2

- [ ] T043 [P] [US2] Criar `src/lib/folha-culto/limites.ts` (40 momentos, 80/600/80 caracteres, duração 1–600 min, espelhando `momentos_culto` de [data-model.md](data-model.md)) (simples)
- [ ] T044 [P] [US2] Criar `src/lib/folha-culto/validacao.ts` (valida o rascunho do editor; o banco decide) (simples)
- [ ] T045 [US2] Criar `src/app/(app)/agenda/[ocorrenciaId]/folha/acoes.ts` (ações de servidor para `salvar_ordem_culto`, `publicar_ordem_culto` e `copiar_ordem_culto`, com mensagens de `erros.ts` e sem vazar código cru) (complexa)
- [ ] T046 [P] [US2] Criar `src/components/folha-culto/EditorDaOrdem.tsx` (cliente: adicionar/editar/remover/mover para cima/baixo acessível por teclado, responsável pessoa escalada ou texto, contador de caracteres) (complexa)
- [ ] T047 [P] [US2] Criar `src/components/folha-culto/CopiarOrdem.tsx` (lista de `listar_ordens_para_copiar`, confirmação se já houver momentos) (simples)
- [ ] T048 [P] [US2] Criar `src/components/folha-culto/PublicarOrdem.tsx` (publicar/despublicar com a versão lida) (simples)
- [ ] T049 [US2] Integrar o editor em `src/app/(app)/agenda/[ocorrenciaId]/folha/page.tsx` só para administrador (pessoa escalada nunca recebe o componente nem o bloco `edicao`), incluindo o botão "Editar ordem" no cabeçalho (complexa)

**Ponto de controle**: US1 + US2 independentes — pgTAP 193, concorrência (T011) e e2e de ordem verdes.

## Fase 5: História 3 — Ligar as escalas ao culto (P3)

**Meta**: ao criar/editar escala, escolher o culto da Agenda; escala publicada ligada aparece na folha; divergência e cancelamento visíveis sem tocar a escala.
**Teste independente**: criar escala escolhendo culto (data/horário sugeridos, Q6), publicar e vê-la na folha; editar escala antiga sem culto e ligá-la; mudar o culto na Agenda e conferir escala e respostas intactas com aviso ao líder.

### Testes de US3 (antes do formulário)

- [ ] T050 [US3] Criar `tests/e2e/folha-culto-ligacao.spec.ts` (build de produção): campo "Culto" sugere data/horário, escala aparece na folha ao publicar, escala sem culto não aparece, falha só na ligação mostra "Escala salva, mas não foi possível ligar ao culto" (simples)

### Implementação de US3

- [ ] T051 [US3] Estender `src/lib/folha-culto/consultas.ts` com `listarCultosParaEscala` e `divergenciasDoMinisterio` (wrappers de `listar_cultos_para_escala` e `divergencias_do_ministerio`; sem mudar `ler_escala`/`listar_escalas_ministerio`) (complexa)
- [ ] T052 [US3] Acrescentar o campo "Culto da Agenda (opcional)" em `src/components/FormularioEscala.tsx` (select "Sem culto" + próximos cultos; ao escolher sugere data e horário, permitindo outra data com aviso em Q6) (simples)
- [ ] T053 [US3] Em `src/app/(app)/ministerios/[id]/escalas/acoes.ts`, chamar `ligar_escala_culto` depois de `criar_escala`/`editar_escala` quando o culto existe/muda (assinaturas intactas; falha na 2ª chamada deixa a escala salva sem ligação, com mensagem clara) (complexa)
- [ ] T054 [US3] Em `src/app/(app)/ministerios/[id]/escalas/[escalaId]/page.tsx`, mostrar aviso de divergência/cancelamento vindo de `culto_da_escala` (sem alterar data, horário nem respostas da escala) (simples)
- [ ] T055 [US3] Em `src/app/(app)/ministerios/[id]/page.tsx` (lista de escalas do ministério), mostrar etiquetas "Culto mudou"/"Culto cancelado" via `divergencias_do_ministerio`, só para o gestor (simples)

**Ponto de controle**: US3 independente — pgTAP 194 e e2e de ligação verdes; escalas sem culto seguem como antes.

## Fase 6: História 4 — Imprimir, salvar em PDF e projetar (P4)

**Meta**: quem acessa a folha imprime/PDF (layout próprio A4) e apresenta momento a momento em tela limpa; quem não acessa é impedido igual (F20).
**Teste independente**: folha típica (≤ 10 momentos, 4 escalas) imprime em uma página A4 com as mesmas informações da tela; apresentação avança/volta por todos os momentos com teclado e toque.

### Testes de US4 (antes das telas)

- [ ] T056 [P] [US4] Criar `tests/unit/folha-culto/apresentacao.test.ts` (navegação pura de `apresentacao.ts`: anterior/próximo, limites, "3 de 9", posição `?m=N`) (simples)
- [ ] T057 [P] [US4] Criar `tests/e2e/folha-culto-impressao.spec.ts` (build de produção): `page.pdf({ format: "A4" })` conta 1 página no culto típico e 2 sem cortar momento na ordem longa; fundo branco mesmo com tema escuro (`emulateMedia({ colorScheme: "dark" })`) (simples)
- [ ] T058 [P] [US4] Criar `tests/e2e/folha-culto-apresentacao.spec.ts`: tela 0, um momento por tela, ←/→/espaço/toque, texto longo rolável, "Sair" volta; sem acesso recebe a mesma indisponível (simples)

### Implementação de US4

- [ ] T059 [P] [US4] Criar `src/lib/folha-culto/apresentacao.ts` (navegação pura: posição, limites e indicador textual) (simples)
- [ ] T060 [P] [US4] Criar `src/components/folha-culto/ImpressaoDaFolha.tsx` (mesmo `montarFolha` da tela; referências como texto no papel) (simples)
- [ ] T061 [US4] Criar `src/app/(impressao)/agenda/[ocorrenciaId]/folha/imprimir/page.tsx` e o CSS de papel em `src/app/globals.css` (`@page` A4, `break-inside: avoid`, duas colunas; PDF pelo diálogo de imprimir do navegador em Q8, sem biblioteca nova) (complexa)
- [ ] T062 [P] [US4] Criar `src/components/folha-culto/ApresentacaoDoCulto.tsx` (cliente: um momento por tela, texto grande com `clamp()`, observação rolável, teclado/toque, `aria-live`, tela cheia se houver, sem links nas referências) (complexa)
- [ ] T063 [P] [US4] Criar `src/app/(apresentacao)/layout.tsx` (sem casco para não vazar menu/foco) (simples)
- [ ] T064 [US4] Criar `src/app/(apresentacao)/agenda/[ocorrenciaId]/folha/apresentar/page.tsx` (mesma regra de acesso/`notFound()` da folha; botão "Atualizar" mantém a posição) (complexa)
- [ ] T065 [US4] Ligar "Imprimir / salvar em PDF" e "Apresentar" em `src/components/folha-culto/CabecalhoDoCulto.tsx` (simples)

**Ponto de controle**: US4 independente — Vitest de apresentação e e2e de impressão/apresentação verdes; SC-004/SC-005 conferidos.

## Fase 7: Polishing e cuidados transversais

- [ ] T066 [P] Em `src/lib/historico/cobertura.ts` registrar `ordens_culto` como registrada (área `agenda`) e `momentos_culto` como filha, em `src/lib/historico/rotulos.ts` o tipo `ordem_culto`, e conferir a frase de `copiada_de`/`culto` em `src/lib/historico/frase.ts` (sem nome de pessoa) — histórico (029) no mesmo PR (complexa)
- [ ] T067 [P] Em `src/lib/meus-dados/registro.ts`, classificar todas as colunas novas (`ordens_culto.criado_por` como autoria; `momentos_culto.responsavel_perfil_id` como `nao` por Q3 decidido — **não** entra em "Meus dados", sem `meus_dados()` novo; `momentos_culto.responsavel_texto` como texto de gestão; `escalas.culto_ocorrencia_id` como técnica) e rodar o teste `registro-dados-pessoais` existente (complexa)
- [ ] T068 [P] Atualizar a página de privacidade em `src/app/(legal)/privacidade/page.tsx`: quem vê nome e função de outros ministérios na folha, nomes digitados pelo administrador como responsável e limite desses dados (simples)
- [ ] T069 [P] Avisar na confirmação de exclusão de evento do tipo culto em `src/components/AcoesDoEvento.tsx` que a ordem do culto será apagada e as escalas ligadas voltarão a ficar sem culto (risco R3 do plan) (simples)
- [ ] T070 [P] Conferir `specs/031-folha-do-culto/contracts/matriz-permissoes.md` contra o implementado (F1–F20, incluindo Q2/Q7) e corrigir divergências só no contrato, sem afrouxar a regra (simples)
- [ ] T071 [P] Acrescentar a linha da área "Folha do culto" em `docs/estrutura.md` (§2 e, se aplicável, §3), conferir a menção às áreas em `CONTRIBUTING.md` e reconferir `.github/mapa-de-areas.json` da T002 com `node scripts/ci/verificar-mapa.mjs` (simples)
- [ ] T072 [P] Criar `tests/e2e/folha-culto-acessibilidade.spec.ts` (axe nas três telas; 360 e 1280 px; foco visível; alvos ≥ 44 px; sem informação só por cor) (simples)
- [ ] T073 Executar as **11 sabotagens** S1–S11 de [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md) §3 (dobrar cada regra de propósito, confirmar o teste correspondente vermelho — F2/F3/F4/F7/F8/F10/F11/F12/F14/F15/F16 — restaurar e confirmar verde); registrar cada uma com data em `specs/031-folha-do-culto/validacao-sabotagens.md` (complexa)
- [ ] T074 Rodar os portões nesta ordem: `npx supabase db reset`, `npm run test:db`, `npm run test:integracao` (inteiros), `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e` (build de produção, áreas tocadas) e `node scripts/ci/verificar-mapa.mjs`; corrigir o que falhar (complexa)
- [ ] T075 Validar manualmente os 10 cenários de [quickstart.md](quickstart.md) (`npm run build && npm start`, dados fictícios "Pessoa NN"/`@teste.local`) e registrar no PR cenários verificados, omitidos (ex.: legibilidade a distância só manual), riscos residuais (R3/R5/R6) e capturas em 360/1280 px (simples)

## Fase 8: Publicação em produção (release)

- [ ] T076 (release) Conferir que o histórico de migrações do projeto de produção está registrado e bate com o repositório (5 migrações `2026122012000[1-5]`) (simples)
- [ ] T077 (release) Depois do merge em `main`: aprovar o workflow `Migracoes` (ambiente `producao`) e conferir que a simulação lista só as migrações novas (simples)
- [ ] T078 (release) Validar em produção os cenários de `specs/031-folha-do-culto/quickstart.md` (simples)

## Dependências e ordem de execução

- **Fase 1** sem dependências. **Fase 2** depende da T001–T003 e bloqueia todas as histórias: T004 (fixture) → bloco `[P]` de testes T005–T011 (vermelhos) → migrações T012–T016 em ordem.
- **US1** depende da Fase 2; é o MVP. Dentro de US1: testes T017–T021 → libs T022–T026 → navegação T027/T028 → componentes T029–T033 → `not-found` T034 → página T035 → botão T036 → entradas T037–T039.
- **US2** depende de US1 (mesma página/consultas), mas é testável sozinha pela folha do administrador. **US3** depende de US1 (`culto_da_escala`, entradas) — `ligar_escala_culto` já nasce na T015. **US4** depende de US1/US2 (`montarFolha`, ordem visível).
- Dentro de cada história: testes primeiro (vermelhos), depois libs puras, consultas/ações, componentes e, por último, a rota que integra. Arquivos tocados em duas fases (`page.tsx` da folha em US1/US2; detalhe da escala em US1/US3; `CabecalhoDoCulto.tsx` em US1/US4) são editados em sequência, nunca em paralelo.
- US2, US3 e US4 podem andar em paralelo **depois** de US1, em branches/worktrees separados (arquivos distintos), respeitando o limite de paralelismo do AGENTS.md.

### Exemplos de paralelismo ([P] reais)

```text
Fase 2 (depois da fixture T004, antes das migrações): T005 + T006 + T007 + T008 + T009 + T010 + T011 — arquivos distintos, nenhum depende do outro.
US1: T017 + T018 + T019 + T020 + T021 (testes); depois T022 + T023 + T024 + T025 + T026 (libs); depois T029 + T030 + T031 + T032 + T034 + T036 (componentes/página de erro distintos).
US2: T040 + T041 + T042 (testes); depois T043 + T044 (libs) e T046 + T047 + T048 (componentes distintos).
US4: T056 + T057 + T058 (testes); depois T059 + T060 + T062 + T063 (arquivos distintos).
Polishing: T066 + T067 + T068 + T069 + T070 + T071 + T072 — histórico, registro, privacidade, exclusão da Agenda, matriz, estrutura e acessibilidade em arquivos distintos.
```

## Estratégia de implementação

### MVP primeiro (US1)

1. Fase 1 + Fase 2 (banco provado por pgTAP 191–195 e integração, escritos antes das migrações).
2. Fase 3 (US1) → validar T017–T021 e os pontos de controle. Parar e validar antes de US2+
3. US2 → US3 → US4 incrementalmente, cada uma com seu ponto de controle.
4. Fase 7 (histórico 029, privacidade, sabotagens S1–S11, portões) antes do PR; Fase 8 só no release.

## Sugestão de modelos (simples × complexa)

Marcadas nas tarefas como `(simples)` e `(complexa)`. Resumo por fase:

| Fase | Simples — modelo barato | Complexa — banco/RLS/acesso |
|---|---|---|
| 1 Preparação (T001–T003) | T001, T002, T003 | — |
| 2 Fundação (T004–T016) | — | T004–T016 (todas) |
| 3 US1 (T017–T039) | T017–T021, T022–T025, T027–T034, T036–T039 | T026, T035 |
| 4 US2 (T040–T049) | T040–T044, T047, T048 | T045, T046, T049 |
| 5 US3 (T050–T055) | T050, T052, T054, T055 | T051, T053 |
| 6 US4 (T056–T065) | T056–T060, T063, T065 | T061, T062, T064 |
| 7 Polishing (T066–T075) | T068–T072, T075 | T066, T067, T073, T074 |
| 8 Release (T076–T078) | T076–T078 | — |

Recomendação de roteamento (AGENTS.md): tarefas `simples` com modelo barato (Ember/low–medium, conforme a fase); tarefas `complexa` — fixture, pgTAP de acesso, integração, migrações, `pode_ver_folha`/`ler_folha_culto`, escrita da ordem, ligação, histórico/privacidade e as sabotagens — com o modelo do `implement` (Sonnet/medium). Nunca paralelizar duas tarefas `complexa` que toquem o mesmo arquivo.

## Pontos de atenção

- **Acesso é decisão do banco, não da tela**: `pode_ver_folha`/`ler_folha_culto` na Fase 2; `permissoes.ts` não muda. Toda negação (F1–F20) provada em pgTAP **e** integração, com as 11 sabotagens S1–S11 executadas (T073).
- **Q1 continua pendente**: nenhuma tarefa registra autorização de escopo; o portão da Constituição segue aberto até Arthur decidir.
- **R4 (ligação não atômica)**: T053 — falha só na ligação não desfaz a escala; mensagem clara e campo continua editável.
- **R1 (acesso depende de `escalas.situacao`)**: nada de cache/coluna de acesso; pgTAP 192 percorre publicar/cancelar/remover vaga/desativar/excluir conta.
- **Sem `loading.tsx`** (ADR 0032), só tokens de cor, sem largura de contêiner fora de `padroes/`/`casco/`; e2e só no build de produção.
- **Ordem publicada salva na hora** (FR-014): um indicador, não duas cópias — o editor avisa (R8) e `conflito_versao` preserva o digitado (T045/T046).
