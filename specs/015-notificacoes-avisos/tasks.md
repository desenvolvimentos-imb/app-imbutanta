---

description: "Lista de tarefas da funcionalidade Notificações, Lembretes e Avisos no Celular"
---

# Tarefas: Notificações, Lembretes e Avisos no Celular

**Entrada**: documentos de design em `specs/015-notificacoes-avisos/`

**Pré-requisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Testes**: INCLUÍDOS e obrigatórios nas áreas que a constituição manda (princípio IV): **escalas e trocas** (quem é avisado de quê), **permissões** (cada pessoa vê só o que é seu; aparelhos fechados) e **privacidade** (texto genérico no aparelho, nada de terceiros). Os testes dessas áreas são escritos **antes** da implementação e cada um deve ser visto **falhando (vermelho)** antes de a tarefa de implementação correspondente começar. Telas puramente visuais têm verificação manual descrita no `quickstart.md` e no PR.

**Organização**: tarefas agrupadas por história de usuário (ver [spec.md](spec.md)). A ordem das fases segue a dependência técnica; as histórias P1 vêm primeiro.

## Formato: `[ID] [P?] [História] Descrição`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[USn]**: história de usuário a que a tarefa pertence
- Todo texto de código, comentários, commits e PR em pt-BR (constituição VII); comentários explicam o porquê
- **Antes de escrever qualquer página, ação, rota ou service worker**, consultar o guia do Next.js 16 em `node_modules/next/dist/docs/` (regra do `AGENTS.md`): `params` e `searchParams` são `Promise`; Route Handlers e o guia de PWA (`01-app/02-guides/progressive-web-apps.md`) têm convenções próprias
- **Dados só fictícios** ("Pessoa NN", `@teste.local`, endereços de envio `https://push.teste.local/...`): o repositório é público (ADR 0004). **Nenhuma chave ou segredo no Git** (RF-050)

## Convenções de caminho

Projeto único Next.js na raiz: `src/`, `supabase/`, `tests/`, `docs/` (estrutura em [plan.md](plan.md)).

**Migrações** (nunca editar uma já criada), todas em `supabase/migrations/`:

| Arquivo | Conteúdo | Tarefa |
|---|---|---|
| `20261209120001_avisos_tabelas.sql` | tipos, 5 tabelas, índices, RLS, permissões | T009 |
| `20261209120002_avisos_criar.sql` | `criar_aviso`, `preferencia_efetiva`, `entrega_apos_de`, destinatários | T010 |
| `20261209120003_avisos_gatilhos_escalas_trocas.sql` | gatilhos de escalas, vagas e trocas | T036 |
| `20261209120004_avisos_gatilhos_conteudo_e_gestao.sql` | gatilhos de disponibilidade, informativos, estudos, entrada e contas | T037 |
| `20261209120005_avisos_resolver.sql` | gatilhos que marcam como resolvido | T023 |
| `20261209120006_avisos_leitura.sql` | `abrir_aviso`, `marcar_todos_avisos_lidos` | T022 |
| `20261209120007_avisos_preferencias.sql` | preferências, lembrete de escala, convite | T042 |
| `20261209120008_avisos_lembretes.sql` | `gerar_lembretes`, `limpar_avisos_antigos` | T056 |
| `20261209120009_avisos_aparelhos.sql` | ativar, listar, remover, sincronizar, teste | T062 |
| `20261209120010_avisos_envio_e_agenda.sql` | reservar entregas, disparo, extensões e trabalhos agendados | T072 |
| `20261209120011_avisos_meus_dados.sql` | `meus_dados()` com as três seções | T050 |

pgTAP novos: `supabase/tests/127_…` a `140_…` (a 014 terminou na 126).

## Fase 1: Preparação

- [X] T001 Confirmar o risco do agendador (D8 de `research.md`): script descartável que, com `npx supabase db reset`, executa `create extension if not exists pg_cron with schema pg_catalog`, `create extension if not exists pg_net with schema extensions`, `select cron.schedule(...)` e `select vault.create_secret(...)` no banco local **e** com os serviços do CI (`supabase start -x studio,imgproxy,edge-runtime,logflare,vector,supavisor,realtime,storage-api,postgres-meta` de `.github/workflows/ci.yml`); anotar o resultado em `research.md` (D8) e, se alguma extensão não existir no CI, definir antes da T010 o plano B (migração que só agenda quando a extensão existe, com teste que chama as funções diretamente)
- [X] T002 [P] Instalar `web-push` e `@types/web-push` (`package.json` e `package-lock.json`); conferir a licença (MIT) e que é a única dependência nova (D7)
- [X] T003 [P] Acrescentar a `.env.example` os nomes `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_ASSUNTO`, `SEGREDO_ENVIO_AVISOS` e `SUPABASE_SERVICE_ROLE_KEY` **sem valor** e com comentário de uso; conferir no `.gitignore` que `.env.local` não é versionado; para o CI, definir em `.github/workflows/ci.yml` chaves VAPID **geradas na hora** (`npx web-push generate-vapid-keys` em um passo) e um segredo falso só para os testes
- [X] T004 [P] Complementar `supabase/seed.sql` (só pessoas fictícias; ver o que já existe antes) com: uma escala **publicada** com Marta e Lucas em vagas, uma consulta de disponibilidade aberta, um informativo geral e um de ministério publicados, um pedido de troca pendente entre os dois, e dois aparelhos fictícios de Marta (`https://push.teste.local/a`, `/b`, chaves de mentira) para os testes de aparelho (**o pedido de troca ficou de fora do seed de propósito**: mudaria o painel das contas de teste; os testes criam os seus); conferir que o seed continua rodando depois das migrações novas (os gatilhos vão criar avisos para esses dados)
- [X] T005 [P] Ler no guia do Next.js 16 (`node_modules/next/dist/docs/`) o capítulo de PWA (notificações e service worker) e o de Route Handlers; anotar em `research.md` (D7) qualquer diferença do que o plano supõe (por exemplo, `Response`, leitura de cabeçalhos, `runtime`)

