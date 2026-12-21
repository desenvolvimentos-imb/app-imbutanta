# Tarefas: Folha do culto

**Entrada**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/banco-rpc.md](contracts/banco-rpc.md), [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md), [contracts/rotas-e-telas.md](contracts/rotas-e-telas.md), [quickstart.md](quickstart.md).

**Formato**: `- [ ] T### [P?] [USn?] Descrição com caminho`. `[P]` = arquivos diferentes, sem dependência de tarefa aberta. `[USn]` = história da spec (US1 consultar, US2 montar/publicar a ordem, US3 ligar escalas ao culto, US4 imprimir/apresentar). Ao fim de cada descrição: `simples` (candidata a modelo barato) ou `complexa` (banco/RLS/acesso — modelo mais capaz, ver "Sugestão de modelos").

**Decisões registradas (Q2–Q8)**: Q2 pessoa escalada em culto 'só liderança' abre a folha; Q3 responsável do momento NÃO entra em 'Meus dados'; Q4 administrador edita ordem de culto já passado; Q5 culto que deixa de ser 'culto' mantém ligação e ordem dormentes e reversíveis; Q6 ligar escala a culto de outra data é permitido com aviso; Q7 líder sem vaga não vê a folha; Q8 PDF pelo diálogo de imprimir do navegador, sem biblioteca nova. Q1 (autorização de escopo para implementar) continua **pendente** — não registrar.

**Ordem**: Preparação → Fundação (pgTAP 191–195 escritos antes das 5 migrações) → US1 (consulta) → US2 (ordem) → US3 (ligação) → US4 (imprimir/apresentar) → Polishing → Publicação. Testes de cada fase escritos **antes** das funções/telas que testam (podem falhar até a implementação). Migrações novas só (nunca editar as aplicadas). E2e sempre no build de produção (`npm run test:e2e`), nunca no servidor de desenvolvimento.

## Fase 1: Preparação

- [ ] T001 Ler, antes de qualquer código, os docs do Next.js 16 em `node_modules/next/dist/docs/` indicados pelo AGENTS.md (grupos de rotas aninhados `(app)`/`(impressao)`/`(apresentacao)`, `not-found.tsx` por segmento, `params`/`searchParams` como Promises) e os padrões existentes `src/app/(app)/notificacoes/[id]/not-found.tsx` e `src/app/(impressao)/relatorios/imprimir/page.tsx` (simples)
- [ ] T002 [P] Registrar a área `folha-culto` em `.github/mapa-de-areas.json` (`codigo`: pastas da Fase 2–6 do plan; `banco`: `supabase/tests/191` a `195`; `e2e`: `tests/e2e/folha-culto-*`) e rodar `node scripts/ci/verificar-mapa.mjs` (simples)
- [ ] T003 [P] Criar `docs/decisions/0044-folha-do-culto.md` (ADR 0044: chave por ocorrência, coluna de ligação, tabelas fechadas, acesso `pode_ver_folha`, ampliação de visibilidade de nomes entre ministérios e decisões Q2–Q8) (simples)

## Fase 2: Fundação — banco, acesso e pgTAP antes das funções

**Meta**: tipo, tabelas fechadas, regra única de acesso, leitura, escrita, ligação e histórico no banco, provados por pgTAP 191–195 escritos antes.

