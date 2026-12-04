---

description: "Lista de tarefas da funcionalidade Auditoria e Otimização do Projeto"
---

# Tarefas: Auditoria e Otimização do Projeto

**Entrada**: documentos de design em `specs/009-auditoria-otimizacao/`

**Pré-requisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Testes**: INCLUÍDOS para a **lógica pura** dos scripts de medição (mediana e faixa, comparação, cadeia sequencial, soma por área, intermitência, minutos). Um número errado produziria uma "melhoria" falsa, e essas funções são pequenas e puras (princípio IV; [research.md, decisão 18](research.md)). Os testes são escritos **antes** do código e vistos **falhando (vermelho)** antes de ficarem verdes. O que fala com serviços (Playwright, `gh`, `psql`) é validado pelo [quickstart.md](quickstart.md), não por teste automatizado. **Todos os testes existentes continuam passando após cada passo** (RF-016).

**Organização**: tarefas agrupadas por história de usuário ([spec.md](spec.md)). Esta funcionalidade tem **três fases separadas por um portão** ([plan.md](plan.md)):

| Fase do plano | Histórias | Observação |
|---------------|-----------|------------|
| **A. Auditoria** (somente leitura) | Preparação, Fundação, **US1** | termina no relatório e na linha de base |
| **Portão** | **US2** | **nenhuma correção antes dele** (RF-013) |
| **B. Passos de correção** | **US3, US4, US5** | **a lista de passos é escrita no portão** (T043), um por achado aprovado; aqui estão o modelo, os candidatos e as tarefas fixas |
| **C. Fechamento** | **US6, US7**, Acabamento | repete as medições, guia, ADR e comparação |

## Formato: `[ID] [P?] [História] Descrição`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[USn]**: história a que a tarefa pertence (Preparação, Fundação e Acabamento não têm rótulo)
- **IDs T100 a T199 estão reservados para os passos da Fase B**: o portão (T043) cria uma tarefa por achado aprovado, sem renumerar as demais
- Todo texto de código, comentários e commits em pt-BR (constituição VII); comentários explicam o porquê
- **Antes de mexer em `proxy`, cache, build ou configuração do Next**, consultar o guia do Next.js 16 em `node_modules/next/dist/docs/` (regra do `AGENTS.md`)
- **Só dados fictícios** em scripts, medições, relatório, ADR e commits (repositório público, ADR 0004 e 0010; RF-031)
- **Nenhum passo pode enfraquecer** as proteções de [contracts/protecoes-inalteraveis.md](contracts/protecoes-inalteraveis.md) (I1 a I12). Na dúvida sobre o que um passo tocou, **rodar tudo**.

## Convenções de caminho

Projeto único Next.js na raiz do repositório. Acréscimos desta funcionalidade:

| Caminho | Conteúdo | Fase |
|---------|----------|------|
| `scripts/auditoria/` | instrumentos de medição (fora de `src/`: nada que o app serve muda, RF-001) | A |
| `scripts/auditoria/lib/` | lógica pura: estatística, perfil, chamadas, áreas e tarefas típicas, tamanho, CI | Fundação |
| `tests/unit/auditoria/` | Vitest da lógica pura | Fundação |
| `docs/auditoria/relatorio.md` | o Relatório de auditoria | A, B e C |
| `docs/auditoria/medicoes/linha-de-base.json` e `final.json` | medições antes e depois | A e C |
| `.auditoria-local/` | texto das telas e apoios locais; **ignorado pelo git** | A e B |
| `docs/estrutura.md` | guia curto (≤ 150 linhas) | C |
| `docs/decisions/0016-auditoria-e-otimizacao.md` | registro de decisão | C |

**Banco**: nenhuma migração prevista. Se um achado de índice ou de política for aprovado, vai em **migração nova**, nunca editando uma existente (I9), pelo fluxo `migracoes.yml`.

---

## Fase 1: Preparação

**Objetivo**: ambiente local pronto e limpo para medir.

- [X] T001 Conferir os pré-requisitos do [quickstart.md](quickstart.md) item 0: Node 22, Docker aberto, `gh auth status` autenticado, `.env.local` apontando para o Supabase **local**, servidor de desenvolvimento (`npm run dev`) **parado**, máquina sem outra tarefa pesada
- [X] T002 [P] Acrescentar `/.auditoria-local/` ao `.gitignore` (texto das telas e apoios locais nunca vão para o repositório)
- [X] T003 [P] Ler no guia do Next.js 16 (`node_modules/next/dist/docs/01-app/03-api-reference/06-cli/next.md`) os comandos `next start` e `next analyze`, e na pasta de `proxy` o comportamento de `NODE_OPTIONS` com `next start`; anotar no topo de `scripts/auditoria/contar-chamadas.cjs` (quando criado) o que valeu para esta versão
- [X] T004 Subir o Supabase local e recriar o banco com o seed: `npx supabase start` e `npx supabase db reset` (**autorizado pelo mantenedor em 2026-12-03, só no Supabase local**, onde há apenas dados de teste). Se aparecer qualquer dado que não seja do `supabase/seed.sql` (nomes reais, por exemplo), **parar e perguntar**

**Checkpoint**: banco local com só o seed; nenhum servidor do app rodando.

---

## Fase 2: Fundação (bloqueia todas as histórias)

**Objetivo**: a lógica pura que torna as medições **repetíveis e comparáveis**, com testes. **Nenhuma história começa antes.**

### Testes primeiro (devem FALHAR antes do código)

