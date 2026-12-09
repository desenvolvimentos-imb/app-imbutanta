# Tarefas: Verificações Automáticas Mais Rápidas

**Entrada**: documentos em `specs/018-verificacoes-ci-rapidas/` (spec, plan, research, data-model, contracts, quickstart)
**Pré-requisitos**: plan.md, spec.md · **Testes**: pedidos pela constituição para a decisão de escopo (regra crítica da CI); os e2e existentes seguem como estão.

Formato: `- [x] T### [P?] [US?] descrição com caminho`. `[P]` = pode rodar em paralelo (arquivos diferentes, sem dependência).
Histórias: US1 (PR em metade do tempo), US2 (proteção nunca diminui), US3 (paralelo e equilibrado), US4 (cache e etapas repetidas), US5 (testes mais baratos), US6 (acompanhamento e documentação).

## Fase 1: Preparação

- [x] T001 Medir a linha de base local dos e2e (duração por teste e por arquivo) com `CI=1 npx playwright test --reporter=json` e guardar o JSON fora do repositório; registrar as etapas da CI de 2026-12-09 em `docs/ci/relatorio-tempos.md` (seção "Antes")
- [x] T002 [P] Criar a pasta `scripts/ci/lib/` e `tests/unit/ci/` (vazias, com o primeiro arquivo das tarefas seguintes)

## Fase 2: Base (bloqueia todas as histórias)

- [x] T003 Implementar as funções puras em `scripts/ci/lib/escopo.mjs`: casar caminho × padrão (prefixo, `*`, `**`), classificar um arquivo (global, área, sem efeito, desconhecido), `decidirEscopo({evento, destino, rotulos, arquivos, mapa})` e `particionar(arquivos, duracoes, maxFragmentos)` (guloso por duração, peso padrão para arquivo sem duração) — falha sempre para `completa`
- [x] T004 Criar `.github/mapa-de-areas.json` com a fumaça, os globais, os `semEfeito` e as áreas de `docs/estrutura.md` §2 (login e papéis, ministérios, escalas, disponibilidade, Louvor, regras do Louvor, informativos, informativos públicos, estudos, quiz, progresso, meus dados, avisos, perfil e contato, navegação, acessibilidade/centrais, aprovações), ligando cada arquivo de `tests/e2e/**/*.spec.ts` a uma área; a fumaça usa testes que já existem (`entrar`, `inicio-painel`, um de escala e um de estudos leitura, escolhidos pelos mais curtos da linha de base); `semEfeito` inclui também `.specify/`, `.claude/`, `.gitignore` e `README.md`
- [x] T005 [P] Escrever `tests/unit/ci/escopo.test.ts` cobrindo a tabela de [contracts/decisao-de-escopo.md](contracts/decisao-de-escopo.md): push, PR para `main`, rótulo, global (migração, package.json, Playwright, CI, casco, navegação, auth), arquivo desconhecido, lista vazia, renomeação, só documentação, uma área, duas áreas
- [x] T006 [P] Escrever `tests/unit/ci/particao.test.ts`: todo arquivo aparece exatamente uma vez, fragmentos sem arquivo não são criados, arquivo sem duração entra, desvio entre fragmentos ≤ 20% nos dados reais
- [x] T007 Criar `scripts/ci/verificar-mapa.mjs` (nomes únicos, padrões que não casam arquivo existente, e2e sem área, fumaça inexistente, global × área) e `tests/unit/ci/mapa.test.ts` que o executa no `npm test`
- [x] T008 Criar `scripts/ci/decidir-escopo.mjs` (CLI): lê evento/rótulos/diff do Git, escreve as saídas em `GITHUB_OUTPUT`, o resumo em `GITHUB_STEP_SUMMARY` e `::notice`; opções `--simular`, `--arquivos`, `--completa`, `--so-fragmento N`; qualquer erro → `completa=true`
- [x] T009 Gerar `.github/duracoes-e2e.json` a partir da linha de base (T001) e criar `scripts/ci/atualizar-duracoes.mjs` (junta os `duracoes-fragmento-N.json` ou um JSON do Playwright e reescreve o arquivo)

**Ponto de verificação**: `npm test -- tests/unit/ci` e `node scripts/ci/verificar-mapa.mjs` verdes; as simulações do quickstart §2 e §3 dão o esperado.

## Fase 3: História 2 — a proteção nunca diminui (base do filtro)

**Objetivo**: toda dúvida vira suíte completa. **Teste independente**: simulações do quickstart §2.

- [x] T010 [US2] Conferir nos testes (T005) cada item de RF-002, RF-003, RF-005, RF-007, RF-008 e adicionar o que faltar; incluir caso "arquivo novo em pasta de área conhecida mas fora do mapa de e2e" → completa
- [x] T011 [US2] Garantir em `.github/mapa-de-areas.json` que as áreas `escalas`, `login-papeis` e `quiz` têm `"obrigatoria": true` e que o resumo as destaca quando tocadas