- [ ] T004 Escrever `supabase/tests/191_folha_tabelas_e_rls.test.sql` (**antes** da migração): `situacao_ordem_culto`, `ordens_culto`, `momentos_culto` e `escalas.culto_ocorrencia_id` de [data-model.md](data-model.md) existem; RLS ligada, `revoke all` de `anon`/`authenticated`, nenhuma política; `has_table_privilege` falso para leitura/escrita direta (F11) (complexa)
- [ ] T005 Criar `supabase/migrations/20261220120001_folha_tabelas.sql` com o tipo `situacao_ordem_culto`, `ordens_culto` (`ordens_culto.ocorrencia_id`, `ordens_culto.situacao`, `ordens_culto.publicada_em`, `ordens_culto.versao`, `ordens_culto.criado_por`, `ordens_culto.criado_em`/`atualizado_em`), `momentos_culto` (`momentos_culto.id`, `momentos_culto.ocorrencia_id`, `momentos_culto.posicao`, `momentos_culto.titulo`, `momentos_culto.duracao_minutos`, `momentos_culto.responsavel_perfil_id`, `momentos_culto.responsavel_texto`, `momentos_culto.observacao`, check de no máximo um responsável), `escalas.culto_ocorrencia_id` (uuid `on delete set null`, índice parcial) e RLS fechada nas duas tabelas novas conforme [data-model.md](data-model.md) (complexa)
- [ ] T006 [P] Escrever `supabase/tests/192_folha_acesso.test.sql` (**antes** das funções de leitura): matriz completa F1–F9 de [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md) — visitante/pendente/recusada/removido, membro e líder sem vaga (Q7), escala em rascunho/cancelada e transições publicar/cancelar/remover vaga/desativar ministério/excluir conta, outro culto (F4), quem recusou mantém acesso (F5/FR-025), culto só liderança abre a escalada (Q2), varredura de chaves proibidas no jsonb (F7) (complexa)
- [ ] T007 [P] Escrever `supabase/tests/193_folha_ordem_escrita.test.sql` (**antes** das funções de escrita): só administrador grava (F10), ordem em edição invisível e edição salva de publicada visível sem republicar (F8), conflito de versão e limites (F12), responsável pessoa `responsavel_invalido` e nome após sair da escala/conta excluída (F13), cópia vira texto e nasce em edição sem mexer na origem (F14), editar culto já passado é permitido (Q4) (complexa)
- [ ] T008 [P] Escrever `supabase/tests/194_folha_ligacao_escala.test.sql` (**antes** de `ligar_escala_culto`): gestor do ministério liga, líder de outro ministério não, escala cancelada/encerrada e culto cancelado/outro tipo recusam, uma escala um culto, desligar, respostas e data intactas (F15), culto muda data/horário ou cancela sem tocar a escala (F16), culto deixa de ser 'culto' fica dormente e volta (Q5/F17), culto excluído zera a ligação (complexa)
- [ ] T009 [P] Escrever `supabase/tests/195_folha_historico_privacidade.test.sql` (**antes** da cobertura): criar/salvar/remover/publicar/despublicar/copiar ordem e ligar/desligar escala geram registro na área `agenda` (F18), nenhum nome digitado, título de momento ou nome de pessoa no registro; classificação de dados pessoais conferida (complexa)
- [ ] T010 Criar `supabase/migrations/20261220120002_folha_acesso.sql`: `eh_culto` e `pode_ver_folha` (regra única de [contracts/banco-rpc.md](contracts/banco-rpc.md) §1) — conta aprovada, culto válido, administrador ou vaga em escala publicada com `escalas.culto_ocorrencia_id` igual à ocorrência; ignora `so_lideranca` (Q2) e não concede ao líder sem vaga (Q7); `grant execute` só a `authenticated` (complexa)
- [ ] T011 Criar `supabase/migrations/20261220120003_folha_leitura.sql`: `ler_folha_culto` (jsonb, `null` para sem acesso e para inexistente; só escalas publicadas; nunca resposta/motivo/telefone/sexo/e-mail), `culto_da_escala` (inválido/dormente em Q5 devolve `null`), `divergencias_do_ministerio`, `cultos_das_minhas_escalas`, `listar_cultos_para_escala` e `listar_ordens_para_copiar` conforme [contracts/banco-rpc.md](contracts/banco-rpc.md) §2 (complexa)
- [ ] T012 Criar `supabase/migrations/20261220120004_folha_escrita.sql`: `salvar_ordem_culto` (`for update`, conferência de `ordens_culto.versao`, limites de `momentos_culto.titulo`/`duracao_minutos`/`responsavel_texto`/`observacao` e ≤ 40 momentos; salvar publicada vale na hora; Q4 sem trava de data), `publicar_ordem_culto` (idempotente), `copiar_ordem_culto` (pessoa vira texto, destino nasce `em_edicao`) e `ligar_escala_culto` (só coluna `escalas.culto_ocorrencia_id`, sem tocar data/horário/respostas; outra data permitida com divergência em Q6) (complexa)
- [ ] T013 Criar `supabase/migrations/20261220120005_folha_historico.sql`: `historico_cobrir` de `ordens_culto` (área `agenda`, tipo `ordem_culto`, transição `publicada`), `historico_cobrir_filho` de `momentos_culto`, lote da cópia e registro explícito da ligação; acrescentar `escalas.culto_ocorrencia_id` a `ignorar` na configuração de `escalas` (029) (complexa)

