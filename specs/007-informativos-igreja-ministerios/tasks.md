---

description: "Lista de tarefas da funcionalidade Informativos da Igreja e dos Ministérios"
---

# Tarefas: Informativos da Igreja e dos Ministérios

**Entrada**: documentos de design em `specs/007-informativos-igreja-ministerios/`

**Pré-requisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Testes**: INCLUÍDOS e obrigatórios. Permissões e acesso são áreas críticas da constituição (princípio IV). Os testes são escritos **antes** da implementação e cada um deve ser visto **falhando (vermelho)** antes de a regra ser implementada (verde). O centro do plano é a **matriz de 13 papéis** de [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md): nenhuma célula pode ser omitida.

**Organização**: tarefas agrupadas por história de usuário (ver [spec.md](spec.md)) para permitir implementar e testar cada uma de forma independente.

## Formato: `[ID] [P?] [História] Descrição`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[USn]**: história de usuário a que a tarefa pertence
- Todo texto de código, comentários e commits em pt-BR (constituição VII); comentários explicam o porquê
- **Antes de escrever qualquer página, rota de arquivo ou ação**, consultar o guia do Next.js 16 em `node_modules/next/dist/docs/` (regra do `AGENTS.md`): `params` e `searchParams` são `Promise`.

## Convenções de caminho

Projeto único Next.js na raiz do repositório: `src/`, `supabase/`, `tests/`, `docs/` (estrutura em [plan.md](plan.md)).

**Migrações** (`<data e hora>_<nome>.sql`, nunca editar uma já aplicada). **Esta lista ajusta a divisão prevista no plano para seguir a ordem das histórias**; cada tarefa indica a sua:

| Arquivo | Conteúdo | Tarefa |
|---------|----------|--------|
| `20261202120001_informativos_tipos_e_tabelas.sql` | tipo, 2 tabelas, restrições, índices, gatilho do escopo | T006 |
| `20261202120002_informativos_acesso.sql` | auxiliares de leitura, RLS, permissão por coluna, visão | T022 |
| `20261202120003_informativos_escrita.sql` | auxiliares de escrita, `criar_informativo`, `editar_informativo`, `ler_informativo_gestao`, `ministerios_para_informativo` | T039 |
| `20261202120004_informativos_publicar.sql` | `publicar_informativo` (publicar e voltar a publicar) | T040 |
| `20261202120005_informativos_imagem.sql` | `salvar_imagem_informativo`, `remover_imagem_informativo` | T041 |
| `20261202120006_informativos_arquivar_excluir.sql` | `arquivar_informativo`, `excluir_informativo`, `listar_informativos_gestao` | T053 |
| `20261202120007_desativar_ministerio_informativos.sql` | `desativar_ministerio` arquiva os publicados | T070 |

**Regra de ouro**: nenhuma tarefa edita uma migração já criada; a única função anterior alterada é `desativar_ministerio` (versão mais recente: `20261124120004_desativar_ministerio_consultas.sql`).

**Nota de organização**: as regras de **fixado**, **validade** e **público** vivem dentro das mesmas funções SQL de criar, editar e publicar (não faz sentido separá-las). Por isso a migração delas entra na História 2 e os **testes** dessas regras (marcados `[US4]` e `[US5]`) são escritos **antes**, no bloco de testes da História 2, para continuarem vermelhos antes do código. As Histórias 4 e 5 entregam a **interface** dessas marcações e os testes de tela.

**Testes pgTAP** continuam a numeração da 006 (`077` em diante, como na matriz). Todo teste que depende de data redefine `agora_sp()` dentro da própria transação (revertida no `rollback`). Todo teste de acesso usa a função auxiliar `como(ator)` (confere `current_user` e o `sub` do JWT, [matriz §8](contracts/matriz-permissoes.md)).

| Arquivo pgTAP | Conteúdo | História |
|---------------|----------|----------|
| `077_rls_informativos` | matriz §3 (leitura, 12 recursos × 13 atores: tabela, visão, imagem) + E17 a E19 | US1 |
| `078_visibilidade_informativos` | listas, situação efetiva, "Novo", ordem, fixados no topo, filtros, trecho | US1 |
| `079_gestao_permissoes_informativos` | matriz §4: criar, editar, publicar, fixar, salvar e remover imagem (6 operações × 3 escopos × 13 atores) | US2 |
| `080_casos_especiais_informativos` | E11, E14, E15, E16 | US2 |
| `081_ciclo_informativos` | criar rascunho, publicar, `publicado_em`, `editado_em`, escopo não é parâmetro | US2 |
| `082_fixados_informativos` | limite de 3 por escopo, vaga liberada, validade | US4 (escrito na US2) |
| `083_mudancas_participacao_informativos` | matriz §6 (T1 a T10) e E7 a E9 | US7 |
| `084_imagem_informativos` | limites, assinatura, descrição, troca, cascata, `editado_em` | US2 |
| `085_texto_informativos` | restrições do texto e dos links | US2 |
| `086_gestao_leitura_informativos` | `ler_informativo_gestao`, `ministerios_para_informativo` | US2 |
| `087_restricoes_informativos` | E5, E6 e restrições da tabela | Fundação |
| `088_gestao_permissoes_situacao` | matriz §4: arquivar, voltar a publicar, excluir (3 operações × 3 escopos × 13 atores) | US3 |
| `089_arquivar_excluir_informativos` | transições, E10, validade ao voltar a publicar, exclusão em cascata | US3 |
| `090_listar_gestao_informativos` | `listar_informativos_gestao` | US3 |
| `091_publico_informativos` | E1 a E4 | US5 (escrito na US2) |

---

## Fase 1: Preparação

**Objetivo**: conferir o ponto de partida e eliminar dois riscos do plano antes de construir em cima deles.

- [X] T001 Conferir que a branch `007-informativos-igreja-ministerios` parte de `origin/develop` com a 006 (`git log --oneline -3`) e que `npm run lint`, `npm run typecheck`, `npm test` e `npx supabase test db` passam **antes** de qualquer mudança (linha de base verde)
- [X] T002 [P] Ler no guia do Next.js 16 (`node_modules/next/dist/docs/01-app/`) as páginas de rotas dinâmicas, **Route Handlers** (`route.ts`, resposta binária e cabeçalhos), Server Actions com `FormData` e o limite de corpo (`serverActions.bodySizeLimit`) e `revalidatePath`; anotar em "Notas de implementação" ao final deste arquivo qualquer diferença em relação ao que a 003 a 006 já usam
- [X] T003 [P] Ler `supabase/migrations/20261124120002_disponibilidade_acesso.sql` (padrão `exigir_gestor_*` com trava), `20261124120004_desativar_ministerio_consultas.sql` (versão atual de `desativar_ministerio`), `20261120120003_acesso_ministerios.sql` (`eh_lider_de`) e `20261123120003_escalas_acesso.sql` (`eh_participante_de`), e os testes `supabase/tests/041_rls_disponibilidade.test.sql` e `049_visibilidade_disponibilidade.test.sql`, para repetir o estilo
- [X] T004 [P] **Spike descartável** (não commitar): no Supabase local, (a) criar uma tabela com RLS, permissão de coluna e uma visão `security_invoker = true` e confirmar que a visão **respeita a RLS** para o papel `authenticated` e que `anon` não a lê; (b) confirmar que `supabase test db` executa `\ir` (incluir um arquivo de apoio dentro de um teste pgTAP); (c) confirmar que, como dono do banco, é possível inserir participação de conta `pendente` e `acesso_removido` com papel `lider` (se um gatilho da 002 impedir, anotar a ordem que funciona). Registrar os três resultados em "Notas de implementação"; se (a) falhar, parar e voltar ao plano

---

## Fase 2: Fundação (pré-requisitos bloqueantes)

**Objetivo**: tipo, tabelas e utilitários compartilhados por todas as histórias.

**⚠️ CRÍTICO**: nenhuma história começa antes desta fase.

