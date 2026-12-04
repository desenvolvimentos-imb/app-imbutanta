---

description: "Lista de tarefas da funcionalidade Estudos"
---

# Tarefas: Estudos

**Entrada**: documentos de design em `specs/010-estudos-texto-video-fotos/`

**Pré-requisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Testes**: INCLUÍDOS e obrigatórios para acesso, permissões, salvamento e conteúdo executável (constituição, princípio IV). Os testes são escritos **antes** da implementação e cada um deve ser visto **falhando (vermelho)** antes de a regra ser implementada (verde). O centro do plano é a **matriz de 13 papéis** de [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md): nenhuma célula pode ser omitida.

**Organização**: tarefas agrupadas por história de usuário (ver [spec.md](spec.md)) para permitir implementar e testar cada uma de forma independente.

## Formato: `[ID] [P?] [História] Descrição`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[USn]**: história de usuário a que a tarefa pertence
- Todo texto de código, comentários e commits em pt-BR (constituição VII); comentários explicam o porquê
- **Antes de escrever qualquer página, rota de arquivo ou ação**, consultar o guia do Next.js 16 em `node_modules/next/dist/docs/` (regra do `AGENTS.md`): `params` e `searchParams` são `Promise`.
- **Dados só fictícios** ("Pessoa NN", `@teste.local`, identificadores de vídeo inventados): o repositório é público (ADR 0004).

## Convenções de caminho

Projeto único Next.js na raiz do repositório: `src/`, `supabase/`, `tests/`, `docs/` (estrutura em [plan.md](plan.md)).

**Migrações** (`<data e hora>_<nome>.sql`, nunca editar uma já criada). **Esta lista ajusta a divisão do plano para seguir a ordem das histórias** (seis migrações em vez de cinco: `publicar_estudo` fica numa migração própria, na História 2, e as demais mudanças de estado na História 3); cada tarefa indica a sua:

| Arquivo | Conteúdo | Tarefa |
|---------|----------|--------|
| `20261204120001_estudos_tipos_e_tabelas.sql` | 3 tipos, `texto_estudo_valido`, 4 tabelas, restrições, índices, gatilho do escopo, RLS ligada e tudo fechado | T007 |
| `20261204120002_estudos_acesso.sql` | `pode_ler_estudo`, `pode_gerir_estudo`, `estudo_novo`, políticas, permissões por coluna, visão `estudos_leitura` | T026 |
| `20261204120003_estudos_escrita.sql` | `exigir_gestor_estudo`, `ministerios_para_estudo`, `guardar_imagem_pendente_estudo`, `salvar_estudo` | T040 |
| `20261204120004_estudos_publicar.sql` | `publicar_estudo` | T041 |
| `20261204120005_estudos_estados.sql` | `despublicar_estudo`, `arquivar_estudo`, `desarquivar_estudo`, `excluir_estudo` | T054 |
| `20261204120006_estudos_desativar_ministerio.sql` | gatilho que arquiva os publicados ao desativar o ministério | T081 |

**Regra de ouro**: nenhuma tarefa edita uma migração já criada e **nenhuma função existente é redefinida** (a `desativar_ministerio` não é tocada: o gatilho age sobre o dado).

**Nota de organização**: `salvar_estudo` aceita os três tipos de bloco e as imagens desde a primeira versão (não faz sentido separá-los na mesma função). Por isso os **testes** de fotos e capa (marcados `[US5]`) e a regra do vídeo (`video_invalido`) são escritos **antes**, no bloco de testes da História 2, e continuam vermelhos até a migração T040. As Histórias 4 e 5 entregam a **interface** e os testes de tela de vídeo e fotos.

**Testes pgTAP** continuam a numeração da 009 (`097` em diante). Todo teste que depende de data redefine `agora_sp()` dentro da própria transação (revertida no `rollback`). Todo teste de acesso usa a função auxiliar `como(ator)` (confere `current_user` e o `sub` do JWT, [matriz da 007 §8](../007-informativos-igreja-ministerios/contracts/matriz-permissoes.md)). Esta lista **acrescenta o arquivo `105`** e **renomeia o `104`** em relação ao plano:

| Arquivo pgTAP | Conteúdo | História |
|---------------|----------|----------|
| `097_rls_estudos` | matriz §3 (leitura, 10 recursos × 13 atores + PZ e LZ: tabela, visão, blocos, imagens, pendentes, `anon`) | US1 |
| `098_gestao_permissoes_estudos` | matriz §4: criar, salvar e guardar imagem pendente (3 operações × 3 escopos × 13 atores) + `ministerios_para_estudo` | US2 |
| `099_salvar_estudo` | E1, E2, E9 (parte), E11 (salvar sem blocos), E13, E14, E15, limites e `blocos_invalidos` | US2 |
| `100_imagens_estudo` | E3 a E8: descrição, JPEG, tetos, limites, pendentes, remoção | US5 (escrito na US2) |
| `101_ciclo_estudos` | E9, E10, E11 (publicar sem blocos), E12: publicar, despublicar, arquivar, desarquivar, excluir | US3 |
| `102_mudancas_participacao_estudos` | matriz §5 (T1 a T10), E19 e regressão de `desativar_ministerio` | US6 |
| `103_busca_e_visao_estudos` | visão, ordem, "Novo", `gerenciavel`, E16, E17, E18 | US1 |
| `104_restricoes_estudos` | restrições das tabelas, escopo imutável (E13 no gatilho), conjunto de tabelas (CS-010) | Fundação |
| `105_gestao_permissoes_estado_estudos` | matriz §4: publicar, despublicar, arquivar, desarquivar, excluir (5 operações × 3 escopos × 13 atores) | US3 |

---

## Fase 1: Preparação

**Objetivo**: conferir o ponto de partida e eliminar os riscos R1 e R4 do plano antes de construir em cima deles.

- [X] T001 Criar a branch `010-estudos-texto-video-fotos` a partir de `origin/develop` (`git fetch origin && git switch -c 010-estudos-texto-video-fotos origin/develop`; as pastas `specs/010-estudos-texto-video-fotos/` e a mudança em `.specify/feature.json` ainda não estão versionadas e acompanham a troca: conferir com `git status`). Confirmar que `npm run lint`, `npm run typecheck`, `npm test`, `npx supabase test db` e `npm run test:integracao` passam **antes** de qualquer mudança (linha de base). Se o `git switch` recusar por causa de `.specify/feature.json` modificado, guardar a mudança com `git stash` e reaplicá-la na nova branch.
- [X] T002 [P] Ler no guia do Next.js 16 (`node_modules/next/dist/docs/01-app/`) as páginas de rotas dinâmicas com `params` e `searchParams` como `Promise`, **Route Handlers** (resposta binária e cabeçalhos), Server Actions com `FormData` e retorno de objeto, e `serverActions.bodySizeLimit` (já confirmado em 1 MB por padrão). Anotar em "Notas de implementação" o que mudou em relação ao que se conhecia.
- [X] T003 [P] Ler o que será reaproveitado: `supabase/migrations/20261202120002_informativos_acesso.sql` (regra única de leitura e visão), `20261202120003_informativos_escrita.sql` (`exigir_gestor_informativo` com trava), `20261202120005_informativos_imagem.sql`, `20261202120006_informativos_arquivar_excluir.sql`; `src/lib/informativos/texto.ts`, `imagem.ts`, `consultas.ts`, `validacao.ts`; `src/components/EditorTexto.tsx`, `CampoImagem.tsx`, `FormularioInformativo.tsx`, `AcaoComConfirmacao.tsx`, `FiltroInformativos.tsx`, `FiltroGestao.tsx`, `ItemInformativo.tsx`; `tests/e2e/ajuda/informativos.ts` e `supabase/tests/fixtures/informativos_matriz.inc`.
- [X] T004 [P] **Spike descartável (risco R4, não commitar)**: no Supabase local, ler `imagens_informativo.leitura` de uma imagem do seed de duas formas, hexadecimal (como `lerImagemInformativo` faz hoje) e binário puro (`Accept: application/octet-stream` pelo cliente `supabase-js`), e comparar bytes recebidos e tempo. Registrar em "Notas de implementação" **se o binário funciona**; se funcionar, T028 usa o binário.
- [X] T005 [P] **Spike descartável (risco R1, não commitar)**: com uma rota temporária, enviar por Server Action um `FormData` com 1 arquivo de ~0,6 MB e confirmar que passa **sem** mudar `bodySizeLimit`; e reduzir 3 fotos reais de celular (uma de ~8 MB) com o `reduzirImagem` atual, com alvo de 200 KB, anotando tamanho e qualidade resultantes. Registrar nas Notas; decide T077. Medir também o **pior caso do texto**: o JSON de `salvar_estudo` com 30 blocos × 10.000 caracteres de 4 bytes (≈ 1,2 MB) **passa** de 1 MB; o resultado decide o T077.

---

## Fase 2: Fundação (pré-requisitos bloqueantes)

**Objetivo**: tipos, tabelas e utilitários compartilhados por todas as histórias.

**⚠️ CRÍTICO**: nenhuma história começa antes desta fase.