---

## Fase 2: Fundação (bloqueia todas as histórias)

**⚠️ CRÍTICO**: nenhuma história começa antes desta fase.

- [X] T006 Escrever o pgTAP **vermelho** `supabase/tests/127_avisos_tabelas_e_acesso.test.sql`: `aparelhos_aviso` e `entregas_aviso` fechadas para `anon` e `authenticated` (sem `select`); `avisos`, `preferencias_aviso` e `configuracoes_aviso` sem `insert/update/delete` diretos; `anon` não lê nada; cada ator do `perfil_matriz.inc` lê só os próprios avisos (Ana e Lucas não leem os de Marta); aviso de ministério some para quem saiu do ministério e volta se voltar; cascatas (`escala_id`, `consulta_id`, `informativo_id`, `estudo_id`, `pedido_troca_id`, `pedido_entrada_id`) e `on delete cascade` de `perfis` (contratos §5, sabotagens 1, 7, 11 e 12)
- [X] T007 [P] Escrever o pgTAP **vermelho** `supabase/tests/128_criar_aviso.test.sql`: `criar_aviso` não cria para quem agiu (`auth.uid()`), para conta pendente, recusada e sem acesso, nem com "No app" desligado; chave repetida não duplica; "No aparelho" ligado cria linha em `entregas_aviso`, desligado não; `preferencia_efetiva` devolve os padrões do RF-024; `entrega_apos_de` nas fronteiras 21h59, 22h00, 6h59, 7h00 e virada de dia, em São Paulo (sabotagens 2, 3, 4 e 9)
- [X] T008 Rodar `npx supabase db reset` e confirmar que os testes T006 e T007 falham pelo motivo certo (objetos inexistentes), antes de seguir
- [X] T009 Criar a migração `supabase/migrations/20261209120001_avisos_tabelas.sql`: tipos `categoria_aviso`, `canal_aviso`, `tipo_aviso`; tabelas `avisos`, `preferencias_aviso`, `configuracoes_aviso`, `aparelhos_aviso`, `entregas_aviso` exatamente como [data-model.md](data-model.md) (checks, chaves estrangeiras com cascata, `unique (perfil_id, chave)`, índices); RLS ligada; política de `select` de `avisos` (dono **e** ministério nulo ou participa, usando `eh_participante_de`) e de `preferencias_aviso`/`configuracoes_aviso` (dono); `revoke all` de `anon` e `authenticated` nas tabelas fechadas e de escrita em todas
- [X] T010 Criar a migração `supabase/migrations/20261209120002_avisos_criar.sql`: `preferencia_efetiva`, `entrega_apos_de`, `criar_aviso` (contrato §1) e as funções de destinatários (`participantes_do_ministerio`, `lideres_do_ministerio`, `administradores_aprovados`, `escalados_da_escala`), todas `security definer`, `search_path` fixo, `revoke execute ... from public, anon, authenticated`; ver T006 a T008 ficarem verdes
- [X] T011 Rodar `npx supabase db reset` e `npm run test:db` **inteiro**: os pgTAP 001 a 126 continuam passando e os 127 e 128 ficam verdes
- [X] T012 [P] Criar `src/lib/avisos/tipos.ts`: categorias, canais e tipos (espelho do banco), `categoriaDe(tipo)`, `pedeAcao(tipo)`, nomes e frases de cada categoria e os **padrões** de preferência (RF-024)
- [X] T013 [P] Escrever o teste unitário **vermelho** `tests/unit/avisos/mensagem.test.ts` e criar `src/lib/avisos/mensagem.ts`: `mensagemDoAviso(tipo, dados)` pura, em pt-BR, com data e hora de São Paulo (ex.: "Você foi escalado(a): Culto de domingo, 14/12 às 19h, no Louvor"); um texto por tipo da tabela de [data-model.md](data-model.md); **nenhum** tipo usa nome de pessoa; dado faltante não gera "undefined"
- [X] T014 [P] Escrever o teste unitário **vermelho** `tests/unit/avisos/texto-aparelho.test.ts` e criar `src/lib/avisos/texto-aparelho.ts`: `textoDoAparelho(tipo)` recebe **só o tipo** e devolve o corpo da tabela de [contracts/envio-aparelho.md](contracts/envio-aparelho.md); teste de que todo tipo tem texto, de que o texto de teste existe e de que a assinatura da função não aceita dados (RF-036)
- [X] T015 [P] Escrever o teste unitário **vermelho** `tests/unit/avisos/agrupar-por-dia.test.ts` e criar `src/lib/avisos/agrupar-por-dia.ts`: agrupa avisos por dia em `America/Sao_Paulo` com "Hoje", "Ontem" e a data por extenso; fronteira de meia-noite e do horário de verão
- [X] T016 [P] Criar `src/lib/avisos/mensagens-erro.ts` (textos de [contracts/rotas-e-telas.md](contracts/rotas-e-telas.md): limite de aparelhos, teste frequente, falha, aparelho não encontrado) com teste de que nenhum texto mostra termo técnico
- [X] T017 Classificar no `src/lib/meus-dados/registro.ts` as cinco tabelas novas (todas as colunas): `avisos` (entram `tipo`, `dados`, `categoria`, `criado_em`, `lido_em`, `resolvido_em`; técnicas as chaves), `preferencias_aviso` e `configuracoes_aviso` (entram), `aparelhos_aviso` (entram `nome`, `ativado_em`, `estado`; **não entram** `endpoint`, `chave_p256dh`, `chave_auth`, `ultimo_teste_em`, com o motivo), `entregas_aviso` (não entra: controle de envio); novo `IdSecao` em `src/lib/meus-dados/tipos.ts` **e as três entradas correspondentes em `src/lib/meus-dados/secoes.ts`** (título e textos provisórios, finais na T051), para o teste do registro não falhar no intervalo; rodar `npm run test:integracao -- registro-dados-pessoais` e ver passar