**Ponto de controle**: `npx supabase db reset && npm run test:db` passam (191–195 verdes); nenhuma tela mudou.

## Fase 3: História 1 — Consultar a folha do culto (P1) 🎯 MVP

**Meta**: pessoa escalada (e administrador) abre a folha pelos três caminhos e vê horário, escalas publicadas de todos os ministérios e ordem publicada; sem acesso recebe a mesma página de indisponível.
**Teste independente**: culto X com escalas publicadas de dois ministérios e ordem publicada; Pessoa 01 abre a folha a partir da própria escala, da Agenda e de "Minhas escalas"; Pessoa 03/04 e id inventado recebem "Folha do culto indisponível".

### Testes de US1 (antes das telas)

- [ ] T014 [P] [US1] Criar `tests/unit/folha-culto/visao.test.ts`: `montarFolha` monta o mesmo modelo para tela/papel/telão, estados sem ordem publicada e sem escalas, e varredura de chaves proibidas (resposta, motivo, telefone, sexo, e-mail) que falham hoje (simples)
- [ ] T015 [P] [US1] Criar `tests/unit/folha-culto/divergencia.test.ts`: textos de divergência e de culto cancelado, comparação de data e de horário (dia inteiro só compara data) (simples)
- [ ] T016 [P] [US1] Criar `tests/integration/folha-culto-acesso-api.test.ts`: cada perfil da matriz pela API (F1–F9), tentativa de `select`/`insert`/`update` direto em `ordens_culto`/`momentos_culto` (F11) e URL digitada sem acesso (complexa)
- [ ] T017 [P] [US1] Criar `tests/e2e/folha-culto-consulta.spec.ts` e `tests/e2e/folha-culto-consulta-computador.spec.ts` (build de produção): três caminhos de entrada em ≤ 3 toques, coluna única em 360 px, ordem e escalas lado a lado em 1280 px, aviso "ordem ainda não publicada", versão nova ao reabrir (simples)
- [ ] T018 [P] [US1] Criar `tests/e2e/folha-culto-acesso.spec.ts`: membro, líder sem vaga (Q7), escalada só em rascunho, só em outro culto e id inventado recebem a mesma página; escalada que recusou abre (simples)

### Implementação de US1

- [ ] T019 [P] [US1] Criar `src/lib/folha-culto/tipos.ts` (formas do jsonb de `ler_folha_culto` e dos momentos, conforme [contracts/banco-rpc.md](contracts/banco-rpc.md) §2) (simples)
- [ ] T020 [P] [US1] Criar `src/lib/folha-culto/visao.ts` com `montarFolha()` — modelo único de tela, papel e telão, sem banco (simples)
- [ ] T021 [P] [US1] Criar `src/lib/folha-culto/divergencia.ts` (rótulos e textos de divergência/cancelado sobre `escalas.culto_ocorrencia_id` resolvido por `culto_da_escala`) (simples)
- [ ] T022 [US1] Criar `src/lib/folha-culto/consultas.ts` (chama `ler_folha_culto`, `culto_da_escala`, `cultos_das_minhas_escalas`, `pode_ver_folha`; sem regra de acesso própria) e `src/lib/folha-culto/erros.ts` (código do banco → português) em `src/lib/folha-culto/` (complexa)
- [ ] T023 [US1] Acrescentar a rota "Folha do culto" (área `igreja`, pai o detalhe da Agenda) em `src/lib/navegacao/definicao.ts` e a forma do esqueleto em `src/lib/navegacao/forma-esqueleto.ts`; **sem** `loading.tsx` e sem regra em `src/lib/auth/permissoes.ts` (simples)
- [ ] T024 [P] [US1] Criar `src/components/folha-culto/CabecalhoDoCulto.tsx` e `src/components/folha-culto/OrdemDoCulto.tsx` (referências via `TextoComReferencias` de `src/components/biblia/TextoComReferencias.tsx`; etiqueta "Sua parte") (simples)
- [ ] T025 [P] [US1] Criar `src/components/folha-culto/EscalasDoCulto.tsx`, `src/components/folha-culto/AvisoDeDivergencia.tsx` e `src/components/folha-culto/FolhaDoCulto.tsx` (só escalas publicadas; nenhum dado de contato) (simples)
- [ ] T026 [US1] Criar `src/app/(app)/agenda/[ocorrenciaId]/folha/page.tsx` (lê `ler_folha_culto` via `consultas.ts`; `notFound()` para sem acesso, inexistente e id inválido) e `src/app/(app)/agenda/[ocorrenciaId]/folha/not-found.tsx` ("Esta folha aparece só para quem está escalado neste culto…", sem revelar existência) (complexa)
- [ ] T027 [P] [US1] Criar `src/components/folha-culto/BotaoFolhaDoCulto.tsx` ("Ver folha do culto", só renderiza com `pode_ver_folha`) (simples)
- [ ] T028 [US1] Ligar as entradas contextuais: botão no detalhe em `src/app/(app)/agenda/[ocorrenciaId]/page.tsx`, botão no cartão em `src/app/(app)/minhas-escalas/page.tsx` e "Ver folha do culto" no detalhe da escala em `src/app/(app)/ministerios/[id]/escalas/[escalaId]/page.tsx` (simples)