- [X] T005 [P] Escrever `tests/unit/auditoria/estatistica.test.ts`: mediana de quantidade ímpar e par; faixa `{min, max}`; "melhoria só conta se a diferença entre as medianas for **maior que as duas faixas**" (casos: ganho claro, ganho dentro da faixa, piora, faixas que se tocam); exigir ≥ 5 repetições para tempo e bytes de tela; contagens `exata: true` aceitam 1 repetição
- [X] T006 [P] Escrever `tests/unit/auditoria/comparar.test.ts`: `comparar` **recusa** dois arquivos de **perfis diferentes** (rede, CPU, dispositivo, massa); `id` presente só em um lado vira "não repetida" com o motivo; tabela em Markdown com antes, depois, faixa e veredito ("melhorou", "piorou", "sem ganho medido")
- [X] T007 [P] Escrever `tests/unit/auditoria/chamadas.test.ts`: **profundidade sequencial** de uma lista de chamadas com início e fim (três em fila = 3; duas sobrepostas = 1; mistas); **repetidas** (mesmo método, caminho e consulta mais de uma vez na mesma requisição); separação em `auth`, `tabelas` e `funcoes` pelo caminho; o registro **não contém** corpo nem cabeçalhos
- [X] T008 [P] Escrever `tests/unit/auditoria/tamanho.test.ts`: soma de arquivos, linhas e bytes por área a partir de uma árvore fictícia; caminho de leitura "antes" × "depois" de uma tarefa típica; `tokensEstimados` = caracteres ÷ 4; guia acima de 150 linhas é reprovado
- [X] T009 [P] Escrever `tests/unit/auditoria/historico-ci.test.ts`: classificação de falha intermitente a partir de uma lista fictícia de execuções (tentativa > 1; falhou e passou no mesmo conteúdo; falha **real** não entra na taxa); execuções repetidas (mesmo conteúdo verificado duas vezes); **minutos arredondados por job** para o minuto; espera (criação → início) separada da execução

### Implementação (para deixar os testes verdes)

- [X] T010 [P] Implementar `scripts/auditoria/lib/estatistica.ts` (T005)
- [X] T011 [P] Implementar `scripts/auditoria/lib/perfil.ts`: perfil de medição (Pixel 7, 1600/750 kbps, 150 ms, CPU 4×, versões de Node, Next, Playwright e Supabase CLI, massa, data) e `perfisIguais` ([contracts/medicoes.md](contracts/medicoes.md) item 1)
- [X] T012 Implementar `scripts/auditoria/comparar.ts` e `scripts/auditoria/lib/comparacao.ts` (T006; depende de T010 e T011)
- [X] T013 [P] Implementar `scripts/auditoria/lib/chamadas.ts` (T007)
- [X] T014 [P] Implementar `scripts/auditoria/lib/areas.ts` (as áreas e as **cinco tarefas típicas** com os caminhos de leitura "antes" e "depois", [research.md, decisão 11](research.md)) e `scripts/auditoria/lib/tamanho.ts` (T008)
- [X] T015 [P] Implementar `scripts/auditoria/lib/ci.ts` (T009)
- [X] T016 Rodar `npm run lint`, `npm run typecheck` e `npm test`: os testes novos ficam **verdes** e os existentes seguem **verdes**

**Checkpoint**: estatística, comparação, chamadas, tamanho e CI testados; nenhum instrumento fala com serviços ainda.

---

## Fase 3: História 1: Linha de base e relatório de auditoria (P1) — Fase A

**Meta**: o mantenedor abre um relatório que mostra, com números e exemplos fictícios, onde está o excesso nas cinco áreas, **antes de qualquer correção** e sem alterar o app.

**Teste Independente**: outra pessoa repete a medição de uma tela pelo método descrito e chega a um valor dentro da faixa; `git diff develop -- src supabase .github playwright.config.ts` está **vazio**.

### Instrumentos

- [X] T017 [P] [US1] Implementar `scripts/auditoria/massa-ficticia.ts`: ~200 pessoas ("Pessoa 001…", contas `@teste.local`), 8 ministérios, ~110 escalas por ano com vagas, ~100 informativos (parte pública), respostas de disponibilidade e limitações do Louvor; **valida o destino com `validarDestinoLocal` (de `scripts/louvor/destino-local.ts`) antes de qualquer chamada**; idempotente; imprime o tamanho da massa para o perfil
- [X] T018 [P] [US1] Implementar `scripts/auditoria/contar-chamadas.cjs`: pré-carga que envolve `globalThis.fetch` e grava, para cada chamada ao Supabase, `{ metodo, caminho, inicio, fim }` **sem corpo e sem cabeçalhos** ([contracts/medicoes.md](contracts/medicoes.md) item 4); plano B (logs do gateway) só se não funcionar no Next 16, e instrumentar `src/lib/supabase/server.ts` só como último recurso, **temporário e revertido antes do commit**
- [X] T019 [US1] Implementar `scripts/auditoria/medir-telas.ts` (depende de T010, T011, T013 e T018): perfil de celular e rede por protocolo do Chrome; as **7 telas** da tabela de rotas do contrato, **fria e quente**, ≥ 5 repetições; TTFB, FCP, LCP, carga, requisições, bytes e JS; chamadas ao Supabase por tela; opções `--saida`, `--producao <url>` (só `entrada` e `publica`, sem login, sem conta, no máximo ~7 acessos por tela), `--texto` (grava o texto visível e os links em `.auditoria-local/`, relógio do navegador fixo, ruído excluído **por nome**) e `--comparar`; entra com as contas do seed
- [X] T020 [P] [US1] Implementar `scripts/auditoria/explicar-consultas.ts`: `EXPLAIN (ANALYZE, BUFFERS)` das consultas e funções de cada tela como papel `authenticated` com usuário simulado (administrador, líder, membro); `pg_stat_user_tables` (varreduras sequenciais × por índice); lista das políticas cuja função roda **por linha**; só no Supabase local (`validarDestinoLocal`)
- [X] T021 [P] [US1] Implementar `scripts/auditoria/historico-ci.ts` (depende de T015): `gh run list` e `gh run view --json jobs` **só leitura**; últimas 20 execuções verdes do fluxo "CI" e as de "Migrações" à parte; tempo por etapa, espera, tempo por grupo, intermitência com causa, execuções repetidas e minutos por mês; guarda **só** números, nomes de etapa e identificadores de execução
- [X] T022 [P] [US1] Implementar `scripts/auditoria/medir-tamanho.ts` (depende de T014): linhas e bytes por área, dependências (produção e desenvolvimento), maiores arquivos e o peso de contexto das cinco tarefas típicas
- [X] T023 [US1] Validar cada instrumento rapidamente (1 repetição) conforme o [quickstart.md](quickstart.md) e rodar `npm run lint`, `npm run typecheck` e `npm test`

