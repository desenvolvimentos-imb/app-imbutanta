---

description: "Lista de tarefas da funcionalidade Agenda da Igreja"
---

# Tarefas: Agenda da Igreja

**Entrada**: documentos de design em `specs/024-agenda-da-igreja/`

**Pré-requisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Testes**: INCLUÍDOS e obrigatórios (permissões e privacidade são áreas de teste obrigatório, princípio IV). Cada teste de banco novo é escrito **antes** da regra e visto **vermelho** antes de ficar verde. As regras são **A1 a A18** e as sabotagens **S1 a S7** ([contracts/matriz-permissoes.md](contracts/matriz-permissoes.md)).

**Organização**: por história de usuário ([spec.md](spec.md)). As Fases 1 e 2 (módulos puros, banco e navegação) bloqueiam todas as histórias.

## Formato: `[ID] [P?] [História] Descrição`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[USn]**: história a que a tarefa pertence
- Texto de código, comentários e commits em pt-BR; comentários explicam o porquê
- **Antes de escrever página, ação ou rota**, consultar `node_modules/next/dist/docs/` (regra do `AGENTS.md`): `params` é `Promise`
- **Dados fictícios apenas** (o repositório é público): "Pessoa NN", `@teste.local`
- **Nunca criar `loading.tsx`** (ADR 0032); botões que gravam usam `BotaoEnviar` ou `BotaoDeAcao`; só tokens de cor
- Comandos: `npm test`, `npm run test:db`, `npm run test:integracao`, `npm run test:e2e`, `npm run typecheck`, `npm run lint`

## Migrações (nunca editar uma existente)

| Arquivo | Conteúdo | Tarefa |
|---|---|---|
| `20261214120001_agenda_avisos_tipos.sql` | valores novos de `categoria_aviso` e `tipo_aviso` | T013 |
| `20261214120002_agenda_tabelas.sql` | 4 tipos, 4 tabelas, índices, `avisos.evento_id`, RLS fechada | T015 |
| `20261214120003_agenda_acesso.sql` | `pode_ver_evento`, `pode_gerir_evento`, políticas, `agenda_leitura`, `reacoes_da_ocorrencia`, `presencas_da_ocorrencia` | T016 |
| `20261214120004_agenda_escrita.sql` | `datas_da_serie`, `criar_evento`, `editar_evento`, `cancelar_ocorrencias`, `excluir_evento` | T020 |
| `20261214120005_agenda_reacoes_presenca.sql` | `reagir`, `confirmar_presenca` | T051 |
| `20261214120006_agenda_avisos.sql` | `categoria_do_tipo`, `preferencia_efetiva`, `avisar_evento`, avisos nas funções de escrita, `gerar_lembretes_agenda`, cron | T062 |
| `20261214120007_agenda_meus_dados.sql` | `meus_dados()` com a seção Agenda | T067 |

## Fase 1: Preparação (módulos puros, sem banco)