**Ponto de verificação**: banco com as tabelas e a criação de avisos, textos puros testados e registro em dia; as histórias podem começar.

---

## Fase 3: História 1 - A pessoa vê seus avisos no app (P1) 🎯 MVP

**Objetivo**: sino com contagem, tela "Avisos" (agrupada, filtros, marcar todos, paginação) e abertura do aviso levando ao destino.

**Teste independente**: com avisos criados à mão por `criar_aviso` (lidos, não lidos, resolvidos), conferir o sino, a lista, os filtros, a marcação como lido e a abertura (ver `quickstart.md`, cenário 1).

- [X] T018 [US1] Escrever o pgTAP **vermelho** `supabase/tests/129_avisos_leitura.test.sql`: `abrir_aviso` marca `lido_em` uma vez e devolve o link; devolve nulo para aviso inexistente, de outra pessoa ou de ministério de que saiu; `marcar_todos_avisos_lidos` só marca os da própria pessoa e devolve a quantidade; contagem "não lido e não resolvido" exclui resolvidos; sem login → `28000`
- [X] T019 [P] [US1] Escrever o pgTAP **vermelho** `supabase/tests/130_avisos_resolver.test.sql`: responder a escala resolve `escala_incluida`, `escala_alterada` e `lembrete_escala_resposta` daquela escala e só da pessoa; aceitar ou recusar uma troca resolve `troca_pedida` e `troca_para_aprovar` do pedido; responder disponibilidade (inclusive preenchida por líder) resolve `consulta_aberta` e `lembrete_consulta_prazo`; tipos que não pedem ação nunca ficam resolvidos
- [X] T020 [P] [US1] Escrever o teste unitário **vermelho** `tests/unit/avisos/sino.test.ts` e criar `src/lib/avisos/sino.ts`: `rotuloDoSino(n)` ("Avisos, 3 não lidos", "Avisos, 1 não lido", "Avisos, nenhum não lido"), `textoDoSino(n)` ("9+" acima de nove, vazio em zero) e `devoAtualizar(ultimaEm, agora)` (no máximo uma vez a cada 30 s)
- [X] T021 [US1] Rodar `npm run test:db` e ver 129 e 130 **vermelhos** pelo motivo certo
- [X] T022 [US1] Criar a migração `supabase/migrations/20261209120006_avisos_leitura.sql` (`abrir_aviso`, `marcar_todos_avisos_lidos`; `grant execute` só a `authenticated`; `search_path` fixo) e ver o 129 verde
- [X] T023 [US1] Criar a migração `supabase/migrations/20261209120005_avisos_resolver.sql` (gatilhos em `respostas_escala`, `pedidos_troca` e `respostas_disponibilidade`, contrato §3) e ver o 130 verde
- [X] T024 [US1] Criar `src/lib/avisos/consultas.ts` (servidor): `listarAvisos({ filtro, cursor })` com 20 por página e cursor `(criado_em, id)` (D14), `contarNaoLidos()`, `abrirAviso(id)`, `marcarTodosComoLidos()`; sem expor erro técnico; teste `tests/unit/avisos/cursor.test.ts` para a montagem do cursor
- [X] T025 [US1] Criar `src/app/(app)/avisos/actions.ts` (`carregarMaisAvisos`, `marcarTodosComoLidosAcao`, validando entrada com Zod e devolvendo mensagem em português)
- [X] T026 [US1] Incluir `avisosNaoLidos` em `Pendencias` (`src/lib/navegacao/definicao.ts`) e em `obterPendencias` (`src/lib/navegacao/pendencias.ts`) como **mais uma** contagem na mesma `Promise.all` (D12); falha continua virando `null`
- [X] T027 [P] [US1] Criar `src/components/casco/SinoDeAvisos.tsx` (elo para `/avisos`, rótulo e número de T020, 44 px, foco visível) e `src/components/casco/AtualizarAoVoltar.tsx` (escuta `visibilitychange`, usa `devoAtualizar`, chama `router.refresh()`); incluir o sino no `src/components/casco/CabecalhoApp.tsx` e a versão de celular conforme `docs/navegacao-e-padroes.md`
- [X] T028 [US1] Registrar `/avisos` e `/conta/avisos` em `src/lib/navegacao/definicao.ts` e `src/lib/navegacao/rotas.ts` (nome da seção "Avisos", pai e trilha) seguindo o checklist de `docs/navegacao-e-padroes.md`
- [X] T029 [US1] Criar `src/components/ListaDeAvisos.tsx` e `src/app/(app)/avisos/page.tsx` (padrão `central` da 012; filtros com `aria-pressed`; agrupado por dia; ícone **e** nome da categoria; selos "Novo", "Lido", "Resolvido" por texto e forma; "Marcar todos como lidos"; "Carregar mais"; mensagens de vazio de [contracts/rotas-e-telas.md](contracts/rotas-e-telas.md)); links com `prefetch={false}` (D13)
- [X] T030 [US1] Criar `src/app/(app)/avisos/[id]/page.tsx` (`params` é `Promise`): chama `abrirAviso`, redireciona ao link; aviso inexistente ou invisível mostra a tela padrão "não disponível" já usada nas áreas
- [X] T031 [US1] Escrever `tests/e2e/avisos.spec.ts` (celular): sino com número e "9+" (com 10 avisos), rótulo acessível, lista do mais recente ao mais antigo agrupada por dia, filtros, abrir leva à tela e baixa o sino, "Marcar todos como lidos", 21 avisos → 20 + "Carregar mais", vazio, aviso de conteúdo retirado mostra "não disponível"; a tela inicial continua mostrando as pendências (RF-009)