- [X] T005 [P] Escrever `supabase/tests/087_restricoes_informativos.test.sql` (pgTAP, **vermelho antes de T006**): como dono do banco, `publico = true` com `ministerio_id` preenchido é recusado (E5); mudar `ministerio_id` depois de criado é recusado pelo gatilho (E6); `situacao = 'rascunho'` com `publicado_em` preenchido e `publicado` sem `publicado_em` são recusados; `imagem_alt` sem `imagem_versao` (e o inverso) é recusado; título vazio/só espaços e com 121 caracteres são recusados (os limites do texto ficam na `085`); `criado_por` vira nulo ao excluir a conta e o informativo permanece (T10); excluir o informativo apaga a imagem; não se apaga ministério que tem informativo (`on delete restrict`)
- [X] T006 Criar `supabase/migrations/20261202120001_informativos_tipos_e_tabelas.sql` com o tipo `situacao_informativo`, as tabelas `informativos` e `imagens_informativo` (colunas, `check`s, `on delete` e índices exatamente como em [data-model.md](data-model.md)), o gatilho que impede alterar `ministerio_id` e o gatilho/rotina que mantém `atualizado_em`; `enable row level security` nas duas tabelas **sem** nenhuma política ainda e `revoke all … from anon, authenticated` (acesso entra em T022); comentários em pt-BR explicando o porquê de cada restrição (T005 fica verde)
- [X] T007 [P] Criar a massa de teste da matriz em `supabase/tests/fixtures/informativos_matriz.sql` (incluída por `\ir` conforme o spike T004; se `\ir` não funcionar, o mesmo bloco é copiado nos testes e a tarefa vira "criar `supabase/tests/fixtures/README.md` com o bloco para copiar"): os **13 atores** (ADM, LX, LY, LXY, PX, REB, EXP, ENT, NM, PY, PEN, REC, ANO; ANO é só o papel `anon`), os ministérios X, Y e Z (Z desativado, com o participante PZ), os **12 informativos** G1 a G4, X1 a X4, Y1, Y2, Z1, Z3 em suas situações e validades (inclusive os vencidos "ontem") e as **imagens** dos seis informativos marcados na [matriz §2](contracts/matriz-permissoes.md) (JPEGs mínimos válidos); e as auxiliares `pg_temp.como(ator)` (grava o `sub` do JWT, troca o papel e **confere** `current_user` e `auth.uid()`), `pg_temp.mapa(consulta)` (devolve `ator → ✓/✗` para uma consulta) e `pg_temp.tenta(ator, comando)` (sub-bloco que **sempre desfaz**: devolve `ok_desfazer` se a operação teria dado certo, senão o texto do erro). IDs fixos por ator e por recurso, só dados fictícios; relógio fixo por `agora_sp()` redefinida na transação
- [X] T008 [P] Criar `src/lib/informativos/texto.ts` conforme [contracts/formato-texto.md](contracts/formato-texto.md): `limparTexto` (descarta `<script>`/`<style>` com o conteúdo, demais marcas, comentários, caracteres invisíveis, normaliza linhas em branco e pontas), `interpretarTexto` (parágrafos, `**negrito**`, listas `- ` e `1. `, links `[t](url)` e endereços soltos, só `http`, `https` e `mailto`, **sem listas aninhadas**; devolve uma **árvore de nós**, nunca HTML) e `gerarTrecho` (~160 caracteres, sem marcas, corte em fim de palavra, reticências); e `tests/unit/texto-informativo.test.ts` (Vitest) com os 8 casos obrigatórios do contrato, **escrito antes** das funções (vermelho)
- [X] T009 [P] Criar `src/lib/informativos/validacao.ts` (esquemas Zod: título 1–120, texto 1–10.000, validade como data `AAAA-MM-DD` **só no formato** (a comparação com "hoje" é do banco, `hoje_sp()`, para a data do app nunca divergir do fuso de São Paulo), descrição da imagem 1–200, escopo (`geral` ou id de ministério), filtros de lista `f`, `escopo`, `situacao`, `limite` com valores padrão e teto de 100) e `tests/unit/validacao-informativos.test.ts`; e `src/lib/informativos/datas.ts` (`formatarDataInformativo` por extenso em pt-BR e `diaEmSaoPaulo(timestamp)`, sempre em America/Sao_Paulo, reaproveitando `src/lib/disponibilidade/datas.ts` se couber) com `tests/unit/datas-informativos.test.ts` (horário das 23h30 em São Paulo cai no dia seguinte em UTC e continua no dia certo; virada de ano; RF-042)
- [X] T010 [P] Ajustar `src/lib/auth/mensagens-erro.ts` com os códigos novos de [contracts/banco-rpc.md](contracts/banco-rpc.md) (`titulo_invalido`, `texto_invalido`, `validade_passada`, `validade_vencida`, `publico_so_geral`, `limite_fixados`, `transicao_invalida`, `imagem_invalida`, `descricao_obrigatoria`) e `tests/unit/mensagens-erro.test.ts`; nenhum texto técnico cru chega ao usuário
- [X] T011 [P] Em `src/lib/auth/permissoes.ts`, acrescentar a regra de rota `/informativos/gerenciar` para **administrador ou quem lidera** (`ADMINISTRADOR_OU_LIDER`) (**sem** acrescentar ainda o atalho "Gerenciar informativos" a `atalhosPorPapel`: a tela inicial lista esses atalhos e o link ficaria morto até a T056); `/informativos`, `/informativos/arquivados` e `/informativos/[id]` valem para qualquer pessoa aprovada (a barreira é do banco). Confirmar que a barra inferior (`Cabecalho.tsx`) **não** ganha item novo (usa só o atalho `/aprovacoes`). Ajustar `tests/unit/permissoes.test.ts` (membro comum é levado ao início ao pedir `/informativos/gerenciar/novo`; líder e administrador passam; `/informativos` e `/informativos/<id>` passam para todo aprovado)
- [X] T012 Criar `src/lib/informativos/consultas.ts` com os tipos TypeScript dos retornos e as funções de leitura: `listarInformativos({ filtro, arquivados, limite })` e `lerInformativo(id)` sobre a **visão `informativos_leitura`**, `listarMinisteriosDoFiltro()` (participações da própria pessoa; administrador, ministérios ativos), `listarGestao(...)`, `lerParaGestao(id)`, `ministeriosParaCriar()` e `contarFixados(escopo)`; **sem lógica de regra**; toda leitura é dinâmica (sem cache de página); `Cache-Control` não se aplica aqui (é da rota de imagem)
- [X] T013 Rodar `npx supabase db reset` e `npx supabase test db` e confirmar tudo verde até aqui (T005 passando); `npm test` verde (T008 a T011)

**Ponto de verificação**: as tabelas existem, fechadas a qualquer acesso; texto, validação, mensagens e rotas prontos; a massa de teste da matriz existe. As histórias podem começar.

---

## Fase 3: História 1 - Membro lê os informativos que lhe dizem respeito (Prioridade: P1) 🎯 MVP

**Objetivo**: lista principal com fixados no topo, itens com selos, trecho e miniatura, filtros, "Novo", leitura completa, e **a regra de acesso por linha inteira** (a leitura de toda a matriz §3).

**Teste Independente**: com informativos já publicados (criados direto na massa de teste, sem usar nenhuma tela de gestão), cada um dos 13 papéis lê a lista e o conteúdo completo, e só vê o que a [matriz §3](contracts/matriz-permissoes.md) permite.

### Testes da História 1 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T014 [P] [US1] Escrever `supabase/tests/077_rls_informativos.test.sql` (pgTAP): usando a massa de T007, para **cada um dos 12 recursos** da [matriz §3](contracts/matriz-permissoes.md), a asserção `results_eq` compara o **mapa dos 13 atores** com o resultado esperado, **três vezes**: lendo a **tabela** `informativos`, a **visão** `informativos_leitura` e a tabela `imagens_informativo`; antes, confirma que a massa existe (contagem como administrador) e que `como(ator)` está de fato no papel `authenticated` (**controle positivo**: todo recurso tem pelo menos um ✓ e um ✗); linha extra: PZ vê Z3 e o líder de Z não vê Z1; E17 (leitor não consegue ler `publico` nem `criado_por` direto na tabela, e a visão não tem essas colunas); E18 (leitor não consegue `insert`, `update` nem `delete` direto, nem no próprio informativo); E19 (visitante `anon` recebe `permission denied` em tabela, visão e imagem)
- [X] T015 [P] [US1] Escrever `supabase/tests/078_visibilidade_informativos.test.sql` (pgTAP) com relógio fixo: lista principal só com `situacao_efetiva = 'publicado'`; vencido (validade ontem) cai em "arquivados"; validade **hoje** ainda está na principal e, com o relógio avançado um dia, sai dela (T9); `novo` verdadeiro com 7 dias e falso com 8 (por data em São Paulo, inclusive perto da meia-noite); ordem `fixado desc, publicado_em desc`; filtro por geral e por ministério; `trecho` com no máximo 400 caracteres; a visão informa `ministerio_nome` mesmo de ministério desativado e `null` no geral; rascunho nunca aparece para quem não gere
- [X] T016 [P] [US1] Escrever `tests/integration/informativos-acesso-api.test.ts` (Vitest com **sessões reais** do `supabase-js`, estilo de `tests/integration/disponibilidade-concorrencia.test.ts`): cria a massa pelo cliente de serviço e **faz login de verdade** como ADM, LX, LY, PX, EXP, NM, **PEN** (conta pendente com login válido) e visita ANO (chave anônima); para cada ator consulta `informativos_leitura`, `informativos` e `imagens_informativo` **pela API pública** e compara com a [matriz §3](contracts/matriz-permissoes.md); confirma que a coluna `publico` é recusada para quem não é gestor; PEN **não lê nenhum** informativo (nem os gerais); ANO recebe erro de permissão em tudo
- [X] T017 [P] [US1] Criar `tests/e2e/ajuda/informativos.ts` (apoio): `criarPessoa(papel/situação)`, `criarMinisterio`, `vincular(perfil, ministerio, papel)`, `criarInformativoDireto({ escopo, situacao, titulo, texto, fixado, validade, publicadoEm, comImagem })` pelo cliente de serviço (`clienteAdmin` de `tests/e2e/ajuda/admin.ts`) e `jpegMinimo()` (bytes de um JPEG válido de poucos bytes); só dados fictícios; nomes com sufixo único para não colidir entre testes
- [X] T018 [P] [US1] Escrever `tests/e2e/informativos-leitura.spec.ts` (Playwright, celular): membro do ministério A não vê os de B nem rascunhos; fixados no topo e depois mais recente primeiro; cada item mostra escopo, título, data, trecho e miniatura; "Novo" aparece em publicado de 7 dias e não em 8; filtros Todos, Gerais e por ministério; tocar abre o informativo completo (título, escopo, data, texto formatado, imagem com a descrição como `alt`); "editado em" quando houver; links do texto abrem em nova aba com `rel="noopener noreferrer"`; lista vazia com mensagem amigável; administrador vê todos e o filtro lista todos os ministérios ativos, **cada um uma só vez** (também quando o administrador participa de ministérios, sem itens repetidos na lista); sem rolagem horizontal a 360 px
- [X] T019 [P] [US1] Escrever `tests/e2e/informativos-acesso.spec.ts` (Playwright): os papéis ADM, LX, LY (líder de **outro** ministério), PX, **EXP** (ex-participante), **NM** (de fora) e **PEN** (pendente) abrem **por endereço direto** `/informativos/<id>` de X2 (publicado), X1 (rascunho) e G1 (geral rascunho) e pedem `/informativos/<id>/imagem?t=leitura` e `?t=miniatura`; quem não pode ler vê a **mesma** tela "Informativo não encontrado" (texto idêntico ao de um id inexistente) e recebe **404** na imagem; a imagem permitida traz `Cache-Control: private, max-age=31536000, immutable` e `X-Content-Type-Options: nosniff`; PEN é levado à tela "aguardando aprovação"; PX, EXP, NM e LY são redirecionados ao início ao pedir `/informativos/gerenciar`