- [X] T001 Ler `docs/estrutura.md`, `docs/navegacao-e-padroes.md`, `src/lib/navegacao/{definicao,forma-esqueleto,rotas}.ts`, `src/lib/auth/permissoes.ts`, `src/components/casco/AbasDeSecao.tsx`, `src/lib/trilhas/{limites,validacao,erros,consultas}.ts`, `src/app/(app)/estudos/trilhas/{page.tsx,acoes.ts,gerenciar/page.tsx}`, `src/components/{BotaoDeAcao,FormularioTrilha}.tsx`, `src/lib/avisos/{tipos,mensagem,texto-aparelho}.ts`, `src/lib/meus-dados/{registro,documento,secoes,tipos}.ts`, `src/app/(app)/inicio/page.tsx` e `node_modules/next/dist/docs/` (rotas, route handlers, `params` como Promise); registrar no PR só o que mudar o plano
- [X] T002 [P] Criar `src/lib/agenda/limites.ts` (`MAX_TITULO = 80`, `MAX_LOCAL = 120`, `MAX_DESCRICAO = 2000`, `MAX_LINK = 300`, `MAX_OCORRENCIAS = 60`, `MAX_DIAS_SERIE = 366`, `DIAS_LISTA = 30`, `DIAS_CARTAO_INICIO = 14`, `ITENS_CARTAO_INICIO = 3`; comentário: o banco repete os números) e `tests/unit/agenda-limites.test.ts`
- [X] T003 [P] Criar `src/lib/agenda/tipos.ts` (tipos `TipoEvento`, `Repeticao`, `EmojiReacao`, `RespostaPresenca`, `Ocorrencia` como a visão `agenda_leitura` devolve; rótulos e **símbolo** de cada tipo; `REACOES` com nome, texto para leitor de tela e emoji: curtir, amei, orar, celebrar, sorriso; comentário: os emojis são a exceção deliberada do guia visual, ADR 0033) e `tests/unit/agenda-tipos.test.ts` (5 reações, nomes únicos, todo tipo tem símbolo e texto)
- [X] T004 [P] Criar `src/lib/agenda/repeticao.ts` (`datasDaSerie(inicio, regra, ate)` com âncora no dia da primeira data e último dia do mês em meses curtos; `contarOcorrencias`; `textoDaRegra` → "Repete toda semana", "Repete a cada 2 semanas", "Repete todo mês no mesmo dia"; `ateMaximo(inicio)`) e `tests/unit/agenda-repeticao.test.ts` escrito **antes** (31/01 → 28/02 → 31/03; semanal por um ano = 53; quinzenal; ano bissexto; limite de 60; data final além de um ano)
- [X] T005 [P] Criar `src/lib/agenda/texto.ts` (`dividirDescricao(texto)` → pedaços `{tipo:"texto"|"link", valor}`; só `https://`, sem `javascript:`, `http:`, `data:`; pontuação final fora do link) e `tests/unit/agenda-texto.test.ts` com entradas hostis (`<script>`, `onerror=`, `https://x.com/a?b=<i>`, endereço sem protocolo)
- [X] T006 [P] Criar `src/lib/agenda/formatar.ts` (`rotuloDoDia(data, hoje)` → "Hoje", "Amanhã", "sexta-feira, 18 de dezembro"; `textoDoHorario({inicio, fim, diaInteiro})` → "19h", "19h às 20h30", "Dia inteiro", "22h à 1h (dia seguinte)"; `hojeEmBrasilia(agora)`; `mesDe(data)`) e `tests/unit/agenda-formatar.test.ts` (virada de dia em UTC×Brasília, meia-noite, fim de ano)
- [X] T007 [P] Criar `src/lib/agenda/validacao.ts` (`validarEvento(campos)` → erros por campo em pt-BR: título só de espaços, até 80, data válida, `hora_fim ≠ hora_inicio`, dia inteiro sem horas, local ≤ 120, link `https`, descrição ≤ 2000, repetição com data final entre a primeira data e um ano, ≤ 60 ocorrências) e `tests/unit/agenda-validacao.test.ts` (espelha as regras do banco; usa `limites.ts`)
- [X] T008 [P] Criar `src/lib/agenda/ics.ts` (`montarIcs(ocorrencia)`: `VCALENDAR`/`VEVENT`, `VTIMEZONE` fixo −03:00, `UID` estável `<ocorrencia>@imbutanta`, `DTSTAMP`, `DTSTART;TZID=America/Sao_Paulo`, dia inteiro com `VALUE=DATE`, fim no dia seguinte quando `hora_fim < hora_inicio`, `STATUS:CANCELLED` se cancelada, escape de `, ; \ ` e quebras, dobra de linha em 75 bytes, sem `METHOD` nem feed) e `tests/unit/agenda-ics.test.ts`
- [X] T009 [P] Criar `src/lib/agenda/grade.ts` (`montarGrade(mes, ocorrencias, hoje)` → 6 semanas com `dia`, `foraDoMes`, `ocorrencias`, `maisN`; `moverFoco(celula, tecla)` para setas, `Home`, `End`, `PageUp`, `PageDown` com limites do mês) e `tests/unit/agenda-grade.test.ts` (meses de 28 a 31 dias, domingo como primeiro dia, "+N", foco nas bordas)
- [X] T010 [P] Criar `src/lib/agenda/filtros.ts` (`lerParametros({mes, filtro, dias, anteriores})` com valor inválido caindo no padrão; `aplicarFiltro`; `janelaDaLista`) e `src/lib/agenda/visao.ts` (`lerVisao`/`gravarVisao` em `localStorage` com `try/catch`, chave `agenda:visao`) e `tests/unit/agenda-filtros.test.ts`
- [X] T011 [P] Criar `src/lib/agenda/erros.ts` (código do banco → mensagem em pt-BR: `sem_permissao`, `nao_encontrado`, `conflito_versao`, `dados_invalidos`, `limite_ocorrencias`, `evento_cancelado`, `reacoes_desligadas`, `presenca_nao_pedida`, `ocorrencia_passada`) e `tests/unit/agenda-erros.test.ts` (todo código tem mensagem; nenhuma mostra texto técnico)

---

## Fase 2: Fundação (banco, navegação e área no mapa) — bloqueia todas as histórias

**Atenção**: sem esta fase nenhuma tela funciona. Teste de banco **antes** da regra, visto vermelho.