**Ponto de verificação**: a pessoa vê e abre seus avisos; história 2 enche a lista com acontecimentos reais.

---

## Fase 4: História 2 - Acontecimentos geram avisos para as pessoas certas (P1)

**Objetivo**: cada acontecimento da spec cria exatamente um aviso para cada pessoa certa, e nenhum para as erradas.

**Teste independente**: provocar cada acontecimento com pessoas fictícias e conferir quem recebeu (pgTAP 131 a 134).

- [X] T032 [US2] Escrever o pgTAP **vermelho** `supabase/tests/131_avisos_escalas.test.sql`: publicar escala avisa quem está nas vagas; incluir pessoa depois avisa só ela; mudar data ou horário avisa (chave com a nova data); salvar sem mudar **não** avisa; cancelar avisa; retirar pessoa avisa a retirada; rascunho nunca avisa; quem agiu não recebe; pendente, recusada e sem acesso não recebem (spec história 2, cenários 1 a 3, 12 e 13)
- [X] T033 [P] [US2] Escrever o pgTAP **vermelho** `supabase/tests/132_avisos_trocas.test.sql`: pedido avisa a indicada; aceite avisa quem pediu e quem decide (líderes do ministério e administradores aprovados, sem quem agiu); recusa e decisão do líder avisam quem pediu; **troca aprovada não gera `escala_retirada`** para quem pediu (D5) e a indicada recebe `escala_incluida`; troca cancelada ou sem efeito não avisa (cenários 4 a 6)
- [X] T034 [P] [US2] Escrever o pgTAP **vermelho** `supabase/tests/133_avisos_conteudo_e_gestao.test.sql`: consulta aberta avisa participantes do ministério (e só eles); informativo ou estudo **geral** avisa contas aprovadas, **de ministério** só participantes; rascunho, edição, despublicar, arquivar e republicar não geram; primeira publicação gera uma vez; pedido de entrada avisa líderes do ministério; conta nova (pendente, e-mail verificado, cadastro completo) avisa administradores (cenários 7 a 11)
- [X] T035 [P] [US2] Escrever o pgTAP **vermelho** `supabase/tests/134_avisos_sem_dados_de_pessoas.test.sql`: para cada tipo criado por gatilho, a varredura do texto de `dados` e `link` não contém nome, e-mail, id de outra pessoa, sexo nem telefone de Marta, Lucas ou Ana; `dados` respeita o limite de tamanho e as chaves permitidas (RF-045, sabotagem 6)
- [X] T036 [US2] Criar a migração `supabase/migrations/20261209120003_avisos_gatilhos_escalas_trocas.sql` (gatilhos de `escalas`, `vagas_escala` e `pedidos_troca` do contrato §3, incluindo a exceção da D5 verificada pelo pedido pendente) e ver 131 e 132 verdes
- [X] T037 [US2] Criar a migração `supabase/migrations/20261209120004_avisos_gatilhos_conteudo_e_gestao.sql` (gatilhos de `consultas_disponibilidade`, `informativos`, `estudos`, `pedidos_entrada_ministerio` e `perfis`) e ver 133 e 134 verdes
- [X] T038 [US2] Rodar `npm run test:db` **inteiro** e `npm run test:integracao`: escalas (020–039), disponibilidade, informativos, estudos e ministérios sem regressão (os gatilhos novos não podem mudar o resultado das funções antigas); conferir o seed (T004) criando avisos como esperado

**Ponto de verificação**: MVP (histórias 1 e 2) completo: avisos nascem e aparecem no app.

---

## Fase 5: História 3 - A pessoa escolhe o que e por onde receber (P1)

**Objetivo**: "Preferências de avisos" com as duas chaves por categoria, o lembrete de escala e os padrões da spec.

**Teste independente**: alterar cada chave com uma conta fictícia e provocar acontecimentos (ver `quickstart.md`, cenário 3).

- [X] T039 [US3] Escrever o pgTAP **vermelho** `supabase/tests/135_avisos_preferencias.test.sql`: padrões sem linhas gravadas; `salvar_preferencia_aviso` grava só a mudança; categoria `gestao` só para quem decide (`categoria_invalida` para os demais); desligar "No app" impede aviso novo e mantém os antigos; ligar de novo não recria o período desligado; "No app" desligado também impede a entrega no aparelho; `salvar_lembrete_escala` aceita só `vespera`, `tres_dias`, `ambos`; `dispensar_convite_avisos`; cada pessoa lê só as suas
- [X] T040 [P] [US3] Escrever `tests/integration/avisos-padroes.test.ts`: os padrões de `src/lib/avisos/tipos.ts` são **iguais** aos de `preferencia_efetiva` no banco (todas as categorias e canais)
- [X] T041 [P] [US3] Escrever o teste unitário **vermelho** `tests/unit/avisos/convite.test.ts` e criar `src/lib/avisos/convite.ts`: `devoMostrarConvite({ temAparelho, recusado, dispensadoEm }, agora)` (nunca dispensou, dispensado há menos e há mais de 30 dias, "Não quero", já tem aparelho)
- [X] T042 [US3] Criar a migração `supabase/migrations/20261209120007_avisos_preferencias.sql` (`ler_preferencias_avisos`, `salvar_preferencia_aviso`, `salvar_lembrete_escala`, `dispensar_convite_avisos`; "No app" desligado limpa o "No aparelho" no retorno) e ver 135 e T040 verdes
- [X] T043 [US3] Acrescentar a `src/lib/avisos/consultas.ts` `lerPreferencias()` e criar `src/app/(app)/conta/avisos/actions.ts` (`salvarPreferencia`, `salvarLembreteEscala`, `dispensarConvite`) com Zod e mensagens em português
- [X] T044 [US3] Criar `src/components/PreferenciasDeAvisos.tsx` e `src/app/(app)/conta/avisos/page.tsx`: linhas por categoria (Gestão só para quem decide), chaves `role="switch"` rotuladas "No app" e "No aparelho", explicação de que "No aparelho" só vale com aparelho ativado e fica desabilitada com "No app" desligado, bloco "Lembrete de escala" (véspera, três dias, os dois); cartão "Preferências de avisos" em `src/app/(app)/conta/page.tsx`
- [X] T045 [US3] Escrever `tests/e2e/avisos-preferencias.spec.ts` (celular e computador): alterar chaves persiste após recarregar; Gestão invisível para Marta e visível para Lucas; desligar uma categoria impede o aviso novo (provocado por outra conta); explicação de "No aparelho" sem aparelho; teclado e anúncio do estado das chaves

