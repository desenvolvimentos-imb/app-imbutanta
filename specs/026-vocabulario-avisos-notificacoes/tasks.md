# Tarefas: Vocabulário único: Avisos e Notificações (026)

**Entrada**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/nomes.md](contracts/nomes.md)
**Formato**: `[ID] [P?] [História] Descrição`. As histórias são as da spec (H1 avisos, H2 notificações, H3 endereços, H4 por baixo, H5 documentação).

## Fase 1: Preparação

- [ ] T001 Conferir o ponto de partida: `git status` limpo, `npm run typecheck` e `npm test` verdes na `develop` atual
- [ ] T002 Escrever o script único de renomeação (fora do repositório, no diretório temporário) com o mapa de [data-model.md](data-model.md): substituição simultânea, limites de palavra, exclusões (`specs/`, `supabase/migrations/` antigas, `docs/decisions/00[0-3]*`, `node_modules`, `.next`), e modo "só listar"

## Fase 2: Alertas de tela (libera o nome `Aviso*`) (H4)

- [ ] T003 [H4] Fechar a lista de identificadores de alerta (componentes `Aviso*`, constantes `AVISO_*`, `AVISOS_ESTUDO`, `?aviso=`, `lib/escalas/avisos.ts`, `lib/louvor/avisos-edicao.ts`, `validacao.avisos` e afins) buscando todo uso de "aviso" que não é conteúdo nem notificação
- [ ] T004 [H4] `git mv` e substituição dos alertas para `Alerta*`/`alerta*`; `npm run typecheck` e testes unitários verdes

## Fase 3: Notificações (libera o nome `avisos`) (H2, H3, H4)

- [ ] T005 [H3] `git mv` das pastas de rota: `(app)/avisos`→`(app)/notificacoes`, `(app)/conta/avisos`→`(app)/conta/notificacoes`, `api/avisos`→`api/notificacoes`; atualizar `src/proxy.ts`, `public/sw.js`, navegação (`src/lib/navegacao/definicao.ts`)
- [ ] T006 [H4] `git mv` de `src/lib/avisos`→`src/lib/notificacoes` e dos componentes (`ListaDeAvisos`, `SinoDeAvisos`, `PreferenciasDeAvisos`, `ConviteAvisos`, `AtivarAvisosNoAparelho`, `AvisosVaga`…); aplicar o mapa de notificação em `src`, `scripts`, `.github`, `.env.example`, `playwright.config.ts`
- [ ] T007 [H4] `git mv` e mapa de notificação em `tests/` e `supabase/tests/` (nomes de arquivo e conteúdo); atualizar `src/lib/meus-dados/registro.ts` e o documento de "Meus dados" (RF-016)
- [ ] T008 [H2] Revisão manual de texto e gênero nas telas de notificação (sino, lista, detalhe, preferências, ativação, convite, conta, privacidade): "Não lidas", "lida", "resolvida", "uma notificação nova"
- [ ] T009 `npm run typecheck` e testes unitários verdes (o banco ainda tem os nomes antigos; só testes sem banco)

## Fase 4: Conteúdo (H1, H3, H4)

- [ ] T010 [H3] `git mv` das pastas: `(app)/informativos`→`(app)/avisos`, `informativos-publicos`→`avisos-publicos`; atualizar navegação ("Igreja": abas Agenda e Avisos), `next.config.ts`, mapa de áreas
- [ ] T011 [H4] `git mv` de `src/lib/informativos`→`src/lib/avisos` e dos componentes (`ItemInformativo`…); aplicar o mapa de conteúdo em `src`, `tests`, `supabase/tests`, `scripts`, `.github`, `public`
- [ ] T012 [H1] Revisão manual de texto nas telas de avisos (lista, leitura, gestão, arquivados, Início, página pública, privacidade): "Aviso/Avisos"
- [ ] T013 `npm run typecheck`, `npm run lint` e testes unitários verdes

## Fase 5: Migração e banco (H4)

- [ ] T014 [H4] Migração `20261216120001_vocabulario_avisos_notificacoes.sql`: função de mapeamento em duas etapas; renomear tipos e valores de enum, tabelas, colunas, restrições, índices, gatilhos, políticas, visões e funções; reescrever o corpo das funções; renomear trabalhos do `pg_cron` e segredos do Vault; atualizar `link` e `chave` das notificações; conferência de contagens no fim
- [ ] T015 [H4] Teste pgTAP novo `supabase/tests/179_vocabulario.test.sql`: nomes novos existem, nomes antigos não existem, enum com `aviso_novo`/`avisos`, contagens e ligações de dados criados no teste, função de mapeamento
- [ ] T016 [H4] `npx supabase db reset` + `npm run test:db` verdes (todos os pgTAP já renomeados)

## Fase 6: Documentação (H5)

- [ ] T017 [H5] README, `docs/estrutura.md`, `docs/navegacao-e-padroes.md`, `.github/mapa-de-areas.json` (áreas), `.github/pull_request_template.md`, `.env.example`, `docs/design` (nomes de arquivo e títulos)
- [ ] T018 [H5] ADR `docs/decisions/0036-vocabulario-avisos-e-notificacoes.md` com o glossário e a regra; nota no topo do ADR 0024 e no contrato 015 apontando o vocabulário novo
- [ ] T019 [H5] Teste unitário `tests/unit/vocabulario.test.ts`: nomes antigos não aparecem no código vivo (lista curta de exceções justificadas)

## Fase 7: Verificação final

- [ ] T020 `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:integracao`, `node scripts/ci/verificar-mapa.mjs`
- [ ] T021 `npm run build` e `npm run test:e2e:completo` (produção): tudo verde; ver telas em celular e computador (H1, H2, H3) e os endereços antigos com "não encontrado"
- [ ] T022 Busca final de nomes antigos (SC-002) e relatório `relatorio-final.md`
- [ ] T023 Abrir o PR com o passo manual dos ambientes remotos (variável e segredo) no topo da descrição

## Dependências

Fase 1 → 2 → 3 → 4 (ordem obrigatória: cada fase libera o nome da seguinte) → 5 → 6 → 7. Nada é paralelo: a ordem é a segurança.