- [X] T006 [P] Escrever `supabase/tests/104_restricoes_estudos.test.sql` (pgTAP, **vermelho antes de T007**): como dono do banco, mudar `ministerio_id` depois de criado é recusado pelo gatilho (`escopo_imutavel`, E13); `publicado_em` nulo em `publicado` ou `arquivado` é recusado, e em `rascunho` é aceito com ou sem data; `capa_id` sem `capa_alt` (e o contrário) é recusado; restrições por tipo de bloco (`texto` sem texto, `texto` com `video_id`, `video` sem título, `video_id` fora de 11 caracteres, `fotos` com texto: todos recusados); restrições por papel de imagem (`capa` com `bloco_id`, `capa` sem miniatura, `foto` sem descrição, `foto` com miniatura, `previa_video` com legenda: recusados; JPEG com assinatura errada e acima do teto: recusados); únicos (segunda capa do mesmo estudo, segunda pré-visualização do mesmo bloco, `(bloco_id, posicao)` repetido, `(estudo_id, posicao)` de bloco repetido); cascata (apagar o estudo apaga blocos e imagens; apagar o bloco apaga suas imagens); `criado_por` vira nulo ao excluir a conta e o estudo permanece; e **CS-010**: o conjunto de tabelas `public` com prefixo `estudo`/`bloco`/`imagens_pendentes` é exatamente as 4 esperadas e nenhuma coluna delas se chama como leitura, leitor ou visualização.
- [X] T007 Criar `supabase/migrations/20261204120001_estudos_tipos_e_tabelas.sql` com os tipos `situacao_estudo`, `tipo_bloco_estudo` e `papel_imagem_estudo`, a função `texto_estudo_valido` (imutável, `search_path` vazio; regras de `texto_informativo_valido` mais o marcador de título vazio, [contracts/formato-texto.md](contracts/formato-texto.md)), as tabelas `estudos`, `blocos_estudo`, `imagens_estudo` e `imagens_pendentes_estudo` (colunas, `check`s, únicos, `on delete`, `titulo_busca` gerada com `lower(translate(...))` e índices exatamente como em [data-model.md](data-model.md)), o gatilho `estudos_antes_de_alterar` (escopo imutável e `atualizado_em`), RLS ligada e `revoke all ... from anon, authenticated` em tudo (o acesso entra na T026) e `revoke execute` das funções internas. Comentar o porquê de cada restrição. T006 passa.
- [X] T008 [P] Criar a massa da matriz em `supabase/tests/fixtures/estudos_matriz.inc` (extensão `.inc`, para o `supabase test db` não a executar como teste), copiando os 13 atores, PZ, LZ e os ministérios X, Y e Z de `informativos_matriz.inc` **com os mesmos identificadores** e relógio fixo `agora_sp() = 2026-12-10`, mais os 10 estudos da [matriz §2](contracts/matriz-permissoes.md) (G1 a G3, X1 a X3, Y1, Y2, Z1, Z3) com blocos de texto, vídeo e fotos e as imagens (capa, fotos e pré-visualização) em JPEG mínimo válido; e os auxiliares `pg_temp`: `ator`, `est` (identificador por código), `mi`, `como`, `mapa`, `esperado`, `tenta`, `mapa_tenta`, `ids_da_massa` e `massa_ok`. Não editar `informativos_matriz.inc`.
- [X] T009 [P] Escrever `tests/unit/texto-caracterizacao-informativos.test.ts`: grava a saída **atual** de `interpretarTexto` e `gerarTrecho` para um conjunto fixo de textos (incluindo `## x`, `*x*`, `**x**`, `***x***`, lista, link, texto hostil), para provar que a T011 **não muda** nada nos informativos. Deve estar **verde antes** da T011 e continuar verde depois.
- [X] T010 [P] Escrever `tests/unit/texto-estudo.test.ts` (**vermelho antes da T011**): os casos 1 a 5 e 7 de [contracts/formato-texto.md](contracts/formato-texto.md) sobre `interpretarTextoEstudo` (formatos aceitos, título só com `## `, itálico só com letra colada, hostis inertes com as opções ligadas, árvore só com nós conhecidos, limite de 10.000, texto só com marcas recusado).
- [X] T011 Ajustar `src/lib/informativos/texto.ts`: `interpretarTexto(texto, { titulos?, italico? })` com as duas opções **desligadas por padrão**; os tipos `Bloco` e `Inline` ganham `titulo` e `italico`; `**` continua sendo processado antes do itálico; `limparTexto` e `temTextoVisivel` (que passa a ignorar o `#` de título vazio **só** quando pedido) não mudam o comportamento padrão. T009 segue verde e T010 passa.
- [X] T012 [P] Criar `src/lib/estudos/texto.ts` (reexporta `limparTexto`, `temTextoVisivel` e `interpretarTextoEstudo`, que chama o interpretador com as opções ligadas) e `src/lib/estudos/datas.ts` (reexporta `src/lib/informativos/datas.ts`: datas por extenso e dia de São Paulo, RF-047).
- [X] T013 [P] Escrever `tests/unit/validacao-estudos.test.ts` (**vermelho**) e então criar `src/lib/estudos/validacao.ts`: constantes de limite (`MAX_TITULO` 120, `MAX_RESUMO` 300, `MAX_TEXTO_BLOCO` 10.000, `MAX_BLOCOS` 30, `MAX_FOTOS` 20, `MAX_TITULO_VIDEO` 100, `MAX_DESCRICAO` 200, `MAX_LEGENDA` 150, `LIMITE_PADRAO` 10), esquemas Zod da **forma** do JSON de `salvar_estudo` ([contracts/banco-rpc.md](contracts/banco-rpc.md)): título, resumo, capa, blocos de texto, vídeo e fotos, `limparTexto` aplicado nos textos, bloco de texto só com marcas recusado, mais de 30 blocos e mais de 20 fotos recusados; e a leitura dos filtros da lista (`f` = `todos`, `igreja` ou id de ministério; `q`; `limite` em múltiplos de 10) e da gestão (escopo e estado combináveis). Mensagens em pt-BR de [contracts/rotas.md](contracts/rotas.md). Incluir um teste do **pior caso de tamanho**: 30 blocos de texto de 10.000 caracteres de 4 bytes (emoji) serializados em JSON ficam abaixo de **2 MB** (o teto fixado no T077).
- [X] T014 [P] Escrever `tests/unit/erros-estudos.test.ts` (**vermelho**) e então criar `src/lib/estudos/erros.ts` (`traduzirErroEstudo`: `nao_encontrado`, `transicao_invalida` e `ministerio_inativo` com o texto de estudos; o resto por `traduzirErro`) e acrescentar a `src/lib/auth/mensagens-erro.ts` os códigos novos que ainda não existem de [contracts/banco-rpc.md](contracts/banco-rpc.md) (`resumo_invalido`, `blocos_invalidos`, `limite_blocos`, `limite_fotos`, `limite_pendentes`, `descricao_obrigatoria`, `legenda_invalida`, `video_invalido`, `imagem_nao_encontrada`, `estudo_sem_blocos`, `escopo_imutavel`; conferir antes os que já existem, como `texto_invalido` e `imagem_invalida`, para não duplicar nem mudar o texto de outra funcionalidade).
- [X] T015 [P] Escrever `tests/unit/busca-estudos.test.ts` (**vermelho**) e então criar `src/lib/estudos/busca.ts`: `normalizarBusca` (minúsculas e sem acentos, `NFD`, tratando também `ç` e `ñ`), `escaparCuringas` (`%`, `_` e `\`) e a **tabela de letras** exportada (as mesmas que `titulo_busca` traduz, para o R9). O teste fixa pares `entrada → saída` que o pgTAP 103 (T019) repete letra a letra.
- [X] T016 [P] Em `src/lib/auth/permissoes.ts`, acrescentar a regra de rota `/estudos/gerenciar` para **administrador ou quem lidera** (`ADMINISTRADOR_OU_LIDER`); **sem** acrescentar ainda o atalho "Gerenciar estudos" (entra na T057). Acrescentar o caso a `tests/unit/permissoes.test.ts`: administrador e líder acessam, membro e participante comum vão para `/inicio`, `/estudos` e `/estudos/<id>` valem para qualquer pessoa aprovada.
- [X] T017 Rodar `npx supabase db reset` e `npx supabase test db` e confirmar tudo verde até aqui (104 passando); `npm test`, `npm run lint` e `npm run typecheck` verdes (T009 a T016).

**Ponto de verificação**: as tabelas existem, fechadas a qualquer acesso; texto, validação, mensagens, busca e rotas prontos; a massa da matriz existe. As histórias podem começar.

---

## Fase 3: História 1 - Leitor encontra e lê um estudo de texto (Prioridade: P1) 🎯 MVP

**Objetivo**: lista com busca, filtros, "Novo" e paginação, leitura completa dos blocos de texto, atalho na tela inicial, e **a regra de acesso por linha inteira** (a leitura de toda a matriz §3).

**Teste Independente**: com estudos já publicados (criados direto na massa de teste, sem usar nenhuma tela de gestão), cada um dos 13 papéis lê a lista e o conteúdo completo, e só vê o que a [matriz §3](contracts/matriz-permissoes.md) permite.

### Testes da História 1 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T018 [P] [US1] Escrever `supabase/tests/097_rls_estudos.test.sql` (pgTAP): usando a massa de T008, para **cada um dos 10 recursos** da [matriz §3](contracts/matriz-permissoes.md), a asserção compara o **mapa dos 13 atores** com o resultado esperado, pela tabela `estudos`, pela visão `estudos_leitura`, pelos `blocos_estudo` e pelas `imagens_estudo` (as quatro coincidem), mais PZ e LZ em Z1 e Z3; `imagens_pendentes_estudo` não é legível por ninguém (nem pelo `anon`); controle positivo em toda negação; `como(ator)` confere `current_user` (`authenticated` ou `anon`) e `auth.uid()`; ANO só consulta como `anon` e recebe permissão negada ou 0 linhas em tudo.
- [X] T019 [P] [US1] Escrever `supabase/tests/103_busca_e_visao_estudos.test.sql` (pgTAP) com relógio fixo: a lista principal (`situacao = 'publicado'`) ordena por `publicado_em` decrescente e `id`; **"Novo"** vale 7 dias (publicado há 7 dias: sim; há 8: não; contagem pelo dia de São Paulo, não o de UTC); `ministerio_nome` vem inclusive de ministério desativado; `gerenciavel` é verdadeiro só para quem gerencia o escopo; **E16** `criado_por` não é legível por `authenticated` (selecionar a coluna na tabela dá `permission denied`) e não está na visão; **E17** a visão é `security_invoker` (conta que não pode ler o recurso recebe 0 linhas **pela visão**); **E18** `titulo_busca` de pares fixos de títulos (`Ação`, `AÇÃO`, `Coração`, `Pregação sobre João`, `100% fiel_`, `a\b`) bate com a saída esperada, **os mesmos pares** de T015, e `ilike` com `%`, `_` e `\` escapados trata os três como letras comuns.
- [X] T020 [P] [US1] Escrever `tests/integration/estudos-acesso-api.test.ts` (Vitest com **sessões reais** do `supabase-js`, estilo de `tests/integration/informativos-acesso-api.test.ts`): cria a massa pelo cliente de serviço e **faz login de verdade** com ADM, LX, LY, PX, REB, EXP, ENT, NM e **PEN** (conta pendente com login válido); para cada um, consulta `estudos_leitura`, `blocos_estudo` e `imagens_estudo` pela API pública (chave pública) e compara com a [matriz §3](contracts/matriz-permissoes.md); chamada sem sessão (`anon`) não recebe nada; `select criado_por` e `from('imagens_pendentes_estudo')` falham; controle positivo em toda negação.
- [X] T021 [P] [US1] Criar `tests/e2e/ajuda/estudos.ts` (apoio, **reaproveitando** `criarPessoa`, `criarMinisterio`, `vincular`, `haDias` e `jpegMinimo` de `tests/e2e/ajuda/informativos.ts` e `clienteAdmin` de `admin.ts`): `limparEstudos()`, `criarEstudoDireto({ escopo, estado, titulo, resumo, publicadoEm, editadoEm, blocos, capa })` pelo cliente de serviço (blocos de texto, vídeo e fotos, com imagens JPEG mínimas), `montarMatrizEstudos()` (os 13 atores, os ministérios X, Y e Z e os 10 estudos), `QUEM_LE_ESTUDO` (a tabela da §3) e `criarEstudosEmLote(n, prefixo)`.
- [X] T022 [P] [US1] Escrever `tests/e2e/estudos-leitura.spec.ts` (Playwright, celular): atalho **Estudos** na tela inicial abre a lista em 1 toque, e abrir um estudo é mais 1 toque; participante de X vê o geral e o X, nunca os de Y, nem rascunho, nem arquivado; ordem do mais recente ao mais antigo; cada item mostra capa (com `alt`), escopo (**Da igreja** ou nome do ministério), título, resumo e data de publicação; "Novo" até 7 dias; filtro **Todos / Da igreja / ministério**; busca por parte do título sem diferenciar acento nem maiúscula e combinada com o filtro; com 25 estudos, 10 na primeira página e **Carregar mais** traz mais 10; lista vazia com mensagem amigável (por filtro e por busca); a página do estudo mostra título, escopo, data, "editado em" **só** quando houver, e os blocos de texto na ordem, com título (`h2`), itálico, negrito, lista e link que abre em nova aba (`rel="noopener noreferrer"`); administrador vê todos e o filtro oferece cada ministério ativo. Inclui: (a) com a rede derrubada por `page.route` ao abrir um estudo e ao tocar em **Carregar mais**, aparece a mensagem em português com **Tentar de novo** e, ao tentar de novo, a lista continua na posição de antes; (b) administrador que também participa de X vê cada estudo **uma vez** e cada ministério **uma vez** no filtro; (c) as datas aparecem no formato brasileiro e no fuso de São Paulo (um estudo publicado às 23h de São Paulo mostra o dia certo).
- [X] T023 [P] [US1] Escrever `tests/e2e/estudos-acesso.spec.ts` (Playwright): visitante em `/estudos`, `/estudos/<id>` e na rota de imagem vai para `/entrar`, e a página pública de informativos não lista nem linka estudos; **PEN** é levado à tela de aguardando aprovação; ADM, LX, PX e os demais permitidos abrem **por endereço direto**; EXP, NM, LY, rascunho alheio e id inexistente veem **exatamente a mesma** tela "Estudo não disponível" (texto e estrutura idênticos); **E21**: a rota de imagem responde 404 com **corpo e cabeçalhos idênticos** para quem não pode ler e para id inexistente, e 200 com `Cache-Control: private, max-age=31536000, immutable` para quem pode; estudo excluído enquanto o leitor o lê dá "Estudo não disponível" ao atualizar.

### Implementação da História 1

- [X] T024 [P] [US1] Criar `src/components/TextoEstudo.tsx` (desenha a árvore de `interpretarTextoEstudo` em elementos React: `h2`, `p`, `strong`, `em`, `ul`/`ol`, links com `target="_blank"` e `rel="noopener noreferrer"`; **nunca** `dangerouslySetInnerHTML`; nó desconhecido vira texto puro).
- [X] T025 [P] [US1] Criar `src/components/ItemEstudo.tsx` (**um único link** de alvo grande para `/estudos/[id]`: capa em miniatura com `alt`, selos **Novo** e **Da igreja** ou nome do ministério com ícone + texto, título, resumo e data; imagem com falha não quebra o item) e `src/components/EstudoIndisponivel.tsx` (a mensagem fixa de [contracts/rotas.md](contracts/rotas.md) e o link para a lista).
- [X] T026 [US1] Criar `supabase/migrations/20261204120002_estudos_acesso.sql` conforme [data-model.md](data-model.md): `pode_ler_estudo(ministerio, situacao)` (a regra única da [decisão 1](research.md)), `pode_gerir_estudo(ministerio)`, `estudo_novo(publicado_em)` (todas `security definer`, `stable`, `search_path = public`, `revoke ... from public, anon`, `grant ... to authenticated`), as políticas (`estudos`: `pode_ler_estudo`; `blocos_estudo` e `imagens_estudo`: `exists` sobre `estudos`), as permissões por coluna (`estudos` **sem** `criado_por`), a visão `estudos_leitura` com `security_invoker = true` (inclui `ministerio_nome` por `nome_do_ministerio`, `novo` e `gerenciavel`) e `revoke all ... from public, anon, authenticated` antes do `grant select ... to authenticated`. Reaproveitar `papel_aprovado_atual`, `eh_lider_de`, `eh_participante_de` e `nome_do_ministerio`. T018 e T019 passam.
- [X] T027 [US1] Criar `src/lib/estudos/consultas.ts` com os tipos TypeScript e as leituras: `listarEstudos({ filtro, busca, arquivados, limite })` e `lerEstudo(id)` sobre a **visão `estudos_leitura`** (pede um a mais que o limite para saber se há mais; `ilike` em `titulo_busca` com a busca normalizada e escapada), `listarBlocos(estudoId)` e `listarImagens(estudoId)` (**sempre colunas explícitas, nunca `select *`**), `listarMinisteriosDoFiltro()` (os da pessoa; administrador: todos os ativos) e `lerImagemEstudo(estudoId, imagemId, tipo)` (binário se o spike T004 deu certo; senão hexadecimal convertido). Classe `ErroConsultaEstudo` com mensagem segura (o detalhe vai só para o log do servidor). Id mal formado (`22P02`) vale como "não encontrado". **Nenhuma regra de acesso aqui**: é do banco.
- [X] T028 [US1] Criar a rota de arquivo `src/app/(app)/estudos/[id]/imagem/[imagemId]/route.ts`: valida os dois ids e `t` (`leitura` ou `miniatura`, padrão `leitura`); lê **com a sessão da pessoa** (RLS); sem permissão, inexistente ou id mal formado dá o **mesmo 404** (corpo e cabeçalhos idênticos); erro de leitura dá 503 sem cache; sucesso devolve `image/jpeg` com `Cache-Control: private, max-age=31536000, immutable` e `X-Content-Type-Options: nosniff`. Antes, ler o guia de Route Handlers (T002).
- [X] T029 [P] [US1] Criar `src/components/FiltroEstudos.tsx` (botões **Todos**, **Da igreja** e um por ministério, alvo ≥ 44 px, o escolhido marcado com `aria-current` e texto, não só cor) e `src/components/BuscaEstudos.tsx` (formulário `GET` com `q`, rótulo sempre visível, botão **Buscar**, mantém o filtro escolhido).
- [X] T030 [US1] Criar `src/components/LeituraEstudo.tsx` (componente de servidor: selos e título, escopo, data de publicação, "editado em" quando houver, capa, resumo e os blocos na ordem; **nesta história só desenha os blocos de texto**; blocos de vídeo e fotos são ignorados sem erro até as Histórias 4 e 5, com um comentário dizendo isso) e a página `src/app/(app)/estudos/[id]/page.tsx` (`h1` único; 0 linhas = `EstudoIndisponivel`).
- [X] T031 [US1] Criar a página `src/app/(app)/estudos/page.tsx` (lista principal: publicados, `?f=`, `?q=`, `?limite=` de 10 em 10, **Carregar mais**, mensagens de lista vazia por filtro e por busca; `h1`; o link **Arquivados** entra só na T082). O link **Carregar mais** usa `scroll={false}` (ou equivalente) para a pessoa **não perder o ponto em que estava**; falha de carregamento cai na tela de erro global (`src/app/error.tsx`, que já tem **Tentar de novo**).
- [X] T032 [US1] Em `src/app/(app)/inicio/page.tsx`, trocar o espaço reservado "Estudos" (a constante `RESERVADOS` e o comentário "chegam em uma funcionalidade futura") por um cartão **Estudos** que leva a `/estudos` (alvo grande, mesmo estilo dos cartões de Escalas). Ajustar os testes existentes que esperam o espaço reservado (procurar por "Estudos" e "Em breve" em `tests/e2e/`).
- [X] T033 [US1] Acrescentar ao `supabase/seed.sql` estudos **fictícios** (identificadores fixos, ministério achado pelo nome como no seed dos informativos): geral publicado só com texto (com título, itálico, lista e link), geral publicado com capa e bloco de fotos (JPEG mínimo válido), de ministério publicado com bloco de vídeo (identificador fictício, sem pré-visualização), um rascunho e um arquivado. Datas relativas a `now()`.
- [X] T034 [US1] Rodar `npx supabase db reset`, `npx supabase test db`, `npm test`, `npm run test:integracao` e `npm run test:e2e -- estudos-leitura estudos-acesso` até ficarem verdes (passos 1 a 4, 8 e 9 do [quickstart.md](quickstart.md)). O passo 4 do quickstart vale aqui só para a parte do texto (vídeo e fotos entram nas Histórias 4 e 5).

**Ponto de verificação**: a leitura com acesso por linha está completa e provada nas três camadas para os 13 papéis; a História 1 pode ser entregue sozinha (o conteúdo ainda vem do seed).

---

## Fase 4: História 2 - Quem gerencia cria, edita, pré-visualiza e publica um estudo (Prioridade: P1)

**Objetivo**: criar rascunho, escopo certo para cada papel, título, resumo e blocos de texto reordenáveis, prévia, publicar e editar com "editado em", salvamento atômico, nada perdido em falha e aviso ao sair. **Também** a função `salvar_estudo` completa (com vídeo e imagens) e seus testes de banco.

**Teste Independente**: um líder (e um administrador) cria um estudo com dois blocos de texto, reordena, vê a prévia, publica e edita; com a conta de membro conferir que aparece na lista e na leitura; um líder de outro ministério e um membro comum não conseguem criar nem alterar.

### Testes da História 2 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T035 [P] [US2] Escrever `supabase/tests/098_gestao_permissoes_estudos.test.sql` (pgTAP): [matriz §4](contracts/matriz-permissoes.md) para **3 operações** (`salvar_estudo` criando, `salvar_estudo` atualizando e `guardar_imagem_pendente_estudo`) × escopos G, X e Y × os 13 atores: quem não gerencia o escopo recebe `sem_permissao` e **nada muda** (contagem antes e depois em `estudos`, `blocos_estudo`, `imagens_estudo` e `imagens_pendentes_estudo`); `nao_encontrado` só para ADM, `sem_permissao` para os demais com id inexistente; guardar pendente é permitido a ADM, LX, LY e LXY e recusado aos demais; `ministerios_para_estudo` devolve só os ministérios **ativos** que a pessoa gerencia (ADM: todos os ativos; LXY: X e Y; Z desativado nunca); `anon` não executa nada. A `guardar_imagem_pendente_estudo` não tem escopo: vale para quem gerencia **algum** escopo.
- [X] T036 [P] [US2] Escrever `supabase/tests/099_salvar_estudo.test.sql` (pgTAP) com relógio fixo: criar gera **rascunho** com `criado_por`, sem `publicado_em` e sem `editado_em` (nunca em criação); **E1** um bloco inválido no meio do JSON não grava **nada** (título, outros blocos, imagem pendente: contagens iguais antes e depois); **E2** a ordem do array é a ordem do estudo, reordenar e remover blocos mantém posições 1…n sem buracos e **mantém o `id`** dos blocos; **E9 (parte)**: atualizar rascunho nunca publicado (sem `publicado_em`) não grava `editado_em`, e atualizar estudo **com `publicado_em` preenchido, em qualquer estado** (publicado, rascunho despublicado e arquivado) grava; **E11** salvar rascunho sem blocos é permitido; **E13** `p_ministerio` diferente na atualização → `escopo_imutavel`; **E14** os textos hostis da 007 → `texto_invalido`; **E15** `video_id` fora de 11 caracteres válidos → `video_invalido`, título de vídeo vazio ou com mais de 100 também; `titulo_invalido` (vazio, só espaços, 121), `resumo_invalido` (301); `limite_blocos` (31); `blocos_invalidos` (id repetido, tipo desconhecido, campo de outro tipo, bloco `fotos` sem foto, `id` de bloco que já é de **outro estudo**); criar em ministério desativado → `ministerio_inativo`; duas gravações seguidas: vale a última.
- [X] T037 [P] [US5] Escrever `supabase/tests/100_imagens_estudo.test.sql` (pgTAP): **E3** foto sem descrição (ou só espaços) e capa sem descrição → `descricao_obrigatoria`, descrição de 201 caracteres e legenda de 151 também recusadas; **E4** não JPEG, acima do teto (500 KB; pré-visualização 150 KB; miniatura 60 KB), capa sem miniatura, miniatura em foto, largura ou altura fora de 1 a 4000 → `imagem_invalida`; **E5** 21 fotos contando a capa → `limite_fotos`, 51 pendentes → `limite_pendentes`; **E6** pendente de **outra pessoa**, pendente inexistente e imagem de **outro estudo** → `imagem_nao_encontrada` e nada é movido; **E7** foto removida do bloco, capa trocada e bloco removido apagam a(s) imagem(ns) (contagem); **E8** pendentes com mais de 24 h são apagadas ao guardar outra imagem e ao salvar, e as recentes não; mover a pendente cria a linha em `imagens_estudo` com o papel certo, apaga a pendente e preserva os bytes; foto só em bloco `fotos` e pré-visualização só em bloco `video` (`blocos_invalidos` nos demais); a descrição da pré-visualização é o título do vídeo.
- [X] T038 [P] [US2] Escrever `tests/unit/editor-estudo.test.ts` (**vermelho**): as ações puras do editor (`adicionar` texto, vídeo e fotos com identificador novo; `mover` para cima e para baixo, **sem efeito** no primeiro e no último; `remover`; `editarTexto`; `moverFoto`, `removerFoto`; marca de **alterado** só quando algo mudou e limpa depois de salvar) e `montarPayload` (o JSON de [contracts/banco-rpc.md](contracts/banco-rpc.md): a ordem do array é a ordem da tela, ids mantidos).
- [X] T039 [P] [US2] Escrever `tests/e2e/estudos-criar-publicar.spec.ts` (Playwright, celular): escopo já definido para líder de um só ministério, escolha para quem lidera dois, "Da igreja" ou qualquer ministério ativo para o administrador; título ou resumo vazios recusam com mensagem junto do campo; o **lembrete de não incluir dados pessoais** aparece; blocos de texto com os botões **Título**, **Negrito**, **Itálico**, **Lista** e **Link**; **Subir** e **Descer** trocam os blocos (o primeiro não oferece Subir, o último não oferece Descer) e **Remover** pede confirmação; bloco de texto vazio recusa e indica qual; script colado fica **inerte** na prévia e na leitura; **Salvar e ver a prévia** mostra item e página como o leitor veria, com a faixa de prévia; **Salvar e publicar** faz o estudo aparecer a um membro; editar publicado mostra "editado em" ao leitor; rascunho nunca publicado, depois publicado, **não** mostra "editado em"; **Salvar** desabilitado sem alteração; escopo só leitura na edição; **falha ao salvar** (`page.route` derrubando a requisição) mantém título, resumo e blocos na tela com a mensagem de [contracts/rotas.md](contracts/rotas.md), e tentar de novo funciona; **aviso ao sair com alteração** ao fechar a aba (`beforeunload`), ao clicar em um link do app e ao usar Voltar do navegador, e sem aviso quando não há alteração.

### Implementação da História 2

- [X] T040 [US2] Criar `supabase/migrations/20261204120003_estudos_escrita.sql` conforme [contracts/banco-rpc.md](contracts/banco-rpc.md): `exigir_gestor_estudo(p_id)` (**confere permissão antes** de travar a linha com `for update`; `nao_encontrado` só para ADM), `ministerios_para_estudo()`, `guardar_imagem_pendente_estudo` (confere JPEG, tetos, dimensões, limite de 50, e apaga pendentes com mais de 24 h) e `salvar_estudo` com **todos** os efeitos da especificação (criar e atualizar atomicamente, blocos por `id` com posições sem buracos, mover pendentes, manter, atualizar e apagar imagens que deixaram de ser citadas, `capa_id` e `capa_alt`, `editado_em` só na atualização de estudo com `publicado_em` preenchido, em qualquer estado, limpeza das pendentes antigas). Cada `raise exception` com o código estável do contrato. T035, T036 e T037 passam.
- [X] T041 [US2] Criar `supabase/migrations/20261204120004_estudos_publicar.sql` com `publicar_estudo(p_id)`: só de rascunho (`transicao_invalida`), ao menos um bloco (`estudo_sem_blocos`), ministério ativo (`ministerio_inativo`), grava `publicado_em` **só se nulo**. Os testes dele são os casos de `publicar_estudo` do `101` e do `105` (T051 e T050), que são **escritos antes desta tarefa** (veja a nota deles): ficam vermelhos até esta migração.
- [X] T042 [P] [US2] Criar `src/lib/estudos/editor.ts` (lógica **pura** dos blocos: tipos do estado, as ações de T038, `montarPayload`, marca de alterado). Sem React e sem acesso ao navegador. T038 passa.
- [X] T043 [P] [US2] Ajustar `src/components/EditorTexto.tsx` para aceitar `titulos` e `italico` (botões **Título**, que insere `## ` no início da linha, e **Itálico**, que envolve a seleção com `*`; ambos desligados por padrão, de modo que o formulário de informativos não muda) e criar `src/components/BlocoTextoEditor.tsx` (usa o editor com os cinco botões, contador de 10.000 e erro ligado ao campo por `aria-describedby`).
- [X] T044 [US2] Acrescentar a `src/lib/estudos/consultas.ts` `lerEstudoParaGestao(id)` (estudo, blocos e metadados de imagem em **qualquer estado**, lidos com a sessão: a RLS decide) e `listarMinisteriosParaEstudo()` (chama `ministerios_para_estudo`).
- [X] T045 [US2] Criar `src/app/(app)/estudos/gerenciar/acoes.ts` (`"use server"`) com `salvarEstudo` (valida a forma com T013, **limpa os textos** com `limparTexto`, chama `salvar_estudo`, traduz o erro com T014, `revalidatePath` de `/estudos`, `/estudos/arquivados`, `/estudos/gerenciar`, `/estudos/[id]` e `/inicio`; devolve `{ ok: true, id }` ou `{ ok: false, erro }`) e `mudarEstado` com a ação `publicar` (as outras entram na T056).
- [X] T046 [P] [US2] Criar `src/components/AvisoSair.tsx` (componente de cliente: com `alterado` verdadeiro registra `beforeunload`, intercepta cliques em links internos e usa uma entrada sentinela no histórico para o Voltar; a confirmação é um `<dialog>` com **Continuar editando** e **Sair sem salvar**; sem alteração não faz nada).
- [X] T047 [US2] Criar `src/components/FormularioEstudo.tsx` e `src/components/EditorBlocos.tsx` (componentes de cliente, estrutura de [contracts/rotas.md](contracts/rotas.md) "Editor": lembrete de privacidade, escopo, título e resumo com contadores, lista de blocos em cartões numerados com **Subir**, **Descer** (nome acessível "Subir bloco 3, texto") e **Remover** com confirmação, botão **Adicionar texto**, ações **Salvar**, **Salvar e ver a prévia** e **Salvar e publicar**; estado em `useReducer` sobre `editor.ts`; **nunca descarta o estado** em erro; **Salvar** desabilitado sem alteração; usa `AvisoSair`). O registro de tipos de bloco deve permitir acrescentar vídeo (T065) e fotos (T075) sem reescrever.
- [X] T048 [US2] Criar as páginas `src/app/(app)/estudos/gerenciar/novo/page.tsx` (escopos de `listarMinisteriosParaEstudo`; administrador também "Da igreja"), `src/app/(app)/estudos/gerenciar/[id]/page.tsx` (editor com escopo **só leitura**; ações de estado entram na T057) e `src/app/(app)/estudos/gerenciar/[id]/visualizar/page.tsx` (a prévia: **os mesmos** `ItemEstudo` e `LeituraEstudo` dos leitores, com a faixa "Prévia: os leitores ainda não veem" quando não publicado e o botão **Voltar a editar**).
- [X] T049 [US2] Rodar `npx supabase db reset`, `npx supabase test db` (098, 099 e 100 verdes; 101 e 105 verdes só nos casos de `publicar_estudo`), `npm test` e `npm run test:e2e -- estudos-criar-publicar` até ficarem verdes (passos 10, 11, 15 a 20 do [quickstart.md](quickstart.md), só com blocos de texto).

**Ponto de verificação**: quem gerencia cria, edita, pré-visualiza e publica estudos de texto; o salvamento é atômico e provado no banco, inclusive para vídeo e imagens (a interface desses dois vem nas Histórias 4 e 5).

---

## Fase 5: História 3 - Gerenciar estudos: publicar, despublicar, arquivar, desarquivar e excluir (Prioridade: P1)

**Objetivo**: a tela "Gerenciar estudos" com filtros e ações por estado, as quatro funções restantes de estado e a exclusão definitiva com confirmação.

**Teste Independente**: com estudos em todos os estados, conferir a lista, os filtros e cada ação com contas de administrador e de líder.

### Testes da História 3 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T050 [P] [US3] Escrever `supabase/tests/105_gestao_permissoes_estado_estudos.test.sql` (pgTAP): [matriz §4](contracts/matriz-permissoes.md) para **5 operações** (`publicar_estudo`, `despublicar_estudo`, `arquivar_estudo`, `desarquivar_estudo`, `excluir_estudo`) × escopos G, X e Y × os 13 atores, no estado de partida certo de cada operação: quem não gerencia recebe `sem_permissao`, **nada muda** (conferido por contagem e por `situacao`), e o controle positivo prova que a mesma operação funciona para quem gerencia. **Escrever este arquivo inteiro antes do T041** (ainda na História 2), vermelho: os casos de `publicar_estudo` passam com o T041 e o restante com o T054. Conferir também que `anon` não executa nenhuma das 5 funções.
- [X] T051 [P] [US3] Escrever `supabase/tests/101_ciclo_estudos.test.sql` (pgTAP) com relógio fixo: **E10** `publicado_em` é gravado na primeira publicação e **mantido** ao despublicar, publicar de novo, arquivar e desarquivar; **E9** `editado_em` não muda em criar, publicar, despublicar, arquivar e desarquivar; **E11** publicar sem blocos → `estudo_sem_blocos`; **E12** transições fora da tabela (publicar um publicado, arquivar um rascunho, desarquivar um publicado, despublicar um arquivado...) → `transicao_invalida` e nada muda; publicar e desarquivar em ministério desativado → `ministerio_inativo`; excluir apaga o estudo e, em cascata, **blocos, capa, fotos e pré-visualização** (contagem zero nas três tabelas); excluir estudo inexistente → `nao_encontrado` (ADM) ou `sem_permissao`. **Escrever este arquivo inteiro antes do T041** (ainda na História 2), vermelho: os casos de `publicar_estudo` passam com o T041 e o restante com o T054.
- [X] T052 [P] [US3] Escrever `tests/integration/estudos-salvar-concorrente.test.ts` (Vitest, sessões reais, estilo de `tests/integration/informativos-fixados-concorrentes.test.ts`): **E20** duas gravações simultâneas de `salvar_estudo` do mesmo estudo com blocos e imagens diferentes terminam com o conteúdo **inteiro de uma delas** (nunca blocos de uma e imagens da outra), sem erro de trava; `salvar_estudo` e `publicar_estudo` simultâneos deixam um estado válido (publicado com `publicado_em` e blocos íntegros); duas publicações simultâneas: uma vence e a outra recebe `transicao_invalida`.
- [X] T053 [P] [US3] Escrever `tests/e2e/estudos-gestao.spec.ts` (Playwright, celular): administrador vê todos os estudos em qualquer estado; líder de X e Y vê só os de X e Y; cada item mostra título, escopo, estado (**ícone + texto**), data e as ações do estado (rascunho: editar, publicar, excluir; publicado: editar, voltar a rascunho, arquivar, excluir; arquivado: editar, desarquivar, excluir); filtros por escopo e por estado **combinados**; **Voltar a rascunho** tira o estudo da lista dos leitores; **Arquivar** o move para "Arquivados"; **Desarquivar** o devolve mantendo a data de publicação; **Excluir** pede confirmação dizendo que **não pode ser desfeito** e, se publicado, **sugere arquivar**; cancelar não muda nada; depois de excluir, o endereço do estudo e o das imagens não existem mais; líder de X por endereço direto em estudo geral ou de outro ministério é barrado; participante comum não vê a tela e é redirecionado; lista de gestão longa com **Carregar mais**. Inclui falha de rede (`page.route` abortando a ação) em publicar, arquivar e excluir: mensagem em português e estado do estudo inalterado.

### Implementação da História 3

- [X] T054 [US3] Criar `supabase/migrations/20261204120005_estudos_estados.sql` com `despublicar_estudo`, `arquivar_estudo`, `desarquivar_estudo` e `excluir_estudo` conforme [contracts/banco-rpc.md](contracts/banco-rpc.md) (todas por `exigir_gestor_estudo`; transições da tabela de estados; `desarquivar` exige ministério ativo; `despublicar` mantém `publicado_em`). T050 e T051 passam.
- [X] T055 [US3] Acrescentar a `src/lib/estudos/consultas.ts` `listarEstudosGestao({ escopo, estado, limite })`: lê `estudos_leitura` filtrando **`gerenciavel = true`**, com os filtros combináveis e a mesma técnica de "pedir um a mais".
- [X] T056 [US3] Completar `src/app/(app)/estudos/gerenciar/acoes.ts`: `mudarEstado` com `despublicar`, `arquivar` e `desarquivar` e `excluirEstudo` (redireciona à lista de gestão com aviso); criar `src/components/AcoesEstudo.tsx` (botões por estado, alvo ≥ 44 px, reaproveitando `AcaoComConfirmacao` para excluir, com o texto de irreversibilidade e a sugestão de arquivar quando publicado) e `src/components/FiltroGestaoEstudos.tsx` (reaproveitar `FiltroGestao.tsx` se ele for genérico; senão criar o equivalente para escopo e estado).
- [X] T057 [US3] Criar `src/app/(app)/estudos/gerenciar/page.tsx` (lista de gestão com título, escopo, estado, data, ações e **Carregar mais**; botão **Novo estudo**), mostrar `AcoesEstudo` na página de edição `[id]`, e em `src/lib/auth/permissoes.ts` acrescentar o atalho **Gerenciar estudos** a `atalhosPorPapel` (para administrador e líder), ajustando `tests/unit/permissoes.test.ts` e os testes de início que listam os atalhos.
- [X] T058 [US3] Rodar `npx supabase db reset`, `npx supabase test db` (101 e 105 verdes), `npm test`, `npm run test:integracao` e `npm run test:e2e -- estudos-gestao estudos-criar-publicar` até ficarem verdes (passos 19 a 22 do [quickstart.md](quickstart.md)).

**Ponto de verificação**: as três histórias P1 estão completas; a liderança cria, publica e gerencia estudos de texto. É o produto utilizável.

---

## Fase 6: História 4 - Vídeos do YouTube dentro de um estudo (Prioridade: P2)

**Objetivo**: o bloco de vídeo, da validação do link à reprodução, com **nenhum contato com o YouTube pelo aparelho do leitor antes do toque**.

**Teste Independente**: criar um estudo com um bloco de vídeo (links válidos, inválidos e de outros sites) e conferir a prévia, a leitura por um leitor e o comportamento ao tocar.

### Testes da História 4 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T059 [P] [US4] Escrever `tests/unit/youtube.test.ts` (**vermelho**): `extrairIdYoutube` aceita todos os formatos da tabela de [contracts/rotas.md](contracts/rotas.md) (inclusive com tempo de início, lista e `?si=`) e **recusa** domínio parecido (`youtube.com.exemplo.com`, `exemployoutube.com`), `http`, canal, lista, página inicial, texto que não é link, id com 10 ou 12 caracteres ou com caractere inválido e entradas hostis (`javascript:`, espaços, quebras de linha); `consultarOembed` com `fetch` simulado: `200` → título; `404`, `401` e `403` → `indisponivel`; `5xx`, tempo esgotado e queda de rede → `inconclusivo`; resposta com tamanho acima do limite → `inconclusivo`; `baixarPrevia`: `maxresdefault` até 150 KB é usada, acima de 150 KB ou `404` cai para `mqdefault`, resposta sem a assinatura `FF D8 FF` é recusada, sem nenhuma imagem devolve "sem prévia"; o host e os caminhos vêm do código (ou das variáveis `YOUTUBE_OEMBED_URL` e `YOUTUBE_IMAGENS_URL`), **nunca** do que a pessoa digitou; redirecionamento para outro host não é seguido.
- [X] T060 [P] [US4] Criar o **servidor falso de YouTube** `tests/e2e/apoio/youtube-falso.ts` (servidor HTTP de Node, sem dependências): responde `/oembed` e `/vi/<id>/<nome>.jpg` como o YouTube, com identificadores inventados de 11 caracteres para cada resposta (vídeo normal com título, `404`, `401`, erro `500`, sem `maxresdefault`) e um ponto de controle (`/__estado`) para **mudar a resposta de um vídeo durante o teste** (vídeo removido depois de publicado). Em `playwright.config.ts`, subir o servidor como segundo `webServer` e definir `YOUTUBE_OEMBED_URL` e `YOUTUBE_IMAGENS_URL` para ele no ambiente do app (também no build de produção do CI: conferir que o `npm run start` herda as variáveis).
- [X] T061 [P] [US4] Escrever `tests/e2e/estudos-video.spec.ts` (Playwright, celular, com o servidor falso): **autor**: link de outro site, de canal e texto que não é link são recusados com a mensagem de [contracts/rotas.md](contracts/rotas.md); link válido (formatos diferentes) preenche o título e mostra a prévia antes de salvar; vídeo inexistente (`404`), não incorporável (`401`) e verificação sem resposta (`500`) mostram cada um a sua mensagem e **não deixam adicionar**; título do vídeo vazio recusa ao salvar; trocar o link atualiza a prévia; **leitor**: o bloco mostra título, imagem e botão **Assistir** em 16:9 na largura da tela, mais o aviso "Este vídeo é exibido pelo YouTube."; ao tocar, nasce o `<iframe>` com `src` de `youtube-nocookie.com/embed/<id>`, `title`, `allow`, `referrerpolicy` e `sandbox` conforme [contracts/rotas.md](contracts/rotas.md); com o vídeo **removido depois da publicação** (servidor falso muda), o toque mostra "Este vídeo não está mais disponível no YouTube." e o link **Tentar abrir no YouTube**, e o resto do estudo segue intacto; verificação **inconclusiva** (`500`) ainda cria o `<iframe>`; com vários vídeos, tocar em um **não** carrega os outros; a ação de verificar recusa quem não pode ler o estudo (resposta igual à de vídeo removido).
- [X] T062 [P] [US4] Escrever `tests/e2e/estudos-privacidade.spec.ts` (Playwright, **E22**, CS-006 e CS-010): ouvir todas as requisições da página (`page.on('request')`); ler um estudo com 3 vídeos e **não tocar**: **nenhuma** requisição a hosts `youtube.com`, `youtube-nocookie.com`, `ytimg.com`, `googlevideo.com` nem `google.com`; a lista de estudos também nenhuma; após tocar em um, a **única** requisição nova a esses hosts é a do `<iframe>` do vídeo escolhido; a página não carrega nenhum script de terceiros; e nenhuma requisição de "registro de leitura" (nenhum POST ao abrir um estudo além das ações do próprio app).

### Implementação da História 4

- [X] T063 [US4] Criar `src/lib/estudos/youtube.ts` (**só servidor**, sem importar nada de cliente): `extrairIdYoutube(url)`, `consultarOembed(id)` → `{ situacao: "disponivel", titulo } | "indisponivel" | "inconclusivo"`, `baixarPrevia(id)` (ordem `maxresdefault` ≤ 150 KB, depois `mqdefault`; confere assinatura JPEG e tamanho; "sem prévia" se nenhuma) e `urlDoVideo`/`urlDeIncorporacao`. Host fixo no código, com as duas variáveis de ambiente como **único** meio de trocá-lo (para testes); tempo limite de 5 s com `AbortSignal`, `redirect: "error"` e limite de tamanho da resposta. Comentários explicando a privacidade (decisões 6 e 7 do research). T059 passa.
- [X] T064 [US4] Acrescentar a `src/app/(app)/estudos/gerenciar/acoes.ts` a ação `consultarVideo(url)`: confere que a pessoa gerencia algo (o banco confere de novo), extrai o id, consulta o oEmbed, baixa a prévia e a guarda como pendente com papel `previa_video` por `guardar_imagem_pendente_estudo`; devolve `{ videoId, titulo, previaId, previaDataUrl }` ou o erro com a mensagem fixa do contrato (link inválido, não encontrado, sem resposta).
- [X] T065 [P] [US4] Criar `src/components/BlocoVideoEditor.tsx` (campo do link com rótulo, botão **Verificar**, estado "Verificando…", prévia, campo do **título do vídeo** preenchido pelo YouTube e editável, contador de 100, erros ligados ao campo) e registrar o tipo `video` e o botão **Adicionar vídeo** em `EditorBlocos.tsx`, `editor.ts` e `montarPayload` (o `previa_id` entra no JSON).
- [X] T066 [US4] Criar `src/app/(app)/estudos/acoes.ts` (`"use server"`) com `verificarVideoParaAssistir(estudoId, blocoId)`: lê o bloco **com a sessão da pessoa** (RLS: sem permissão, bloco que não é de vídeo ou inexistente → `indisponivel`, sem distinguir), consulta o oEmbed e devolve `disponivel`, `indisponivel` ou `inconclusivo`.
- [X] T067 [US4] Criar `src/components/BlocoVideo.tsx` (componente de cliente: cartão 16:9 de largura total com a imagem guardada pelo app (rota de imagem, `loading="lazy"`) ou fundo neutro, título e botão **Assistir** ≥ 44 px, aviso "Este vídeo é exibido pelo YouTube."; ao tocar: "Carregando…", chama `verificarVideoParaAssistir` e então cria o `<iframe>` ou mostra a mensagem com o link, exatamente como em [contracts/rotas.md](contracts/rotas.md)) e desenhá-lo em `LeituraEstudo.tsx` (e na prévia, que usa o mesmo componente).
- [X] T068 [US4] Rodar `npx supabase db reset`, `npm test`, `npm run test:e2e -- estudos-video estudos-privacidade estudos-leitura` até ficarem verdes (passos 5, 6, 12 e 26 do [quickstart.md](quickstart.md); o 26 só em aparelho real, na T091).

**Ponto de verificação**: estudos com vídeo funcionam de ponta a ponta, e ler um estudo não contata o YouTube antes do toque (provado por teste).

---

## Fase 7: História 5 - Fotos e capa dentro de um estudo (Prioridade: P2)

**Objetivo**: capa e blocos de fotos, com descrição obrigatória, redução no navegador, envio em sequência sem perder nada em falha e ampliação acessível para o leitor. (Os testes de banco estão no `100`, T037.)

**Teste Independente**: anexar fotos de tipos e tamanhos diferentes a um estudo, conferir as recusas, a redução e a leitura com ampliação por um leitor.

### Testes da História 5 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T069 [P] [US5] Escrever `tests/unit/imagem-estudos.test.ts` (**vermelho**): constantes de limite (foto e capa 500 KB, miniatura 60 KB, pré-visualização 150 KB, alvo 200 KB, miniatura 40 KB, 20 fotos, 10 MB de arquivo original), `conferirArquivoOriginal` (JPEG, PNG e WebP aceitos; PDF, GIF e vazio recusados com a mensagem do contrato; mais de 10 MB recusado) e o novo parâmetro de `reduzirImagem` (alvo próprio e "sem miniatura") nas partes puras (`escolherQualidade`, `calcularDimensoes`).
- [X] T070 [P] [US5] Escrever `tests/unit/salvar-cliente.test.ts` (**vermelho**): a orquestração do botão Salvar com as ações **simuladas**: envia as imagens novas **uma por vez e em ordem**, só chama `salvarEstudo` depois de todas; falha no envio da 2ª imagem **não** chama `salvarEstudo` e devolve o erro; o estado devolvido guarda os identificadores das imagens que **já subiram**, e a nova tentativa **não reenvia** essas; `imagem_nao_encontrada` do banco reenvia as imagens afetadas **uma vez** e tenta salvar de novo; falha de rede vira a mensagem de "Sem conexão..." sem perder nada; sucesso devolve o `id` e limpa a marca de alterado.
- [X] T071 [P] [US5] Escrever `tests/e2e/estudos-fotos.spec.ts` (Playwright, celular): foto sem descrição é recusada com a explicação "serve a quem usa leitor de tela" e nada se perde; arquivo `.pdf` é recusado com a mensagem de formato; foto de ~10 MB é aceita e **guardada com no máximo 500 KB** (consulta ao banco; CS-005) e continua legível; a tela explica o limite de 20 fotos e recusa a 21ª; **Subir**/**Descer** e **Remover** nas fotos do bloco; capa com descrição obrigatória, **Trocar** e **Remover** (a antiga deixa de existir); falha em um envio mantém tudo na tela e a nova tentativa **não** reenvia o que já foi; **leitor**: o texto aparece primeiro e as fotos chegam depois **sem a página pular** (altura reservada); cada foto com `alt` e legenda; tocar abre a ampliação com **Fechar**, **Próxima**, **Anterior** (a primeira não oferece Anterior, a última não oferece Próxima), `Esc` e setas do teclado, o foco **volta à foto de origem**, a navegação percorre as fotos do estudo todo; a ampliação cabe inteira em tela girada; o endereço de uma foto de estudo que o leitor não pode ler dá 404.

### Implementação da História 5

- [X] T072 [US5] Ajustar `src/lib/informativos/imagem.ts`: `reduzirImagem(arquivo, { alvoLeitura?, comMiniatura? })` com os **valores padrão iguais aos de hoje** (os testes da 007 continuam verdes) e criar `src/lib/estudos/imagem.ts` com as constantes de estudos (alvo de 200 KB, tetos, 20 fotos) e o preparo de foto e de capa. T069 passa.
- [X] T073 [US5] Acrescentar a `src/app/(app)/estudos/gerenciar/acoes.ts` a ação `enviarImagem(formData)`: confere papel (`capa` ou `foto`), assinatura JPEG, tetos e dimensões (de novo no servidor), chama `guardar_imagem_pendente_estudo` (convertendo para `\x…`) e devolve o identificador; cada chamada leva **uma** imagem (a capa leva as duas versões).
- [X] T074 [US5] Criar `src/lib/estudos/salvar-cliente.ts` (a orquestração de T070, com as ações injetadas para poder ser testada sem navegador) e usá-la no botão **Salvar** de `FormularioEstudo.tsx`. T070 passa.
- [X] T075 [P] [US5] Criar `src/components/CampoCapa.tsx` (escolher, prévia, **descrição obrigatória** com a explicação, **Trocar**, **Remover**; baseado em `CampoImagem.tsx`) e `src/components/BlocoFotosEditor.tsx` (**Adicionar fotos** com seleção múltipla; por foto: prévia, descrição obrigatória, legenda opcional com contador de 150, **Subir**/**Descer**/**Remover**; limites explicados antes e na recusa) e registrar capa, o tipo `fotos` e o botão **Adicionar fotos** em `EditorBlocos.tsx`, `editor.ts` e `montarPayload`.
- [X] T076 [P] [US5] Criar `src/components/GaleriaFotos.tsx` (componente de cliente com `<dialog>` aberto por `showModal()`: foto inteira, legenda, **Fechar**, **Anterior** e **Próxima** com nome acessível "Foto 2 de 7", `Esc`, setas, foco devolvido) e desenhar em `LeituraEstudo.tsx` os blocos de fotos (`<img>` com `loading="lazy"`, `decoding="async"`, `width` e `height` guardados, `alt` e legenda) e a **capa** no topo; a navegação da ampliação percorre as fotos do estudo todo na ordem.
- [X] T077 [US5] Em `next.config.ts`, fixar `serverActions.bodySizeLimit: "2mb"`, com comentário do porquê: o padrão de 1 MB não cobre o **pior caso do texto** de `salvar_estudo` (30 blocos × 10.000 caracteres, ≈ 1,2 MB em UTF-8, risco R1) e 2 MB continua bem abaixo dos 4,5 MB da Vercel; cada envio de imagem segue ≤ 0,6 MB. Confirmar com o teste do T013 e com as medidas do spike T005. Fazer isto **junto com o T045**, que é quando o `salvarEstudo` passa a existir (o T077 só registra a conferência final na História 5).
- [X] T078 [US5] Rodar `npx supabase db reset`, `npx supabase test db` (100 verde), `npm test` e `npm run test:e2e -- estudos-fotos estudos-leitura estudos-criar-publicar` até ficarem verdes (passos 7, 13, 14 e 25 do [quickstart.md](quickstart.md); o 25 só em aparelho real, na T091).

**Ponto de verificação**: estudos completos com texto, vídeo, fotos e capa; todas as regras de imagem provadas no banco e na tela.

---

## Fase 8: História 6 - Arquivados e mudanças de participação nos ministérios (Prioridade: P2)

**Objetivo**: a seção "Arquivados", e o acesso acompanhando entradas, saídas, mudanças de papel e a desativação de ministérios (inclusive o gatilho).

**Teste Independente**: arquivar estudos, mover pessoas entre ministérios e desativar um ministério.

### Testes da História 6 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T079 [P] [US6] Escrever `supabase/tests/102_mudancas_participacao_estudos.test.sql` (pgTAP) com relógio fixo: a [matriz §5](contracts/matriz-permissoes.md) **T1 a T10** (sair, entrar, rebaixar, promover, aprovar PEN, reaprovar REC, desativar, reativar, ADM despublica G2, ADM exclui X2): o mesmo estudo e a mesma pessoa, resultado diferente depois da mudança, nas quatro origens (estudo, visão, blocos, imagens); **T7**: desativar X arquiva X2, mantém X1 rascunho e X3 arquivado; publicar e desarquivar em X dão `ministerio_inativo`; **T8**: reativar não republica nada; **E19** excluir a conta de quem criou mantém o estudo; **regressão de `desativar_ministerio`**: continua cancelando pedidos de troca e escalas futuras, fechando consultas abertas e **arquivando informativos publicados**, é idempotente, e agora também arquiva os estudos publicados do ministério (risco R8).
- [X] T080 [P] [US6] Escrever `tests/e2e/estudos-arquivados.spec.ts` (Playwright, celular): a seção **Arquivados** mostra só o que a pessoa veria se estivesse publicado, do mais recente ao mais antigo, e abre os estudos; tem os mesmos filtros, busca e **Carregar mais** da lista principal (o filtro inclui ministério desativado com arquivados visíveis); sair de um ministério esconde seus estudos publicados e arquivados; entrar mostra os publicados na lista e os arquivados em Arquivados; desativar um ministério (pelo administrador, na tela) arquiva os estudos publicados dele e os rascunhos continuam rascunhos; publicar ou desarquivar nele mostra a mensagem de ministério desativado; reativar não republica, e desarquivar volta a funcionar; ex-líder não gerencia mais, mas lê se ainda participa.

### Implementação da História 6

- [X] T081 [US6] Criar `supabase/migrations/20261204120006_estudos_desativar_ministerio.sql`: função `estudos_ao_desativar_ministerio()` (`security definer`, `search_path = public`, interna) e o gatilho `after update of ativo on public.ministerios` que, quando `old.ativo` é verdadeiro e `new.ativo` é falso, faz `update public.estudos set situacao = 'arquivado' where ministerio_id = new.id and situacao = 'publicado'`. **Não** reescrever `desativar_ministerio`. Reativar não faz nada. T079 passa e **todo** o pgTAP existente continua verde.
- [X] T082 [US6] Criar `src/app/(app)/estudos/arquivados/page.tsx` (mesmo formato, busca, filtros e paginação da lista principal, com `arquivados: true`) e `listarMinisteriosDosArquivados()` em `src/lib/estudos/consultas.ts` (ministérios, inclusive desativados, que têm arquivados visíveis); acrescentar o link **Arquivados** à página `src/app/(app)/estudos/page.tsx`.
- [X] T083 [US6] Rodar `npx supabase db reset`, `npx supabase test db` **inteiro**, `npm run test:integracao` **inteiro** e `npm run test:e2e -- estudos-arquivados` até ficarem verdes (passo 23 do [quickstart.md](quickstart.md)); conferir que os testes de escalas, disponibilidade e informativos que desativam ministérios seguem verdes (R8).

**Ponto de verificação**: as seis histórias estão completas.

---

## Fase 9: Acabamento e transversais

**Objetivo**: acessibilidade, desempenho, cache, prova de que os testes de permissão pegam erros de verdade, documentação e fechamento.

- [X] T084 [P] Ajustar `tests/e2e/acessibilidade.spec.ts` (axe) para incluir `/estudos`, `/estudos/arquivados`, `/estudos/<id>` (com texto, vídeo e fotos, **e com a ampliação aberta**), `/estudos/gerenciar`, `/estudos/gerenciar/novo` (com um bloco de cada tipo) e a edição, em celular e computador, sem violações; conferir ordem dos títulos (`h1` único por tela, sem pular nível), foco visível, alvos ≥ 44 px, nomes acessíveis de **Subir**/**Descer**/**Remover**, e ausência de rolagem horizontal a 360 px.
- [X] T085 [P] Escrever `tests/e2e/estudos-desempenho.spec.ts` (Playwright, **CS-007**): criar **200 estudos publicados** pelo cliente de serviço (metade com capa) e conferir que `/estudos` fica utilizável em **≤ 3 s** com 10 itens e que **Carregar mais** traz os seguintes; e um estudo com **20 fotos e 3 vídeos** com o texto legível em **≤ 3 s**, sem nenhuma imagem de foto pedida antes de rolar até ela (carregamento tardio). **Antes de medir, limitar a rede** como um celular comum (Chromium: `context.newCDPSession(page)` e `Network.emulateNetworkConditions`, com os mesmos valores do perfil de `scripts/auditoria/` da 009: conferir lá), para a meta valer para "conexão móvel comum" (CS-007).
- [X] T086 [P] Conferir o **cache das imagens**: duas visitas seguidas à lista e ao estudo no mesmo navegador não repetem os downloads de capa nem de fotos (asserção sobre as requisições da segunda visita em `tests/e2e/estudos-leitura.spec.ts`), pois o limite de tráfego do plano gratuito depende disso (risco R4); registrar nas Notas o tamanho transferido de uma foto (hexadecimal × binário) com o que o spike T004 decidiu.
- [X] T087 Fazer o **teste do teste (sabotagem)** da [matriz](contracts/matriz-permissoes.md): numa branch ou stash descartável, (a) trocar `pode_ler_estudo` para devolver `true`, rodar `npx supabase test db` e `npm run test:integracao` e confirmar que **097, 102, `estudos-acesso-api` e `estudos-acesso` ficam vermelhos**; (b) trocar `pode_gerir_estudo` para `true` e confirmar **098, 105 e `estudos-gestao`** vermelhos; (c) tirar a checagem de conta aprovada (`papel_aprovado_atual() is null`) e confirmar que o caso de PEN e REC fica vermelho; (d) trocar a política de `imagens_estudo` por `using (true)` e confirmar que a leitura de imagens de **097** e a **E21** ficam vermelhas; (e) tirar a conferência de dono da pendente em `salvar_estudo` e confirmar **E6** vermelho. Descartar as sabotagens e registrar o resultado nas Notas.
- [X] T088 [P] Escrever `docs/decisions/0017-estudos-acesso-herdado-espera-de-imagens-e-video.md` (decisões 1, 4, 5, 6 e 7 do [research.md](research.md): acesso herdado do estudo, área de espera de imagens e salvamento atômico, imagens no Postgres com plano B e gatilho de 300 MB, vídeo consultado e guardado pelo servidor, o ponto jurídico da imagem de pré-visualização, o número de tráfego medido no R4; alternativas descartadas) no formato da `0014`.
- [X] T089 [P] Escrever `docs/decisions/0018-estudos-gatilho-ao-desativar-ministerio.md` (decisão 10: por que um gatilho em vez da quarta cópia de `desativar_ministerio`, o efeito de reativar e o teste de regressão).
- [X] T090 [P] Atualizar `docs/estrutura.md` (a linha **Estudos** nas tabelas das seções 1 e 2, a linha de "Para esta tarefa, leia isto" e o intervalo de pgTAP `097–105`), o `README.md` (lista de funcionalidades, `YOUTUBE_OEMBED_URL` e `YOUTUBE_IMAGENS_URL` só para testes, como rodar os testes novos) e o `CONTRIBUTING.md` se houver regra nova (por exemplo, "o servidor falso de YouTube sobe com o Playwright"); marcar o `Status` de [spec.md](spec.md) e de [plan.md](plan.md) como implementada e corrigir no `plan.md` a lista de migrações (seis) e de testes (`104_restricoes_estudos` e `105`). Conferir também `contracts/matriz-permissoes.md` §7 e a árvore do `plan.md` (corrigidos na análise: `salvar-cliente.ts`, `FiltroGestaoEstudos.tsx`, ajustes em `EditorTexto.tsx`); trocar em `spec.md` a premissa de limites "a confirmar no planejamento" por "confirmados no plano".
- [ ] T091 Rodar o roteiro completo de [quickstart.md](quickstart.md) (passos 1 a 26) com `npx supabase db reset` limpo e registrar os resultados em "Notas de implementação"; conferir em **aparelho real** (iPhone e Android) a foto da câmera (incluindo HEIC, risco R11), o vídeo tocando com o `sandbox` e o `referrerpolicy` escolhidos (**risco R3**), a barra do editor, o diálogo de ampliação e o botão Voltar com alterações (risco R6); fazer as medições da seção 5 do quickstart (tempos, tamanho guardado, `pg_total_relation_size` das 4 tabelas para o R5) e, se possível, o teste com 2 ou 3 líderes reais publicando o primeiro estudo (CS-011). Cronometrar o **CS-001**: criar e publicar, seguindo só a tela, um estudo com título, resumo, 1 bloco de texto, 1 vídeo e 3 fotos em **≤ 10 min**; registrar o tempo. Para as medições usar o perfil de celular de `scripts/auditoria/`. **(Parcial: o que dá para automatizar e medir foi feito; faltam os passos 25 e 26 em aparelho real, o CS-001 cronometrado e o CS-011, ver Notas.)**
- [X] T092 Limpeza: confirmar que nenhum arquivo dos spikes (T004 e T005) foi commitado, que o `seed.sql`, as migrações e os testes só têm dados **fictícios** (procurar nomes reais e e-mails reais com `git grep`), que `git status` não tem sobras e que `.specify/feature.json` aponta para esta funcionalidade.
- [ ] T093 Rodar `npm run lint`, `npm run typecheck`, `npm test`, `npx supabase test db`, `npm run test:integracao` e `npm run test:e2e` completos e corrigir o que falhar; conferir que **nenhuma célula** das tabelas da matriz (§3, §4, §5 e §6) ficou sem teste (cada linha mapeada a um arquivo e um número de teste, registrado nas Notas); conferir os requisitos RF-001 a RF-047 e os critérios CS-001 a CS-011 contra os testes e as medições; abrir o PR para `develop` com o contexto, a mudança, a motivação, os conceitos de teste explicados e o resultado da sabotagem (T087). Incluir na descrição do PR o checklist de acessibilidade e mobile das telas novas (quality gates da constituição). **(Parcial: tudo verde e o mapa está nas Notas; falta só abrir o PR, que espera o pedido do mantenedor.)**

---

## Dependências e ordem de execução

```text
Fase 1 (Preparação)
   └─▶ Fase 2 (Fundação)  ── bloqueia tudo
          └─▶ US1 Leitura (P1) 🎯 MVP ── acesso, visão, matriz de leitura
                 └─▶ US2 Criar/publicar (P1) ──┬─▶ US3 Gerenciar (P1)
                                               ├─▶ US4 Vídeos (P2)   ─┐
                                               ├─▶ US5 Fotos e capa (P2) ─┤
                                               └─▶ US6 Arquivados e participação (precisa de US1 e US3) ─┘
                                                                                  └─▶ Acabamento
```

- **US1** depende só da Fundação (e já entrega a leitura completa com o conteúdo do seed e da massa de teste).
- **US2** depende da US1 (migração de acesso, `pode_gerir_estudo`, visão, componentes de leitura para a prévia).
- **US3** depende da US2 (`salvar_estudo` e `publicar_estudo`).
- **US4** e **US5** dependem da US2 (`salvar_estudo` com blocos e imagens, o editor e o registro de tipos de bloco); são independentes entre si, mas **editam os mesmos arquivos** (`EditorBlocos.tsx`, `editor.ts`, `LeituraEstudo.tsx`, `acoes.ts`): fazer em sequência, ou em paralelo só combinando a ordem dos commits.
- **US6** depende da US1 (leitura) e da US3 (arquivar e desarquivar); a migração do gatilho só depende da Fundação, mas é testada com o resto.
- **Dentro de cada história**: testes (vermelhos) → migração → biblioteca → componentes → páginas/ações → rodar e verificar.
- A Fase 9 só começa com as histórias desejadas prontas; **T087 (sabotagem) e T093 (PR)** são sempre os últimos.

## Oportunidades de paralelismo

- **Fundação**: T006, T008, T009, T010, T012 a T016 em paralelo (arquivos diferentes); T007 só depois de T006 estar vermelho; T011 depois de T009 verde e T010 vermelho.
- **US1**: os testes T018 a T023 em paralelo (T020 e T023 precisam do apoio T021); componentes T024, T025 e T029 em paralelo com a migração T026.
- **US2**: todos os testes T035 a T039 em paralelo (arquivos diferentes); T042, T043 e T046 em paralelo com as migrações; T040 e T041 em sequência (mesmas funções de apoio).
- **US3**: T050 a T053 em paralelo; **US4**: T059 a T062 em paralelo (T061 e T062 precisam do servidor falso T060); **US5**: T069 a T071 em paralelo, e T075 com T076 em paralelo.
- **US6**: T079 e T080 em paralelo; a US6 pode ser feita por outra pessoa ou sessão logo depois da US3.
- **Acabamento**: T084 a T086 e T088 a T090 em paralelo.

## Estratégia de implementação

1. **MVP = Fundação + US1**: o app já mostra estudos (do seed) com **toda** a regra de acesso por linha provada nos 13 papéis. É o trecho de maior risco, por isso vem primeiro.
2. **Entrega 2 = US2 + US3**: a liderança cria, publica e gerencia estudos de texto; é o produto utilizável (as três histórias P1).
3. **Entrega 3 = US4 + US5**: vídeo e fotos, que concentram os riscos de privacidade (R2, R3), de espaço e de tráfego (R4, R5). Fazer a **US4 primeiro** (menor, e a privacidade é requisito de constituição) e a **US5** depois.
4. **Entrega 4 = US6**, o gatilho e os Arquivados.
5. **Acabamento** com a sabotagem dos testes de permissão antes de abrir o PR.
6. Um PR único da funcionalidade para `develop` (constituição: ajustes da mesma funcionalidade seguem no mesmo PR); commits pequenos por tarefa ou grupo de tarefas, em pt-BR e Conventional Commits.

## Notas de implementação

*(Preenchidas durante a implementação: resultado dos spikes T004 e T005, decisões tomadas pelas Notas, a sabotagem T087, o mapa de cobertura da matriz T093 e os resultados do roteiro T091.)*

### T004: spike do binário (risco R4), resultado

- O PostgREST **só** entrega bytes crus (`Accept: application/octet-stream`) quando a função devolve o domínio `"application/octet-stream"` (criado na 008). `select` direto em tabela e função que devolve `bytea` puro dão **406**.
- Imagem de ~400 KB: **400003 bytes** em binário contra **800023** em hexadecimal (metade do tráfego). Id inexistente: 200 com corpo vazio; sem token: 401.
- **Decisão (T026/T027/T028)**: a função `ler_imagem_estudo(p_estudo, p_imagem, p_tamanho)` (`security invoker`: a RLS de `imagens_estudo` decide) devolve o domínio; `lerImagemEstudo` usa `fetch` direto com o token da sessão (o `supabase-js` leria o corpo como texto e estragaria o binário). Corpo vazio = sem acesso ou inexistente: a rota dá o mesmo 404.

### T022 (a): rede derrubada, o que de fato acontece

- Com a rede derrubada por `page.route` ao tocar num estudo, o Next 16 tenta a navegação do cliente, falha e **cai para navegação completa**, que também falha: aparece a **página de erro do próprio navegador**, fora do app (verificado por experimento: `chrome-error://chromewebdata/`). O app não consegue mostrar mensagem nesse caso sem um modo offline (service worker), que está fora do escopo. A tela de erro global (`src/app/error.tsx`, com **Tentar de novo**) cobre falha de **leitura no servidor** e já tem teste (`erro-claro.spec.ts`).
- Por isso o item (a) virou o que é verificável: **"Carregar mais" mantém a rolagem** (`scroll={false}`), com teste em `estudos-leitura.spec.ts` (a rolagem fica exatamente igual antes e depois).

### US1 (leitura), resultado

- pgTAP 097 (58 testes) e 103 (45) verdes; suíte inteira de banco: 99 arquivos, 2199 testes. Vitest: 884. Integração dos estudos: 67. E2E: `estudos-leitura` e `estudos-acesso` (24 testes), `informativos-inicio`, `acessibilidade`, `papeis`, `informativos-leitura` verdes.
- O cartão **Estudos** da tela inicial substituiu o espaço reservado "Em breve"; o teste `informativos-inicio.spec.ts` foi ajustado.

### Resultado das histórias 2 e 3 (texto, criar, editar, publicar, gerir)

- **Verificação**: `tsc` e `eslint` limpos; `npm test` 901 verdes; `npm run test:integracao` 254 verdes (inclui `estudos-salvar-concorrente`: E20 com 5 rodadas); pgTAP 104 arquivos e 2432 testes verdes; e2e `estudos-*`, `informativos-inicio`, `informativos-gestao` e `acessibilidade` verdes (69).
- **T056**: `FiltroGestaoEstudos.tsx` **não foi criado**: `FiltroGestao.tsx` ficou genérico (props `base` e `rotuloGeral`) e a lista de estudos o usa direto. `excluirEstudo` devolve `{ ok }` e a tela navega para `/estudos/gerenciar?aviso=excluido` (em vez de `redirect()` no servidor), para tratar falha de rede na mesma ação que publicar e arquivar. O texto dos avisos fica em `src/lib/estudos/avisos.ts`.
- **T045**: `salvarEstudo` recebe um **objeto** (não `FormData`); o campo `bloco` do resultado traz a posição do bloco com problema, para a tela marcar junto dele. `serverActions.bodySizeLimit: "2mb"` já está em `next.config.ts` (decisão da T077).
- **T047**: o registro `TIPOS_DE_BLOCO` (em `EditorBlocos.tsx`) tem só `texto`; blocos de vídeo e fotos já salvos aparecem como cartões sem edição e **são mantidos como estão** ao salvar (nada se perde) até as T065 e T075.
- **T039**: o botão "N" do Next em desenvolvimento cobre o link "Início" da barra de baixo e rouba o toque; o teste de aviso ao sair dispara o clique no próprio link.


### Resultado da história 4 (vídeo)

- **Servidor falso de YouTube** (`tests/e2e/apoio/youtube-falso.ts`): o `playwright.config.ts` sobe **dois** servidores (o app e o falso) e passa ao app as variáveis que apontam o oEmbed e as miniaturas para o falso; o player (`youtube-nocookie.com`) é interceptado no navegador. Atenção ao reaproveitar um servidor de desenvolvimento já aberto: ele pode estar sem essas variáveis (por isso o `playwright.config.ts` não reaproveita servidor existente para o app).
- **Privacidade**: só o **servidor** fala com o YouTube (oEmbed e miniatura, guardada como `previa_video`); o aparelho do leitor só contacta o YouTube depois do toque em **Assistir** (teste `estudos-privacidade.spec.ts`).

### Resultado da história 5 (fotos e capa)

- **Verificação**: `tsc` e `eslint` limpos; `npm test` 996 verdes (inclui `imagem-estudos`, `salvar-cliente`, `trocarIdsDeImagens`); pgTAP 104 arquivos e 2432 testes verdes após `db reset`; e2e `estudos-fotos` (7), `estudos-leitura`, `estudos-criar-publicar`, `estudos-video`, `estudos-gestao` verdes (49).
- **T072**: `reduzirImagem(arquivo, { alvoLeitura?, comMiniatura?, alvoMiniatura? })` mantém os padrões da 007 e agora devolve também `largura` e `altura` da versão de leitura (o banco exige as medidas). `src/lib/estudos/imagem.ts` traz as constantes, `reduzirFoto` (200 KB, sem miniatura) e `reduzirCapa` (200 KB e miniatura de 40 KB).
- **T073/T074**: `enviarImagem(formData)` guarda **uma** imagem por chamada como pendente; `salvarComImagens` envia capa e fotos em ordem e só então chama `salvarEstudo` com os ids do servidor. Falha no meio não salva e **não reenvia** o que já subiu na nova tentativa; `imagem_nao_encontrada` reenvia as novas **uma** vez. Para isso `salvarEstudo` passou a devolver o `codigo` do banco. Depois de salvar, `trocarIdsDeImagens` (em `editor.ts`) troca os ids locais pelos do servidor.
- **T075**: o editor guarda as imagens novas em uma referência (`registrar`/`esquecer`, funções do `FormularioEstudo`, porque a regra do React não deixa alterar propriedade). O limite de 20 fotos conta a capa e é mostrado na tela (`vagas`).
- **T076**: a galeria fica **por bloco**, mas a ampliada passa por **todas** as fotos do estudo; ao chegar ao fim o foco passa ao outro botão (senão o botão desabilitado derrubava o foco e as setas do teclado paravam).
- **Isolamento do pgTAP**: os testes de vídeo e fotos deixam imagens **pendentes** no banco local; o `097_rls_estudos` (teste 44) espera exatamente 1. Rode `npx supabase db reset` antes do `test db` depois de uma bateria de e2e.

### Resultado da história 6 (arquivados e desativação de ministério)

- **Verificação**: `db reset` + pgTAP **105 arquivos, 2497 testes** verdes (o `102_mudancas_participacao_estudos` tem 65: T1 a T10, E19, o gatilho por UPDATE direto e a regressão de `desativar_ministerio`); integração 254 verdes; e2e `estudos-arquivados` (5) e os que desativam ministério (`ministerios-admin`, `visibilidade-escalas`, `visibilidade-ministerios`, `informativos-arquivados`, `acessibilidade`: 27) verdes. `tsc` e `eslint` limpos.
- **T081**: o gatilho `estudos_ao_desativar_ministerio` (`after update of ativo` com `when old.ativo is true and new.ativo is false`) arquiva os publicados na mesma transação, **venha a desativação da função ou de um UPDATE direto**; `desativar_ministerio` não foi reescrita. A regressão dos pedidos de troca, escalas futuras e consultas fica nos testes 013, 039 e 046 (a função é a mesma e eles seguem verdes).
- **T079**: a ordem das regras ao publicar um rascunho de ministério desativado que **tem blocos** dá `ministerio_inativo` (o `estudo_sem_blocos` só vem antes quando não há bloco); G3 não tem imagens (`vvvx` nas quatro origens).
- **T080**: o ministério não pode ficar sem líder, então o teste do ex-líder põe um segundo líder antes de rebaixar o primeiro (o rebaixamento sem ele falha em silêncio pelo gatilho da 002).

### Resultado do acabamento (T084 a T087)

- **T084 (axe)**: `acessibilidade.spec.ts` ganhou "telas de estudos": `/estudos`, `/estudos/arquivados`, a leitura de um estudo com texto, vídeo, capa e 3 fotos **e a foto ampliada aberta**, a gestão, o editor com um bloco de cada tipo, a edição, a prévia e o formulário com erro, em celular (412 px) e em computador (1280 px): sem violações, um `h1` por tela, títulos sem pular nível, nomes únicos de Subir/Descer/Remover por bloco, alvos de pelo menos 44 px nos campos e botões do editor, contorno de foco visível e sem rolagem horizontal. O de 360 px já está em `estudos-leitura`.
- **T085 (CS-007)**: com a rede limitada ao perfil de `scripts/auditoria/` (1,6 Mbps, 150 ms) e o cache vazio, no servidor de **produção** (`npm run build` + `CI=1 npx playwright test estudos-desempenho`): lista com 200 estudos, **10 itens em 1,2 s**; estudo com 20 fotos e 3 vídeos, **texto legível em 1,4 s**, e nenhuma foto de bloco pedida antes de rolar até ela. No servidor de desenvolvimento (pacotes sem minificar, compila ao navegar) deu 4,7 s e 5,7 s, por isso lá o orçamento tem folga (15 s) e o de 3 s vale no CI.
- **T086 (cache)**: a resposta das imagens traz `private, max-age=31536000, immutable`; na produção a 2ª visita à lista e ao estudo **não transfere nenhum byte** de imagem (o teste só confere isso na produção; no desenvolvimento há ~1 KB por imagem de revalidação). Tráfego de uma imagem de ~400 KB: **400 003 bytes em binário contra 800 023 em hexadecimal** (spike T004), e o binário é o que a rota usa.
- **T087 (sabotagem)**: cada sabotagem foi aplicada **só no banco local** (`create or replace` / política trocada, sem tocar em arquivos; o banco foi refeito com `db reset` no fim e o pgTAP voltou a 2497 verdes):

  | Sabotagem | Ficou vermelho |
  |-----------|----------------|
  | (a) `pode_ler_estudo` devolve `true` | pgTAP 097 (41 de 58) e 102 (16 de 65); integração `estudos-acesso-api` (42 de 67); e2e `estudos-acesso` (7 de 11) |
  | (b) `pode_gerir_estudo` devolve `true` | pgTAP 098 (15 de 26) e 105 (17 de 23); e2e `estudos-gestao` (2 de 8) |
  | (c) sem a checagem `papel_aprovado_atual() is null` | pgTAP 097 (8 falhas: PEN e REC) e 102 (1: T6); e2e `estudos-acesso` (1) |
  | (d) política de `imagens_estudo` com `using (true)` | pgTAP 097 (8); integração `estudos-acesso-api` (16); e2e `estudos-acesso` (7, incluindo a E21) |
  | (e) sem a conferência de dono da pendente em `salvar_estudo` | pgTAP 100 (8 de 65: a E6) |

  A (b) não derruba a integração (ela não exercita escrita por papéis), e está certo: a escrita é coberta por 098, 105 e `estudos-gestao`.

### T005: spike do envio e da redução (risco R1), resultado

O spike descartável não foi feito como rota temporária: as perguntas foram respondidas **com o código final** (nada para commitar ou apagar):

- **Texto**: o teste `validacao-estudos` ("pior caso de tamanho do envio") monta 30 blocos de 10.000 caracteres de 3 bytes e de 5.000 emojis de 4 bytes e mede o JSON do `salvar_estudo` (≈ 0,9 a 1,2 MB, acima dos 1 MB do padrão do Next e abaixo de 2 MB); por isso `serverActions.bodySizeLimit` é `"2mb"` (T077). Não foi enviado um corpo desse tamanho por uma Server Action real; o que se mediu é o tamanho do JSON.
- **Imagem**: cada `enviarImagem` leva **uma** imagem de ≤ 0,6 MB (foto de até 500 KB mais o `FormData`); nos e2e `estudos-fotos` ela passa pela Server Action com o limite de 2 MB. Uma imagem de ruído de classe 10 MB (pior caso para JPEG) sai do navegador com **193 a 203 KB** (alvo 200 KB, lado maior 1280 px); a miniatura da capa sai com **37 848 bytes** (alvo 40 KB, lado 320 px).

### Resultado do roteiro (T091), o que foi feito e o que NÃO foi

**Roteiro manual (quickstart §4) coberto por teste automático** (passo → arquivo): 1 a 4 → `estudos-leitura`; 5 e 6 → `estudos-privacidade` e `estudos-video`; 7 → `estudos-fotos` (galeria) e `acessibilidade`; 8 e 9 → `estudos-acesso`; 10 a 16 e 19 → `estudos-criar-publicar`, `estudos-video` e `estudos-fotos`; 17 (falha de rede, sem reenviar) → `estudos-fotos` e `salvar-cliente`; 18 (aviso ao sair) → `estudos-criar-publicar`; 20 a 22 → `estudos-gestao` e `estudos-arquivados`; 23 → `estudos-arquivados` e pgTAP 102; 24 → `acessibilidade`.

**Medições (quickstart §5)**, servidor de produção local e perfil de `scripts/auditoria/`:

| Medição | Resultado |
|---------|-----------|
| Foto de ~10 MB guardada | 193 a 203 KB (meta ≤ 500 KB, alvo ~200 KB) |
| Texto legível, estudo com 20 fotos e 3 vídeos | 1,4 s (meta ≤ 3 s) |
| Lista com 200 estudos, 10 itens | 1,2 s (meta ≤ 3 s) |
| Tráfego de uma imagem de ~400 KB | 400 003 bytes em binário contra 800 023 em hexadecimal |
| Tamanho das 4 tabelas (R5) | Logo depois da bateria e2e completa (que apaga o que cria): `estudos` 184 kB (2 linhas), `blocos_estudo` 88 kB (6), `imagens_estudo` 384 kB (3, imagens de teste minúsculas), `imagens_pendentes_estudo` 88 kB (6). Esses números dizem pouco (sobra só a massa pequena); o que vale é a estimativa por foto: ~200 KB cada, então os 500 MB do plano gratuito comportam ~2.500 fotos, ou ~125 estudos com 20 fotos, sem contar o resto do app |

**NÃO realizado (exige pessoas e aparelhos reais; fica para o mantenedor):**
- Passos 25 e 26: foto da câmera (incluindo **HEIC**, risco R11) e vídeo tocando com o `sandbox` e o `referrerpolicy` escolhidos (risco R3) em iPhone e Android; barra do editor, diálogo de ampliação e botão Voltar com alterações (R6) em aparelho real.
- **CS-001** (cronômetro humano: criar e publicar um estudo com texto, vídeo e 3 fotos em ≤ 10 min) e **CS-011** (2 ou 3 líderes reais publicando o primeiro estudo).

### Mapa de cobertura da matriz e dos critérios (T093)

Cada linha das tabelas da [matriz de permissões](contracts/matriz-permissoes.md) está em pelo menos um teste. Contagens do `db reset` limpo + `npx supabase test db` (105 arquivos, 2497 testes):

| Seção da matriz | Onde é testada (testes) |
|-----------------|-------------------------|
| §3 Leitura (13 atores × 10 recursos × 4 origens: tabela, visão, blocos, imagens) | pgTAP `097_rls_estudos` (58); integração `estudos-acesso-api` (67, pela API real); e2e `estudos-acesso` (11, telas e rota de imagem) |
| §3 O que a lista mostra (ordem, "Novo", nome do ministério, `gerenciavel`) | pgTAP `103_busca_e_visao_estudos` (45) |
| §4 Escrita (`salvar_estudo` criando e atualizando, `guardar_imagem_pendente_estudo`) × G, X, Y × 13 atores | pgTAP `098_gestao_permissoes_estudos` (26) |
| §4 Estado (publicar, despublicar, arquivar, desarquivar, excluir) × G, X, Y × 13 atores | pgTAP `105_gestao_permissoes_estado_estudos` (23); e2e `estudos-gestao` |
| §5 Mudanças no tempo T1 a T10 (mesmo estudo e mesma pessoa, resultado diferente depois) | pgTAP `102_mudancas_participacao_estudos` (65) |
| §6 E1, E2, E9, E11, E13, E14, E15 | pgTAP `099_salvar_estudo` (63); E14 também em `texto-estudo` (unitário) |
| §6 E3 a E8 | pgTAP `100_imagens_estudo` (80); E3 também em `estudos-fotos` |
| §6 E10 e E12 | pgTAP `101_ciclo_estudos` (41) |
| §6 E16 e E17 | pgTAP `103` e `104_restricoes_estudos` (55); E16 também em `estudos-acesso-api` |
| §6 E18 | pgTAP `103` e unitário `busca-estudos` |
| §6 E19 | pgTAP `102` |
| §6 E20 | integração `estudos-salvar-concorrente` |
| §6 E21 | integração `estudos-acesso-api` e e2e `estudos-acesso` |
| §6 E22 | e2e `estudos-privacidade` |

Critérios de sucesso: CS-002 e CS-009 → `estudos-leitura`, `estudos-gestao`, `estudos-criar-publicar`; CS-003 → matriz acima (097, 098, 102, `estudos-acesso-api`, `estudos-acesso`); CS-004 → `texto-estudo`, pgTAP 099 (E14), `estudos-leitura`; CS-005 → pgTAP 100 e `estudos-fotos` (a medida de 193 a 203 KB está no roteiro acima); CS-006 → `estudos-privacidade`; CS-007 → `estudos-desempenho` (medidas acima); CS-008 → `salvar-cliente`, `estudos-fotos`, pgTAP 099 (E1); CS-010 → pgTAP 104 (só as quatro tabelas esperadas, nenhuma coluna de leitor). **CS-001 e CS-011 dependem de pessoas e não foram verificados** (ver o roteiro T091). Os requisitos RF-001 a RF-047 têm teste nas camadas acima; os que só aparelho real prova (RF-032 em HEIC, RF-023 com o `sandbox` do YouTube) ficam nos passos 25 e 26.