---

## Fase 6: História 7 - Cada pessoa vê só o que é seu (P1)

**Objetivo**: provar, por acesso direto, que avisos, aparelhos e preferências são individuais.

**Teste independente**: tentar ler e escrever pela API com a chave pública, como outra pessoa, líder, administrador e visitante.

- [X] T046 [US7] Escrever `tests/integration/avisos-api.test.ts`: visitante não lê nada nem executa função; pessoa logada lê só os próprios avisos, preferências e configurações (líder e administrador também só os seus); aviso de ministério some depois de sair do ministério; `aparelhos_aviso` e `entregas_aviso` respondem erro de permissão a `authenticated`; `insert/update/delete` diretos em todas as tabelas novas falham; `criar_aviso` não é executável por `anon` nem `authenticated`; `abrir_aviso` de aviso alheio devolve nulo (a execução negada de `reservar_entregas_aviso` e `remover_aparelhos_inalcancaveis` é testada na T071/T072, depois da migração 10)
- [X] T047 [US7] Executar, com o que já existe, as sabotagens **1, 2, 3, 4, 5, 7, 9, 11 e 12** de [contracts/banco-rpc.md](contracts/banco-rpc.md) §6, uma a uma (estragar, rodar, ver falhar, desfazer), e registrar em `specs/015-notificacoes-avisos/relatorio-final.md` qual teste falhou em cada uma; as sabotagens **10** (limite de cinco) ficam para a T062, a **6** (texto do aparelho) e a **8** (reserva única) para a T075

---

## Fase 7: História 8 - Dados e privacidade em dia (P1)

**Objetivo**: avisos, preferências e aparelhos em "Meus dados" e na cópia, página de privacidade, exclusão de conta e registro de decisão.

**Teste independente**: conferir `/meus-dados`, os dois arquivos baixados, `/privacidade` e a exclusão de uma conta fictícia (`quickstart.md`, cenário 7).

- [X] T048 [US8] Escrever o pgTAP **vermelho** `supabase/tests/136_avisos_meus_dados.test.sql`: `meus_dados()` devolve as seções de avisos (tipo, dados, categoria, datas de criação, leitura e resolução), preferências e aparelhos (**nome, data e situação, nunca endpoint nem chaves**); varredura do texto inteiro da resposta sem endereço de envio, chaves nem dado de outra pessoa; excluir a conta apaga avisos, preferências, configurações, aparelhos e entregas
- [X] T049 [P] [US8] Escrever o teste unitário **vermelho** `tests/unit/meus-dados/documento-avisos.test.ts`: o documento ganha as três seções com texto de finalidade e como corrigir/apagar; a mensagem do aviso na cópia sai de `mensagemDoAviso`; arquivo de leitura (HTML com escape) e arquivo estruturado trazem o mesmo conteúdo da tela
- [X] T050 [US8] Criar a migração `supabase/migrations/20261209120011_avisos_meus_dados.sql` (`create or replace function public.meus_dados()` mantendo todas as seções da 014 e acrescentando as três) e ver T048 verde; rodar os pgTAP 123 a 126 da 014 sem regressão
- [X] T051 [US8] Atualizar `src/lib/meus-dados/secoes.ts`, `tipos.ts` e `documento.ts` (e, se preciso, `arquivo-leitura.ts` e `arquivo-estruturado.ts`) com as três seções; ver T049 verde e o teste de cobertura do registro (`tests/integration/registro-dados-pessoais.test.ts`) passar
- [X] T052 [US8] Atualizar `src/app/(legal)/privacidade/page.tsx`: itens de avisos, preferências e aparelhos (finalidade, quem vê, que a autorização é dada pela própria pessoa e pode ser retirada a qualquer momento, guarda de 90 dias, que o texto no aparelho é genérico e que o aviso passa pelo serviço de entrega do fabricante do aparelho)
- [X] T053 [US8] Escrever o ADR `docs/decisions/0024-avisos-e-aparelhos.md` (contexto, decisão e consequências das D1, D2, D6, D7, D8, D9, D11 e D18; a **tabela de limites gratuitos** já registrada em `research.md` D8 (copiar, reconferir e anotar a nova data da conferência), o risco da pausa do projeto gratuito por inatividade (não confirmado se a atividade do `pg_cron` a evita) e o que fazer, troca de chave VAPID invalida aparelhos, uso de `service_role` restrito à rota de envio, consentimento por aparelho)

---

## Fase 8: História 4 - Lembretes antes de escalas e prazos (P2)

**Objetivo**: véspera, três dias antes (quem não respondeu) e dois dias antes do prazo, uma vez por pessoa e evento.

**Teste independente**: escalas e consultas fictícias em datas controladas com `gerar_lembretes(p_agora)` (`quickstart.md`, cenário 4).