### Medição (a linha de base)

- [X] T024 [US1] **Primeiro de tudo, porque o histórico do GitHub expira**: rodar `npx tsx scripts/auditoria/historico-ci.ts` e guardar o resultado parcial em `.auditoria-local/historico-ci.json`
- [X] T025 [US1] Rodar `npx tsx scripts/auditoria/massa-ficticia.ts` e conferir que **só** há seed e massa fictícia (contagens esperadas; nenhum nome fora de "Pessoa NN" e `@teste.local`); registrar o tamanho da massa no perfil
- [X] T026 [US1] `npm run build` (com o servidor de desenvolvimento **parado**), subir `NODE_OPTIONS="--require ./scripts/auditoria/contar-chamadas.cjs" npm run start` e medir as 7 telas locais, fria e quente → `docs/auditoria/medicoes/linha-de-base.json`
- [X] T027 [US1] Gravar a **caracterização** das telas (`medir-telas.ts --texto`) em `.auditoria-local/` para administrador e membro (insumo do teste de "nada mudou", [research.md, decisão 14](research.md))
- [X] T028 [US1] Medir **em produção, sem login**, `entrada` e `publica`, **a frio** (≥ 15 min sem acesso) e **a quente**, ≤ ~7 acessos por tela; a URL de produção vem da seção "Publicação" do `README.md` (se não constar, **perguntar ao mantenedor**); **nunca** provocar pausa por inatividade; acrescentar ao `linha-de-base.json` _(feito: a produção `main` ainda não tem a página pública, então `publica` foi medida na `develop` (ambiente online de desenvolvimento, barra `vercel.live` bloqueada); ids `producao.tela.*` e `preview.tela.*`; `entrada` fria da `develop` descartada por não ser fria)_
- [X] T029 [P] [US1] Rodar `npx tsx scripts/auditoria/explicar-consultas.ts` e revisar as 13 políticas e as funções chamadas por linha; registrar as evidências (tempo, linhas lidas, varreduras) para as fichas de banco
- [X] T030 [P] [US1] Rodar `npx tsx scripts/auditoria/medir-tamanho.ts` e as pistas `npx jscpd src tests`, `npx knip` e `npx next analyze --output` (efêmeros; **não instalar nada**); ler cada pista de código e **comprovar** (busca no texto, `import()` dinâmico, configuração) antes de qualquer decisão de remoção
- [X] T031 [P] [US1] Rodar uma vez, local, `npm run test:e2e -- --reporter=json` e `npm test -- --reporter=json` (tempo **relativo** por arquivo) para o item "contribuição de cada grupo de testes"; guardar em `.auditoria-local/`
- [X] T032 [US1] Montar, por área, a lista **regra → testes por grupo** (banco, API real, tela, unitário) em `.auditoria-local/mapa-testes.md`, e classificar cada coincidência: **camadas diferentes (ficam)**, **duplicata exata no mesmo grupo** ou **sobreposição parcial (não mexer)** ([research.md, decisão 10](research.md))
- [X] T033 [US1] Confirmar na documentação do GitHub se o **limite mensal de minutos se aplica** a este repositório público e registrar a fonte e o resultado (`sim`, `nao` ou `a-confirmar`)
- [X] T034 [US1] Classificar cada lentidão de tela em **"do código"** ou **"característica do plano gratuito"**, explicando o critério (comparação local × produção da página pública; frio × quente; `chamadas.sequenciais × latência por chamada`, declarado como **estimativa**) _(feito: relatório, seções 2.4, DES-05, DES-09 e 8)_

### Relatório

- [X] T035 [US1] Escrever `docs/auditoria/relatorio.md` (seções 1 a 5 e 8 de [contracts/relatorio.md](contracts/relatorio.md)): resumo; método e limites; linha de base gerada de `linha-de-base.json`; **uma ficha por achado** (evidência, impacto em número, risco com razão, causa, proposta, decisão proposta com motivo); tabela de decisões com a coluna "Decisão final" **vazia**; limites dos planos gratuitos. Confirmar, corrigir ou **descartar** cada hipótese do [plan.md](plan.md) ("Observações preliminares"). "Nenhum" onde não houver conteúdo _(feito: `docs/auditoria/relatorio.md`, 21 achados; coluna "Decisão final" vazia)_
- [X] T036 [US1] Conferir o relatório pela lista do [quickstart.md](quickstart.md) item 2: sete telas com faixa, causa explicada, todo achado completo (CS-014), `git diff develop -- src supabase .github playwright.config.ts` **vazio**, e **0 ocorrências** de nomes reais em `docs/auditoria/` e `scripts/auditoria/` (a lista de referência é a de `dados-locais/`, **lida localmente e nunca copiada**) _(feito: 21 fichas completas; `git diff origin/develop -- src supabase .github playwright.config.ts` vazio — o `develop` local está atrasado, por isso a comparação é com `origin/develop`; 0 nomes reais)_
- [X] T037 [US1] Propor ao mantenedor os commits da Fase A (instrumentos e testes; medições e relatório) e a abertura do PR em **rascunho**, e só então executar, com o OK dele *(O mantenedor pediu o PR já pronto para o merge dele: aberto como PR normal, não rascunho.)*

**Checkpoint**: relatório e linha de base prontos; o app **não mudou**. **MVP da funcionalidade** (junto com a US2).

---

## Fase 4: História 2: O mantenedor aprova os achados (P1) — Portão

**Meta**: só o que o mantenedor aprovar é executado, e isso fica registrado com data.

**Teste Independente**: com o relatório pronto, `git log` mostra **só** relatório, medições e instrumentos; depois do portão, só as correções aprovadas aparecem.