- [X] T012 [P] Escrever `supabase/tests/168_agenda_acesso.test.sql` (regras **A1 A2 A3 A5**, com controle positivo: visitante e pendente 0 linhas em `eventos`, `ocorrencias_evento`, `agenda_leitura`; membro vê evento comum de ministério em que não participa; "só liderança" some para membro e participante e aparece para líder de qualquer ministério e administrador; `has_table_privilege` nega escrita direta nas 4 tabelas) — vermelho
- [X] T013 Criar `supabase/migrations/20261214120001_agenda_avisos_tipos.sql` (`alter type categoria_aviso add value 'agenda'`; `alter type tipo_aviso add value` para `evento_novo`, `evento_alterado`, `evento_cancelado`, `lembrete_evento_vespera`; comentário: o valor novo só pode ser usado em migração posterior)
- [X] T014 [P] Escrever `supabase/tests/169_agenda_escrita_escopo.test.sql` (**A6 A7 A8 A9**: líder A cria, edita, cancela e exclui só de A; recusa para B e "Igreja toda" com `sem_permissao`; administrador gerencia tudo; membro e participante recusados com erro igual ao de evento inexistente; líder que sai da liderança ou ministério desativado deixa de gerenciar) — vermelho
- [X] T015 Criar `supabase/migrations/20261214120002_agenda_tabelas.sql` conforme [data-model.md](data-model.md): tipos `tipo_evento`, `repeticao_evento`, `emoji_reacao`, `resposta_presenca`; tabelas `eventos`, `ocorrencias_evento`, `reacoes_evento`, `presencas_evento` com `check`s (título 1–80, local ≤ 120, link `^https://`, descrição ≤ 2000, `hora_fim <> hora_inicio`, dia inteiro sem horas, repetição coerente com `repete_ate`), índices, `avisos.evento_id` com cascata e o `check num_nonnulls` recriado, RLS ligada e `revoke all` de `anon`/`authenticated` em tudo
- [X] T016 Criar `supabase/migrations/20261214120003_agenda_acesso.sql` conforme [contracts/banco-rpc.md](contracts/banco-rpc.md) §1 e §2: `pode_ver_evento`, `pode_gerir_evento`, políticas `eventos_ler` e `ocorrencias_ler`, `grant select` por coluna (sem `criado_por`), visão `agenda_leitura` (`security_invoker`, sem nomes), `reacoes_da_ocorrencia` e `presencas_da_ocorrencia` (nomes de presença só se `pode_gerir_evento`; vazio se a pessoa não vê o evento)
- [X] T017 [P] Escrever `supabase/tests/170_agenda_repeticao.test.sql` (`datas_da_serie`: semanal, quinzenal, mensal com dia 31, bissexto; `criar_evento` cria todas as ocorrências na mesma transação; 61ª ocorrência e data final além de um ano falham; "Todas" em `editar_evento` mantém o `id` das ocorrências passadas e suas reações e presenças — **A13**; "esta" marca `excecao` e não mexe nas outras; exceção não é sobrescrita por "Todas"; encurtar a data final apaga só as futuras além dela) — vermelho
- [X] T018 [P] Escrever `supabase/tests/171_agenda_edicao_versao.test.sql` (**A17**: versão antiga em `editar_evento` e `cancelar_ocorrencias` → `conflito_versao` sem gravar; cancelar e desfazer; cancelar "todas" só de hoje em diante; excluir remove ocorrências; `editado_em` só em edição de conteúdo) — vermelho
- [X] T019 [P] Escrever `tests/integration/agenda-concorrencia.test.ts` (duas edições com a mesma versão → uma passa, a outra recebe `conflito_versao`; sessões reais) e `tests/integration/agenda-repeticao-espelho.test.ts` (chama `datas_da_serie` e compara com `repeticao.ts` em 20 casos, incluindo dia 29 a 31 e bissexto)
- [X] T020 Criar `supabase/migrations/20261214120004_agenda_escrita.sql` conforme [contracts/banco-rpc.md](contracts/banco-rpc.md) §3: `datas_da_serie`, `criar_evento`, `editar_evento` (`esta`/`todas`, estender/encurtar a data final), `cancelar_ocorrencias` (cancela e desfaz), `excluir_evento`; todas começam por sessão → carregar → `pode_gerir_evento` (senão `sem_permissao`; administrador recebe `nao_encontrado` se não existe) → `for update`; `p_avisar` aceito e ainda sem efeito (a T062 liga); `revoke`/`grant`
- [X] T021 Rodar `npx supabase db reset && npm run test:db` até 168, 169, 170 e 171 ficarem **verdes**, e `npm run test:integracao -- agenda`; executar as sabotagens **S1 e S2** (estragar a regra, ver o teste vermelho, desfazer) e registrar o resultado em [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md) §4
- [X] T022 Acrescentar a `supabase/seed.sql` eventos fictícios relativos a `current_date` (culto semanal da "Igreja toda", reunião de um ministério de teste, evento "só liderança", evento cancelado, evento com presença pedida) sem nomes reais
- [X] T023 [P] Criar `src/lib/agenda/consultas.ts` (servidor): `listarJanela`, `listarMes`, `proximosEventos`, `buscarOcorrencia(id)` (nulo = `notFound()`, igual para proibido e inexistente), `totaisDeReacoes`, `totaisDePresenca`, `listarGerenciaveis({busca, ministerio})` usando a visão e as funções; ministérios do filtro "Meus ministérios" pela consulta de participações que já existe
- [X] T024 Atualizar `src/lib/navegacao/definicao.ts`: `AreaId` `igreja` no lugar de `informativos`; destino `{id:"igreja", rotulo:"Igreja", href:"/agenda"}` na 3ª posição; `ABAS.igreja` (Agenda, Informativos); `AcaoDaArea.abas?` e `ACOES_DA_AREA.igreja` ("Novo evento", "Gerenciar agenda" na aba Agenda; "Novo informativo" e "Gerenciar" na de Informativos); `ROTAS` das 5 rotas novas e `area: "igreja"` nas rotas `/informativos…`; ajustar `AbasDeSecao.tsx` para filtrar a ação por aba; ver `src/lib/navegacao/rotas.ts` e quem usa `AreaId`
- [X] T025 Atualizar `src/lib/auth/permissoes.ts` (`/agenda/gerenciar` em `ADMINISTRADOR_OU_LIDER`; `/agenda` e filhas, conta aprovada) e `src/lib/navegacao/forma-esqueleto.ts` (`/agenda/[id]` leitura; `/agenda/gerenciar` tabela; `novo` e `[eventoId]` formulário), com os testes `tests/unit/navegacao-rotas*.test.ts`, `forma-esqueleto*.test.ts` e `permissoes*.test.ts` atualizados e verdes
- [X] T026 Atualizar os testes que citam o destino "Informativos" na barra ou o `AreaId` antigo (procurar com `grep -rn "Informativos" tests/ src/` e `"informativos"` em `tests/unit/navegacao*`), trocando só o que depende do rótulo do destino; endereços `/informativos…` **não mudam**; `npm test` e os e2e de navegação (`centrais`, `inicio-painel`, `informativos-*`) verdes
- [X] T027 [P] Registrar a área `agenda` em `.github/mapa-de-areas.json` (`codigo`: `src/lib/agenda/`, `src/app/(app)/agenda/`, `src/components/` da agenda e `supabase/tests/168…176`; `e2e`: `tests/e2e/agenda-*`) e rodar `node scripts/ci/verificar-mapa.mjs`
- [X] T028 [P] Criar `tests/e2e/apoio/agenda.ts` (cria evento por RPC como administrador ou líder com cliente de serviço; limpa no fim; contas fictícias do seed) para os e2e das histórias