- [X] T054 [US4] Escrever o pgTAP **vermelho** `supabase/tests/137_avisos_lembretes.test.sql`: véspera às 8h30 gera um lembrete por pessoa escalada que não recusou; três dias antes só para quem não respondeu; dois dias antes do prazo só para quem não respondeu à consulta; fora de 8h–9h59 (7h59 e 10h00) não gera; segunda execução e salvar a escala sem mudar a data não duplicam; mudar a data gera lembretes para a nova data; escala cancelada, passada ou já respondida (no caso do "falta responder") não gera; escolha `vespera`, `tres_dias` ou `ambos` respeitada; conta sem acesso não recebe; viradas de horário de verão em São Paulo
- [X] T055 [P] [US4] Escrever o pgTAP **vermelho** `supabase/tests/138_avisos_limpeza.test.sql`: `limpar_avisos_antigos` apaga avisos com mais de 90 dias (e suas entregas) e mantém os mais novos; entregas enviadas há mais de 7 dias saem
- [X] T056 [US4] Criar a migração `supabase/migrations/20261209120008_avisos_lembretes.sql` (`gerar_lembretes(p_agora)` e `limpar_avisos_antigos(p_agora)`, internas, `search_path` fixo) e ver 137 e 138 verdes
- [X] T057 [US4] Rodar `npm run test:db` inteiro (lembretes não podem alterar escalas nem respostas)

---

## Fase 9: História 5 - Ativar avisos no aparelho (P2)

**Objetivo**: ativar, listar, remover, testar e sair da conta, com todos os estados do [contracts/rotas-e-telas.md](contracts/rotas-e-telas.md).

**Teste independente**: aparelhos e navegadores simulados por script de inicialização no Playwright e funções no pgTAP.

- [X] T058 [US5] Escrever o pgTAP **vermelho** `supabase/tests/139_aparelhos.test.sql`: `ativar_aparelho_aviso` cria e devolve só `id, nome, ativado_em, estado`; sexto aparelho → `limite_aparelhos`; duas ativações simultâneas não passam de cinco; mesmo endereço ativado de novo aparece uma vez e **passa a posse** à pessoa atual; `listar_aparelhos_aviso` nunca traz endpoint nem chaves; `remover_aparelho_aviso` só remove o dela; `remover_aparelho_pelo_endpoint`; `sincronizar_aparelho_aviso` marca `desativado` com permissão negada, reativa com permissão devolvida e remove a linha se o endereço pertence a **outra** conta; `reservar_teste_aviso` recusa aparelho alheio e o segundo teste em menos de um minuto; nome vazio ou longo demais recusado; endereço que não é `https://` recusado
- [X] T059 [P] [US5] Escrever o teste unitário **vermelho** `tests/unit/avisos/aparelho-cliente.test.ts` e criar `src/lib/avisos/aparelho-cliente.ts`: `situacaoDoAparelho(ambiente)` devolve uma de `sem_suporte`, `ios_no_navegador`, `pronto`, `negado`, `ativo`, `desativado`; `nomeDoAparelho(userAgent)` ("iPhone, Safari", "Chrome no Windows", "Android, Chrome", desconhecido → "Aparelho sem nome"), limitado a 60 caracteres; funções de assinatura (`assinar`, `cancelarAssinatura`, `enderecoAtual`) isoladas do restante para poderem ser trocadas por falsas
- [X] T060 [P] [US5] Escrever o teste unitário **vermelho** `tests/unit/avisos/enviar.test.ts` e criar `src/lib/avisos/enviar.ts`: `montarNotificacao(tipo, avisoId)` (só `titulo`, `corpo` genérico, `url` `/avisos/<id>` e `etiqueta`; varredura sem título, nome ou ministério), `enviarParaAparelhos(aparelhos, notificacao, enviador)` com enviador **injetável**; respostas 404 e 410 devolvem os ids a remover, outros erros não interrompem os demais aparelhos e viram só um código no registro (sem endereço nem chave); o enviador real usa `web-push` com VAPID e TTL de 12 horas
- [X] T061 [US5] Rodar `npm run test:db` e ver o 139 **vermelho** pelo motivo certo
- [X] T062 [US5] Criar a migração `supabase/migrations/20261209120009_avisos_aparelhos.sql` (funções do contrato §2 para aparelhos, com trava por pessoa no limite, `search_path` fixo, `grant` só a `authenticated`) e ver o 139 verde
- [X] T063 [US5] Estender `src/lib/avisos/consultas.ts` e `src/app/(app)/conta/avisos/actions.ts` com `ativarAparelho`, `removerAparelho`, `enviarTeste` (chama `reservar_teste_aviso` com o cliente da pessoa e envia por `enviar.ts`; **não** cria aviso) e `sincronizarAparelho`
- [X] T064 [US5] Estender o service worker `public/sw.js` com `push` (lê o JSON, `showNotification` com corpo genérico, ícone do app e `data.url`) e `notificationclick` (fecha, foca janela aberta e navega ou abre `data.url`), **sem** interceptar `fetch` nem guardar páginas; **não** mudar `src/components/RegistrarServiceWorker.tsx` (continua registrando só em produção; testar a ativação com `npm run build && npm start`, `quickstart.md` cenário 5); ler antes o guia de PWA do Next (T005)
- [X] T065 [US5] Criar `src/components/AtivarAvisosNoAparelho.tsx` e integrá-lo à página `/conta/avisos`: todos os estados de T059 com os textos de [contracts/rotas-e-telas.md](contracts/rotas-e-telas.md) (explicação **antes** do pedido, passo a passo para iPhone, "negado" com como liberar, "desativado", sexto aparelho, sem suporte **sem botão**), lista de aparelhos com data e "Remover", "Enviar aviso de teste"; o pedido de autorização **só** ao toque em "Ativar avisos neste aparelho"
- [X] T066 [P] [US5] Criar `src/components/SincronizarAparelho.tsx` (uma vez por carga do app logado, chama `sincronizarAparelho` com o endereço e a permissão atuais) e incluí-lo em `src/components/casco/CascoApp.tsx`
- [X] T067 [P] [US5] Criar `src/components/ConviteAvisos.tsx` e mostrá-lo em `src/app/(app)/inicio/` conforme `devoMostrarConvite` (T041): "Ver como ativar", "Agora não", "Não quero"; **nunca** chama o pedido do sistema
- [X] T068 [US5] Ajustar `src/app/actions/sair.ts` e o botão "Sair" (`src/components/casco/MenuDaPessoa.tsx` e o formulário de saída das telas de situação): o formulário leva o endereço do aparelho atual, a ação chama `remover_aparelho_pelo_endpoint` antes de `signOut`, e o navegador cancela a assinatura; falha na remoção não impede a saída; fazer o mesmo na exclusão de conta (`src/app/actions/excluir-conta.ts`)
- [X] T069 [US5] Escrever `tests/e2e/avisos-aparelho.spec.ts` (celular e computador, `PushManager` e `Notification` simulados por script de inicialização): nenhum pedido de autorização ao abrir telas; ativar só depois do toque e depois da explicação; negado mostra como liberar; sem suporte não mostra botão; iPhone no navegador mostra o passo a passo; aparelho aparece com nome e data e pode ser removido; teste enviado e teste frequente; sexto aparelho pede remover; convite dispensável volta só depois de 30 dias e "Não quero" o encerra; sair da conta remove o aparelho