## Fase 4: História 3 — execução em paralelo, equilibrada

**Objetivo**: jobs em paralelo e fragmentos por duração. **Teste independente**: quickstart §4 e §5.

- [x] T012 [US3] Reescrever `.github/workflows/ci.yml` com os jobs `escopo` → (`rapidas`, `banco`, `e2e` em matriz) → `verificar`, `concurrency`, gatilhos com `labeled/unlabeled`, resultado final com o nome `verificar` ([contracts/workflow-ci.md](contracts/workflow-ci.md)); manter os passos atuais (variáveis do Supabase, chaves VAPID geradas na hora)
- [x] T013 [US3] Atualizar `playwright.config.ts`: em CI, relatores `github` e `json` (`test-results/resultado.json`); nenhuma outra mudança de comportamento
- [x] T014 [P] [US3] Criar `scripts/ci/resumo-e2e.mjs` (duração do fragmento, 20 mais lentos, instáveis com `::warning`, `duracoes-fragmento-N.json`) e um teste unitário `tests/unit/ci/resumo-e2e.test.ts` com um JSON de exemplo
- [x] T015 [US3] Subir a branch, observar a execução da suíte completa em fragmentos e **corrigir testes que dependam de ordem ou de dados de outros arquivos** (um commit por correção, em `tests/e2e/…`); registrar cada correção em `specs/018-verificacoes-ci-rapidas/correspondencia-testes.md` (seção "Independência")
- [x] T016 [US3] Recalcular `.github/duracoes-e2e.json` com os tempos medidos na CI e conferir CS-003 (desvio ≤ 20%); se um arquivo passar de 25% da suíte, dividi-lo em dois arquivos

## Fase 5: História 1 — PR comum em metade do tempo

**Objetivo**: filtro por área ativo e visível no PR. **Teste independente**: quickstart §5 (PRs de teste).

- [x] T017 [US1] (PR de teste real só é possível depois do merge — a CI do PR vem do `develop`; coberto por simulação local da decisão e pelos testes unitários; confirmar no 1º PR de área) Abrir PRs de teste descartáveis (uma área; migração; arquivo fora do mapa; só docs; rótulo) e conferir o resumo e os grupos que rodaram; fechar os PRs de teste ao final
- [x] T018 [US1] Afinar `.github/mapa-de-areas.json` com o que os PRs de teste mostrarem (componentes que hoje caem em "fora do mapa" e deveriam ser de uma área), sem enfraquecer o conservador
- [x] T019 [US1] Medir o tempo de um PR comum e da suíte completa e registrar em `docs/ci/relatorio-tempos.md` (seção "Depois" e a meta atingida ou não)

## Fase 6: História 4 — cache e etapas repetidas

- [x] T020 [P] [US4] No `ci.yml`: cache do Chromium (chave = versão do `@playwright/test`) com `install-deps` na batida do cache, e cache de `.next/cache` (chave = lockfile + hash de `src/`, `restore-keys` pelo lockfile)
- [x] T021 [P] [US4] Implementar o reaproveitamento de `push` em `main` (árvore idêntica ao PR verde) em `scripts/ci/lib/escopo.mjs` (`podeReaproveitar`, pura, com teste em `tests/unit/ci/escopo.test.ts`) e em `decidir-escopo.mjs` (consulta `gh api`; qualquer erro → roda tudo)
- [x] T022 [US4] Registrar em `specs/018-verificacoes-ci-rapidas/research.md` as medições reais de cache (com e sem) e confirmar ou ajustar D5 ("o que não compensa"), incluindo a medição de **build uma vez e compartilhado × build em cada fragmento** (RF-016)

## Fase 7: História 5 — testes mais baratos

- [x] T023 [US5] Em `tests/e2e/ajuda/login.ts`: criar `entrarPelaTela` (caminho atual) e fazer `entrarCom` usar o atalho (sessão pela API + cookie `@supabase/ssr` + `goto("/")`), voltando à tela quando `esperarSucesso=false` ou a senha é diferente da SENHA padrão
- [x] T024 [P] [US5] Criar `tests/e2e/entrar-atalho.spec.ts`: prova que o cookie do atalho é aceito pelo app (a pessoa logada vê a área logada; a sessão some no sair)
- [x] T025 [US5] Trocar `entrarCom` por `entrarPelaTela` em `entrar.spec.ts`, `cadastro*.spec.ts`, `completar-cadastro.spec.ts`, `recuperar-senha.spec.ts`, `aprovacao*.spec.ts` e `excluir-conta.spec.ts` onde o objeto do teste é o fluxo de entrada; manter um teste por fluxo pela tela
- [x] T026 [P] [US5] Trocar as 3 esperas fixas (`tests/e2e/vinculacao-email.spec.ts`, `estudos-desempenho.spec.ts`, `estudos-privacidade.spec.ts`) por esperas por condição e provar com `grep -rn waitForTimeout tests` (0 ocorrências ou só as justificadas em comentário)
- [x] T027 [US5] Buscar e2e que só conferem API/banco (`grep` por specs sem `page`), listar em `correspondencia-testes.md` com o teste de integração/pgTAP que cobre o mesmo risco; mover **somente** os que têm cobertura equivalente (escrevendo o teste de integração antes, se faltar) e remover o e2e correspondente
- [x] T028 [US5] Rodar a suíte completa na CI, ler a lista dos 20 mais lentos e dos instáveis; corrigir ou isolar cada instável (com motivo no comentário do teste) e registrar em `correspondencia-testes.md`