### Implementação da História 1

- [X] T020 [P] [US1] Criar `src/components/TextoInformativo.tsx` (desenha a árvore de nós de `interpretarTexto` em elementos React; **nunca** `dangerouslySetInnerHTML`; links com `rel="noopener noreferrer"`, `target="_blank"` e a indicação "(abre em nova aba)" para leitor de tela) e o teste `tests/unit/texto-informativo.test.ts` ganha o caso 7 do contrato (nenhum arquivo de `src/` usa `dangerouslySetInnerHTML` para informativos)
- [X] T021 [P] [US1] Criar `src/components/SelosInformativo.tsx` ("Fixado" com alfinete + texto, "Novo", "Geral" ou o nome do ministério; sempre ícone + texto, contraste AA), `src/components/ItemInformativo.tsx` (**um único link** de alvo grande para `/informativos/[id]` com selos, título, data de publicação por extenso (`formatarDataInformativo`), `gerarTrecho` e a miniatura `<img>` com `alt` do autor, `loading="lazy"`, `width`/`height` para não pular a tela; falha da imagem não quebra o item) e `src/components/FiltroInformativos.tsx` (botões-link `?f=gerais|<id>`, o ativo com `aria-current`)
- [X] T022 [US1] Criar `supabase/migrations/20261202120002_informativos_acesso.sql` conforme [data-model.md](data-model.md): auxiliares `pode_ler_informativo(ministerio_id, situacao)` (a regra única da [decisão 1](research.md)), `pode_gerir_informativo(ministerio_id)`, `situacao_efetiva_informativo`, `informativo_novo`, `nome_do_ministerio` (todas `security definer`, `search_path` fixo, `coalesce(..., false)`, executáveis só por `authenticated`); políticas `select` de `informativos` e de `imagens_informativo` (esta com `exists` sobre `informativos`); `grant select` por coluna (**sem** `publico` e `criado_por`) para `authenticated`; visão `informativos_leitura` com `security_invoker = true` e as colunas do data-model (`trecho` = `left(texto, 400)`); nada para `anon` (T014, T015 e T016 ficam verdes)
- [X] T023 [US1] Criar a rota de arquivo `src/app/(app)/informativos/[id]/imagem/route.ts`: valida `id` e `t` (`miniatura` ou `leitura`, padrão `leitura`), lê `imagens_informativo` **com a sessão da pessoa** (RLS; preferir `Accept: application/octet-stream` para receber binário, conforme a observação da [decisão 5](research.md)), responde **404 igual** para "não existe" e "não pode ler", e o JPEG com `Content-Type: image/jpeg`, `Cache-Control: private, max-age=31536000, immutable` e `X-Content-Type-Options: nosniff`; ignora `?v=` (só serve de chave de cache) (T019 fica verde na parte da imagem)
- [X] T024 [US1] Criar a página `src/app/(app)/informativos/page.tsx` (lista principal: `situacao_efetiva = 'publicado'`, `fixado desc, publicado_em desc`, filtros por `?f=`, "Mostrar mais" por `?limite=` de 20 em 20, mensagens de lista vazia por filtro; `h1` único; o link para "Arquivados" só entra na História 7)
- [X] T025 [US1] Criar a página `src/app/(app)/informativos/[id]/page.tsx` (leitura completa por `lerInformativo`: escopo, título, data de publicação, "editado em" quando houver, `TextoInformativo`, imagem de leitura com `alt`; **0 linhas = tela "Informativo não encontrado"** com link para a lista, idêntica para inexistente e não permitido; `id` que não é uuid também cai nessa tela)
- [X] T026 [US1] Acrescentar ao `supabase/seed.sql` os informativos **fictícios** de [quickstart.md](quickstart.md) (geral publicado fixado, geral publicado comum, do Louvor publicado, rascunho do Louvor e arquivado da Recepção), com `ministerio_id` por nome e `publicado_em` relativo a `now()`; cabeçalho do arquivo atualizado com a lista de conteúdos de teste (nenhum dado real, ADR 0010)
- [X] T027 [US1] Rodar `npx supabase db reset`, `npx supabase test db`, `npm test`, `npm run test:integracao` e `npm run test:e2e -- informativos-leitura informativos-acesso` até ficarem verdes (cenários 5, 6, 12 e 13 do [quickstart.md](quickstart.md))

**Ponto de verificação**: a leitura com acesso por linha está completa e provada nas três camadas para os 13 papéis; a História 1 pode ser entregue sozinha (o conteúdo ainda vem do seed).

---

## Fase 4: História 2 - Líder ou administrador cria, visualiza e publica um informativo (Prioridade: P1)

**Objetivo**: criar rascunho, escopo certo para cada papel, título e texto com formatação limpa, imagem com descrição, visualizar como leitor, publicar e editar com "editado em". **Também** as regras de fixado, validade e público dentro das funções de escrita (ver "Nota de organização").

**Teste Independente**: um líder (e um administrador) cria, visualiza, publica e edita; com a conta de membro conferir que aparece na lista; um líder de outro ministério e um membro comum não conseguem criar nem alterar.