**Ponto de verificação**: banco e navegação prontos; `npm test`, `npm run test:db`, `typecheck` e `lint` verdes.

---

## Fase 3: História 1 — Encontrar a agenda e ver os próximos eventos em lista (P1) 🎯 MVP

**Meta**: abrir "Igreja → Agenda", ver a lista por dia e o cartão no início.

**Teste independente**: com eventos do seed, entrar como membro no celular, abrir pelo cartão do início e pelo destino "Igreja".

- [X] T029 [P] [US1] Escrever `tests/e2e/agenda-lista.spec.ts` (celular 360 px: 5 destinos; "Igreja" abre Agenda; abas Agenda e Informativos; `/informativos` intacto; lista com "Hoje"/"Amanhã", horário, título, tipo, local, ministério; "Cancelado" em texto; "Carregar mais"; "Anteriores"; vazio com e sem "Novo evento"; 3 toques do início ao evento) — vermelho
- [X] T030 [P] [US1] Criar `src/components/CartaoEvento.tsx` (cartão-link: horário, título, tipo com símbolo e texto, local, ministério ou "Igreja toda", marca "Cancelado"; área de toque ≥ 44 px) e `src/components/ListaDaAgenda.tsx` (grupos por dia com `rotuloDoDia`, "Carregar mais" e "Anteriores" como links com `scroll={false}`)
- [X] T031 [P] [US1] Criar `src/components/FiltroDaAgenda.tsx` ("Todos", "Meus ministérios", "Igreja toda" e um ministério; no celular em `FolhaDeAcoes`/seletor padrão do app, sem rolagem lateral)
- [X] T032 [US1] Criar `src/app/(app)/agenda/page.tsx` (servidor; `searchParams` como Promise; lê `mes`, `filtro`, `dias`, `anteriores` com `filtros.ts`; 2 consultas; estado vazio explicativo e "Novo evento" só para quem gerencia; título para leitor de tela) e `src/components/AlternadorDeVisao.tsx` (controle "Lista | Mês"; sem `matchMedia`: CSS decide o padrão, `localStorage` lembra a escolha)
- [X] T033 [P] [US1] Criar `src/components/CartaoProximosEventos.tsx` e incluí-lo em `src/app/(app)/inicio/page.tsx` (até 3 eventos dos próximos 14 dias; link "Ver agenda"; vazio: "Nenhum evento nos próximos 14 dias"); e2e em `tests/e2e/agenda-inicio.spec.ts`
- [X] T034 [US1] Fazer `tests/e2e/agenda-lista.spec.ts` e `agenda-inicio.spec.ts` ficarem verdes; conferir esqueleto (023) ao abrir `/agenda` com rede lenta e ausência de rolagem lateral em 360 px

**Ponto de verificação**: a lista funciona sozinha (MVP de leitura).

---

## Fase 4: História 2 — Calendário do mês (P1)

**Meta**: grade do mês com marcas, filtros, teclado e dia aberto no celular.

**Teste independente**: abrir no computador (Mês) e no celular (Lista → Mês), navegar entre meses, filtrar, abrir um dia.