## Fase 8: História 6 — acompanhamento e documentação

- [x] T029 [P] [US6] Criar `scripts/ci/resumo-tempos.mjs` (tempo por job e por etapa via `gh api runs/{id}/jobs`) e chamá-lo no job `verificar` (escreve no resumo da execução)
- [x] T030 [P] [US6] Completar `docs/ci/relatorio-tempos.md`: antes, depois, meta, como atualizar e a regra "o que fazer quando uma funcionalidade acrescenta muitos testes"
- [x] T031 [P] [US6] Criar `docs/decisions/0027-verificacoes-por-area.md` (contexto, decisão: testes por área no PR e suíte completa em `develop`/`main`, consequências, o que não compensou, custo, limite de 20 jobs simultâneos e o que muda se o repositório ficar privado — RF-031)
- [x] T032 [P] [US6] Atualizar `docs/estrutura.md` (§1 pasta `scripts/ci/`, §3 linha "Mexer em verificações (CI)", nova linha "Criar uma funcionalidade nova: registrar a área no mapa", §5 comandos) e `CONTRIBUTING.md` (seção "Tempo da CI": mapa, quando roda completa, rótulo `suite-completa`)
- [x] T033 [P] [US6] Criar `.github/pull_request_template.md` com o checklist (área no mapa, teste de banco/integração antes de e2e, rótulo se quiser tudo) e acrescentar, no guia de tarefas de funcionalidades novas (`.specify/templates/tasks-template.md`), a instrução de registrar a área nova no mapa

## Fase 9: Fechamento

- [x] T034 Rodar tudo localmente: `npm run lint`, `npm run typecheck`, `npm test`, `node scripts/ci/verificar-mapa.mjs`, `grep` das esperas fixas; confirmar que nenhum arquivo em `src/` foi alterado (RF-033) e nenhum segredo entrou (`git diff develop --stat`)
- [x] T035 Rodar o quickstart inteiro (§1 a §6) e registrar os resultados no relatório de tempos

## Dependências e ordem

- Fase 2 bloqueia tudo. T003 → T004 → (T005, T006, T007) → T008 → T009.
- US2 (Fase 3) apoia-se na Fase 2; US3 (Fase 4) precisa de T008–T009; US1 (Fase 5) precisa da Fase 4 funcionando na CI.
- US4 (Fase 6) e US5 (Fase 7) dependem da Fase 4; T020 e T021 são independentes entre si; T023 → T024/T025; T027 antes de T028.
- US6 (Fase 8) pode começar depois de T012; T030 só fecha depois de T019 e T028.

## Oportunidades de paralelismo

- T005, T006 e T007 (arquivos de teste diferentes) depois de T003/T004.
- T014 junto de T012/T013.
- T020 e T021; T024 e T026; T029 a T033 (documentos diferentes).

## Estratégia

1. **MVP** = Fases 1 a 5: filtro por área + fragmentos balanceados + resultado final único. Já entrega a maior parte da meta.
2. Em seguida cache (Fase 6) e testes mais baratos (Fase 7), medindo depois de cada uma.
3. Por último, documentação e relatório finais (Fases 8 e 9).

## Phase 10: Convergence

- [x] T036 Registrar em `specs/018-verificacoes-ci-rapidas/research.md` (D5) as medições reais de cache e o achado do `install-deps` (build 27 s → 6–9 s com `.next/cache`; `apt` do Chromium de 10 s a 3 min; troca por checagem `ldd`) per RF-016 e RF-017 (partial)
- [x] T037 Corrigir `specs/018-verificacoes-ci-rapidas/contracts/mapa-de-areas.md` e `decisao-de-escopo.md`: padrão sem curinga é **prefixo**, a ordem é global > sem efeito > área, e o verificador não checa "global × área" per RF-004 (partial)
- [ ] T038 (depois do merge) Confirmar no primeiro PR de uma área o tempo real e o desvio entre fragmentos (CS-001 e CS-003) e corrigir `docs/ci/relatorio-tempos.md` se divergir; dividir `acessibilidade.spec.ts` se o desvio passar de 20% per CS-003 (partial)