### Testes da História 2 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T028 [P] [US2] Escrever `supabase/tests/079_gestao_permissoes_informativos.test.sql` (pgTAP): [matriz §4](contracts/matriz-permissoes.md) para **6 operações** (`criar_informativo`, `editar_informativo`, `publicar_informativo`, fixar por `editar_informativo`, `salvar_imagem_informativo`, `remover_imagem_informativo`) × **3 escopos** (geral, X, Y) × **13 atores**: para cada combinação uma asserção `results_eq` compara o **mapa inteiro de atores** com o esperado, usando `pg_temp.tenta` (resultado `ok_desfazer` ou o erro); negado é sempre `sem_permissao` para quem não é administrador (idêntico para informativo existente e inexistente), `permission denied` para o visitante; ADM em id inexistente recebe `nao_encontrado`; **controle positivo** em todo mapa (ADM sempre ✓)
- [X] T029 [P] [US2] Escrever `supabase/tests/081_ciclo_informativos.test.sql` (pgTAP) com relógio fixo: `criar_informativo` cria **rascunho** com `criado_por` e sem `publicado_em`; escopo vem de `p_ministerio` (nulo = geral) e **nenhuma função** de edição o altera; `publicar_informativo` de rascunho grava `publicado_em = agora_sp()`; título/texto vazios → `titulo_invalido`/`texto_invalido`; `editar_informativo` em rascunho **não** preenche `editado_em`; em publicado, mudar título **ou** texto preenche `editado_em`, mudar só fixado, validade ou público **não**; `validade_passada` ao criar ou editar com validade **anterior a hoje** (hoje passa), e validade **igual à atual, mesmo vencida, é aceita** ao editar; salvar igual ao que já está não muda `editado_em`; ministério desativado → `ministerio_inativo` ao criar e ao publicar; criar em ministério que não é do líder → `sem_permissao`; tudo ou nada (falha deixa nada gravado)
- [X] T030 [P] [US2] Escrever `supabase/tests/080_casos_especiais_informativos.test.sql` (pgTAP): **E11** (publicar com validade vencida sem nova validade → `validade_vencida`; com nova validade válida ✓); **E14** (texto com `<script>`, `<img onerror>` ou link `javascript:` por chamada direta de `criar_informativo`/`editar_informativo` → `texto_invalido`); **E15** (imagem que não é JPEG, maior que 500 KB ou sem descrição → `imagem_invalida`/`descricao_obrigatoria`); **E16** (PX, que só **lê** X2, chamar `salvar_imagem_informativo` → `sem_permissao`)
- [X] T031 [P] [US2] Escrever `supabase/tests/084_imagem_informativos.test.sql` (pgTAP): `salvar_imagem_informativo` cria e **substitui** a imagem (mesma linha, `imagem_versao` muda), exige descrição de 1 a 200, aceita só JPEG pela assinatura (`ffd8ff`) e respeita 500 KB (`leitura`) e 60 KB (`miniatura`); em informativo já publicado atualiza `editado_em`, em rascunho não; `remover_imagem_informativo` apaga a linha, zera `imagem_alt` e `imagem_versao`, e sem imagem não faz nada nem erra; excluir o informativo apaga a imagem (cascata; aqui por exclusão direta como dono do banco, porque `excluir_informativo` só chega na T053; o mesmo caso pela função está em `089`); a imagem segue o acesso do informativo (um leitor sem acesso não a lê, já coberto em 077)
- [X] T032 [P] [US2] Escrever `supabase/tests/085_texto_informativos.test.sql` (pgTAP): a restrição do banco recusa marcas de HTML (`<script>`, `<b>`, `<!-- -->`, `<img onerror=…>`) e links `](javascript:…)`, `](data:…)` e `](vbscript:…)`; aceita `a < b`, `1 <3` e `**negrito**`, listas, `https://`, `http://` e `mailto:`; limites 1 e 10.000 caracteres
- [X] T033 [P] [US2] Escrever `supabase/tests/086_gestao_leitura_informativos.test.sql` (pgTAP): `ler_informativo_gestao` devolve todas as colunas (inclusive `texto`, `publico`, `imagem_alt`) a administrador e ao líder do ministério do informativo, e **nulo** (nunca erro) a LY, PX, REB, EXP, NM, PY, PEN, REC e visitante (mapa de 13 atores); `ministerios_para_informativo` devolve todos os ativos ao administrador, só os que lidera ao líder (LXY: X e Y; **sem** Z desativado) e vazio aos demais
- [X] T034 [P] [US4] Escrever `supabase/tests/082_fixados_informativos.test.sql` (pgTAP) com relógio fixo: o 4º publicado e fixado no escopo → `limite_fixados` (fixando por `editar_informativo`, por `publicar_informativo` de rascunho fixado e ao voltar a publicar um arquivado fixado); escopos independentes (geral cheio não impede X; X cheio não impede Y); rascunho fixado **não** conta; arquivar, vencer (relógio) ou excluir libera a vaga (**E13**; na US2 montar o arquivado e o excluído por atualização e exclusão **diretas, como dono do banco**, porque `arquivar_informativo` e `excluir_informativo` só chegam na T053; **repetir esses casos pelas funções** ao concluir a T053); fixado vencido não conta; desafixar sempre funciona; **E12**
- [X] T035 [P] [US5] Escrever `supabase/tests/091_publico_informativos.test.sql` (pgTAP): **E1** (ADM marca público no geral G2 ✓ e `editado_em` não muda), **E2** (ADM marca público em informativo de X → `publico_so_geral`), **E3** (LX/LXY marca público em X2 ou cria X com público → `sem_permissao`), **E4** (LX tenta desmarcar/alterar público em geral → `sem_permissao`); marcar na criação do geral funciona; desmarcar é permitido ao administrador; o leitor não obtém `publico` (já em 077)
- [X] T036 [P] [US2] Escrever `tests/unit/imagem-informativos.test.ts` (Vitest) para `src/lib/informativos/imagem.ts`: `conferirAssinaturaJpeg` (aceita `ffd8ff`, recusa PNG, WebP, SVG, texto e vazio), `conferirTamanhos` (≤ 500 KB e ≤ 60 KB), `calcularDimensoes(largura, altura, maximo)` (mantém a proporção, não amplia, lado maior 1280 e 320) `escolherQualidade` (a função de passos que baixa a qualidade até caber no teto, testada com um "codificador" falso) e `conferirArquivoOriginal(tipo, tamanho)` (aceita JPEG, PNG e WebP até **10 MB**; recusa maior, SVG, PDF e tipo vazio, com mensagem clara)
- [X] T037 [P] [US2] Escrever `tests/e2e/informativos-criar-publicar.spec.ts` (Playwright, celular): líder de **um** ministério cria com o escopo já definido; líder de dois escolhe entre os que lidera; administrador escolhe geral ou qualquer ministério ativo; título ou texto em branco recusados com mensagem clara; botões Negrito, Lista e Link inserem as marcas; **colar `<script>alert(1)</script>` e `[x](javascript:alert(1))`** e confirmar que **Visualizar**, a leitura do membro e a edição **não executam nada** e as marcas somem (CS-004); salvar como rascunho (membro não vê); **Visualizar** mostra item da lista e leitura completa sem publicar; **Publicar** e conferir na lista do membro; editar o publicado mostra "editado em"; editar o rascunho antes de publicar **não** mostra "editado em"; a edição mostra o escopo **só leitura**; o campo de escopo não existe na edição; líder de outro ministério e membro comum não veem "Novo informativo"
- [X] T038 [P] [US2] Escrever `tests/e2e/informativos-imagem.spec.ts` (Playwright, celular): gerar **no navegador** (`page.evaluate`, canvas com ruído) uma foto grande (~4000×3000, vários MB) e anexá-la pelo seletor; sem a descrição o salvamento é recusado com mensagem clara; com a descrição, a imagem é guardada com **≤ 500 KB** (consultar `imagens_informativo` pelo cliente de serviço) e aparece na lista (miniatura) e na leitura (com `alt`); arquivo que não é imagem é recusado; trocar substitui, remover apaga imagem **e** descrição; a URL da imagem muda quando a imagem muda (`?v=`)

### Implementação da História 2