- [X] T038 [US2] **⛔ PORTÃO.** Apresentar ao mantenedor o resumo do relatório e a tabela de decisões, e pedir a decisão de cada achado ("aprovo todas as propostas", ou lista de trocas por ID, [contracts/relatorio.md](contracts/relatorio.md) item 3). **Nenhuma tarefa das Fases 5 a 7 começa antes da resposta**
- [X] T039 [US2] Gravar, em `docs/auditoria/relatorio.md` (seção 5), a **decisão final e a data** de cada achado; manter, para `adiar` e `não corrigir`, o **motivo** e a **condição de revisão**. Sem a coluna preenchida, a Fase B não começa (RF-013)
- [X] T040 [US2] Se o mantenedor trocar alguma decisão, atualizar a ficha do achado e a seção 8 (limites), e registrar a troca com a data
- [X] T041 [US2] Conferir que o histórico até aqui contém **só** relatório, medições e instrumentos (`git log --stat develop..HEAD`): nenhuma correção veio antes da aprovação
- [X] T042 [US2] **Escolher a ordem dos passos**: aceleradores do CI primeiro, depois banco e telas, depois código, por último documentos; declarar `depende-de: <ID>` onde houver dependência, e tratar como **um** passo o que não puder ser separado ([contracts/protecoes-inalteraveis.md](contracts/protecoes-inalteraveis.md) item 3)
- [X] T043 [US2] **Expandir este `tasks.md`**: para cada achado `corrigir agora` aprovado, escrever **uma tarefa de passo** (IDs T100 a T199) na seção "Passos aprovados" da fase da sua história (DES e BD na Fase 5, CI na Fase 6, COD na Fase 7, CTX na Fase 8), neste modelo e **mais nada**:

  `- [ ] T1nn [USn] Passo <ID> — <título>: <mudança> em <arquivos>. Verificar: <conjunto do contrato, item 2>. Medir: <id de medição>. Commit: tipo(<ID>): <descrição em pt-BR>. Registrar na seção 6 do relatório.`

**Checkpoint**: decisões gravadas e datadas; passos escritos; Fase B liberada.

---

## Fase 5: História 3: Telas e banco mais rápidos sem mudar o que o usuário vê (P2) — Fase B

**Meta**: as telas abrem mais rápido porque as consultas repetidas ou desnecessárias, os dados carregados além do que é mostrado e as consultas lentas **aprovados** foram corrigidos, com **a mesma informação na tela**.

**Teste Independente**: aplicar **um** passo aprovado e repetir a medição da tela com o mesmo método; o texto da tela continua **igual**, e o ganho é maior que as duas faixas.

**Cada passo** segue o modelo ([contracts/protecoes-inalteraveis.md](contracts/protecoes-inalteraveis.md) item 3): uma mudança, `lint` + `typecheck` + unitários, **ponta a ponta completo** e **caracterização igual** (e pgTAP e integração **inteiros** se tocou banco ou regra de acesso), medição do achado, **um commit** com o ID, ficha na seção 6 do relatório. Passo que toca regra de acesso **reaproveita os testes de acesso existentes sem alterá-los** e acrescenta teste novo no **mesmo** passo se surgir caso novo (RF-019). Migração: **nova**, compatível com o código anterior (rodar os testes do `develop` contra o banco migrado) (RF-020).

- [X] T044 [US3] **Antes do primeiro passo desta fase**: com o código **ainda sem nenhuma correção**, rodar `medir-telas.ts --texto --comparar` e confirmar que a caracterização gravada em T027 continua dizendo "igual" (valida o próprio teste; sem isso, qualquer "igual" depois não prova nada) *(Feito em 2026-12-04 00:00, do código sem correção: a caracterização foi **regravada** no dia, porque as datas calculadas no servidor e a hora da carga da massa entram nas telas; a cada recarga da massa pelo ciclo de verificação ela é regravada do estado anterior ao passo, antes de comparar.)*

### Passos aprovados (preenchidos em T043)

**Portão de 2026-12-03**: aprovados DES-01, DES-03, CI-01, COD-01 e CTX-01 (os demais ficam como no relatório). **Ordem** (T042): CI-01, DES-01, DES-03, COD-01, CTX-01.

- [X] T101 [US3] Passo DES-01 — perfil e liderança em paralelo: em `src/lib/auth/sessao.ts` (`obterSessao`), pedir `perfis` e `ministerios_que_lidero` ao mesmo tempo e só usar a liderança se a conta estiver aprovada. Verificar: `lint` + `typecheck` + unitários, ponta a ponta completo, caracterização igual, pgTAP e integração inteiros (a consulta chama função do banco). Medir: `tela.*.quente.chamadas.sequenciais` (−1 em toda tela logada). Commit: `perf(DES-01): perfil e liderança em paralelo na sessão`. Registrar na seção 6 do relatório.
- [X] T102 [US3] Passo DES-03 — consultas independentes em fila: em `src/app/(app)/ministerios/[id]/louvor/page.tsx` pedir juntas as consultas que só dependem do id da URL; em `src/app/(app)/inicio/page.tsx` pedir a lista de informativos junto das contagens. Mesma decisão `notFound()` e mesmo `try/catch` de `ErroDadosLouvor`. Verificar: `lint` + `typecheck` + unitários, ponta a ponta completo, caracterização igual. Medir: `tela.louvor.quente.chamadas.sequenciais` (9 → 5) e `tela.inicio.quente.chamadas.sequenciais` (6 → 5). Commit: `perf(DES-03): consultas independentes em paralelo (Louvor e início)`. Registrar na seção 6 do relatório. *(No início, a lista de informativos agora parte junto das contagens e chega ao componente como `itens`; no Louvor, as cinco leituras partem juntas com `Promise.allSettled`, para que o erro de uma leitura só valha se a tela existir: uma primeira versão com `Promise.all` devolvia 500 em vez de 404 em ministério sem regras de geração, e o ponta a ponta pegou.)*