- [X] T035 [P] [US2] Escrever `tests/e2e/agenda-mes.spec.ts` (celular: alternar e lembrar a escolha, marcas com símbolo e número, tocar no dia abre a lista abaixo, sem rolagem lateral; "Hoje", mês anterior e próximo mantêm o filtro) e `tests/e2e/agenda-mes.computador.spec.ts` (abre em Mês; títulos e "+N"; setas, `Home`/`End`, `PageUp`/`PageDown`, Enter; foco visível; axe) — vermelho
- [X] T036 [P] [US2] Criar `src/components/GradeDoMes.tsx` (cliente; `role="grid"`, `gridcell`, uma célula na ordem de tabulação, `moverFoco` de `grade.ts`; marca com símbolo + número; ≥ 1024 px mostra até 3 títulos e "+N"; celular mostra só a marca; cancelado em texto; `prefers-reduced-motion`)
- [X] T037 [US2] Ligar a grade em `src/app/(app)/agenda/page.tsx` e `AlternadorDeVisao.tsx` (navegação "Hoje", mês anterior e próximo por `?mes=`; no celular o dia tocado abre a lista dele logo abaixo, estado só do cliente; filtro vale para lista e mês)
- [X] T038 [US2] Fazer `agenda-mes*.spec.ts` ficarem verdes e conferir 360, 1280 e 1920 px

---

## Fase 5: História 3 — Detalhe do evento e calendário pessoal (P1)

**Meta**: abrir o evento, ver tudo, baixar `.ics`.

**Teste independente**: abrir evento com link na descrição, baixar o arquivo e importar.

- [X] T039 [P] [US3] Escrever `tests/integration/agenda-acesso-api.test.ts` (**A4**: evento proibido e inexistente devolvem a mesma resposta pela visão e pelas funções; visitante e pendente nada; `.ics` 404 igual nos dois casos) e `tests/e2e/agenda-detalhe.spec.ts` (campos, "editado em", link `https` clicável, `<script>` como texto, regra "Repete toda semana", ocorrência aberta, `.ics` baixado com data de Brasília, endereço direto proibido = página "não encontrado" igual à de inexistente) — vermelho
- [X] T040 [P] [US3] Criar `src/components/DetalheDoEvento.tsx` (título, tipo, data e horário, local, ministério, descrição por `dividirDescricao`, "editado em", regra e ocorrência; **sem** `dangerouslySetInnerHTML`; links com `rel="noopener noreferrer nofollow"`; reutilizável na prévia)
- [X] T041 [US3] Criar `src/app/(app)/agenda/[ocorrenciaId]/page.tsx` (`params` Promise; `buscarOcorrencia` nulo → `notFound()`; `LeituraComLateral`; botão "Adicionar ao meu calendário") e `src/app/(app)/agenda/[ocorrenciaId]/evento.ics/route.ts` (lê pela visão com a sessão da pessoa; 404 igual; cabeçalhos de `contracts/banco-rpc.md` §6)
- [X] T042 [US3] Fazer `agenda-acesso-api` e `agenda-detalhe` ficarem verdes

---

## Fase 6: História 4 — Cadastrar e gerenciar eventos (P1)

**Meta**: criar, editar, cancelar e excluir, com prévia, conferência e aviso de edição simultânea; tela "Gerenciar".

**Teste independente**: como líder, criar evento do ministério; tentar "Igreja toda"; editar, cancelar, excluir; como administrador, repetir.

- [X] T043 [P] [US4] Escrever `tests/e2e/agenda-gerenciar.spec.ts` (celular: líder cria; seletor só mostra os ministérios que lidera; erros por campo sem perder o texto; prévia; editar mostra "editado em"; cancelar mantém visível como "Cancelado"; excluir pede confirmação; edição simultânea mostra aviso e mantém o texto; busca e filtro em "Gerenciar"; aviso sobre dados de terceiros e de crianças) e `tests/e2e/agenda-gerenciar.computador.spec.ts` (tabela, axe, teclado) — vermelho
- [X] T044 [P] [US4] Criar `src/components/FormularioEvento.tsx` (campos do spec; contadores; aviso fixo sobre dados de terceiros e crianças; "Avisar a igreja" desmarcado; `Campo` e `AcoesDoFormulario`; botão na `BarraDeAcao`; `BotaoEnviar`; texto "Salvando..."), `src/components/PreviaEvento.tsx` (usa `DetalheDoEvento` com os valores digitados) e `src/components/AcoesDoEvento.tsx` (Editar, Cancelar, Excluir com confirmação, só a quem gerencia)
- [X] T045 [US4] Criar `src/app/(app)/agenda/acoes.ts` (Server Actions `criarEvento`, `editarEvento`, `cancelarOcorrencias`, `excluirEvento`: validam com `validacao.ts`, chamam as funções, traduzem o erro com `erros.ts`, devolvem estado que **mantém o formulário**; `conflito_versao` devolve a versão atual e oferece "Ver a versão atual" e "Salvar mesmo assim") e as páginas `src/app/(app)/agenda/gerenciar/{page.tsx,novo/page.tsx,[eventoId]/page.tsx}` (lista com busca por título e filtro por ministério e "Mostrar mais" no padrão da 022; `notFound()` a quem não gerencia)
- [X] T046 [US4] Fazer `agenda-gerenciar*.spec.ts`, `tests/integration/agenda-concorrencia.test.ts` e `npm run test:db` ficarem verdes