**Ponto de controle**: US1 testável sozinha — T014–T018, `npm run test:integracao` (folha) e `npm run test:e2e` (consulta/acesso) verdes.

## Fase 4: História 2 — Montar e publicar a ordem do culto (P2)

**Meta**: administrador monta a ordem (adicionar, editar, remover, reordenar), copia de culto anterior e publica/despublica; pessoa escalada só vê a publicada.
**Teste independente**: como administrador, copiar a ordem de culto anterior, editar dois momentos (um com referência "João 3:16" virando link), publicar e conferir como Pessoa 01; salvar de novo aparece sem republicar; despublicar esconde.

### Testes de US2 (antes do editor)

- [ ] T029 [P] [US2] Criar `tests/unit/folha-culto/validacao.test.ts` e `tests/unit/folha-culto/limites.test.ts`: espelho de `limites.ts` conferido contra o banco (40 momentos; faixas de `momentos_culto.titulo`, `momentos_culto.duracao_minutos`, `momentos_culto.responsavel_texto`, `momentos_culto.observacao`) (simples)
- [ ] T030 [P] [US2] Criar `tests/integration/folha-culto-concorrencia.test.ts`: duas gravações em paralelo com a mesma `ordens_culto.versao` — uma vence, a outra recebe `conflito_versao` sem gravar (complexa)
- [ ] T031 [P] [US2] Criar `tests/e2e/folha-culto-ordem.spec.ts` (build de produção): copiar, editar, publicar, salvar publicada sem republicar, despublicar, conflito preserva o digitado e aviso fixo "salvar já vale para todos" (simples)

### Implementação de US2

- [ ] T032 [P] [US2] Criar `src/lib/folha-culto/limites.ts` (40 momentos, 80/600/80 caracteres, duração 1–600 min, espelhando `momentos_culto` de [data-model.md](data-model.md)) (simples)
- [ ] T033 [P] [US2] Criar `src/lib/folha-culto/validacao.ts` (valida o rascunho do editor; o banco decide) (simples)
- [ ] T034 [US2] Criar `src/app/(app)/agenda/[ocorrenciaId]/folha/acoes.ts` (ações de servidor para `salvar_ordem_culto`, `publicar_ordem_culto` e `copiar_ordem_culto`, com mensagens de `erros.ts` e sem vazar código cru) (complexa)
- [ ] T035 [P] [US2] Criar `src/components/folha-culto/EditorDaOrdem.tsx` (cliente: adicionar/editar/remover/mover para cima/baixo acessível por teclado, responsável pessoa escalada ou texto, contador de caracteres) (complexa)
- [ ] T036 [P] [US2] Criar `src/components/folha-culto/CopiarOrdem.tsx` (lista de `listar_ordens_para_copiar`, confirmação se já houver momentos) e `src/components/folha-culto/PublicarOrdem.tsx` (simples)
- [ ] T037 [US2] Integrar o editor em `src/app/(app)/agenda/[ocorrenciaId]/folha/page.tsx` só para administrador (pessoa escalada nunca recebe o componente nem o bloco `edicao`), incluindo o botão "Editar ordem" no cabeçalho (complexa)

**Ponto de controle**: US1 + US2 independentes — pgTAP 193, concorrência e e2e de ordem verdes.

## Fase 5: História 3 — Ligar as escalas ao culto (P3)