### Candidatos (hipóteses do plano; **não são tarefas** até serem aprovados)

| Hipótese | Onde olhar | Cuidado |
|----------|------------|---------|
| Idas repetidas ao serviço de autenticação e ao perfil em toda tela logada (`proxy.ts`, `obterSessao`, `listarMinisteriosDoFiltro`) | `src/proxy.ts`, `src/lib/supabase/proxy.ts`, `src/lib/auth/sessao.ts`, `src/lib/informativos/consultas.ts` | toca o **login**: o `getUser()` do proxy valida o token e **renova a sessão**; só com a matriz de acesso passando sem alteração e a decisão no ADR; se enfraquecer, **não corrigir** (risco 7 do plano) |
| Consulta que repete o que a sessão já leu (`getUser` e `perfis` de novo) | `src/lib/*/consultas.ts` | reaproveitar o resultado da requisição; **mesma informação** na tela |
| Tela que busca mais colunas do que mostra | `src/lib/*/consultas.ts`, páginas em `src/app/(app)/` | só após comparar colunas pedidas × usadas; caracterização igual |
| Política de acesso que chama função **por linha** | `supabase/migrations/*acesso*.sql`, `*rls*.sql` | **migração nova**; testes de acesso inteiros e sem alteração |
| Índice ausente em coluna muito consultada | `supabase/migrations/` | só com `EXPLAIN` mostrando varredura **relevante** no volume fictício; registrar custo de escrita |

- [X] T045 [US3] **Depois do último passo desta fase**: repetir a medição das telas afetadas, confirmar **caracterização igual**, pgTAP e integração **inteiros**, ponta a ponta completo, e registrar os resultados na seção 6 do relatório (inclusive "sem ganho medido", que é resultado válido) *(Registrado na seção 6 do relatório.)*

**Checkpoint**: telas e banco medidos de novo; nada visível mudou.

---

## Fase 6: História 4: Verificações automáticas mais rápidas com a mesma proteção (P2) — Fase B

**Meta**: cada alteração recebe o resultado das verificações em menos tempo, sem que nenhuma regra crítica deixe de ser testada.

**Teste Independente**: aplicar **um** passo de CI e comparar duas execuções equivalentes: mesmo resultado, tempo menor.

**Regras de CI** ([contracts/protecoes-inalteraveis.md](contracts/protecoes-inalteraveis.md) item 5): **uma mudança de CI por passo**; o job obrigatório continua **único e com o nome `verificar`** (se houver jobs paralelos, `verificar` é o **final**, com `needs` em **todos** e falha se algum falhar ou for pulado por engano); condições ficam **dentro** do job, nunca em filtro de caminho do fluxo; cache só com chave que muda com as dependências, e **resultado de teste nunca é reaproveitado**; **pgTAP e integração nunca são dispensados**; o ponta a ponta só é dispensado quando **todos** os arquivos alterados são documentos (na dúvida, roda), e **nunca** em PR para `main`; `migracoes.yml` **intocado**. Valida-se no GitHub: PR em rascunho, **duas execuções seguidas**, e um PR **só de documentos** e outro com código.

- [X] T046 [US4] **Antes do primeiro passo desta fase**: anotar a proteção atual das branches (`gh api repos/{owner}/{repo}/branches/develop/protection` e `.../main/protection`, **só leitura**): verificação obrigatória, nome, "atualizada com a base"; guardar em `.auditoria-local/protecao-branch.json` para comparar depois

### Passos aprovados (preenchidos em T043)

- [X] T100 [US4] Passo CI-01 — ponta a ponta sobre o build de produção: em `.github/workflows/ci.yml` acrescentar a etapa de build depois de preparar as variáveis do app, e em `playwright.config.ts` fazer o servidor de testes ser `npm run start` quando `CI` estiver definido (local continua `npm run dev`). Verificar: ponta a ponta completo local com `CI=true`, e o CI do PR em **duas execuções** seguidas. Medir: `ci.etapa.e2e` e `ci.total` (histórico do CI depois do merge). Commit: `ci(CI-01): ponta a ponta sobre o build de produção`. Registrar na seção 6 do relatório.

### Candidatos (hipóteses do plano; **não são tarefas** até serem aprovados)

| # | Hipótese | Ganho provável | Cuidado |
|---|----------|----------------|---------|
| H1 | Ponta a ponta sobre `next build` + `next start` em vez de `npm run dev` | alto | build custa ~1–2 min; conferir variáveis de ambiente e a configuração `webServer` de `playwright.config.ts` |
| H2 | Dividir o ponta a ponta em 2 ou 3 jobs paralelos, cada um com **seu** Supabase local | alto no tempo, **mais minutos** | `verificar` continua único e final; cada job paga ~1,5 min |
| H3 | Cache do navegador do Playwright | ~40 s | chave = versão do Playwright |
| H4 | Lint, tipos e unitários em paralelo com a subida do Supabase | ~40 s | nenhum |
| H5 | Dispensar o ponta a ponta só em alteração **apenas de documentos** | alto nesses PRs | condição **dentro** do job; lista explícita de caminhos |
| H6 | Não repetir a verificação completa no `push` em `develop` após o merge | metade dos minutos | **decisão do mantenedor** (perde a conferência do merge real; só com PR exigido atualizado) |
| H7 | Reduzir ou tirar `retries: 1` | visibilidade | pode **aumentar** falhas visíveis (antes ocultas); liga ao achado de intermitência |