---

## Fase 7: História 5 — Eventos que se repetem (P2)

**Meta**: repetição na criação e escopo "Só esta ocorrência"/"Todas" ao editar e cancelar.

**Teste independente**: criar evento semanal por 6 semanas, cancelar uma, mudar o horário de todas, conferir reações de uma passada.

- [X] T047 [P] [US5] Escrever `tests/e2e/agenda-repeticao.spec.ts` (celular: escolher "Toda semana" com data final obrigatória; contador "Serão criadas N ocorrências (máximo 60)"; data final além de um ano e total acima do limite com mensagem; pergunta de escopo ao editar e ao cancelar; "Só esta" não mexe nos outros dias; "Todas" mantém reação e presença da passada; mensal no dia 31 avisa o último dia do mês; encurtar a data final diz quantas reações saem) — vermelho
- [X] T048 [P] [US5] Criar `src/components/CampoRepeticao.tsx` (opções "Não repete", "Toda semana", "A cada 2 semanas", "Todo mês no mesmo dia"; data final obrigatória e limitada; contador pela `repeticao.ts`; aviso do último dia do mês) e `src/components/PerguntaEscopo.tsx` (diálogo "Só esta ocorrência" / "Todas")
- [X] T049 [US5] Ligar `CampoRepeticao` e `PerguntaEscopo` em `FormularioEvento.tsx`, `AcoesDoEvento.tsx` e `acoes.ts` (escopo e `p_ocorrencia` para o banco; em "Todas" frequência e dia aparecem só leitura com a explicação); fazer `agenda-repeticao.spec.ts` e o pgTAP 170 verdes; sabotagem **S5** (recriar ocorrências em "Todas") vista vermelha e registrada na matriz §4

---

## Fase 8: História 6 — Reagir a um evento (P2)

**Meta**: uma reação por pessoa e ocorrência, com totais e nomes.

**Teste independente**: reagir, trocar, retirar, falha simulada; conferir totais e nomes com outras contas.

- [X] T050 [P] [US6] Escrever `supabase/tests/172_agenda_reacoes.test.sql` (**A10**: exige ver, reações ligadas e não cancelado; uma por pessoa; trocar e retirar; membro lê totais e nomes; nenhuma leitura direta de `reacoes_evento` por `authenticated`; **A5** para esta tabela) — vermelho; e `tests/integration/agenda-reacao-concorrencia.test.ts` (dois toques simultâneos → uma linha)
- [X] T051 Criar `supabase/migrations/20261214120005_agenda_reacoes_presenca.sql` conforme [contracts/banco-rpc.md](contracts/banco-rpc.md) §4: `reagir` e `confirmar_presenca` (esta é testada na História 7); `grant`/`revoke`
- [X] T052 [P] [US6] Escrever `tests/e2e/agenda-reacoes.spec.ts` (celular: 5 reações com emoji e nome em texto, `aria-pressed`, "enviando" naquele botão e depois o total, falha → estado anterior e "Tentar de novo", tocar de novo retira, tocar em outra troca, "Quem reagiu" mostra nomes, reações desligadas somem a linha, evento cancelado bloqueia, nenhum campo de comentário) — vermelho
- [X] T053 [P] [US6] Criar `src/components/BarraDeReacoes.tsx` (cliente com `BotaoDeAcao`/`useTransition`; **não** mostra o resultado final antes de gravar; emoji isolado aqui com `aria-label` e nome visível) e `src/components/QuemReagiu.tsx` (lista de nomes por reação); uma linha de texto diz para que serve a reação e que todos veem quem reagiu (princípio V)
- [X] T054 [US6] Acrescentar a `src/app/(app)/agenda/acoes.ts` a ação `reagir` (chama `reagir`, devolve totais) e ligar a barra em `DetalheDoEvento` (oculta se `permite_reacoes` falso); fazer pgTAP 172, integração e `agenda-reacoes.spec.ts` verdes; sabotagens **S3** e **S7** vistas vermelhas e registradas

---

## Fase 9: História 7 — Confirmar presença (P2)

**Meta**: "Vou"/"Não vou" nos eventos que pedirem; totais para todos, nomes só para a gestão.

**Teste independente**: responder com duas contas, trocar, conferir o que cada papel vê.