**Meta**: ao criar/editar escala, escolher o culto da Agenda; escala publicada ligada aparece na folha; divergência e cancelamento visíveis sem tocar a escala.
**Teste independente**: criar escala escolhendo culto (data/horário sugeridos, Q6), publicar e vê-la na folha; editar escala antiga sem culto e ligá-la; mudar o culto na Agenda e conferir escala e respostas intactas com aviso ao líder.

### Testes de US3 (antes do formulário)

- [ ] T038 [US3] Criar `tests/e2e/folha-culto-ligacao.spec.ts` (build de produção): campo "Culto" sugere data/horário, escala aparece na folha ao publicar, escala sem culto não aparece, falha só na ligação mostra "Escala salva, mas não foi possível ligar ao culto" (simples)

### Implementação de US3

- [ ] T039 [US3] Estender `src/lib/folha-culto/consultas.ts` com `listarCultosParaEscala` e `divergenciasDoMinisterio` (wrappers de `listar_cultos_para_escala` e `divergencias_do_ministerio`; sem mudar `ler_escala`/`listar_escalas_ministerio`) (complexa)
- [ ] T040 [US3] Acrescentar o campo "Culto da Agenda (opcional)" em `src/components/FormularioEscala.tsx` (select "Sem culto" + próximos cultos; ao escolher sugere data e horário, permitindo outra data com aviso em Q6) (simples)
- [ ] T041 [US3] Em `src/app/(app)/ministerios/[id]/escalas/acoes.ts`, chamar `ligar_escala_culto` depois de `criar_escala`/`editar_escala` quando o culto existe/muda (assinaturas intactas; falha na 2ª chamada deixa a escala salva sem ligação, com mensagem clara) (complexa)
- [ ] T042 [US3] Em `src/app/(app)/ministerios/[id]/escalas/[escalaId]/page.tsx`, mostrar aviso de divergência/cancelamento vindo de `culto_da_escala` (sem alterar data, horário nem respostas da escala) (simples)
- [ ] T043 [US3] Em `src/app/(app)/ministerios/[id]/page.tsx` (lista de escalas do ministério), mostrar etiquetas "Culto mudou"/"Culto cancelado" via `divergencias_do_ministerio`, só para o gestor (simples)

**Ponto de controle**: US3 independente — pgTAP 194 e e2e de ligação verdes; escalas sem culto seguem como antes.

## Fase 6: História 4 — Imprimir, salvar em PDF e projetar (P4)

**Meta**: quem acessa a folha imprime/PDF (layout próprio A4) e apresenta momento a momento em tela limpa; quem não acessa é impedido igual (F20).
**Teste independente**: folha típica (≤ 10 momentos, 4 escalas) imprime em uma página A4 com as mesmas informações da tela; apresentação avança/volta por todos os momentos com teclado e toque.

### Testes de US4 (antes das telas)

- [ ] T044 [P] [US4] Criar `tests/unit/folha-culto/apresentacao.test.ts` (navegação pura de `apresentacao.ts`: anterior/próximo, limites, "3 de 9", posição `?m=N`) (simples)
- [ ] T045 [P] [US4] Criar `tests/e2e/folha-culto-impressao.spec.ts` (build de produção): `page.pdf({ format: "A4" })` conta 1 página no culto típico e 2 sem cortar momento na ordem longa; fundo branco mesmo com tema escuro (`emulateMedia({ colorScheme: "dark" })`) (simples)
- [ ] T046 [P] [US4] Criar `tests/e2e/folha-culto-apresentacao.spec.ts`: tela 0, um momento por tela, ←/→/espaço/toque, texto longo rolável, "Sair" volta; sem acesso recebe a mesma indisponível (simples)

### Implementação de US4

- [ ] T047 [P] [US4] Criar `src/lib/folha-culto/apresentacao.ts` (navegação pura: posição, limites e indicador textual) (simples)
- [ ] T048 [P] [US4] Criar `src/components/folha-culto/ImpressaoDaFolha.tsx` (mesmo `montarFolha` da tela; referências como texto no papel) (simples)
- [ ] T049 [US4] Criar `src/app/(impressao)/agenda/[ocorrenciaId]/folha/imprimir/page.tsx` e o CSS de papel em `src/app/globals.css` (`@page` A4, `break-inside: avoid`, duas colunas; PDF pelo diálogo de imprimir do navegador em Q8, sem biblioteca nova) (complexa)
- [ ] T050 [P] [US4] Criar `src/components/folha-culto/ApresentacaoDoCulto.tsx` (cliente: um momento por tela, texto grande com `clamp()`, observação rolável, teclado/toque, `aria-live`, tela cheia se houver, sem links nas referências) (complexa)
- [ ] T051 [US4] Criar `src/app/(apresentacao)/layout.tsx` (sem casco para não vazar menu/foco) e `src/app/(apresentacao)/agenda/[ocorrenciaId]/folha/apresentar/page.tsx` (mesma regra de acesso/`notFound()` da folha; botão "Atualizar" mantém a posição) (complexa)
- [ ] T052 [US4] Ligar "Imprimir / salvar em PDF" e "Apresentar" em `src/components/folha-culto/CabecalhoDoCulto.tsx` (simples)