---

## Fase 10: História 6 - O aviso chega na tela do aparelho com segurança (P2)

**Objetivo**: reserva única por aparelho, texto genérico, silêncio de 22h às 7h, aparelho inalcançável removido e falha isolada.

**Teste independente**: aparelhos fictícios e enviador falso (`quickstart.md`, cenário 5).

- [X] T070 [US6] Escrever o pgTAP **vermelho** `supabase/tests/140_entregas.test.sql`: `reservar_entregas_aviso` devolve só `tipo`, `aviso_id` e aparelhos **ativos** (sem título, dados nem mensagem); segunda chamada seguida devolve vazio; entrega com `enviar_apos` no futuro (criada às 23h) não sai antes das 7h; aparelho ativado **depois** do aviso não recebe o antigo; aparelho de quem saiu da conta ou excluiu a conta não recebe; conta sem acesso não gera entrega; categoria com "No aparelho" desligado não gera entrega; `remover_aparelhos_inalcancaveis` apaga só os ids dados; ambas negadas a `anon` e `authenticated` (sabotagem 8)
- [X] T071 [P] [US6] Escrever `tests/integration/avisos-envio.test.ts`: `reservar_entregas_aviso` e `remover_aparelhos_inalcancaveis` não são executáveis por `anon` nem `authenticated` pela API; rota `POST /api/avisos/enviar` sem cabeçalho ou com segredo errado → 401 sem tocar no banco; método diferente de `POST` → 405; com segredo certo e enviador falso, cada aviso vai uma vez a cada aparelho ativo; **duas chamadas simultâneas** não enviam o mesmo aviso duas vezes; 404 e 410 removem o aparelho; falha de um aparelho não impede os demais nem o aviso no app; nada de endereço, chave ou título no registro do servidor; o texto enviado nunca contém título, nome de pessoa nem de ministério (varredura contra dados de exemplo)
- [X] T072 [US6] Criar a migração `supabase/migrations/20261209120010_avisos_envio_e_agenda.sql`: `reservar_entregas_aviso(p_limite)` (`for update skip locked`, só `service_role`), `remover_aparelhos_inalcancaveis(uuid[])`, `disparar_envio_avisos()` (lê endereço e segredo do Vault, chama a rota por `pg_net` (tempo limite de 30 s) só se há entrega vencida; sem Vault, não faz nada), criação das extensões `pg_cron` e `pg_net` e dos três trabalhos agendados (`enviar-avisos` a cada **2 min**, `gerar-lembretes` a cada 30 min, `limpar-avisos` diário às 3h de São Paulo) conforme o plano B da T001, se necessário; ver o 140 verde
- [X] T073 [US6] Criar `src/app/api/avisos/enviar/route.ts` (`POST`): confere o segredo com comparação em tempo constante, usa o cliente `service_role` **só aqui** (`src/lib/supabase/servico.ts`, módulo novo marcado "somente servidor"), reserva em rodadas (até 5 ou 20 s), envia com `enviarParaAparelhos` (T060), remove os inalcançáveis e responde `{ enviados, removidos }`; ler antes o guia de Route Handlers do Next 16
- [X] T074 [US6] Liberar a rota de envio no `src/proxy.ts` (D20 de `research.md`): `/api/avisos/enviar` passa direto (`NextResponse.next()`), **sem exigir login e sem renovar a sessão**, como já é feito para a página pública de informativos; escrever antes o teste **vermelho** em `tests/integration/avisos-envio.test.ts` de que a chamada sem cookie e sem segredo responde **401** (e não 307 para `/entrar`) e de que com o segredo certo chega à rota; atualizar o comentário do `proxy.ts`
- [X] T075 [US6] Rodar `npm run test:integracao` e `npm run test:db` inteiros; executar as sabotagens 6 e 8 do contrato §6 e anotá-las em `relatorio-final.md`
- [ ] T076 [US6] Teste de ponta a ponta local do `quickstart.md` cenário 5 (aparelho real ou navegador de computador): ativar, criar um aviso fora de 22h–7h, chamar a rota com o segredo local e ver a notificação genérica; tocar nela abre `/avisos/<id>` e leva à tela certa; descrever o resultado no PR — ABERTA: precisa de aparelho ou navegador real (não feito aqui)

