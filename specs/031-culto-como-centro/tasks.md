# Tarefas: O culto como centro

Ordem: fundação, depois as histórias. Testes de banco acompanham cada área.

## Fundação

- [x] T001 Migração do tipo `culto_cancelado` em `supabase/migrations/20261222120001_culto_notificacao_tipo.sql`
- [x] T002 Migração de colunas, tabelas, índices, histórico e ligação automática (FR-019) em `supabase/migrations/20261222120002_culto_tabelas.sql`
- [x] T003 Migração de acesso e leitura em `supabase/migrations/20261222120003_culto_leitura.sql` (FR-001 a FR-013, FR-024)
- [x] T004 [P] Classificar tabelas e colunas em `src/lib/meus-dados/registro.ts` e `src/lib/historico/cobertura.ts`
- [x] T005 [P] Área `cultos` em `.github/mapa-de-areas.json` e forma do esqueleto em `src/lib/navegacao/forma-esqueleto.ts`

## US1: escalas ligadas ao culto

- [x] T006 [US1] Migração de escalas em `supabase/migrations/20261222120004_culto_escalas.sql` (FR-014 a FR-018, FR-020, FR-025, FR-026)
- [x] T007 [US1] Testes `supabase/tests/194_culto_escalas.test.sql`
- [x] T008 [US1] Culto na nova escala e na tela da escala (`FormularioEscala`, `escalas/acoes.ts`, `escalas/nova`, `escalas/[escalaId]`)
- [x] T009 [US1] "Culto cancelado" nas listas e no detalhe (`CartaoEscala`, ministério, minhas escalas)
- [x] T010 [US1] Aviso ao excluir ou editar evento com escalas (`AcoesDoEvento`, `agenda/gerenciar/[eventoId]`)
- [x] T011 [US1] Mensagem da geração do Louvor para dia com vários cultos (`louvor/acoes.ts`, `lib/louvor/dados.ts`)
- [x] T012 [US1] Notificação `culto_cancelado` (`lib/notificacoes/{tipos,mensagem,texto-aparelho}.ts`)

## US2: página do culto

- [x] T013 [US2] `src/lib/cultos/` (tipos e consultas)
- [x] T014 [US2] Página `src/app/(app)/cultos/[ocorrenciaId]/page.tsx` e redirecionamento em `agenda/[ocorrenciaId]`
- [x] T015 [US2] Cartão "Você serve no próximo culto" no Início
- [x] T016 [US2] Testes `supabase/tests/193_culto_acesso.test.sql` (FR-003 a FR-007, SC-002)

## US3: organizar o culto

- [x] T017 [US3] Marcar equipe que não serve e observações na página (`cultos/acoes.ts`)
- [x] T018 [US3] Pendências `cultos/page.tsx`, configuração `cultos/configuracao/page.tsx`, acesso pela agenda

## US4: disponibilidade por culto

- [x] T019 [US4] Migração `supabase/migrations/20261222120005_culto_disponibilidade.sql` (FR-021 a FR-023) e testes `195_culto_disponibilidade.test.sql`
- [x] T020 [US4] Escolha de cultos do período (`SeletorDatas`, consulta nova e existente, `validarDatas` e unitários)

## US5: conflitos

- [x] T021 [US5] Textos dos avisos novos (`lib/escalas/alertas.ts`, `acoes.ts` da escala e das trocas) e unitários

## Fechamento

- [x] T022 Privacidade (FR-027), ADR 0044, `docs/estrutura.md`, `docs/folha-de-culto.md`
- [x] T023 e2e `tests/e2e/culto.spec.ts`
- [x] T024 Lint, tipos, unitários, pgTAP, integração e e2e

## Convergência

- [x] T025 [US1] "Culto cancelado" também no cartão "Sua próxima escala" do Início (FR-017)
- [x] T026 [US1] Conferir a ligação automática das escalas existentes em dados de exemplo (FR-019)