**Ponto de controle**: US4 independente — Vitest de apresentação e e2e de impressão/apresentação verdes; SC-004/SC-005 conferidos.

## Fase 7: Polishing e cuidados transversais

- [ ] T053 [P] Em `src/lib/historico/cobertura.ts` registrar `ordens_culto` como registrada (área `agenda`) e `momentos_culto` como filha, e em `src/lib/historico/rotulos.ts` o tipo `ordem_culto`; conferir a frase de `copiada_de`/`culto` em `src/lib/historico/frase.ts` (sem nome de pessoa) — histórico (029) no mesmo PR (complexa)
- [ ] T054 [P] Em `src/lib/meus-dados/registro.ts`, classificar todas as colunas novas (`ordens_culto.criado_por` como autoria; `momentos_culto.responsavel_perfil_id` como `nao` por Q3 decidido — **não** entra em "Meus dados", sem `meus_dados()` novo; `momentos_culto.responsavel_texto` como texto de gestão; `escalas.culto_ocorrencia_id` como técnica) e rodar o teste `registro-dados-pessoais` existente (complexa)
- [ ] T055 [P] Atualizar a página de privacidade em `src/app/(legal)/privacidade/page.tsx`: quem vê nome e função de outros ministérios na folha, nomes digitados pelo administrador como responsável e limite desses dados (simples)
- [ ] T056 [P] Conferir `specs/031-folha-do-culto/contracts/matriz-permissoes.md` contra o implementado (F1–F20, incluindo Q2/Q7) e corrigir divergências só no contrato, sem afrouxar a regra (simples)
- [ ] T057 [P] Acrescentar a linha da área "Folha do culto" em `docs/estrutura.md` (§2 e, se aplicável, §3) e conferir `.github/mapa-de-areas.json` da T002 com `node scripts/ci/verificar-mapa.mjs` (simples)
- [ ] T058 [P] Criar `tests/e2e/folha-culto-acessibilidade.spec.ts` (axe nas três telas; 360 e 1280 px; foco visível; alvos ≥ 44 px; sem informação só por cor) (simples)
- [ ] T059 Executar as **11 sabotagens** S1–S11 de [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md) §3 (dobrar cada regra de propósito, confirmar o teste correspondente vermelho — F2/F3/F4/F7/F8/F10/F11/F12/F14/F15/F16 — restaurar e confirmar verde); registrar cada uma com data em `specs/031-folha-do-culto/validacao-sabotagens.md` (complexa)
- [ ] T060 Rodar os portões nesta ordem: `npx supabase db reset`, `npm run test:db`, `npm run test:integracao` (inteiros), `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e` (build de produção, áreas tocadas) e `node scripts/ci/verificar-mapa.mjs`; corrigir o que falhar (complexa)
- [ ] T061 Validar manualmente os 10 cenários de [quickstart.md](quickstart.md) (`npm run build && npm start`, dados fictícios "Pessoa NN"/`@teste.local`) e registrar no PR cenários verificados, omitidos (ex.: legibilidade a distância só manual), riscos residuais (R3/R5/R6) e capturas em 360/1280 px (simples)

## Fase 8: Publicação em produção (release)

- [ ] T062 (release) Conferir que o histórico de migrações do projeto de produção está registrado e bate com o repositório (5 migrações `2026122012000[1-5]`) (simples)
- [ ] T063 (release) Depois do merge em `main`: aprovar o workflow `Migrações` (ambiente `producao`) e conferir que a simulação lista só as migrações novas (simples)
- [ ] T064 (release) Validar em produção os cenários de `specs/031-folha-do-culto/quickstart.md` (simples)

## Dependências e ordem de execução