- [X] T055 [P] [US7] Escrever `supabase/tests/173_agenda_presenca.test.sql` (**A11 A12**: só com presença pedida, não cancelado e `data ≥ hoje`; retirar sempre; totais para todos; nomes só para `pode_gerir_evento`; líder B só totais; presença por ocorrência) — vermelho
- [X] T056 [P] [US7] Escrever `tests/e2e/agenda-presenca.spec.ts` (celular: "Vou"/"Não vou" só quando pedido; trocar e retirar; "enviando" e falha com "Tentar de novo"; membro vê totais sem nomes; líder do ministério vê nomes; ocorrência passada não aceita resposta nova) — vermelho
- [X] T057 [P] [US7] Criar `src/components/PresencaDoEvento.tsx` (mesmo padrão da barra de reações; lista "Quem respondeu" só se a função devolver nomes; texto diz que a resposta ajuda a organizar o evento e que só quem gerencia vê os nomes)
- [X] T058 [US7] Acrescentar a ação `confirmarPresenca` em `acoes.ts` e ligar o bloco em `DetalheDoEvento` (oculto se `pede_presenca` falso); pgTAP 173 e `agenda-presenca.spec.ts` verdes; sabotagem **S4** vista vermelha e registrada

---

## Fase 10: História 8 — Avisos e lembretes (P3)

**Meta**: "Avisar a igreja", categoria "Agenda" nas preferências e lembrete na véspera.

**Teste independente**: salvar com e sem "Avisar a igreja"; ajustar a categoria; gerar o lembrete com data fixa.

- [X] T059 [P] [US8] Escrever `supabase/tests/174_agenda_avisos.test.sql` (**A14**: sem `p_avisar` nada; com `p_avisar` só quem pode ver, "só liderança" só administradores e líderes, nunca quem agiu; alterar só o título não avisa, mudar data, horário ou local avisa uma vez por versão; cancelar avisa; excluir remove os avisos; padrão da categoria: app ligado, aparelho desligado) — vermelho
- [X] T060 [P] [US8] Escrever `supabase/tests/175_agenda_lembretes.test.sql` (**A18**: `gerar_lembretes_agenda` com datas fixas: só "Vou" para amanhã, só 8h–9h59, uma vez, não cancelado, respeita "No app" desligado, não cria para quem deixou de poder ver) — vermelho
- [X] T061 [P] [US8] Atualizar `src/lib/avisos/tipos.ts` (categoria `agenda`, 4 tipos, `CATEGORIA_DO_TIPO`, `PEDE_ACAO`, `NOME_DA_CATEGORIA` "Agenda", `FRASE_DA_CATEGORIA`, `PADRAO_DE_PREFERENCIA` app `true` e aparelho `false`), `mensagem.ts` (frases de [contracts/rotas-e-telas.md](contracts/rotas-e-telas.md) §5) e `texto-aparelho.ts` (genérico), com os testes de varredura e `tests/integration/avisos-padroes.test.ts` verdes
- [X] T062 Criar `supabase/migrations/20261214120006_agenda_avisos.sql` (`categoria_do_tipo` e `preferencia_efetiva` redefinidas copiando a versão vigente; `avisar_evento` interna; `criar_evento`, `editar_evento` e `cancelar_ocorrencias` redefinidas para chamar `avisar_evento` quando `p_avisar` e, na edição, só se mudou data, horário ou local; `gerar_lembretes_agenda`; `cron.schedule('gerar-lembretes-agenda', '*/30 * * * *', …)`); pgTAP 174 e 175 verdes; sabotagem **S6** vista vermelha e registrada
- [X] T063 [P] [US8] Mostrar "Agenda" em `src/app/(app)/conta/avisos` (preferências) sem mudar a tela além da lista de categorias; escrever `tests/e2e/agenda-avisos.spec.ts` (salvar sem e com "Avisar a igreja"; sino de quem pode ver e não de quem salvou; preferências mostram "Agenda" com "No app" ligado e "No aparelho" desligado)

---

## Fase 11: História 9 — Privacidade (P2)

**Meta**: reações e presenças no registro, em "Meus dados", na cópia e na página de privacidade.

**Teste independente**: reagir e confirmar, abrir "Meus dados", baixar a cópia, excluir evento e conta.

- [X] T064 [P] [US9] Escrever `supabase/tests/176_agenda_privacidade_cascata.test.sql` (**A15 A16**: excluir evento apaga ocorrências, reações, presenças e avisos; excluir conta apaga as reações e presenças dela e mantém o evento com `criado_por` nulo; `meus_dados()` traz só as da própria pessoa com título e data) — vermelho
- [X] T065 [P] [US9] Classificar em `src/lib/meus-dados/registro.ts` (`reacoes_evento` e `presencas_evento` com `secao: "agenda"`; `eventos.criado_por` como autoria de gestão; `ocorrencias_evento` e `eventos` como conteúdo; `avisos.evento_id` técnica) e rodar `tests/integration/registro-dados-pessoais.test.ts` (deve ficar vermelho antes e verde depois da T069)
- [X] T066 [P] [US9] Atualizar `src/lib/meus-dados/tipos.ts` (`IdSecao` com `"agenda"`), `secoes.ts` (título "Agenda", frase de finalidade) e `documento.ts` (linhas "Reação: Amei — Culto de domingo, 20/12/2026"; presença idem; cópia de leitura e estruturada) com seus testes unitários
- [X] T067 [US9] Criar `supabase/migrations/20261214120007_agenda_meus_dados.sql` copiando a versão **mais recente** de `meus_dados()` e acrescentando a seção `agenda` (só da própria pessoa; título e data do evento)
- [X] T068 [P] [US9] Atualizar a página de privacidade em `src/app/(legal)/privacidade/` (agenda, reações, confirmações de presença, finalidade, quem vê: totais a todos, nomes de presença só a quem gerencia; saem com o evento e a conta) e `tests/e2e/agenda-privacidade.spec.ts` (reagir, confirmar, "Meus dados", cópia baixada, trocar, excluir, página cita a agenda)
- [X] T069 [US9] Fazer pgTAP 176, `registro-dados-pessoais`, os testes de documento e `agenda-privacidade.spec.ts` verdes