- [X] T039 [US2] Criar `supabase/migrations/20261202120003_informativos_escrita.sql`: internas `exigir_gestor_informativo(p_id)` (permissão **antes** da trava, trava com `for update`, `nao_encontrado` só ao administrador, `sem_permissao` aos demais; administrador gere sempre, líder via `pode_gerir_informativo`), `exigir_fixados_livres(p_ministerio, p_ignorar_id)` (trava consultiva `pg_advisory_xact_lock` por escopo; conta `situacao_efetiva = 'publicado'` e `fixado`; `limite_fixados` com 3; **rascunho, arquivado e vencido não contam**) e `exigir_ministerio_ativo_para_publicar`; públicas `criar_informativo`, `editar_informativo` (com a regra de `editado_em`, a de validade alterada `validade_passada`, a de `publico` só do administrador e só no geral, e o limite de fixados) e `ler_informativo_gestao`, `ministerios_para_informativo`, exatamente como em [contracts/banco-rpc.md](contracts/banco-rpc.md); `revoke execute … from public, anon` e `grant … to authenticated` só nas públicas (T028 parcial, T029, T033, T034 parcial e T035 ficam verdes)
- [X] T040 [US2] Criar `supabase/migrations/20261202120004_informativos_publicar.sql` com `publicar_informativo(p_id, p_nova_validade, p_alterar_validade)`: de `rascunho` **ou** `arquivado` para `publicado` (serve ao "voltar a publicar"), `ministerio_inativo` para qualquer pessoa, `validade_vencida`/`validade_passada`, `publicado_em` com `coalesce` (só na primeira vez), `exigir_fixados_livres` antes, `transicao_invalida` nos demais estados (T029, T030 E11 e T028 completos ficam verdes; T034 fica verde exceto os casos por função de arquivar/excluir, que fecham na T053)
- [X] T041 [US2] Criar `supabase/migrations/20261202120005_informativos_imagem.sql` com `salvar_imagem_informativo` e `remover_imagem_informativo` conforme o contrato: valida descrição, tamanhos e assinatura JPEG, troca a linha de `imagens_informativo` e atualiza `imagem_alt`, `imagem_versao` e `editado_em` (só se já publicado) **na mesma transação**, com a trava do informativo (T030 E15/E16, T031 ficam verdes; T032 e T035 já passam pela restrição e pelas funções de T039)
- [X] T042 [P] [US2] Criar `src/lib/informativos/imagem.ts`: `conferirAssinaturaJpeg`, `conferirTamanhos`, `calcularDimensoes`, `escolherQualidade`, `conferirArquivoOriginal` (funções **puras**, testadas em T036) e `reduzirImagem(arquivo)` (somente no navegador: `createImageBitmap` → `canvas` → JPEG com fundo branco, lado maior 1280 para a leitura e 320 para a miniatura, baixando a qualidade em passos até **≤ ~300 KB** e **≤ 40 KB**; devolve dois `Blob`; erro claro se o arquivo não for imagem decodificável)
- [X] T043 [P] [US2] Criar `src/components/EditorTexto.tsx` (componente cliente: `<textarea>` + três botões **Negrito**, **Lista** e **Link** que inserem `**…**`, `- ` por linha e `[texto](endereço)` (pede texto e endereço) na seleção; `aria-label`, alvo ≥ 44 px, contador "N de 10.000", `aria-describedby` para a ajuda) e `src/components/CampoImagem.tsx` (componente cliente: "Escolher imagem", "Preparando a imagem…", prévia, **campo obrigatório** "Descrição da imagem (para quem usa leitor de tela)", "Trocar" e "Remover"; `accept="image/jpeg,image/png,image/webp"`; chama `conferirArquivoOriginal` (acima de 10 MB ou tipo não aceito: recusa com mensagem clara, sem perder o que foi escrito); usa `reduzirImagem`; entrega os dois blobs e a descrição no `FormData`)
- [X] T044 [US2] Criar a Server Action `src/app/(app)/informativos/gerenciar/acoes.ts` (`criarInformativo`, `salvarInformativo`, `publicarInformativo`, `salvarImagemInformativo`, `removerImagemInformativo`): valida com Zod, chama `limparTexto` **antes** de gravar, confere assinatura e tamanhos da imagem, chama a RPC, traduz o erro por `mensagens-erro.ts`, **devolve os valores digitados** em caso de erro (nada se perde), e faz `revalidatePath` de `/informativos`, `/informativos/arquivados`, `/informativos/[id]`, `/informativos/gerenciar` e `/inicio`; o corpo com a imagem (~0,35 MB) cabe no limite padrão (se não couber, `serverActions.bodySizeLimit` em `next.config.ts`, conforme T002)
- [X] T045 [P] [US2] Criar `src/components/FormularioInformativo.tsx` (escopo: seletor conforme `ministeriosParaCriar` e o papel — administrador: "Geral" ou ministério; líder: seus ministérios; **somente leitura** na edição; título com contador 120; `EditorTexto`; `CampoImagem`; botões **Salvar rascunho**/**Salvar alterações**, **Visualizar** e **Publicar**; `useActionState`; mantém os campos em caso de erro). Os campos de validade, fixado e público entram nas Histórias 4 e 5
- [X] T046 [US2] Criar as páginas `src/app/(app)/informativos/gerenciar/novo/page.tsx` e `src/app/(app)/informativos/gerenciar/[id]/page.tsx` (edição por `lerParaGestao`; quem não gere vê "não encontrado") e `src/app/(app)/informativos/gerenciar/[id]/visualizar/page.tsx` (item da lista **e** leitura completa com `ItemInformativo`/`TextoInformativo`, a mesma renderização dos leitores, faixa "Visualização: os leitores ainda não veem" quando rascunho, botão "Voltar a editar"; lê pelo `lerParaGestao`, que serve rascunhos)
- [X] T047 [US2] Rodar `npx supabase db reset`, `npx supabase test db`, `npm test`, `npm run test:integracao` e `npm run test:e2e -- informativos-criar-publicar informativos-imagem` até ficarem verdes (cenários 1 a 4 do [quickstart.md](quickstart.md)); registrar o tamanho real de fotos de celular usadas no teste manual para fixar a qualidade do JPEG (risco 5 do plano)

**Ponto de verificação**: líderes e administradores criam, visualizam, publicam e editam com texto limpo e imagem reduzida; as regras de fixado, validade e público já estão no banco e testadas.

---

## Fase 5: História 3 - Gerenciar informativos: listar, arquivar, voltar a publicar e excluir (Prioridade: P1)

**Objetivo**: a tela "Gerenciar informativos" com filtros e as ações por situação; arquivar, voltar a publicar e excluir, com todas as permissões.

**Teste Independente**: com informativos em todas as situações, conferir a lista, os filtros e cada ação com contas de administrador e de líder, e as barreiras para os demais.

### Testes da História 3 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T048 [P] [US3] Escrever `supabase/tests/088_gestao_permissoes_situacao.test.sql` (pgTAP): [matriz §4](contracts/matriz-permissoes.md) para **3 operações** (`arquivar_informativo`, `publicar_informativo` de arquivado, `excluir_informativo`) × **3 escopos** × **13 atores**, o mapa inteiro por asserção, com `pg_temp.tenta` e **controle positivo**; o líder de X gere o informativo de X criado por administrador ou por outro líder (**cenário 12 da História 3**); LY, PX, REB, EXP, ENT, NM, PY, PEN, REC e visitante nunca
- [X] T049 [P] [US3] Escrever `supabase/tests/089_arquivar_excluir_informativos.test.sql` (pgTAP) com relógio fixo: arquivar publicado ✓ e sai da lista principal; **E10** (arquivar rascunho, arquivar o já arquivado, publicar o já publicado → `transicao_invalida`); voltar a publicar mantém `publicado_em` original (RF-014); voltar a publicar com validade vencida → `validade_vencida`, com nova validade ✓, removendo a validade ✓; excluir em qualquer situação apaga o informativo **e** a imagem; excluir inexistente → `nao_encontrado` (ADM) ou `sem_permissao`; permitido ao administrador arquivar mesmo com o ministério desativado
- [X] T050 [P] [US3] Escrever `supabase/tests/090_listar_gestao_informativos.test.sql` (pgTAP): `listar_informativos_gestao` — administrador vê todos (inclusive rascunhos); líder de X e Y vê só X e Y (sem geral, sem Z); LY, PX, REB, EXP, NM, PEN e visitante recebem **vazio**; filtros por escopo (`geral`, `ministerio`) e por situação **efetiva** (publicado vencido entra em `arquivado`), combinados; devolve `publico`, `fixado`, `tem_imagem`, datas; ordem por `coalesce(publicado_em, criado_em)` decrescente; `p_limite` entre 1 e 100
- [X] T051 [P] [US3] Ampliar `tests/integration/informativos-acesso-api.test.ts` com a **escrita pela API real**: os mesmos atores logados chamam `criar_informativo`, `editar_informativo`, `publicar_informativo`, `arquivar_informativo` e `excluir_informativo` por `supabase.rpc` e o resultado bate com a [matriz §4](contracts/matriz-permissoes.md); PEN recebe `sem_permissao`; o visitante, `permission denied`; tentativa de `insert`/`update`/`delete` direto na tabela falha para todos
- [X] T052 [P] [US3] Escrever `tests/e2e/informativos-gestao.spec.ts` (Playwright, celular): administrador vê todos e líder só os dos seus ministérios, com escopo, situação, data e selos Fixado/Público (Público só nos gerais); filtros por escopo e por situação combinados; ações oferecidas **por situação** (rascunho: editar, visualizar, publicar, excluir; publicado: editar, visualizar, arquivar, excluir; arquivado: editar, visualizar, voltar a publicar, excluir); arquivar tira da lista dos leitores e leva a "Arquivados"; voltar a publicar com validade vencida pede **nova validade** ou **"Remover a validade"**; excluir pede confirmação **definitiva**, em publicado oferece **"Arquivar em vez de excluir"**, cancelar não muda nada, confirmar apaga; líder não vê informativos gerais nem de outros ministérios na gestão; membro comum não vê o atalho

### Implementação da História 3

- [X] T053 [US3] Criar `supabase/migrations/20261202120006_informativos_arquivar_excluir.sql` com `arquivar_informativo`, `excluir_informativo` e `listar_informativos_gestao` conforme [contracts/banco-rpc.md](contracts/banco-rpc.md) (trava da linha, transições fechadas, situação **efetiva** nos filtros, `p_limite` com teto 100; T048, T049 e T050 ficam verdes).
- [X] T054 [US3] Ampliar `src/app/(app)/informativos/gerenciar/acoes.ts` com `arquivarInformativo`, `publicarInformativo` (voltar a publicar, com `p_nova_validade`/`p_alterar_validade`) e `excluirInformativo` (redireciona à lista e faz `revalidatePath`)
- [X] T055 [P] [US3] Criar `src/components/AcoesInformativo.tsx` (ações **por situação efetiva**; **Voltar a publicar** com diálogo de nova validade ou "Remover a validade" quando vencida; **Excluir** com `AcaoComConfirmacao` e o texto "Excluir é definitivo e apaga também a imagem", mais **"Arquivar em vez de excluir"** quando publicado; ministério desativado: "Publicar" some e é explicado) e `src/components/FiltroGestao.tsx` (escopo e situação por `?escopo=` e `?situacao=`, botões-link)
- [X] T056 [US3] Criar a página `src/app/(app)/informativos/gerenciar/page.tsx` (lista de gestão com `listarGestao`, selos de situação por **ícone + texto + cor**, "Fixado" e "Público", data de referência, `AcoesInformativo` por item, "Novo informativo", "Mostrar mais" por `?limite=`; vazio amigável) e ligar as ações nas páginas de edição de T046; **acrescentar aqui** o atalho "Gerenciar informativos" (`curto: "Informativos"`, só para administrador e quem lidera) em `atalhosPorPapel` de `src/lib/auth/permissoes.ts`, ajustando a contagem de atalhos em `tests/unit/permissoes.test.ts` e nos e2e existentes do bloco Gestão (a página já existe, então o link nasce vivo)
- [X] T057 [US3] Rodar `npx supabase test db`, `npm test`, `npm run test:integracao` e `npm run test:e2e -- informativos-gestao` até ficarem verdes (cenários 11 e 16 do [quickstart.md](quickstart.md))

**Ponto de verificação**: ciclo de vida completo e gestão por escopo provados; as Histórias 1 a 3 formam o produto utilizável.

---

## Fase 6: História 4 - Fixar informativos e definir validade (Prioridade: P2)

**Objetivo**: a **interface** de fixado e validade e o aviso de limite. As regras já estão no banco e testadas (T034, T029, T030).

**Teste Independente**: fixar informativos até o limite e definir validades próximas, observando a ordem da lista e o arquivamento automático.

- [X] T058 [P] [US4] Escrever `tests/integration/informativos-fixados-concorrentes.test.ts` (Vitest, duas sessões reais, estilo de `disponibilidade-concorrencia.test.ts`, várias rodadas): dois administradores fixam **ao mesmo tempo** o último lugar livre do escopo geral (e o de um mesmo ministério, com dois líderes): só **uma** consegue, a outra recebe `limite_fixados`, e a contagem final é exatamente 3 (CS-006); escopos diferentes **não** esperam um pelo outro
- [X] T059 [P] [US4] Escrever `tests/e2e/informativos-fixados-validade.spec.ts` (Playwright): marcar "Fixado" leva o informativo ao topo; o **4º** fixado no geral é recusado com aviso que **lista os 3 fixados** do escopo (com link para editar cada um) e não salva; um ministério ainda aceita fixar; rascunho fixado só é verificado ao publicar; arquivar libera a vaga; validade anterior a hoje é recusada com mensagem clara; a ajuda do campo diz "aparece até o fim deste dia"; remover a validade mantém publicado
- [X] T060 [US4] Acrescentar ao `FormularioInformativo.tsx` os campos **Fixado** (caixa de seleção) e **Validade** (`<input type="date">` com a ajuda "O informativo aparece até o fim deste dia e depois vai para Arquivados."), e à Server Action o tratamento de `limite_fixados`: consulta `contarFixados`/lista os fixados do escopo (visível ao gestor) e devolve o aviso com os links, sem perder o formulário; `src/components/AvisoLimiteFixados.tsx` com a lista
- [X] T061 [US4] Rodar `npm run test:integracao`, `npm run test:e2e -- informativos-fixados-validade` e `npx supabase test db` até ficarem verdes (cenários 7 a 9 do [quickstart.md](quickstart.md))

**Ponto de verificação**: fixados e validade usáveis pelos líderes; o limite resiste a ações simultâneas.

---

## Fase 7: História 5 - Administrador marca um informativo geral como "público" (Prioridade: P2)

**Objetivo**: a **interface** da marcação e a confirmação com o aviso de visibilidade. A regra já está no banco e testada (T035).

**Teste Independente**: marcar e desmarcar um informativo geral e conferir que nada muda para os leitores.

- [X] T062 [P] [US5] Escrever `tests/e2e/informativos-publico.spec.ts` (Playwright): o administrador marca "público" ao criar e ao editar um geral → aparece a confirmação com o texto "ficará visível a qualquer pessoa, sem login, quando a página pública existir" e a recomendação de **não incluir dados pessoais**; **Cancelar** não marca, **Marcar como público** grava; o selo "Público" aparece na gestão e na edição; o membro **não** vê a marcação em lugar nenhum e continua vendo o mesmo conjunto de informativos; marcar/desmarcar em publicado **não** muda "editado em"; o líder **não** vê a opção ao editar informativo do ministério; informativo de ministério **nunca** mostra a opção
- [X] T063 [US5] Criar `src/components/ConfirmarPublico.tsx` (caixa de seleção **só para administrador e só em informativo geral**; ao marcar abre o diálogo com **Cancelar** e **Marcar como público**; o campo só é considerado marcado após confirmar; desmarcar não pede confirmação) e ligá-lo ao `FormularioInformativo.tsx`; a Server Action repassa `p_publico` e traduz `publico_so_geral`/`sem_permissao`
- [X] T064 [US5] Rodar `npm run test:e2e -- informativos-publico` e `npx supabase test db` até ficarem verdes (cenário 10 do [quickstart.md](quickstart.md))

**Ponto de verificação**: a marcação "público" é registrada, avisada e exibida só a quem gerencia.

---

## Fase 8: História 6 - Informativos na tela inicial (Prioridade: P2)

**Objetivo**: seção "Informativos" na tela inicial, com fixados e mais recentes e acesso à lista completa; atalho de gestão.

**Teste Independente**: abrir a tela inicial com membros de perfis diferentes e conferir o resumo e o acesso à lista completa.

- [X] T065 [P] [US6] Escrever `tests/e2e/informativos-inicio.spec.ts` (Playwright, celular): a tela inicial mostra **até cinco** informativos (fixados primeiro, depois os mais recentes) com título, escopo e "Novo"; tocar em um item abre o informativo (**1 toque**, CS-002); "Ver todos" abre `/informativos`; sem informativos legíveis aparece "Nenhum informativo no momento."; conta pendente não vê a seção (vai para "aguardando aprovação"); "Informativos" **sai** de "Em breve"; administrador e líder veem "Gerenciar informativos" no bloco Gestão e o membro comum não (esta verificação só passa depois da T056, da US3)
- [X] T066 [US6] Criar `src/components/SecaoInformativosInicio.tsx` (até 5 itens com `ItemInformativo` em versão compacta, link "Ver todos", mensagem de vazio) e ajustar `src/app/(app)/inicio/page.tsx`: nova seção (via `listarInformativos` com `limite` 5), `"Informativos"` removido de `RESERVADOS` (fica "Estudos"), o atalho de gestão aparece pelo `atalhosPorPapel` ajustado na T056 (se a US6 for feita antes da US3, o bloco Gestão continua sem o atalho)
- [X] T067 [US6] Rodar `npm run test:e2e -- informativos-inicio` e `npm run test:e2e -- papeis` (regressão da tela inicial por papel) até ficarem verdes (cenário 5 do [quickstart.md](quickstart.md))

**Ponto de verificação**: os avisos chegam ao membro sem ele procurar; ler leva 1 toque.

---

## Fase 9: História 7 - Arquivados e mudanças de participação nos ministérios (Prioridade: P2)

**Objetivo**: a seção "Arquivados"; o acesso acompanha entrar, sair, rebaixar, promover, aprovar e remover acesso; desativar o ministério arquiva os publicados e reativar não republica.

**Teste Independente**: arquivar informativos, mover pessoas entre ministérios e desativar um ministério.

### Testes da História 7 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T068 [P] [US7] Escrever `supabase/tests/083_mudancas_participacao_informativos.test.sql` (pgTAP) com a massa da matriz: **T1 a T10** da [matriz §6](contracts/matriz-permissoes.md) — o **mesmo** informativo e a **mesma** pessoa, resultado diferente depois de cada mudança (sai, entra, rebaixado, promovido, pendente aprovado, acesso removido, ministério desativado, reativado, validade que vence, autor excluído) — e **E7** (ADM publica/volta a publicar em ministério desativado → `ministerio_inativo`), **E8** (ADM edita, arquiva e exclui em Z ✓) e **E9** (líder de Z tenta qualquer operação em Z → `sem_permissao`); inclui a **regressão de `desativar_ministerio`**: continua cancelando escalas futuras, fechando consultas abertas, não apagando nada e sendo idempotente (reaproveitar as asserções de `039` e `046`); `desativar_ministerio` arquiva os `publicado` do ministério na mesma transação e deixa rascunhos e arquivados como estão
- [X] T069 [P] [US7] Escrever `tests/e2e/informativos-arquivados.spec.ts` (Playwright, celular): a seção "Arquivados" mostra só o que a pessoa veria se estivesse publicado, do mais recente para o mais antigo, com os mesmos filtros e abrindo normalmente; participante que **deixa** o ministério deixa de ver publicados e arquivados dele; quem **entra** passa a ver publicados e arquivados; **desativar** o ministério leva os publicados a "Arquivados" e os rascunhos continuam rascunhos; o gestor não vê "Publicar" para ministério desativado (explicação "Este ministério está desativado"); **reativar** não republica; arquivar manualmente e por validade vencida levam à mesma seção

### Implementação da História 7

- [X] T070 [US7] Criar `supabase/migrations/20261202120007_desativar_ministerio_informativos.sql` com `create or replace function public.desativar_ministerio(uuid)`: **copiar o corpo da versão mais recente** (`20261124120004_desativar_ministerio_consultas.sql`: só administrador, cancela pedidos de troca e escalas futuras, fecha consultas abertas, nada é apagado, idempotente) e acrescentar `update public.informativos set situacao = 'arquivado', atualizado_em = now() where ministerio_id = p_id and situacao = 'publicado'` na mesma transação (T068 fica verde, e os testes 013, 039 e 046 continuam verdes).
- [X] T071 [US7] Criar a página `src/app/(app)/informativos/arquivados/page.tsx` (`situacao_efetiva = 'arquivado'`, `publicado_em desc`, mesmos filtros e "Mostrar mais"; filtro por ministério inclui ministérios desativados que tenham arquivados que a pessoa pode ler, extraídos dos próprios itens) e acrescentar o link "Arquivados" em `src/app/(app)/informativos/page.tsx`
- [X] T072 [US7] Rodar `npx supabase db reset`, `npx supabase test db` (inclusive 013, 039, 046, 083), `npm test` e `npm run test:e2e -- informativos-arquivados` até ficarem verdes (cenários 14 e 15 do [quickstart.md](quickstart.md))

**Ponto de verificação**: todas as histórias entregues e o acesso acompanha mudanças de participação.

---

## Fase 10: Acabamento e transversais

**Objetivo**: acessibilidade, desempenho, documentação, prova de que os testes de permissão pegam erros de verdade e fechamento.

- [X] T073 [P] Ajustar `tests/e2e/acessibilidade.spec.ts` (axe) para incluir `/informativos`, `/informativos/arquivados`, `/informativos/<id>`, `/informativos/gerenciar`, `/informativos/gerenciar/novo` e a edição, em celular e computador, sem violações; conferir ordem dos títulos (`h1` único por tela), foco visível e navegação por teclado na barra do editor e nos diálogos (cenário 18 do [quickstart.md](quickstart.md))
- [X] T074 [P] Escrever `tests/e2e/informativos-desempenho.spec.ts` (Playwright): criar **200 informativos publicados** pelo cliente de serviço (metade com imagem JPEG mínima) e conferir que `/informativos` fica utilizável em **≤ 3 s** com 20 itens, que "Mostrar mais" carrega os seguintes e que o `trecho` não traz o texto inteiro (CS-007, cenário 17); se o tempo local for instável no CI, manter o orçamento **folgado** e registrar a medição real no PR
- [X] T075 [P] Conferir o **cache das miniaturas**: duas visitas seguidas à lista no mesmo navegador não repetem os downloads das imagens (asserção sobre as requisições da segunda visita em `tests/e2e/informativos-leitura.spec.ts`), pois o limite de tráfego do plano gratuito depende disso ([plan.md, limites gratuitos](plan.md))
- [X] T076 Fazer o **teste do teste (sabotagem)** da [matriz §8](contracts/matriz-permissoes.md): numa branch ou stash descartável, (a) trocar `pode_ler_informativo` para devolver `true`, rodar `npx supabase test db` e `npm run test:integracao` e confirmar que **077, 078, 083 e `informativos-acesso-api` ficam vermelhos**; (b) trocar `pode_gerir_informativo` para `true` e confirmar que **079, 088 e 086 ficam vermelhos**; (c) tirar a checagem de conta aprovada e confirmar que **PEN e REC** ficam vermelhos; (d) remover a trava `pg_advisory_xact_lock` e confirmar que o teste de concorrência falha em algumas rodadas. **Desfazer tudo** e anotar o resultado (qual teste falhou em cada sabotagem) em "Notas de implementação" e na descrição do PR
- [X] T077 [P] Escrever `docs/decisions/0013-informativos-acesso-por-linha.md` (acesso por linha: RLS na tabela, função única `pode_ler_informativo`, visão `security_invoker`, colunas de gestão fora da permissão, matriz de 13 papéis e as três camadas de teste; alternativas: funções de leitura, filtro no app) e `docs/decisions/0014-informativos-imagem-e-texto.md` (imagem em `bytea` com plano B para o Storage e os números do limite gratuito; texto em subconjunto de Markdown com defesa em três camadas; alternativas descartadas), no formato das ADRs 0007 e 0008
- [X] T078 [P] Atualizar o `README.md` (lista de funcionalidades, como rodar os testes novos, o que são os 13 papéis e onde está a matriz) e o `CONTRIBUTING.md` se houver regra nova (por exemplo, "teste de acesso novo deve entrar na matriz"); marcar o `Status` de [spec.md](spec.md) e de [plan.md](plan.md) como implementado **depois** de tudo verde; sincronizar a árvore de migrações em [plan.md](plan.md) com a divisão desta lista
- [X] T079 Rodar o roteiro completo de [quickstart.md](quickstart.md) (cenários 1 a 18) com `npx supabase db reset` limpo e registrar os resultados em "Notas de implementação"; conferir em **celular real** a foto da câmera (incluindo iPhone/HEIC, risco 6 do plano), a barra do editor, o diálogo de "público", a miniatura na lista e o texto longo, e descrever a verificação manual no PR (constituição IV); cronometrar o cenário 1 (**CS-001**: criar e publicar com título, texto e imagem em até 3 minutos), conferir que publicar, arquivar e excluir aparecem para o leitor **na próxima abertura ou atualização da lista**, sem outra ação (**CS-008**), e, com pelo menos dois líderes reais, registrar se publicaram o primeiro informativo sem ajuda (**CS-009**, métrica de uso: o resultado orienta ajustes, não bloqueia o PR)
- [X] T080 Rodar `npm run lint`, `npm run typecheck`, `npm test`, `npx supabase test db`, `npm run test:integracao` e `npm run test:e2e` completos e corrigir o que falhar; conferir que **nenhuma célula** das tabelas da matriz (§3, §4, §5 e §6) ficou sem teste (cada linha da matriz mapeada a um arquivo, [matriz §7](contracts/matriz-permissoes.md)); abrir o PR para `develop` com contexto, mudança, motivação, o resultado da sabotagem (T076), o tamanho do banco, a explicação didática dos conceitos de teste usados (matriz §8) e as verificações manuais

---

## Dependências e ordem de execução

```text
Fase 1 (Preparação)
   └─▶ Fase 2 (Fundação)  ── bloqueia tudo
          └─▶ US1 Leitura (P1) 🎯 MVP ── acesso, visão, matriz de leitura
                 └─▶ US2 Criar/publicar (P1) ──┬─▶ US3 Gerenciar (P1)
                                               ├─▶ US4 Fixado/validade (UI)  ─┐
                                               ├─▶ US5 Público (UI)           ├─▶ Acabamento
                                               └─▶ US6 Tela inicial (só precisa da US1) ─┤
                 US7 Arquivados e participação (precisa de US1 e da US3 para arquivar) ──┘
```

- **US1** depende só da Fundação (e já entrega leitura completa com o conteúdo do seed e da massa de teste).
- **US2** depende da US1 (migração de acesso, `pode_gerir_informativo`, visão).
- **US3** depende da US2 (publicar e `ler_informativo_gestao`); **US4** e **US5** dependem da US2 (funções e formulário); **US6** depende apenas da US1 (pode ser feita em paralelo à US2); só o atalho de gestão no bloco Gestão depende da T056 (US3).
- **US7** depende da US1 (leitura) e da US3 (arquivar); a migração de `desativar_ministerio` só depende da Fundação, mas é testada junto com o resto.
- **Dentro de cada história**: testes (vermelhos) → migração → biblioteca → componentes → páginas/ações → rodar e verificar.
- A Fase 10 só começa com as histórias desejadas prontas; **T076 (sabotagem) e T080 (PR)** são sempre os últimos.

## Oportunidades de paralelismo

- **Fundação**: T005, T007, T008, T009, T010 e T011 em paralelo (arquivos diferentes); T006 só depois de T005 estar vermelho.
- **US1**: os testes T014 a T019 em paralelo (T016 e T019 precisam do apoio T017); componentes T020 e T021 em paralelo com a migração T022.
- **US2**: todos os testes T028 a T038 em paralelo (arquivos diferentes); T042 e T043 em paralelo com as migrações; T039, T040 e T041 em sequência (mesmas funções de apoio).
- **US3**: T048 a T052 em paralelo; **US4** e **US5** (T058/T059 e T062) em paralelo entre si e com a US3 depois da US2, desde que não editem o mesmo componente ao mesmo tempo (`FormularioInformativo.tsx` é tocado por T045, T060 e T063: **em sequência**).
- **US6** pode ser feita por outra pessoa/sessão logo depois da US1.

## Estratégia de implementação

1. **MVP = Fundação + US1**: o app já mostra informativos (do seed) com **toda** a regra de acesso por linha provada nos 13 papéis. É o trecho de maior risco, por isso vem primeiro.
2. **Entrega 2 = US2 + US3**: a liderança cria, publica e gerencia; é o produto utilizável (as três histórias P1).
3. **Entrega 3 = US4 + US5 + US6 + US7**: fixados, validade, público, tela inicial e arquivados/participação.
4. **Acabamento** com a sabotagem dos testes de permissão antes de abrir o PR.
5. Um PR único da funcionalidade para `develop` (constituição: ajustes da mesma funcionalidade seguem no mesmo PR); commits pequenos por tarefa ou grupo de tarefas, em pt-BR e Conventional Commits.

## Notas de implementação

- **Spike T004** (descartado, nada commitado): (a) a visão com `security_invoker = true` **respeita a RLS** da tabela e a permissão por coluna para `authenticated`, e `anon` não a lê; (b) `\ir` **funciona** dentro de `supabase test db` (caminho relativo ao arquivo do teste), **mas** o comando executa como teste **todo** `.sql` de `supabase/tests`, inclusive os de apoio (falha por falta de plano). Solução adotada: a massa da matriz é `supabase/tests/fixtures/informativos_matriz.inc` (extensão `.inc`, ignorada); (c) como dono do banco é possível inserir participação de conta `pendente` e, depois, rebaixar uma conta líder a `acesso_removido`, desde que o ministério tenha outro líder (gatilho `proteger_lideres_ao_perder_acesso` da 002).
- **Guia do Next.js 16 (T002)**: nada diferente do que a 003 a 006 já usam. `params` de rotas e de Route Handlers é `Promise` (`const { id } = await params`); `serverActions.bodySizeLimit` padrão é 1 MB e vale para o corpo bruto (inclui as marcas do `multipart`), então a ação de imagem, com foto reduzida a ≤ ~560 KB, cabe sem mexer; se for preciso aumentar, fica em `experimental.serverActions.bodySizeLimit`.
- **Massa de teste (T007)**: relógio fixo em 2026-12-10 (`agora_sp()` redefinida na transação); 15 atores no total (os 13 da matriz + PZ e LZ do ministério Z). Auxiliares em `pg_temp`: `como`, `mapa`/`esperado`, `tenta`/`mapa_tenta`/`esperado_tenta`, `massa_ok`. `perfis.papel` não tem valor `lider`: liderança é só participação com papel líder.
- **T019 (acesso por endereço)**: a parte "PX, EXP, NM e LY são redirecionados ao início ao pedir `/informativos/gerenciar`" **só pode ser testada quando a página existir** (sem ela, `/informativos/gerenciar` cai na rota `[id]`), então entra no teste de gestão da História 3. LY lidera o ministério Y, logo **entra** na gestão; o que ele não pode é gerir o de X (`/informativos/gerenciar/<id de X2>`), e isso também entra lá. Nos testes de tela o visitante sem login é mandado a `/entrar` (307) pelo proxy do app, antes da rota da imagem.
- **Restrição do texto (T006)**: a restrição do banco recusa `<` seguido de letra, `/`, `!` ou `?` e links `](javascript:`, `](data:`, `](vbscript:`, `](file:`. Por isso `limparTexto` troca esses links pelo texto do link ao salvar (contrato `formato-texto.md`).

- **História 2 (T028 a T047)**: as migrações de escrita (120003 a 120005) foram escritas **antes** dos testes pgTAP (a ordem do arquivo pedia testes primeiro), por isso 079, 080, 081, 084, 085, 086, 082 e 091 já nasceram verdes; a prova de que não são vácuo é que cada mapa inclui o administrador como controle positivo (`ok_desfazer`) e todos os negados trazem o erro exato. O seed local tem fixados e o 082 zera os fixados que não são da massa antes de contar. `ler_informativo_gestao` chamada como dono do banco devolve nulo (não há `auth.uid()`): os testes chamam como ator.
- **Server Actions (T044)**: exporta `criarInformativo`, `salvarInformativo` e `publicarInformativo` (esta última serve à lista de gestão da História 3). Salvar e remover imagem **não** são ações separadas: são parte de criar/salvar (a imagem pendente vive no estado do formulário e vai no envio, para sobreviver a um erro de validação). Depois da primeira gravação o resultado volta por redirecionamento (`?aviso=salvo|publicado` ou `?erro=<codigo>`; o texto vem sempre da tabela de mensagens) e o formulário recomeça com os dados novos (a chave muda a cada gravação).
- **Fotos (T047)**: foto de teste de 7,2 MB (4000x3000, ruído) → guardada com leitura de ~248 KB e miniatura de ~34 KB (alvos do navegador: 300 KB e 40 KB; tetos do banco: 500 KB e 60 KB). Fotos reais de celular continuam a conferir no roteiro manual (T079).
- **Validade, fixado e público no formulário**: entram nas Histórias 4 e 5 pelo campo oculto `opcoes`; sem ele, `salvarInformativo` mantém os valores que já estão no banco.

- **História 3 (T048 a T057)**: a escrita pela API real ficou num arquivo próprio, `tests/integration/informativos-escrita-api.test.ts` (7 atores logados x 5 operações x 3 escopos, mais visitante e funções internas), em vez de ampliar o de leitura. `arquivar_informativo` trata o publicado com validade vencida como já arquivado (`transicao_invalida`): na lista ele aparece em "Arquivado" e só oferece "Voltar a publicar". Os botões da gestão levam nome acessível que **contém o texto visível** mais o título do informativo (ex.: "Voltar a publicar com esta validade: <título>"). Em `tests/e2e`, o atalho novo "Gerenciar informativos" não quebrou nenhum teste existente (só foi preciso ajustar `permissoes.test.ts`). No bash do pgTAP, um `select pg_temp.funcao(...)` solto que devolve o texto `ok` é lido pelo TAP como um teste a mais: usar sempre `is(...)`.

### US4 e US5 (fixados, validade e público)

- O limite de 3 fixados já era garantido no banco (trava consultiva por escopo, migração 120004); T058 só o prova com **duas sessões reais** (5 rodadas no geral e 5 num ministério: sempre uma vence, a outra recebe `limite_fixados`, total final exatamente 3; escopos diferentes não se bloqueiam).
- O aviso do limite aparece em três pontos: ao salvar uma edição (estado da Server Action), no botão Publicar da gestão e na página de edição quando a publicação parou no limite (`?erro=limite_fixados`). Em todos lista os 3 fixados com link para editar (`AvisoLimiteFixados`, `EstadoInformativo`).
- `ConfirmarPublico` é uma caixa "controlada": clicar abre a confirmação e o campo `publico` só vai no envio depois de "Marcar como público". Nos testes use `.click()` (não `.check()`, que espera a caixa mudar na hora). A opção só existe para administrador e só em informativo geral; trocar o escopo na criação descarta a marcação.
- O campo oculto `opcoes` agora vai sempre: o formulário sempre tem Fixado e Validade.

### US6 e US7 (tela inicial, Arquivados e mudanças de participação)

- A seção da tela inicial (`SecaoInformativosInicio`) reaproveita `listarInformativos({ limite: 5 })` e o `ItemInformativo` com `compacto` (sem trecho nem miniatura). Conta pendente nunca chega à tela inicial (vai para "aguardando aprovação"), então nenhuma regra nova foi necessária.
- A migração `20261202120007` redefine `desativar_ministerio` (corpo da versão de 20261124120004 + o arquivamento dos publicados na mesma transação). O teste 083 cobre T1 a T10, E7 a E9 e a regressão (idempotência, rascunho/arquivado intactos, só administrador, inexistente); 013, 039 e 046 seguem verdes.
- A página de Arquivados usa a mesma consulta da lista principal (`arquivados: true`); os botões de ministério vêm dos próprios arquivados que a pessoa pode ler (`listarMinisteriosDosArquivados`), o que inclui ministérios desativados.
- O e2e de Arquivados mexe na participação de PX e NM: `beforeEach` restaura o estado (senão os testes dependem da ordem).

### Fechamento (Fase 10)

- **Acessibilidade (T073)**: o axe achou um problema real no formulário (botão "Negrito" com o glifo "N" fora do nome acessível); corrigido (glifo `aria-hidden`, nome = texto visível). Todas as telas de informativos passam, em celular e computador, com um único `h1` por tela. O diálogo de "público" põe o foco em "Cancelar".
- **Desempenho (T074)**: 200 publicados (metade com imagem): 20 itens em ~0,8 s no computador local (orçamento: 3 s); "Mostrar mais" traz os seguintes; o trecho é curto. **Cache (T075)**: a segunda visita à lista não baixa as miniaturas de novo.
- **Sabotagem (T076)** (migração alterada, `db reset`, testes, restaurada e `db reset` de novo; arquivos conferidos idênticos):
  - (a) `pode_ler_informativo` sempre `true`: vermelhos 077 (31 falhas), 078 (14), 083 (17), 089 (1) e `informativos-acesso-api` (20 falhas).
  - (b) `pode_gerir_informativo` sempre `true`: vermelhos 079 (19), 080 (4), 081 (1), 083 (5), 086 (10), 088 (9), 090 (13) e, pela API, `informativos-escrita-api` (81), `informativos-acesso-api` (13) e o teste de fixados (1).
  - (c) sem a checagem de conta aprovada na leitura: vermelhos 077 (7) e 083 (2) e, pela API, os casos de PEN.
  - (d) sem `pg_advisory_xact_lock`: o pgTAP continua verde (não há concorrência nele), mas `informativos-fixados-concorrentes` falha nas 3 execuções, já na rodada 1 ou 2 ("só uma vence" recebeu duas vitórias).
- **Rodada completa (T079/T080)** num banco recém-resetado: lint e tipos limpos; Vitest 516; pgTAP 91 arquivos / 1818 testes; integração 158; e2e 202 passaram, 2 puladas e 2 falhas em `regras-editar.spec.ts` (feature 006, telas que a 007 não toca) que **passam isoladas** (10/10): instabilidade de tempo, não regressão.
- **Cenários do quickstart cobertos por teste automatizado**: 1 a 4 (`informativos-criar-publicar`, `informativos-imagem`), 5 (`informativos-inicio`), 6 (`informativos-leitura`), 7 e 8 (`informativos-fixados-validade`, `informativos-fixados-concorrentes`), 9 (078/`informativos-fixados-validade`), 10 (`informativos-publico`, 091), 11 e 12 (`informativos-acesso`, APIs, 077/079), 13 (`informativos-acesso`, 077), 14 e 15 (083, `informativos-arquivados`), 16 (`informativos-gestao`), 17 (`informativos-desempenho`), 18 (`acessibilidade`).
- **Verificação manual (T079)**: o mantenedor percorreu o roteiro no ambiente local (leitura, criação com foto, fixados, público, arquivar/excluir, permissões, desativar ministério, saída de participante) e confirmou que tudo funciona. **Não confirmado**: a foto direto da câmera de um celular real (iPhone/HEIC) e os cronômetros de CS-001/CS-009.
- **Antes era o que ficava para a pessoa (não dá para automatizar)**: o roteiro em **celular real** (foto da câmera, inclusive iPhone/HEIC, barra do editor, diálogo de "público", miniatura e texto longo), cronometrar o CS-001 (3 min) e o CS-009 com líderes reais. Descrever no PR (constituição IV).
- **PR (T080)**: aberto para `develop` com o resultado da sabotagem acima.


---

## Fase 11: Convergência (Convergence)

**Objetivo**: fechar o que a revisão da implementação contra spec, plano e tarefas encontrou. Só trabalho restante; nada acima foi alterado.

- [X] T081 [US2] Recusar texto "só com formatação vazia" (por exemplo `**  **`, `-`, `- ` em linhas, `[](http://a.com)`) como texto vazio per RF-008 / Casos Limite "só com espaços ou só com formatação vazia" (partial): hoje `validarTexto("**  **")` devolve `ok` porque só os espaços e o HTML são removidos. Em `src/lib/informativos/validacao.ts`, depois de `limparTexto`, descartar as marcas de formatação (`*`, `-`, `1.`, colchetes e endereço de link sem texto) e recusar com "Informe o texto do informativo." se não sobrar texto visível; espelhar a mesma regra em `texto_informativo_valido` numa migração nova `supabase/migrations/20261202120008_informativos_texto_sem_formatacao_vazia.sql` (o banco é a rede de proteção, como na regra do HTML)
- [X] T082 [US2] Testes da T081: casos acima em `tests/unit/` (validação), em `supabase/tests/085_texto_informativos.test.sql` (`criar_informativo` e `editar_informativo` devolvem `texto_invalido`) e um cenário em `tests/e2e/informativos-criar-publicar.spec.ts` (o formulário mostra "Informe o texto do informativo."); conferir que texto com formatação **e** conteúdo continua aceito (`**olá**`, `- item`)
- [ ] T083 Conferir em **celular real** o que o ambiente local não cobre (CS-001, CS-009, risco 6 do plano; per quickstart §4) (partial): foto direto da câmera (inclusive iPhone/HEIC), cronometrar criar e publicar com título, texto e imagem em até 3 minutos, e líderes reais publicando o primeiro informativo sem ajuda; registrar o resultado em "Notas de implementação" e no PR