- **Fase 1** sem dependências. **Fase 2** depende da T001–T003 e bloqueia todas as histórias (pgTAP escritos antes das migrações T010–T013).
- **US1** depende da Fase 2; é o MVP. **US2** depende de US1 (mesma página/consultas) mas é testável sozinha pela folha do administrador. **US3** depende de US1 (`culto_da_escala`, entradas) — `ligar_escala_culto` já nasce na T012. **US4** depende de US1/US2 (`montarFolha`, ordem visível).
- Dentro de cada história: testes primeiro (vermelhos), depois libs puras, consultas/ações, componentes e, por último, a rota que integra.
- US2, US3 e US4 podem andar em paralelo **depois** de US1, em branches/worktrees separados (arquivos distintos), respeitando o limite de paralelismo do AGENTS.md.

### Exemplos de paralelismo ([P] reais)

```text
Fase 2 (antes das migrações): T006 + T007 + T008 + T009 — quatro arquivos pgTAP distintos, sem depender um do outro.
US1: T014 + T015 + T016 + T017 + T018 (testes) e depois T019 + T020 + T021 (tipos/visão/divergência) e T024 + T025 + T027 (componentes distintos).
US4: T044 + T045 + T046 (testes) e depois T047 + T048 + T050 (arquivos distintos).
Polishing: T053 + T054 + T055 + T056 + T057 + T058 — histórico, registro, privacidade, matriz, estrutura e acessibilidade em arquivos distintos.
```

## Estratégia de implementação

### MVP primeiro (US1)

1. Fase 1 + Fase 2 (banco provado por pgTAP 191–195).
2. Fase 3 (US1) → validar T014–T018 e os pontos de controle. Parar e validar antes de US2+
3. US2 → US3 → US4 incrementalmente, cada uma com seu ponto de controle.
4. Fase 7 (histórico 029, privacidade, sabotagens S1–S11, portões) antes do PR; Fase 8 só no release.

## Sugestão de modelos (simples × complexa)

Marcadas nas tarefas como `(simples)` e `(complexa)`. Resumo por fase:

| Fase | Simples — modelo barato | Complexa — banco/RLS/acesso |
|---|---|---|
| 1 Preparação (T001–T003) | T001, T002, T003 | — |
| 2 Fundação (T004–T013) | — | T004–T013 (todas) |
| 3 US1 (T014–T028) | T014, T015, T017–T021, T023–T025, T027, T028 | T016, T022, T026 |
| 4 US2 (T029–T037) | T029, T031–T033, T036 | T030, T034, T035, T037 |
| 5 US3 (T038–T043) | T038, T040, T042, T043 | T039, T041 |
| 6 US4 (T044–T052) | T044–T048, T052 | T049, T050, T051 |
| 7 Polishing (T053–T061) | T055–T058, T061 | T053, T054, T059, T060 |
| 8 Release (T062–T064) | T062–T064 | — |

Recomendação de roteamento (AGENTS.md): tarefas `simples` com modelo barato (Ember/low–medium, conforme a fase); tarefas `complexa` — pgTAP de acesso, migrações, `pode_ver_folha`/`ler_folha_culto`, escrita da ordem, ligação, histórico/privacidade e as sabotagens — com o modelo do `implement` (Sonnet/medium). Nunca paralelizar duas tarefas `complexa` que toquem o mesmo arquivo de migração.

## Pontos de atenção

- **Acesso é decisão do banco, não da tela**: `pode_ver_folha`/`ler_folha_culto` na Fase 2; `permissoes.ts` não muda. Toda negação (F1–F20) provada em pgTAP **e** integração, com as 11 sabotagens S1–S11 executadas (T059).
- **Q1 continua pendente**: nenhuma tarefa registra autorização de escopo; o portão da Constituição segue aberto até Arthur decidir.
- **R4 (ligação não atômica)**: T041 — falha só na ligação não desfaz a escala; mensagem clara e campo continua editável.
- **R1 (acesso depende de `escalas.situacao`)**: nada de cache/coluna de acesso; pgTAP 192 percorre publicar/cancelar/remover vaga/desativar/excluir conta.
- **Sem `loading.tsx`** (ADR 0032), só tokens de cor, sem largura de contêiner fora de `padroes/`/`casco/`; e2e só no build de produção.
- **Ordem publicada salva na hora** (FR-014): um indicador, não duas cópias — o editor avisa (R8) e `conflito_versao` preserva o digitado (T034/T035).