---

## Fase 12: Acabamento e transversais

- [X] T070 [P] Escrever `tests/e2e/agenda-acessibilidade.spec.ts` e `agenda-acessibilidade.computador.spec.ts` (axe em lista, mês, detalhe, formulário e gerenciar; só teclado; "reduzir movimento"; zoom 200%; nome acessível de cada reação) e `tests/unit/agenda-tokens.test.ts` se algum teste de contraste ou "sem cores antigas" precisar cobrir os arquivos novos
- [X] T071 [P] Escrever `docs/decisions/0033-agenda-da-igreja.md` (contexto, decisões D1–D15, exceção do emoji, consequências) e atualizar `docs/estrutura.md` (linha da área na seção 2, tarefa "Agenda" na seção 3, ordem dos arquivos) e `docs/navegacao-e-padroes.md` (destino Igreja, abas, ação por aba, checklist)
- [X] T072 [P] Atualizar `README.md`/`CONTRIBUTING.md` apenas se citarem o destino "Informativos" ou o número de destinos
- [ ] T073 Medir desempenho (`scripts/auditoria/`): `/agenda` com 2 consultas, cartão do início com 1, abertura de `/inicio` dentro de +5%; registrar em `specs/024-agenda-da-igreja/relatorio-final.md`
- [ ] T074 Rodar toda a verificação: `npm run lint`, `npm run typecheck`, `npm test`, `npx supabase db reset && npm run test:db`, `npm run test:integracao`, `npm run test:e2e` (suíte completa: o PR mexe em navegação global), `node scripts/ci/verificar-mapa.mjs`, e conferir as telas em 360 px e 1280 px (e 1920 px no mês)
- [ ] T075 Executar o [quickstart.md](quickstart.md) inteiro (12 cenários) e registrar o resultado, as sabotagens S1–S7 e as lacunas em `specs/024-agenda-da-igreja/relatorio-final.md`

---

## Dependências e ordem

- **Fase 1** (módulos puros) → sem dependência; todas `[P]`.
- **Fase 2** (banco e navegação) → depende da Fase 1 só para `consultas.ts`; **bloqueia** as histórias. Ordem interna: T012 → T013 → T014 → T015 → T016 → T017/T018/T019 → T020 → T021; T024 → T025 → T026.
- **US1, US2, US3, US4** podem seguir em paralelo depois da Fase 2 (US2 e US3 usam a página de US1 só para ligar a grade e o link do cartão); **MVP = Fase 1 + 2 + US1 + US3 + US4** (ver, abrir e cadastrar).
- **US5** depende de US4. **US6 e US7** dependem de US3 (a página de detalhe) e da migração `…0005`. **US8** depende de US4, US6 e US7 (reescreve as funções de escrita e usa a presença). **US9** depende de US6 e US7.
- **Fase 12** depende de tudo.

## Execução em paralelo (exemplos)

- Fase 1: T002 a T011 juntas (arquivos diferentes).
- Fase 2: T012, T014, T017, T018, T019 (testes) juntas; T023, T027, T028 juntas depois da T020.
- US1: T029, T030, T031, T033 juntas.
- US6 e US7: T050, T052, T053 com T055, T056, T057 (arquivos diferentes), em sequência apenas nas ações de `acoes.ts`.

## Estratégia de implementação

1. Fases 1 e 2 (a base testada) e um commit por bloco coerente.
2. **MVP**: US1 + US3 + US4 (a igreja já vê, abre e cadastra eventos).
3. US2 (mês), US5 (repetição), US6/US7 (reação e presença), US8 (avisos), US9 (privacidade), nessa ordem, cada uma com seus testes verdes antes da próxima.
4. Acabamento (Fase 12) e PR único com o quickstart executado.

## Phase 13: Convergence

- [ ] T076 Medir `/inicio` (+5%) e as consultas de `/agenda` com `scripts/auditoria/medir-resposta.ts` e registrar em `relatorio-final.md` per plan: desempenho (missing)
- [ ] T077 Reduzir `/agenda` de 4 para 2 consultas por carga (buscar só a janela da visão aberta ou unificar `ministerios` e `meus`) per plan: desempenho (partial)
- [ ] T078 Conferir visualmente zoom 200% e o mês em 1920 px e registrar em `relatorio-final.md` per US2/AC (partial)