- [X] T047 [US4] **Depois do último passo desta fase**: conferir duas execuções seguidas do CI (mesmo resultado e tempos coerentes), um PR só de documentos e outro com código (regra I5 nos dois lados), comparar a proteção das branches com `.auditoria-local/protecao-branch.json` (a verificação `verificar` **continua obrigatória e com o mesmo nome**), e `git diff develop -- .github/workflows/migracoes.yml` **vazio**; registrar os novos `ci.etapa.*` na seção 6 *(Pendente: duas execuções seguidas do CI do PR. A regra I5, PR só de documentos dispensando o ponta a ponta, não foi implementada (CI-02 ficou como "não corrigir"). `migracoes.yml` e `package*.json` iguais ao `develop`; antes da auditoria **não havia proteção de branch** (`.auditoria-local/protecao-branch.json`), e nada foi alterado nas configurações.)* *(Duas execuções seguidas no PR #22, verdes: relatório 9.3. `verificar` já existia sem proteção de branch e nada foi alterado.)*

**Checkpoint**: verificações mais rápidas e com a mesma proteção; migrações em produção ainda exigem a aprovação manual.

---

## Fase 7: História 5: Código mais enxuto e sem excessos (P3) — Fase B

**Meta**: o código fica menor e mais simples de ler: sem uso removido (com comprovação), repetição **real** unificada, arquivos que misturavam responsabilidades divididos **onde reduz a leitura**.

**Teste Independente**: aplicar **um** passo (por exemplo, remover uma dependência comprovadamente sem uso): todos os testes continuam passando e o relatório registra a comprovação.

**Regras**: remoção só com **comprovação** (nenhuma referência por busca de texto, `import()` dinâmico e configuração; `lint`, `typecheck`, `next build` e **todos** os testes verdes) (RF-022); unificar só repetição **real** que deixa o código **mais simples**, **sem abstração para o futuro** (RF-023); dividir arquivo só se **reduz o que se lê** numa alteração típica (RF-024); **comentários de intenção e de porquê ficam** (RF-021); teste só sai se for **duplicata exata no mesmo grupo**, com registro na seção 7 do relatório (RF-016); dependência pesada só é trocada se o **ganho medido** justificar (RF-022).

### Passos aprovados (preenchidos em T043)

- [X] T103 [US5] Passo COD-01 — código sem uso comprovado: remover `src/lib/supabase/client.ts`, `minhasAptidoes` (`src/lib/escalas/consultas.ts`) e `listarRegras` (`src/lib/louvor/dados.ts`) e o tipo que só eles usarem. As funções do banco ficam. Verificar: nenhuma referência por busca de texto, `lint` + `typecheck` + `next build` + unitários, ponta a ponta completo. Medir: `codigo.total.linhas`. Commit: `refactor(COD-01): remove código sem uso`. Registrar na seção 6 do relatório.

### Candidatos (hipóteses; **não são tarefas** até serem aprovados)

| Hipótese | Onde olhar | Cuidado |
|----------|------------|---------|
| Arquivos grandes com várias responsabilidades | `src/lib/louvor/gerar.ts`, `src/lib/louvor/tipos-regra.ts`, `src/lib/louvor/dados.ts` | "grande" sozinho não é achado; só se dividir reduz a leitura |
| Repetição entre `consultas.ts`, `acoes.ts` e formulários de informativos e Louvor | `src/lib/informativos/`, `src/app/(app)/informativos/gerenciar/acoes.ts`, `src/components/` | só repetição **real** que simplifica |
| Código, arquivo ou dependência sem uso (pistas de `knip`) | saída de T030 | **comprovar** antes de remover |
| Testes duplicados no mesmo grupo | `.auditoria-local/mapa-testes.md` (T032) | camadas diferentes **ficam** |

- [X] T048 [US5] **Depois do último passo desta fase**: conferir a seção 7 do relatório (testes removidos ou unificados, com a regra e o teste que a mantém, ou "nenhum"), `package.json` e `package-lock.json` **sem dependência nova** e **sem nenhuma dependência comprovadamente sem uso remanescente** (CS-009), `npm run build` passando e todos os testes verdes *(Seção 7: nenhum teste removido ou alterado; `package*.json` iguais ao `develop`.)*

**Checkpoint**: código enxuto; nada removido sem comprovação.

---

## Fase 8: História 6: Mapa curto do projeto e documentação sem repetição (P2) — Fase C

**Meta**: quem chega ao projeto (pessoa ou assistente de IA) encontra um guia curto de onde está cada coisa, em vez de ler tudo.

**Teste Independente**: propor as **cinco tarefas típicas** e conferir que, usando só o guia, a pessoa chega aos arquivos certos.

- [X] T049 [US6] Escrever `docs/estrutura.md` (**≤ 150 linhas**, leitura de até 5 minutos), [research.md, decisão 12](research.md): mapa de pastas; **por área**, onde ficam telas, regras, banco, testes e especificação; **"para esta tarefa, leia isto"** (as cinco tarefas típicas e as comuns do projeto); **"o que NÃO precisa ler"** (histórico de `tasks.md`, `research.md` e `quickstart.md` das 001 a 008); onde estão constituição, ADRs e fluxo de branches
- [X] T050 [P] [US6] Acrescentar ao `AGENTS.md` uma seção curta apontando para `docs/estrutura.md`, **fora** do bloco `BEGIN/END nextjs-agent-rules` (o `next dev` reescreve esse bloco)
- [X] T051 [P] [US6] Ajustar o `README.md`: a seção "Estrutura" vira um resumo com o link para o guia; o "Como rodar localmente" e os "Testes" **continuam completos**
- [X] T052 [P] [US6] Ajustar o `CONTRIBUTING.md` (seção "Documentação") para apontar ao guia
- [X] T053 [US6] Executar, na ordem, os **passos de consolidação aprovados** (achados `CTX-nn`) listados abaixo em "Passos aprovados", cada um com **fonte única** como destino e **sem apagar** nada de `docs/decisions/` nem o histórico das especificações; se nenhum foi aprovado, marcar esta tarefa como "nenhum passo aprovado" e seguir *(Nenhum passo `CTX-nn` de consolidação foi aprovado: CTX-02 ficou como "não corrigir".)*

### Passos aprovados (preenchidos em T043)

- [X] T104 [US6] Passo CTX-01 — guia de estrutura: cumprido por T049 a T052 (guia, `AGENTS.md`, `README.md`, `CONTRIBUTING.md`) e T065 (ADR 0016). Medir: `contexto.tarefa.*.depois.*` (T055). Commit: `docs(CTX-01): guia de estrutura do projeto`. Registrar na seção 6 do relatório.

- [X] T054 [US6] Teste das **cinco tarefas típicas** (CS-011): usando **só** o guia (por exemplo, um assistente sem contexto prévio), localizar onde mexer e quais documentos ler em cada uma; anotar acertos e erros; corrigir o guia onde errar *(Teste cego com um assistente sem contexto: seção 6, item 4; cinco dúvidas corrigidas no guia.)*
- [X] T055 [US6] Rodar `medir-tamanho.ts` para o peso de contexto **depois** (`contexto.tarefa.*.depois`) e conferir a queda de ≥ 30% por área, ou registrar a justificativa para o mantenedor aprovar (CS-010) *(89% a 98% de queda; seção 9.4.)*
- [X] T056 [US6] Conferir que `docs/decisions/` está **intacto** (`git diff --stat develop -- docs/decisions` sem remoções nem alterações nas ADRs 0001 a 0015) *(`git diff --stat origin/develop -- docs/decisions`: só a ADR 0016 nova.)*
- [ ] T057 [US6] Seguir **só** o `README.md` em um **clone limpo** em outra pasta, até o app abrir em `http://localhost:3000` (CS-012); ajustar o README onde faltar *(Parcial: clone limpo, `npm ci`, build e `next start` responderam 200; o `supabase start` do README não foi repetido, porque já havia um Supabase local nas mesmas portas.)*

**Checkpoint**: guia, README e CONTRIBUTING suficientes para rodar e navegar sem ajuda.

---

## Fase 9: História 7: Comparação antes e depois (P2) — Fase C

**Meta**: as mesmas medições da linha de base são repetidas e o relatório mostra, por área, o que melhorou, o que não melhorou e por quê.

**Teste Independente**: repetir o método de uma tela e de uma etapa das verificações e conferir que os valores do relatório correspondem.

- [X] T058 [US7] Parar `npm run dev`, `npm run build` e repetir `medir-telas.ts --saida docs/auditoria/medicoes/final.json` com **o mesmo perfil** (se Playwright, Next ou Supabase CLI mudaram no meio, registrar e decidir se refaz a linha de base) *(Mesmo perfil; `final.json` gerado em 2026-12-04.)*
- [ ] T059 [P] [US7] Repetir `historico-ci.ts` com as execuções **posteriores aos passos de CI** (incluir ao menos as 10 execuções seguintes para CS-007) e `medir-tamanho.ts` (código, dependências e contexto) em `final.json` *(Parcial, 2026-12-04: 1 das 10 execuções seguintes (a do `push` do merge, verde, 516 s); `medir-tamanho.ts` já está em `final.json`; faltam 9 execuções, seção 9.3 e 9.6.)*
- [ ] T060 [US7] Repetir a medição de **produção** (`entrada` e `publica`, fria e quente) **depois da liberação**; se a liberação ainda não ocorreu, ou se há migração aguardando aprovação manual, marcar como **"pendente"**, com o que falta *(Parcial, 2026-12-04: feito no `develop` (não na produção, que a `main` ainda não recebeu), só visita quente e sem diferença medida, mais as 7 telas logadas só com o código novo; faltam a produção e a visita fria; seção 9.2 e 9.6.)*
- [X] T061 [US7] Rodar `npx tsx scripts/auditoria/comparar.ts docs/auditoria/medicoes/linha-de-base.json docs/auditoria/medicoes/final.json` e colar a tabela na seção 9 do relatório (**gerada, nunca digitada**), cobrindo: tempo por tela, consultas por tela, tempo total e por etapa das verificações, tamanho do código, dependências e peso de contexto *(Seção 9; as tabelas são linhas filtradas da saída de `comparar.ts`, com o comando escrito.)*
- [X] T062 [US7] Escrever, para **cada uma das cinco áreas**, as três linhas obrigatórias: **melhorou**, **não melhorou** e **por quê** (RF-029); "sem ganho medido" é resultado válido *(Seção 9.8.)*
- [X] T063 [US7] Completar a seção 8 (limites dos planos gratuitos): para cada lentidão atribuída ao plano, a **causa**, as **opções dentro do custo zero** e a **decisão que cabe ao mantenedor** (RF-030, CS-015); nenhuma opção fora do repositório é aplicada *(Seção 8, com 8.3 de configurações sugeridas.)*
- [X] T064 [US7] **Reversibilidade** (CS-008): em um `git worktree` descartável, rodar `git revert --no-commit` para **três passos** (incluir um de CI e um de banco ou de tela, se existirem), **cada um sozinho**; conferir `lint`, `typecheck` e unitários verdes e os outros commits intactos; registrar no relatório e apagar a cópia *(Seção 9.7: CI-01, DES-01 e DES-03, cada um sozinho.)*
- [X] T065 [US7] Escrever `docs/decisions/0016-auditoria-e-otimizacao.md` (Data, Situação `Aceita`, Origem, Contexto, Decisão, Consequências) apontando para o relatório, listando os passos executados e os "não corrigir"; incluir **o que o mantenedor decidiu** sobre as lentidões do plano gratuito

**Checkpoint**: relatório completo, com a comparação feita pelo mesmo método.

---

## Fase 10: Acabamento e conferências transversais

- [X] T066 Busca final de **nomes reais** em `docs/auditoria/`, `scripts/auditoria/`, `docs/estrutura.md`, `docs/decisions/0016-auditoria-e-otimizacao.md` e `specs/009-auditoria-otimizacao/` (referência: `dados-locais/`, lida **localmente e nunca copiada**): **0 ocorrências**, só "Pessoa NN" e `@teste.local` (CS-016, I11) *(Só as palavras comuns "louvor", "escala" e "novembro" casaram; nenhum nome de pessoa.)*
- [X] T067 Percorrer a **lista de conferência do PR** de [contracts/protecoes-inalteraveis.md](contracts/protecoes-inalteraveis.md) item 7: nenhuma migração existente modificada, `migracoes.yml` intocado, todo passo com commit e ficha, nenhum teste removido fora da seção 7, pgTAP e integração inteiros no CI, `verificar` obrigatório, só dados fictícios, `package.json` sem dependência nova *(Fechado depois das execuções do CI do PR.)* *(Tudo conferido, exceto "`verificar` obrigatório": **nunca houve proteção de branch**, então não há o que mudar; a sugestão de ativá-la está em 8.3.)*
- [X] T068 Rodar a verificação completa na ponta da branch: `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:db`, `npm run test:integracao` e `npm run test:e2e` (CS-005, CS-013) *(Rodado no passo COD-01 (`c0fa30b`); os commits seguintes só mudam documentos.)*
- [X] T069 Percorrer o checklist do [quickstart.md](quickstart.md) itens 2, 4 e 5 e marcar o que foi cumprido; registrar no relatório o que **não** foi (por quê) *(Itens cumpridos e pendentes: seções 6, 9.6 e 9.7.)*
- [X] T070 Atualizar o `Status` de `specs/009-auditoria-otimizacao/spec.md` para "Implementada" e anotar em `specs/009-auditoria-otimizacao/checklists/requirements.md` o que ficou como "pendente" (por exemplo, a medição final de produção)
- [ ] T071 Propor ao mantenedor tirar o PR de **rascunho** e pedir a revisão, e só então executar, com o OK dele (a descrição do PR explica o contexto, a mudança e a motivação, e **explica didaticamente** os conceitos novos: pré-carga, `EXPLAIN`, teste de caracterização; constituição IV e VII)

---

## Dependências e ordem de execução

### Entre fases

- **Preparação (T001–T004)**: sem dependências; T004 exige Docker aberto.
- **Fundação (T005–T016)**: depende da Preparação; **bloqueia todas as histórias**. Testes (T005–T009) **antes** das implementações (T010–T015).
- **US1 (T017–T037)**: depende da Fundação. **T024 (histórico do GitHub) vem primeiro entre as medições**, porque o histórico expira.
- **US2 (T038–T043)**: depende da US1. **É o portão**: nada da Fase B começa antes de T039.
- **US3, US4, US5 (T044–T048 e T1nn)**: dependem **só** da US2. Ordem recomendada: **US4 (CI) primeiro** (cada passo seguinte é verificado mais rápido), depois US3, depois US5. Podem ser feitas por pessoas diferentes só se **não tocarem os mesmos arquivos**.
- **US6 (T049–T057)**: depende de US3, US4 e US5 (o guia descreve a estrutura **depois** dos passos). Pode **começar o rascunho** do guia (T049) antes, mas só se fecha depois deles.
- **US7 (T058–T065)**: depende de todas as anteriores, **inclusive** do guia (peso de contexto depois).
- **Acabamento (T066–T071)**: por último.

### Dentro de cada história

- Testes (vermelhos) antes do código (Fundação).
- Instrumento antes da medição que o usa; medição antes do relatório; relatório antes do portão.
- Em cada passo da Fase B: conferir a medição do achado → uma mudança → verificar conforme o contrato → medir → commit → ficha no relatório.

### Oportunidades de paralelismo

- **Fundação**: T005 a T009 (testes) em paralelo; T010, T011, T013, T014 e T015 em paralelo (arquivos diferentes); T012 depende de T010 e T011.
- **US1**: T017, T018, T020, T021 e T022 em paralelo; T019 espera T010, T011, T013 e T018. Nas medições: T029, T030 e T031 em paralelo entre si (depois de T026).
- **US6**: T050, T051 e T052 em paralelo.
- **US7**: T058 e T059 em paralelo.

### Exemplo: Fundação em paralelo

```text
T005 estatistica.test.ts   ┐
T006 comparar.test.ts      │  em paralelo (vermelho)
T007 chamadas.test.ts      │
T008 tamanho.test.ts       │
T009 historico-ci.test.ts  ┘
        ▼
T010 estatistica.ts · T011 perfil.ts · T013 chamadas.ts · T014 areas.ts/tamanho.ts · T015 ci.ts   (em paralelo)
        ▼
T012 comparar.ts   →   T016 lint + tipos + testes verdes
```

---

## Estratégia de implementação

### MVP primeiro (US1 + US2)

1. Concluir Preparação e Fundação.
2. US1: instrumentos, linha de base e relatório.
3. US2: o portão.
4. **PARAR e VALIDAR**: o mantenedor já tem o relatório, a linha de base e as decisões. **Isso já entrega valor** (saber onde está o excesso e o que ficou de fora), mesmo que nenhum passo seja executado.

### Entrega incremental

1. Preparação + Fundação → instrumentos testados.
2. US1 → relatório e linha de base. US2 → decisões.
3. US4 → verificações mais rápidas (acelera as próximas verificações).
4. US3 → telas e banco; US5 → código.
5. US6 → guia; US7 → comparação, ADR e fechamento.
6. Cada passo é **um commit reversível**; se um passo falhar, desfaz-se ou refaz-se só ele.

### Gatilho para dividir o PR

Se a Fase B passar de ~12 passos ou tocar áreas muito diferentes, abrir PRs por área, sempre a partir do `develop`, mantendo o relatório como fonte única ([plan.md](plan.md), "Complexidade e Desvios").

### Notas

- **[P]** = arquivos diferentes, sem dependência.
- Um passo = um achado = **um commit** (Conventional Commits em pt-BR com o ID: `perf(DES-01): …`, `chore(CI-02): …`, `refactor(COD-03): …`, `docs(CTX-01): …`).
- **Nunca** alterar um teste só para fazê-lo passar; a exceção é unificar **duplicata exata** do mesmo grupo, com registro.
- **Nunca** aplicar mudança fora do repositório (conta ou plano de serviço) sem decisão explícita do mantenedor.
- O `db reset` está autorizado **só** no Supabase local; desenvolvimento online e produção **nunca** recebem massa fictícia nem `reset`.