---

## Fase 11: História 9 - Celular, computador e acessibilidade (P2)

- [X] T077 [US9] Escrever `tests/e2e/avisos-acessibilidade.spec.ts` (`@axe-core/playwright`, celular e computador): `/avisos` (com avisos novos, lidos e resolvidos), `/conta/avisos` (todos os estados da ativação), convite na tela inicial e sino sem violações WCAG AA; uso só por teclado (sino → lista → filtros → abrir; chaves e ações das preferências com foco visível); nomes acessíveis do sino e das chaves; destaque dos não lidos também por texto e forma; sem rolagem horizontal; em computador a lista e as preferências aproveitam a largura sem esticar o texto
- [X] T078 [US9] Revisar as telas novas em 360 px, 768 px e 1280 px (navegador do projeto) contra `docs/navegacao-e-padroes.md` (padrões `central` e `formulário`); corrigir o que a revisão achar e descrever a verificação no PR

---

## Fase 12: Acabamento e transversais

- [X] T079 [P] Atualizar `docs/estrutura.md`: nova linha da área "Avisos e aparelhos" (telas, `src/lib/avisos/`, pgTAP 127–140, ADR 0024, `specs/015`) e, na seção 3, "Criar um aviso novo ou um tipo de aviso" (`criar_aviso`, `tipos.ts`, `mensagem.ts`, `texto-aparelho.ts`, teste de varredura) e "Mexer no envio ao aparelho"; na seção 5, o comando do cenário local
- [X] T080 [P] Atualizar `README.md` (variáveis novas, geração das chaves VAPID, como testar localmente, **como ligar em produção**: variáveis na Vercel, `url_envio_avisos` e `segredo_envio_avisos` no Vault, conferência dos limites, teste com aparelho real) e `CONTRIBUTING.md` (lista do PR: toda funcionalidade que cria um acontecimento relevante cria aviso por `criar_aviso`; texto do aparelho genérico)
- [X] T081 [P] Acrescentar a `docs/navegacao-e-padroes.md` o sino do cabeçalho e as telas novas, se o documento listar destinos
- [X] T082 Rodar a bateria completa: `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:db`, `npm run test:integracao`, `npm run test:e2e`; corrigir o que falhar
- [X] T083 Conferir o `quickstart.md` do começo ao fim (cenários 1 a 8) e o roteiro manual do cenário 6 em Android e iPhone reais (ou registrar que não foi possível e por quê); conferir que nenhuma chave, segredo ou dado real entrou no Git (`git diff` e busca por `VAPID`, `BEGIN`, `service_role`)
- [X] T084 Escrever `specs/015-notificacoes-avisos/relatorio-final.md` (o que foi feito, testes, sabotagens com o teste que falhou, verificação manual, pendências para produção: Vault, variáveis, limites reconferidos, aparelho real) e marcar as tarefas concluídas

---

## Dependências e ordem de execução

- **Fase 1** (T001–T005): sem dependências; T001 deve terminar antes da T010 (plano B do agendador).
- **Fase 2** (T006–T017) bloqueia todas as histórias; T009 depende de T006–T008; T010 depende de T009; T017 depende de T009.
- **US1** (T018–T031) depende da Fundação. **US2** (T032–T038) depende da Fundação e se beneficia da US1 (para ver os avisos na tela), mas é testável só com pgTAP. **US3** (T039–T045) depende da Fundação (e da US1 para a página de conta). **US7** (T046–T047) depende de US1 a US3 (as asserções sobre funções do envio ficam na US6). **US8** (T048–T053) depende da Fundação e da US5 apenas para a seção de aparelhos funcionar com dados reais (a tabela já existe desde a T009).
- **US4** (T054–T057) depende da Fundação e da US3 (preferência do lembrete). **US5** (T058–T069) depende da Fundação, da US3 (página de preferências) e de T060 (`enviar.ts`). **US6** (T070–T076) depende da US5 (aparelhos) e das migrações 08 e 09; a T074 (`proxy`) é pré-requisito para a chamada real do agendador funcionar. **US9** (T077–T078) depende das telas das US1, US3 e US5.
- **Acabamento** (T079–T084) por último; T084 depois de todas as sabotagens.

## Oportunidades de paralelismo

- Fase 1: T002, T003, T004 e T005 em paralelo.
- Fundação: T007 com T006 (testes); T012 a T016 em paralelo entre si (arquivos diferentes, nenhum usa o banco).
- US1: T019 e T020 em paralelo com T018; T027 em paralelo com T029 depois de T026.
- US2: T033, T034 e T035 em paralelo com T032 (arquivos de teste diferentes).
- US3: T040 e T041 em paralelo com T039.
- US5: T059 e T060 em paralelo com T058; T066 e T067 em paralelo depois de T065.
- US4 pode ser feita em paralelo com US5 (migrações e telas diferentes), por pessoas ou sessões diferentes, desde que a numeração das migrações seja respeitada.

## Estratégia de implementação

- **MVP**: Fundação + US1 + US2 (avisos criados pelo banco e vistos no app). Já entrega valor: a pessoa não precisa abrir várias telas para saber o que mudou.
- **Entrega incremental**: depois do MVP, US3 (preferências, exigidas para respeitar a vontade da pessoa), US7 e US8 (acesso e privacidade, ainda P1), depois lembretes (US4), aparelho (US5 e US6) e acabamento (US9). O envio ao aparelho só é ligado em produção depois da configuração manual descrita no README.
- **Regra de ouro**: cada teste vermelho é visto falhando antes da implementação; ao final de cada fase rodar `npm run test:db` inteiro (os testes de escalas, acesso e quiz não podem ser enfraquecidos).
