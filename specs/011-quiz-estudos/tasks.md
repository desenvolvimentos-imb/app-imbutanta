---

description: "Lista de tarefas da funcionalidade Quiz dos Estudos"
---

# Tarefas: Quiz dos Estudos

**Entrada**: documentos de design em `specs/011-quiz-estudos/`

**Pré-requisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Testes**: INCLUÍDOS e obrigatórios: **quiz, permissões e login são as áreas de teste obrigatório da constituição (princípio IV)**. Os testes são escritos **antes** da implementação e cada um deve ser visto **falhando (vermelho)** antes de a regra ser implementada (verde). O centro do plano é a **matriz de 13 papéis × 8 quizzes** de [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md) e as regras **Q1 a Q24**: nenhuma célula nem regra pode ser omitida.

**Organização**: tarefas agrupadas por história de usuário (ver [spec.md](spec.md)) para permitir implementar e testar cada uma de forma independente.

## Formato: `[ID] [P?] [História] Descrição`

- **[P]**: pode rodar em paralelo (arquivos diferentes, sem dependência de tarefa incompleta)
- **[USn]**: história de usuário a que a tarefa pertence
- Todo texto de código, comentários e commits em pt-BR (constituição VII); comentários explicam o porquê
- **Antes de escrever qualquer página, ação ou rota**, consultar o guia do Next.js 16 em `node_modules/next/dist/docs/` (regra do `AGENTS.md`): `params` e `searchParams` são `Promise`.
- **Dados só fictícios** ("Pessoa NN", `@teste.local`, perguntas inventadas): o repositório é público (ADR 0004).

## Convenções de caminho

Projeto único Next.js na raiz do repositório: `src/`, `supabase/`, `tests/`, `docs/` (estrutura em [plan.md](plan.md)).

**Migrações** (`<data e hora>_<nome>.sql`, nunca editar uma já criada). **Esta lista ajusta a divisão do plano para seguir a ordem das histórias** (oito migrações em vez de cinco): as funções são separadas pela história que as entrega, para cada história ser testável sozinha. Cada tarefa indica a sua:

| Arquivo | Conteúdo | Tarefa |
|---------|----------|--------|
| `20261205120001_quiz_tabelas.sql` | tipo `situacao_quiz`, 5 tabelas, restrições (FK composta do gabarito), índices, RLS ligada e tudo fechado | T007 |
| `20261205120002_quiz_acesso.sql` | políticas de leitura (`quizzes`, `perguntas_quiz`, `alternativas_quiz`, `tentativas_quiz` do dono), permissões (gabarito fechado) | T022 |
| `20261205120003_quiz_responder.sql` | `corrigir_quiz_interna`, `enviar_tentativa_quiz` | T023 |
| `20261205120004_quiz_escrita.sql` | `salvar_quiz`, `ler_quiz_para_edicao`, `corrigir_previa_quiz` | T038 |
| `20261205120005_quiz_publicar.sql` | `validar_quiz_para_publicar`, `publicar_quiz` | T039 |
| `20261205120006_quiz_estados.sql` | `despublicar_quiz`, `excluir_quiz` | T050 |
| `20261205120007_quiz_pontuacoes.sql` | visão `minhas_pontuacoes_quiz` | T056 |
| `20261205120008_quiz_resumo.sql` | `resumo_quiz` | T063 |

**Regra de ouro**: nenhuma tarefa edita uma migração já criada e **nenhuma função existente é redefinida**: `exigir_gestor_estudo` e `pode_ler_estudo` (010) são só **chamadas**.

**Ordem de travas** (para evitar impasse, risco R2): sempre `estudos` (por `exigir_gestor_estudo`) → `quizzes`; o envio de tentativa lê o estudo **sem** travá-lo e trava só `quizzes` (`for share`).

**Testes pgTAP** continuam a numeração da 010 (`106` em diante). Todo teste que depende de data redefine `agora_sp()` dentro da própria transação. Todo teste de acesso usa a função auxiliar `como(ator)` (confere `current_user` e o `sub` do JWT, [matriz da 007 §8](../007-informativos-igreja-ministerios/contracts/matriz-permissoes.md)). Esta lista **ajusta a numeração do plano** (acrescenta `106_restricoes_quiz` e `112_pontuacoes_quiz`):

| Arquivo pgTAP | Conteúdo | História |
|---------------|----------|----------|
| `106_restricoes_quiz` | restrições e cascatas das tabelas, FK do gabarito, catálogo sem coluna de "alternativas marcadas" | Fundação |
| `107_rls_quiz` | matriz §3 (ver o quiz: 8 quizzes × 13 atores + PZ e LZ), gabarito fechado, escrita direta negada, tentativas só do dono | US1 |
| `108_enviar_tentativa_quiz` | Q4, Q5, Q7 a Q11, Q23, Q24 (parte) | US1 |
| `109_gestao_permissoes_quiz` | matriz §4: salvar, ler para edição, publicar, prévia (4 operações × 4 escopos × 13 atores) | US2 |
| `110_salvar_e_publicar_quiz` | Q1 a Q3, Q12, Q19, Q21 (parte), `quiz_invalido` por campo | US2 |
| `111_ciclo_quiz` | despublicar, excluir, `quiz_publicado`, Q15 (excluir o quiz), Q21, matriz §4 (despublicar e excluir) | US3 |
| `112_pontuacoes_quiz` | Q22: última e melhor, empate, totais diferentes | US4 |
| `113_privacidade_quiz` | matriz §5, Q13, Q14, Q16 | US5 |
| `114_mudancas_acesso_quiz` | T1 a T10, Q6, Q15 (estudo), Q17, Q18 | US6 |

---

## Fase 1: Preparação

**Objetivo**: conferir o ponto de partida e fechar as dúvidas de leitura antes de construir.

- [X] T001 Criar a branch `011-quiz-estudos` a partir de `origin/develop` (`git fetch origin && git switch -c 011-quiz-estudos origin/develop`; a 010 já está lá, PR #24). As pastas `specs/011-quiz-estudos/` e a mudança em `.specify/feature.json` ainda não estão versionadas e acompanham a troca: conferir com `git status` (se o `git switch` recusar por causa de `.specify/feature.json`, guardar com `git stash` e reaplicar). Confirmar que `npm run lint`, `npm run typecheck`, `npm test`, `npx supabase test db` e `npm run test:integracao` passam **antes** de qualquer mudança (linha de base).
- [X] T002 [P] Ler no guia do Next.js 16 (`node_modules/next/dist/docs/01-app/`) as páginas de rotas dinâmicas com `params` e `searchParams` como `Promise`, **Server Actions** (retorno de objeto, chamada a partir de componente de cliente) e componentes de cliente × servidor. Anotar em "Notas de implementação" o que mudou em relação ao que se conhecia.
- [X] T003 [P] Ler o que será reaproveitado: `supabase/migrations/20261204120002_estudos_acesso.sql` (`pode_ler_estudo`, `pode_gerir_estudo`, políticas), `20261204120003_estudos_escrita.sql` (`exigir_gestor_estudo`: o que confere e o que trava), `20261204120005_estudos_estados.sql`; `src/lib/estudos/consultas.ts`, `erros.ts`, `resultado-acao.ts`, `validacao.ts`; `src/components/LeituraEstudo.tsx`, `EstudoIndisponivel.tsx`, `AcaoComConfirmacao.tsx`, `AvisoSair.tsx`, `AcoesEstudo.tsx`, `FormularioEstudo.tsx`, `BotaoSair.tsx`, `src/app/actions/sair.ts`; `src/app/(app)/estudos/[id]/page.tsx` e `gerenciar/[id]/page.tsx`; `tests/e2e/ajuda/estudos.ts` e `supabase/tests/fixtures/estudos_matriz.inc`.
- [X] T004 [P] Confirmar como a **exclusão de conta** apaga dados: ler `src/app/actions/` (excluir conta) e as migrações da 001 e achar se apaga a linha de `perfis` (então `on delete cascade` em `tentativas_quiz.pessoa_id` funciona) ou só `auth.users`. Anotar nas Notas o caminho exato. Se **não** apagar `perfis`, ajustar o T007 (FK para o objeto que de fato é apagado) e dizer no PR.
- [X] T005 [P] Anotar nas Notas a **ordem de travas** das funções novas (ver "Convenções") conferindo, em `exigir_gestor_estudo`, que ela trava `estudos` e que nenhuma função da 010 trava `quizzes` (tabela nova): garante que `estudos → quizzes` é a única ordem possível e que `enviar_tentativa_quiz` (que não trava `estudos`) não cria ciclo.

---

## Fase 2: Fundação (pré-requisitos bloqueantes)

**Objetivo**: tabelas e utilitários compartilhados por todas as histórias.

**⚠️ CRÍTICO**: nenhuma história começa antes desta fase.

- [X] T006 [P] Escrever `supabase/tests/106_restricoes_quiz.test.sql` (pgTAP, **vermelho antes de T007**): como dono do banco, **um quiz por estudo** (segundo quiz do mesmo estudo recusado, Q1); `versao` nunca nula; `posicao` única por quiz e por pergunta; limites das tabelas (21ª pergunta, 6ª alternativa, enunciado de 301, alternativa de 151, explicação de 501 caracteres recusados; 300/150/500 aceitos); **enunciado e alternativa podem ser vazios** (rascunho); FK composta do gabarito (alternativa de **outra** pergunta recusada; `alternativa_id` nulo aceito; apagar a alternativa correta deixa `alternativa_id` nulo); `acertos` entre 0 e `total`, `total` entre 1 e 20; cascatas (apagar o quiz apaga perguntas, alternativas, gabaritos e tentativas; apagar o estudo apaga tudo; apagar a pessoa apaga só as tentativas dela e **mantém** quiz e as dos outros, Q16 na parte de esquema); `criado_por` vira nulo ao excluir a conta e o quiz permanece; **RF-033**: nenhuma coluna de `tentativas_quiz` (nem de outra tabela do quiz) guarda alternativa marcada (consulta o catálogo e confere o conjunto exato de colunas); o conjunto de tabelas `public` com prefixo `quiz`/`perguntas_quiz`/`alternativas_quiz`/`gabaritos_quiz`/`tentativas_quiz` é exatamente as 5 esperadas.
- [X] T007 Criar `supabase/migrations/20261205120001_quiz_tabelas.sql` com o tipo `situacao_quiz`, as tabelas `quizzes`, `perguntas_quiz`, `alternativas_quiz`, `gabaritos_quiz` (FK composta `(pergunta_id, alternativa_id)` → `alternativas_quiz (pergunta_id, id)` **com `on delete set null (alternativa_id)`**, pois sem a lista de colunas o Postgres tentaria anular também `pergunta_id`, que é a chave primária; exige `unique (pergunta_id, id)` em alternativas) e `tentativas_quiz` (colunas, `check`s, únicos, `on delete`, índice `(quiz_id, pessoa_id, criado_em desc)`) exatamente como em [data-model.md](data-model.md), RLS ligada e `revoke all ... from anon, authenticated` em tudo (o acesso entra no T022). Comentar o porquê de cada restrição (em especial: por que **não há** coluna `correta`, D1). T006 passa. Resolver o que o T004 achou sobre a exclusão de conta.
- [X] T008 [P] Criar a massa da matriz em `supabase/tests/fixtures/quiz_matriz.inc` (extensão `.inc`): **inclui** `\ir estudos_matriz.inc` (mesmos 13 atores, PZ, LZ, ministérios X, Y, Z e os 10 estudos) e acrescenta os **8 quizzes** da [matriz §2](contracts/matriz-permissoes.md) (QG1, QG2, QG3, QX1, QX2, QX3, QY2, QZ3), cada um com 3 perguntas × 3 alternativas, gabarito, explicação e `versao` fixos, e tentativas fictícias de ADM, PX, LX e NM em QG2 e de PX e LX em QX2; auxiliares `pg_temp`: `quiz(codigo)`, `pergunta(codigo, n)`, `alt(codigo, n, m)`, `versao(codigo)`, `respostas_certas(codigo)` e `respostas_erradas(codigo, n)` (conjuntos de respostas prontos para 0, parcial e total), `mapa_quiz` e `esperado_quiz` (a tabela da §3). Não editar `estudos_matriz.inc`.
- [X] T009 [P] Criar `src/lib/quiz/limites.ts` (20 perguntas, 2 a 5 alternativas, 300/150/500 caracteres, mínimo de 3 pessoas, tudo `as const` com comentário de onde o banco repete) e escrever `tests/unit/limites-quiz.test.ts`: lê o texto de `supabase/migrations/20261205120001_quiz_tabelas.sql` e confere que cada número de `limites.ts` aparece nas restrições (risco R3; vermelho antes de T007 e de T009 juntos, verde depois).
- [X] T010 [P] Escrever `tests/unit/erros-quiz.test.ts` (**vermelho**) e criar `src/lib/quiz/erros.ts`: `traduzirErroQuiz({ message, details })` mapeia **cada** código de [contracts/banco-rpc.md](contracts/banco-rpc.md) (`quiz_mudou`, `sem_permissao` no envio, `quiz_publicado`, `quiz_invalido` com `pergunta=N;campo=…`, `limite_perguntas`, `limite_alternativas`, `texto_muito_longo`, `respostas_incompletas`, `resposta_invalida`, `tentativa_invalida`, `ministerio_inativo`, `nao_encontrado`, `transicao_invalida`) para a mensagem pt-BR de [contracts/rotas.md](contracts/rotas.md), devolve também `campo` e `pergunta` quando houver, e uma mensagem genérica segura para código desconhecido (nunca o texto cru do banco). Seguir o padrão de `src/lib/estudos/erros.ts` e acrescentar os códigos em `src/lib/auth/mensagens-erro.ts` **se** o padrão da 010 fizer isso (conferir).
- [X] T011 [P] Escrever `tests/unit/validacao-quiz.test.ts` (**vermelho**) e criar `src/lib/quiz/validacao.ts` (Zod): `validarId`, esquema do JSON de `salvar_quiz` (forma, ids uuid, limites de [limites.ts](../../src/lib/quiz/limites.ts)), esquema de `respostas` (`pergunta_id`/`alternativa_id` uuid, sem repetição de pergunta), esquema do identificador de tentativa e da versão (uuid). Texto vazio **é válido** no esquema do rascunho (a completude é do `editor.ts`).

---

## Fase 3: História 1 - Leitor responde ao quiz e vê o resultado (Prioridade: P1) 🎯 MVP

**Objetivo**: bloco "Quiz" no fim do estudo, responder uma pergunta por vez no celular, enviar com idempotência, ver o resultado corrigido pelo servidor, com **gabarito inalcançável antes do envio** e **acesso herdado do estudo** (a leitura de toda a matriz §3).

**Teste Independente**: com quizzes já publicados (criados direto na massa de teste, sem usar nenhuma tela de gestão), cada um dos 13 papéis vê e responde só o que a [matriz §3](contracts/matriz-permissoes.md) permite, e nenhum recebe o gabarito antes de enviar.

### Testes da História 1 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T012 [P] [US1] Escrever `supabase/tests/107_rls_quiz.test.sql` (pgTAP): usando a massa de T008, para **cada um dos 8 quizzes** da [matriz §3](contracts/matriz-permissoes.md), o **mapa dos 13 atores** (mais PZ e LZ) de quem vê a linha de `quizzes` e as de `perguntas_quiz` e `alternativas_quiz` (as três coincidem); **`select` direto em `gabaritos_quiz` negado para todos os atores** (`permission denied`, não "0 linhas"); `insert`/`update`/`delete` direto em `quizzes`, `perguntas_quiz`, `alternativas_quiz`, `gabaritos_quiz` e `tentativas_quiz` negados para todos; `tentativas_quiz`: cada ator vê **só as suas** (ADM vê as dele e não as de PX, LX e NM); `anon` recebe permissão negada em tudo; controle positivo em toda negação; `como(ator)` confere `current_user` e `auth.uid()`; **Q11**: lista pelo catálogo tudo que `authenticated` pode ler (tabelas, colunas, visões) e confere que **nenhum objeto legível** contém a alternativa correta nem a explicação.
- [X] T013 [P] [US1] Escrever `supabase/tests/108_enviar_tentativa_quiz.test.sql` (pgTAP) com relógio fixo: **Q10** pontuação certa (0 de 3, 1 de 3, 3 de 3, com `itens` trazendo marcada, correta, `acertou` e explicação, na ordem das perguntas); **Q4** só quem **pode ler o estudo como leitor** envia (matriz §3), inclusive que quem gerencia em estudo rascunho **não** envia e quiz em rascunho **não** aceita envio; **Q5** `p_versao` diferente ou quiz despublicado → `quiz_mudou` e **0 linhas gravadas**; **Q7** o mesmo `p_tentativa` duas vezes = 1 linha e a mesma pontuação (`repetida = true`; com a versão trocada depois, devolve só a pontuação); **Q8** `p_tentativa` já usado por **outra pessoa** → `tentativa_invalida` sem vazar nada; **Q9** resposta faltando, pergunta repetida, pergunta de fora e alternativa de outra pergunta → recusado e **0 linhas**; **Q23** quiz inexistente, de outro ministério e em rascunho dão a **mesma** resposta (`sem_permissao`, ou `nao_encontrado` só para ADM); **Q24** (parte) `anon` e funções internas sem `execute`; **RF-033** depois do envio, nenhuma linha guarda alternativa marcada. Cada negação com controle positivo.
- [X] T014 [P] [US1] Escrever `tests/integration/quiz-acesso-api.test.ts` (Vitest com **sessões reais** do `supabase-js`, estilo de `estudos-acesso-api.test.ts`): cria a massa pelo cliente de serviço e faz **login de verdade** com ADM, LX, LY, PX, REB, EXP, ENT, NM e **PEN**; para cada um, consulta `quizzes`, `perguntas_quiz` e `alternativas_quiz` pela API pública e compara com a [matriz §3](contracts/matriz-permissoes.md); **`from('gabaritos_quiz').select()` falha para todos** e `select('*')` em perguntas e alternativas não traz gabarito nem explicação; as respostas de `enviar_tentativa_quiz` só trazem o gabarito **depois** de gravar; sem sessão (`anon`) não recebe nada; controle positivo em toda negação.
- [X] T015 [P] [US1] Criar `tests/e2e/ajuda/quiz.ts` (apoio, **reaproveitando** `tests/e2e/ajuda/estudos.ts`, `admin.ts` e `login.ts`): `limparQuizzes()`, `criarQuizDireto({ estudoId, estado, perguntas, versao })` pelo cliente de serviço (com gabarito e explicação), `criarTentativaDireta({ quizId, pessoaId, acertos, total, versao, em })`, `montarMatrizQuiz()` (os 13 atores, os ministérios X, Y e Z, os 10 estudos e os 8 quizzes), `QUEM_VE_QUIZ` (a tabela da §3) e `abrirQuizNoCelular(page, estudoId)`.
- [X] T016 [P] [US1] Escrever `tests/unit/rascunho-local-quiz.test.ts` (**vermelho**): grava e lê `{ versao, tentativaId, respostas, indice }` por pessoa e quiz; `limpar` apaga só a chave pedida; `limparTudo` apaga **todas** as chaves `imbutanta:quiz:*` e nenhuma outra; versão guardada diferente da do servidor descarta; pessoa diferente não lê a chave de outra; **sem `localStorage`** (acessor que lança) não quebra e `disponivel()` devolve `false`; **nada do texto das alternativas** é guardado (só ids e índice).
- [X] T017 [P] [US1] Escrever `tests/unit/pontuacao-quiz.test.ts` (**vermelho**), parte do resultado: a frase "Você acertou X de Y" e as mensagens próprias de "Y de Y" e "0 de Y" (acolhedoras, sem tom de reprovação), rótulo e símbolo de cada item ("Acertou ✓", "Errou ✗") e o texto "Faltam responder as perguntas 2 e 7." (um, dois e três ou mais números, com "e"). A última e a melhor entram na T054.
- [X] T018 [P] [US1] Escrever `tests/e2e/quiz-responder.spec.ts` (Playwright, celular): participante abre o estudo, rola ao fim e vê o bloco **Quiz** com "3 perguntas" e **Fazer quiz** (alcançado em **3 toques** a partir do início: atalho Estudos, o estudo, o botão); estudo sem quiz e estudo com quiz em rascunho **não** mostram o bloco; as perguntas aparecem **uma por vez** com "Pergunta 1 de 3"; alternativas como botões de opção de largura total e altura ≥ 44 px; trocar a resposta e voltar a uma pergunta anterior; a última pergunta oferece **Revisar e enviar**; com uma sem resposta **Enviar** fica desabilitado e o texto diz qual falta, com link "Ir para a pergunta N"; **enviar** mostra "Você acertou X de 3" e, por pergunta, **Acertou ✓** / **Errou ✗** (texto + símbolo), a alternativa marcada, a correta e a explicação; **fechar a aba no meio e reabrir** mantém as respostas e oferece **Continuar quiz**; com a rede derrubada por `page.route` ao enviar aparece a mensagem com **Tentar de novo** e, ao voltar a rede, a tentativa conta **uma vez** (conferir o banco); **duplo toque** em Enviar = 1 tentativa; **Sair** da conta apaga `imbutanta:quiz:*` do `localStorage` e outra conta no mesmo aparelho não vê respostas da anterior; sem `localStorage` (script que o bloqueia) o quiz funciona e mostra o aviso; as datas aparecem no formato brasileiro.
- [X] T019 [P] [US1] Escrever `tests/e2e/quiz-acesso.spec.ts` (Playwright): visitante em `/estudos/<id>/quiz` vai para `/entrar` e a página pública não lista nem linka quizzes; **PEN** é levado à tela de aguardando aprovação; PX abre o quiz de X por endereço direto; EXP, NM, LY, quiz em rascunho, estudo em rascunho e id inexistente veem **exatamente a mesma** tela "Quiz não disponível" (texto e estrutura idênticos); **RF-012 na rede**: enquanto o leitor responde, **nenhuma resposta de rede** (nem dados embutidos da página, nem a lista de chamadas) contém o texto da alternativa correta marcada como tal nem da explicação, **antes** do envio (comparar com o texto fixo do gabarito da massa); depois do envio a correção aparece.
- [X] T020 [P] [US1] Escrever `tests/integration/quiz-enviar-concorrente.test.ts` (Vitest, sessões reais): **Q7 simultâneo**: 10 chamadas ao mesmo tempo de `enviar_tentativa_quiz` com o **mesmo** `p_tentativa` deixam **1** linha; 10 com identificadores diferentes deixam 10; a pontuação é a mesma em todas as respostas repetidas. (O caso "envio × despublicar" entra na T048, pois depende da função de despublicar.)

### Implementação da História 1

- [X] T021 [P] [US1] Criar `src/lib/quiz/rascunho-local.ts` (T016 passa): `chaveQuiz(pessoaId, quizId)`, `lerRascunho`, `gravarRascunho` (cada toque), `limpar`, `limparTudo`, `disponivel`; tudo dentro de `try/catch`; prefixo único `imbutanta:quiz:`; `tentativaId` gerado com `crypto.randomUUID()` na primeira resposta e mantido até o sucesso. Comentar o porquê de cada limpeza (D9).
- [X] T022 [US1] Criar `supabase/migrations/20261205120002_quiz_acesso.sql`: política `quiz_ler` em `quizzes` (`exists` sobre `estudos`, que passa por `estudos_ler`/`pode_ler_estudo`, **e** `situacao = 'publicado'` **ou** `pode_gerir_estudo(ministerio)`); `perguntas_quiz` e `alternativas_quiz` herdam por `exists` sobre `quizzes`; `tentativas_quiz`: política de `select` **só** `pessoa_id = auth.uid()`; **nenhuma** política nem permissão de escrita; permissões por coluna em `quizzes` **sem** `criado_por`; `gabaritos_quiz` **sem nenhum `grant`**; `revoke all ... from public, anon, authenticated` antes dos `grant select` necessários. Comentar a decisão D1 e D10. T012 passa.
- [X] T023 [US1] Criar `supabase/migrations/20261205120003_quiz_responder.sql`: `corrigir_quiz_interna(quiz, respostas)` (valida, conta e devolve `(acertos, total, itens)`; sem `execute` para ninguém) e `enviar_tentativa_quiz(p_tentativa, p_quiz, p_versao, p_respostas)` conforme [contracts/banco-rpc.md](contracts/banco-rpc.md), **na ordem das conferências ali escrita** (login e permissão antes de qualquer trava; `for share` em `quizzes`; tentativa existente; versão e estado; respostas; `insert … on conflict (id) do nothing`), `security definer`, `search_path = public`, `revoke execute ... from public, anon`, `grant ... to authenticated`. T013 passa.
- [X] T024 [US1] Criar `src/lib/quiz/consultas.ts` (**sempre colunas explícitas**): `lerBlocoQuiz(estudoId)` (id, situação, `versao`, contagem de perguntas), `lerQuizParaResponder(estudoId)` (id, `versao`, perguntas e alternativas na ordem, **sem** gabarito: o tipo TypeScript nem tem o campo) e a classe `ErroConsultaQuiz` com mensagem segura. **Nenhuma regra de acesso aqui**: é do banco. Id mal formado vale como "não encontrado".
- [X] T025 [US1] Criar `src/lib/quiz/pontuacao.ts` (T017 passa): `mensagemResultado(acertos, total)`, `rotuloItem(acertou)`, `textoFaltam(numeros)`.
- [X] T026 [P] [US1] Criar `src/components/QuizIndisponivel.tsx` (a mensagem fixa "Quiz não disponível" e o link para o estudo/lista, mesma estrutura de `EstudoIndisponivel.tsx`) e `src/components/BlocoQuiz.tsx` (componente de servidor: título **Quiz**, "N perguntas", botão **Fazer quiz** para `/estudos/[id]/quiz`; as pontuações entram na T058).
- [X] T027 [US1] Criar `src/app/(app)/estudos/[id]/quiz/acoes.ts` (`enviarTentativa(quizId, versao, tentativaId, respostas)`: valida a forma com a T011, chama `enviar_tentativa_quiz` com a sessão da pessoa e devolve `ResultadoAcao` tipado com o resultado ou `{ ok: false, codigo, mensagem }` traduzido pela T010; **nunca lança para a tela**; sem guardar nada além do que o banco guarda).
- [X] T028 [US1] Criar `src/components/QuizResponder.tsx` (componente de **cliente**, o mesmo que a prévia usará): recebe `perguntas`, `versao`, `quizId`, `pessoaId`, `modo` (`"leitor"` ou `"previa"`) e a função de envio; uma pergunta por vez em `<fieldset>`/`<legend>` com botões de opção **nativos** (≥ 44 px), progresso em texto com `aria-live="polite"` e barra com rótulo, foco no enunciado ao trocar de pergunta, **Anterior**/**Próxima**/**Revisar e enviar**, lista "Respondida"/"Sem resposta" com links "Ir para a pergunta N", **Enviar** desabilitado com o texto de quais faltam, estado "Enviando…", falha de conexão com **Tentar de novo** (mesmo `tentativaId`), recusas `quiz_mudou` ("Começar de novo": recarrega e apaga o rascunho local) e `sem_permissao` (sem botão de tentar de novo), gravação a cada toque via T021 (só em `modo="leitor"`), aviso curto quando `disponivel()` é falso. Seguir [contracts/rotas.md](contracts/rotas.md).
- [X] T029 [US1] Criar `src/components/ResultadoQuiz.tsx` (cliente): título com foco, `mensagemResultado`, lista ordenada por pergunta com **Acertou ✓** / **Errou ✗** (símbolo `aria-hidden`), "Você marcou: …", "Resposta correta: …" quando errou e a explicação quando houver; botões **Refazer quiz** (zera tudo, novo `tentativaId`) e **Voltar ao estudo**.
- [X] T030 [US1] Criar `src/app/(app)/estudos/[id]/quiz/page.tsx` (`h1` único; id inválido, 0 linhas, quiz em rascunho = `QuizIndisponivel`; passa a pessoa e o quiz ao `QuizResponder`; descarta o rascunho local cuja `versao` difere da entregue) e ajustar `src/components/LeituraEstudo.tsx` e `src/app/(app)/estudos/[id]/page.tsx` para mostrar o `BlocoQuiz` **no fim** quando `lerBlocoQuiz` achar quiz **publicado** (a prévia do estudo, que usa o mesmo componente, **não** o mostra: parâmetro explícito).
- [X] T031 [US1] Tornar o botão **Sair** capaz de limpar o aparelho: criar `src/components/BotaoSairCliente.tsx` (cliente) que, no `onSubmit` do formulário de `src/components/BotaoSair.tsx`, chama `limparTudo()` de `rascunho-local.ts` **antes** de a ação `sair` rodar (a ação do servidor continua igual). Cobrir no T018.
- [X] T032 [US1] Acrescentar ao `supabase/seed.sql` um quiz **fictício** publicado de 3 perguntas (um estudo publicado geral, com gabarito e explicação em texto inventado) e um estudo publicado **sem** quiz, com identificadores fixos e sem dados reais.
- [X] T033 [US1] Rodar `npx supabase db reset`, `npx supabase test db`, `npm test`, `npm run test:integracao` e `npm run test:e2e -- quiz-responder quiz-acesso` até ficarem verdes (passos 6 a 11 e 16 a 20 do [quickstart.md](quickstart.md), exceto o que depende de criar quiz pela tela). Conferir que **T012, T013, T014 e T019 estavam vermelhos antes** das migrações T022 e T023.

**Ponto de verificação**: o leitor responde e vê o resultado com o gabarito protegido e o acesso herdado do estudo, provado nas três camadas para os 13 papéis; a História 1 pode ser entregue sozinha (o quiz ainda vem do seed e da massa).

---

## Fase 4: História 2 - Quem gerencia cria, prévia e publica um quiz (Prioridade: P1)

**Objetivo**: ação "Adicionar quiz"/"Editar quiz" na gestão do estudo, editor de perguntas e alternativas (subir/descer, remover, marcar correta, explicação), validação com campo indicado, salvar rascunho sem perder nada, prévia sem contar e publicar.

**Teste Independente**: um administrador (ou líder) cria um quiz de três perguntas em um estudo, vê a prévia, publica e confere, com uma conta de leitor, que o bloco aparece no estudo; e as permissões de gestão da [matriz §4](contracts/matriz-permissoes.md) valem para os 13 papéis.

### Testes da História 2 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T034 [P] [US2] Escrever `supabase/tests/109_gestao_permissoes_quiz.test.sql` (pgTAP): [matriz §4](contracts/matriz-permissoes.md): `salvar_quiz`, `ler_quiz_para_edicao`, `publicar_quiz` e `corrigir_previa_quiz` (4 operações) em estudos gerais, de X, de Y e de Z, **para os 13 atores** (mais PZ e LZ); ADM e o líder do escopo ✓, os demais ✗ (`sem_permissao`; `nao_encontrado` só para ADM em estudo inexistente); `anon` sem `execute`; controle positivo em toda negação; **`publicar_quiz` em Z devolve `ministerio_inativo` até para ADM e LZ**; `ler_quiz_para_edicao` é o **único** caminho que devolve o gabarito e **só** a quem gerencia.
- [X] T035 [P] [US2] Escrever `supabase/tests/110_salvar_e_publicar_quiz.test.sql` (pgTAP): **Q1** segundo `salvar_quiz` reaproveita o quiz (nunca cria dois); **Q2** `publicar_quiz` recusa com `quiz_invalido` e o `DETAIL` exato `pergunta=N;campo=…` para cada caso (sem pergunta: `quiz`; enunciado vazio e só com espaços: `enunciado`; alternativa vazia: `alternativa:M`; menos de duas: `alternativas`; alternativas repetidas, sem diferenciar maiúsculas, acento e espaços das pontas: `repetida:M`; nenhuma ou **duas** corretas: `correta`) e publica quando está completo; **Q3** `limite_perguntas`, `limite_alternativas`, `texto_muito_longo` (com o campo no detalhe); **rascunho incompleto é salvo** (enunciado vazio, sem correta); **Q12** `corrigir_previa_quiz` funciona em rascunho e publicado, devolve a mesma forma do envio e **não muda nenhuma linha** (conta `tentativas_quiz` antes e depois); **Q19** `salvar_quiz` e `publicar_quiz` não alteram `estudos` (`editado_em` e `atualizado_em` iguais); **Q21** (parte) cada `salvar_quiz` e `publicar_quiz` muda a `versao`; salvar substitui tudo de forma **atômica** (um erro no meio deixa o quiz antigo intacto); `quiz_publicado` ao salvar um quiz publicado; reordenar uma alternativa mantém a marca de correta com ela; remover a correta deixa a pergunta sem correta e a publicação recusa.
- [X] T036 [P] [US2] Escrever `tests/unit/editor-quiz.test.ts` (**vermelho**): `novoQuiz()` (uma pergunta de duas alternativas), `adicionarPergunta`/`removerPergunta`/`moverPergunta`, `adicionarAlternativa`/`removerAlternativa`/`moverAlternativa`, `marcarCorreta` (só uma por pergunta; mover mantém a marca; remover a correta zera), os limites (20, 5), `validarParaPublicar(quiz)` → o **primeiro** problema como `{ pergunta, campo, mensagem }` com **os mesmos casos** do T035 (Q2, risco R3), `proximoEstado` (publicado ⇒ só leitura) e `temAlteracoes` (para o aviso de sair).
- [X] T037 [P] [US2] Escrever `tests/e2e/quiz-criar-publicar.spec.ts` (Playwright, celular): líder de X abre o estudo de X em **Gerenciar estudos**, vê **Adicionar quiz**, escreve 3 perguntas (2 a 5 alternativas, marca a correta, uma explicação), reordena perguntas e alternativas com **Subir/Descer** (o primeiro sem "subir", o último sem "descer"), remove uma alternativa e uma pergunta (confirmação se tem texto), vê o limite ao tentar a 21ª pergunta e a 6ª alternativa, **Publicar** com enunciado vazio mostra "Pergunta N: falta o enunciado" **junto do campo** e nada é publicado, corrige e publica; o estado vira **Publicado**; **Prévia** responde como o leitor, mostra o resultado e **nenhuma tentativa conta** (conferir o banco); falha de salvamento (rede derrubada) mantém **tudo na tela** e explica o que fazer; **aviso ao sair** com alterações não salvas (fechar aba, clicar em link, Voltar); LY, PX e NM não veem a ação nem abrem `/estudos/gerenciar/<id>/quiz` (mesma tela "não disponível"); depois de publicado, o leitor vê o bloco **Quiz** no estudo; administrador faz o mesmo em estudo geral.

### Implementação da História 2

- [X] T038 [US2] Criar `supabase/migrations/20261205120004_quiz_escrita.sql`: `salvar_quiz(p_estudo, p_perguntas)` (usa `exigir_gestor_estudo`; cria o quiz se faltar; `quiz_publicado`; valida limites e ids; trava `quizzes` com `for update`; apaga e recria perguntas, alternativas e gabaritos com `posicao` 1, 2, 3…; nova `versao`; **não toca em `estudos`**), `ler_quiz_para_edicao(p_estudo)` (jsonb com gabarito e `ministerio_ativo`; `null` sem quiz) e `corrigir_previa_quiz(p_estudo, p_respostas)` (reaproveita `corrigir_quiz_interna`; sem `insert`/`update`; funciona em qualquer estado). Todas `security definer`, com a **confirmação de permissão antes de qualquer trava**, `revoke execute ... from public, anon`, `grant ... to authenticated`. T034 e parte de T035 passam.
- [X] T039 [US2] Criar `supabase/migrations/20261205120005_quiz_publicar.sql`: `validar_quiz_para_publicar(quiz)` (interna: devolve o primeiro problema `pergunta`/`campo` na ordem e na nomenclatura de [contracts/banco-rpc.md](contracts/banco-rpc.md)) e `publicar_quiz(p_estudo)` (`exigir_gestor_estudo`, `for update`, `transicao_invalida`, `quiz_invalido` com `DETAIL`, `ministerio_inativo`, nova `versao`). T035 passa por inteiro.
- [X] T040 [P] [US2] Criar `src/lib/quiz/editor.ts` (T036 passa): lógica pura, sem React, com `validarParaPublicar` devolvendo `{ pergunta, campo, mensagem }` com os textos de [contracts/rotas.md](contracts/rotas.md); gera os `uuid` das perguntas e alternativas com `crypto.randomUUID()`.
- [X] T041 [US2] Acrescentar a `src/lib/quiz/consultas.ts` `lerQuizParaEdicao(estudoId)` (chama `ler_quiz_para_edicao`) e `estadoDoQuizParaGestao(estudoId)` (estado e contagem para o cartão); acrescentar a `src/lib/auth/permissoes.ts` o que for preciso **só se** as rotas novas não forem cobertas pelo prefixo `/estudos/gerenciar` (conferir `REGRAS_DE_ROTA`; provavelmente nada muda).
- [X] T042 [US2] Criar `src/app/(app)/estudos/gerenciar/[id]/quiz/acoes.ts` (`salvarQuiz`, `mudarEstadoQuiz` com `publicar` (a `despublicar` entra na T051), `corrigirPrevia`; valida a forma com a T011; devolve `ResultadoAcao` com `campo` e `pergunta` quando o banco informar; **nunca lança para a tela**).
- [X] T043 [P] [US2] Criar `src/components/PerguntaEditor.tsx` (cartão numerado: enunciado de várias linhas com contador "0/300"; alternativas com campo e contador "0/150", opção **"Esta é a correta"**, **Subir**, **Descer**, **Remover** (nomes acessíveis "Subir alternativa 2 da pergunta 3"); **Adicionar alternativa** (some em 5); **Explicação (opcional)** com contador "0/500"; **Subir/Descer/Remover pergunta** com confirmação se já tem texto; rótulos sempre visíveis; erro junto do campo com `aria-describedby`).
- [X] T044 [US2] Criar `src/components/EditorQuiz.tsx` (cliente: estado em memória, **Adicionar pergunta** (some em 20 com a mensagem do limite), resumo de erros no topo com links para os campos, lembrete de dados pessoais e de que o quiz não identifica quem acertou, **Salvar rascunho**, **Publicar** (salva e depois publica; mostra o campo exato; `ministerio_inativo` com a mensagem certa), **Prévia** (exige quiz salvo; com alterações, avisa e oferece salvar), reaproveitamento de `AvisoSair.tsx` para o aviso de sair; **em falha nada se perde**) e `src/components/AcoesQuiz.tsx` (botões de estado; a confirmação de despublicar/excluir entra na T051).
- [X] T045 [US2] Criar `src/app/(app)/estudos/gerenciar/[id]/quiz/page.tsx` (`h1`; quem não gerencia ou estudo inexistente = `EstudoIndisponivel`; carrega por `lerQuizParaEdicao`; sem quiz abre o editor com `novoQuiz()`), `src/app/(app)/estudos/gerenciar/[id]/quiz/previa/page.tsx` (usa `QuizResponder` e `ResultadoQuiz` com `modo="previa"` e a faixa "Prévia: esta tentativa não é contada"; respostas **não** vão ao `localStorage`; botão **Voltar a editar**) e o cartão **Quiz** em `src/app/(app)/estudos/gerenciar/[id]/page.tsx` (estado com ícone + texto "Sem quiz"/"Rascunho"/"Publicado", contagem de perguntas, **Adicionar quiz** ou **Editar quiz**, link **Prévia**).
- [X] T046 [US2] Rodar `npx supabase test db`, `npm test`, `npm run test:integracao` e `npm run test:e2e -- quiz-criar-publicar quiz-responder quiz-acesso` até ficarem verdes (passos 1 a 5 do [quickstart.md](quickstart.md)). Conferir que T034 a T037 estavam **vermelhos antes** das migrações T038 e T039.

**Ponto de verificação**: a liderança cria, prévia e publica quizzes; com a História 1, o produto já é utilizável de ponta a ponta (as duas histórias P1).

---

## Fase 5: História 3 - Editar um quiz publicado, voltá-lo a rascunho e excluí-lo (Prioridade: P2)

**Objetivo**: perguntas só mudam em rascunho; voltar a rascunho com aviso das pontuações; excluir com confirmação e apagando os resultados; envio × mudança sem corrida.

**Teste Independente**: com um quiz publicado que já tenha tentativas, voltá-lo a rascunho, editar, republicar e excluir, conferindo as mensagens e o que os leitores veem em cada etapa.

### Testes da História 3 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T047 [P] [US3] Escrever `supabase/tests/111_ciclo_quiz.test.sql` (pgTAP): `despublicar_quiz` (publicado → rascunho, **nova `versao`**, `transicao_invalida` se já era rascunho); `excluir_quiz` (apaga perguntas, gabaritos e **todas as tentativas**, Q15 na parte do quiz; **recriar começa sem resultados**); `quiz_publicado` em `salvar_quiz` **para todos, inclusive ADM**, e o mesmo `salvar_quiz` passa depois de despublicar (controle positivo); republicar sem mudar nada gera **outra** `versao` (Q21, decisão D3); matriz §4 de `despublicar_quiz` e `excluir_quiz` para os 13 atores nos 4 escopos (ADM e o líder do escopo ✓; demais ✗; `ministerio_inativo` **não** impede despublicar nem excluir em Z); `excluir_quiz` não altera `estudos` (Q19).
- [X] T048 [P] [US3] Acrescentar a `tests/integration/quiz-enviar-concorrente.test.ts` o **Q20**: dispara ao mesmo tempo `enviar_tentativa_quiz` e `despublicar_quiz` (e, em outro caso, `salvar_quiz`) 20 vezes: em **todas** as rodadas ou a tentativa foi contada **inteira antes** da mudança (e a mudança veio depois), ou foi recusada com `quiz_mudou` e **nada** foi gravado; nunca uma pontuação contra perguntas que já não existem; nenhum impasse (deadlock) em nenhuma rodada.
- [X] T049 [P] [US3] Escrever `tests/e2e/quiz-editar-excluir.spec.ts` (Playwright, celular): quiz publicado abre o editor **só leitura** com a faixa "Para editar, volte o quiz a rascunho."; **Voltar a rascunho** abre a confirmação com o texto "As pontuações já guardadas continuam registradas, mas podem não corresponder às perguntas novas…" e **Cancelar** não muda nada; confirmar torna o quiz rascunho e o leitor deixa de ver o bloco; editar e **Publicar** de novo devolve o bloco; **Excluir quiz** pede confirmação dizendo que os resultados de todos serão apagados e que **não pode ser desfeito**, cancelar não muda nada, confirmar remove o quiz e o bloco, e a tela volta ao cartão sem quiz; falha de rede nas três ações mantém o quiz como estava e explica o que fazer; quem estava respondendo e envia depois da despublicação vê "Este quiz foi alterado…" e **nada é contado** (conferir o banco), e **Começar de novo** recarrega.

### Implementação da História 3

- [X] T050 [US3] Criar `supabase/migrations/20261205120006_quiz_estados.sql`: `despublicar_quiz(p_estudo)` e `excluir_quiz(p_estudo)` (ambas com `exigir_gestor_estudo`, `for update` em `quizzes`, nova `versao` na primeira, `transicao_invalida`, sem `ministerio_inativo`), conforme [contracts/banco-rpc.md](contracts/banco-rpc.md). T047 e T048 passam.
- [X] T051 [US3] Acrescentar a `src/app/(app)/estudos/gerenciar/[id]/quiz/acoes.ts` `despublicar` em `mudarEstadoQuiz` e `excluirQuiz`; em `src/components/AcoesQuiz.tsx` os botões **Voltar a rascunho** e **Excluir quiz** com `AcaoComConfirmacao.tsx` e os **textos exatos** de [contracts/rotas.md](contracts/rotas.md) (aviso das pontuações; resultados apagados e sem desfazer); em `EditorQuiz.tsx` o modo **só leitura** para quiz publicado.
- [X] T052 [US3] Rodar `npx supabase test db`, `npm test`, `npm run test:integracao` e `npm run test:e2e -- quiz-editar-excluir quiz-criar-publicar` até ficarem verdes (passos 12, 13 e 21 do [quickstart.md](quickstart.md)); conferir que T047 a T049 estavam vermelhos antes da migração T050.

**Ponto de verificação**: o quiz pode ser corrigido e retirado sem enganar quem está respondendo nem deixar dados órfãos.

---

## Fase 6: História 4 - Refazer o quiz e acompanhar a própria evolução (Prioridade: P2)

**Objetivo**: refazer sem limite; o bloco mostra a última e a melhor pontuação com as datas; totais diferentes comparáveis pela proporção; sem ranking nem tempo.

**Teste Independente**: um leitor faz o quiz três vezes com resultados diferentes e confere o bloco no estudo.

### Testes da História 4 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T053 [P] [US4] Escrever `supabase/tests/112_pontuacoes_quiz.test.sql` (pgTAP): **Q22** a visão `minhas_pontuacoes_quiz`: tentativas 5, 8 e 6 de 10 → última 6, melhor 8; **empate** de melhor fica com a mais recente; totais diferentes (5 de 8 e 7 de 10) comparam por **proporção**; sem tentativas = nenhuma linha; é `security_invoker` (cada ator vê **só as suas**, ADM não vê as de PX); tentativas de **outro quiz** não se misturam; `anon` negado; controle positivo.
- [X] T054 [P] [US4] Completar `tests/unit/pontuacao-quiz.test.ts` (**vermelho** para a parte nova): `descreverPontuacao({ acertos, total, em })` → "6 de 10 · 4 de dezembro de 2026", `melhorEUltima` (mesmos exemplos do T053), pontuação **sem tentativa** não mostra nada, e a data no fuso de São Paulo (uma tentativa às 23h de São Paulo mostra o dia certo).
- [X] T055 [P] [US4] Escrever `tests/e2e/quiz-refazer.spec.ts` (Playwright, celular): sem tentativa, o bloco mostra só a quantidade e **Fazer quiz**; depois de responder, mostra **Última tentativa: X de Y** com data, **Melhor: X de Y** e o botão vira **Refazer quiz**; três tentativas (5, 8 e 6 de 3 perguntas ajustadas) mostram última e melhor corretas; **Refazer quiz** abre vazio e sem mostrar nada da tentativa anterior; cada tentativa nova **não apaga** as anteriores (conferir o banco); depois de o quiz ser refeito com outro número de perguntas, o bloco mostra cada total da época ("5 de 8" e "7 de 10"); **nenhuma** tela mostra ranking, comparação com outras pessoas, tempo ou contagem regressiva (procurar por esses termos); com respostas em andamento mostra **Continuar quiz** e "Começar de novo".

### Implementação da História 4

- [X] T056 [US4] Criar `supabase/migrations/20261205120007_quiz_pontuacoes.sql`: visão `minhas_pontuacoes_quiz` (`security_invoker = true`; `ultima_*`, `melhor_*`, `tentativas`; melhor = maior `acertos::numeric / total`, empate pela mais recente, desempate final pelo id), com `revoke all ... from public, anon, authenticated` antes do `grant select ... to authenticated`. T053 passa.
- [X] T057 [US4] Acrescentar a `src/lib/quiz/consultas.ts` `lerMinhasPontuacoes(quizId)` (colunas explícitas) e a `src/lib/quiz/pontuacao.ts` `descreverPontuacao` e `melhorEUltima` (T054 passa).
- [X] T058 [US4] Ajustar `src/components/BlocoQuiz.tsx`: mostrar **Última tentativa** e **Melhor** com data, o botão **Refazer quiz** quando houver tentativa, **Continuar quiz** (cliente: lê `rascunho-local.ts`) com "Você parou na pergunta N" e o link "Começar de novo"; em `QuizResponder.tsx`/`ResultadoQuiz.tsx` garantir que **Refazer quiz** zera as respostas e gera novo `tentativaId`. *(Se a leitura do rascunho exigir um filho de cliente, criar `src/components/ContinuarQuiz.tsx`.)*
- [X] T059 [US4] Rodar `npx supabase test db`, `npm test` e `npm run test:e2e -- quiz-refazer quiz-responder` até ficarem verdes (passos 6, 7 e 11 do [quickstart.md](quickstart.md)); conferir que T053 a T055 estavam vermelhos antes.

**Ponto de verificação**: o leitor acompanha a própria evolução sem comparação com ninguém.

---

## Fase 7: História 5 - Resumo para quem gerencia, sem identificar ninguém (Prioridade: P2)

**Objetivo**: quem gerencia vê quantas pessoas responderam e a média, **só com 3 ou mais pessoas**; ninguém, nem administrador, vê resultado individual.

**Teste Independente**: com tentativas de uma, duas e três ou mais pessoas, conferir o resumo com contas de administrador e de líder e que nenhuma tela ou acesso direto mostra resultados individuais.

### Testes da História 5 (escrever primeiro; devem FALHAR antes da implementação)

- [X] T060 [P] [US5] Escrever `supabase/tests/113_privacidade_quiz.test.sql` (pgTAP): a **matriz §5** (quem lê `tentativas_quiz` de QG2, `minhas_pontuacoes_quiz` e `resumo_quiz` em cada ator, inclusive ADM que **não** vê as de PX, LX e NM); **Q13** `resumo_quiz` com 0, 1 e 2 pessoas devolve **só** `{"suficiente": false}` (a chave `pessoas` e a `media_percentual` **não existem** no json), com 3 devolve número; só a **versão atual**; só a **última** tentativa de cada pessoa; pessoa com várias tentativas conta uma vez; **prévia nunca entra** (nenhuma linha é gravada por ela); a média é `round(100 * sum(acertos) / sum(total))` (exemplos fixos); **Q14** nenhum papel, nem ADM, lê tentativa de outra pessoa por tabela, visão ou função (`resumo_quiz` não devolve datas, ids nem listas); **Q16** excluir a conta apaga as tentativas dela, o resumo recalcula sem elas (e volta a `suficiente = false` se cair abaixo de 3), e o quiz e as tentativas dos outros ficam; `resumo_quiz` negado a quem não gerencia; `anon` sem `execute`.
- [X] T061 [P] [US5] Escrever `tests/integration/quiz-privacidade-api.test.ts` (Vitest, sessões reais): como ADM, LX e PX **pela API pública**, `from('tentativas_quiz').select()` devolve **só as linhas do próprio ator**; `resumo_quiz` de QX2 (2 pessoas) devolve `suficiente: false` **sem** número; ao inserir a 3ª pessoa devolve o número; PX chamando `resumo_quiz` recebe `sem_permissao`; nenhuma resposta da API de nenhum ator contém `pessoa_id` de outra pessoa; controle positivo em toda negação.
- [X] T062 [P] [US5] Escrever `tests/e2e/quiz-privacidade.spec.ts` (Playwright, celular): líder vê **somente** "Poucas respostas ainda" com 2 pessoas e "3 pessoas responderam; média de P%" com 3, no cartão e no editor; o texto de [contracts/rotas.md](contracts/rotas.md) (RF-036) aparece no editor; **nenhuma tela** de gestão ou de leitor mostra nomes, lista de resultados individuais, datas de outras pessoas ou quem acertou o quê (procurar nomes e e-mails de teste no HTML das telas de gestão); leitor comum **não** vê resumo, média nem quantidade de pessoas; a prévia do líder não altera o resumo.

### Implementação da História 5

- [X] T063 [US5] Criar `supabase/migrations/20261205120008_quiz_resumo.sql`: `resumo_quiz(p_estudo)` conforme [contracts/banco-rpc.md](contracts/banco-rpc.md) e a decisão D14 (última tentativa de cada pessoa na versão atual; `suficiente = false` com menos de 3, **sem** nenhum número; média em percentual inteiro; sem ids, datas nem listas), `security definer`, `exigir_gestor_estudo`, `revoke execute ... from public, anon`, `grant ... to authenticated`. T060 e T061 passam.
- [X] T064 [US5] Acrescentar a `src/lib/quiz/consultas.ts` `lerResumoQuiz(estudoId)` e a `src/lib/quiz/pontuacao.ts` `textoResumo(resumo)` ("N pessoas responderam; média de P% de acertos" ou "Poucas respostas ainda"; singular tratado; **nunca** devolve número quando `suficiente` é falso); criar `src/components/ResumoQuiz.tsx` e usá-lo no cartão **Quiz** (`gerenciar/[id]/page.tsx`) e em `EditorQuiz.tsx`; o lembrete do RF-036 entra no editor.
- [X] T065 [US5] Rodar `npx supabase test db`, `npm test`, `npm run test:integracao` e `npm run test:e2e -- quiz-privacidade` até ficarem verdes (passo 15 do [quickstart.md](quickstart.md)); conferir que T060 a T062 estavam vermelhos antes da migração T063.

**Ponto de verificação**: quem gerencia acompanha o uso do quiz sem nunca identificar uma pessoa.

---

## Fase 8: História 6 - Acesso e mudanças ao longo do tempo (Prioridade: P2)

**Objetivo**: o quiz acompanha o estudo e a participação: estudo em rascunho, arquivado, excluído, ministério desativado, pessoa que sai ou volta, quiz mudado durante a resposta; e **nada** disso deixa dado órfão nem contado errado.

**Teste Independente**: alterar o estudo, o ministério e o quiz enquanto um leitor responde e tentar acessar o quiz com contas sem permissão.

### Testes da História 6 (escrever primeiro; devem FALHAR antes da implementação, ou já passar quando a regra é herdada: nesse caso, ver o teste **passar com controle positivo** e registrar)

- [X] T066 [P] [US6] Escrever `supabase/tests/114_mudancas_acesso_quiz.test.sql` (pgTAP, com `agora_sp()` fixo): **T1 a T10** da [matriz §7](contracts/matriz-permissoes.md) com o resultado esperado de cada uma (T1 PX sai de X e envia: `sem_permissao`, 0 linhas; T2 despublicar e enviar: `quiz_mudou`; T3 republicar sem mudar e enviar a versão antiga: `quiz_mudou`; T4 estudo volta a rascunho e envia: `sem_permissao`; T5 estudo arquivado e envia a versão atual: aceito; T6 ministério desativado: quiz continua legível e respondível; T7 reenvio com o mesmo id: 1 linha; T8 exclusão da conta: tentativas somem; T9 quiz excluído e recriado: sem tentativas antigas; T10 estudo excluído: quiz, perguntas, gabaritos e tentativas somem); **Q6**, **Q15** (estudo), **Q17** (inclusive `publicar_quiz` de ministério desativado → `ministerio_inativo` e despublicar e excluir seguem), **Q18** (estudo volta a rascunho esconde o quiz publicado de quem não gerencia; publicar o estudo de novo o devolve; quem gerencia continua vendo), pessoa que sai e **volta** ao ministério vê o quiz e as pontuações antigas (volta a ver); **Q19** (quiz nunca altera `estudos`); controle positivo em toda negação.
- [X] T067 [P] [US6] Escrever `tests/e2e/quiz-mudou.spec.ts` (Playwright, celular, dois contextos de navegador): (a) PX responde enquanto LX **despublica** e republica: ao enviar vê "Este quiz foi alterado enquanto você respondia. Suas respostas não foram contadas. Você pode começar de novo.", **nada** é contado e **Começar de novo** recarrega com o quiz novo e sem as respostas antigas no aparelho; (b) PX responde enquanto é **removido do ministério** (ou o estudo volta a rascunho): ao enviar vê "Você não tem mais acesso a este estudo. Suas respostas não foram guardadas.", sem botão de tentar de novo e **nada** gravado; (c) estudo **arquivado** (e por desativação do ministério): o bloco e o responder continuam funcionando; (d) estudo voltado a rascunho: o leitor vê "estudo não disponível"; (e) administrador **exclui o estudo** com quiz e tentativas: tudo some; (f) quiz alterado enquanto o leitor **já vê o resultado**: o resultado permanece na tela e, ao atualizar, o bloco muda; (g) duas abas do mesmo leitor respondendo ao mesmo tempo: cada tentativa conta **uma vez**.

### Implementação da História 6

- [X] T068 [US6] Rodar T066 e T067 contra o que já existe. **Se algum caso falhar**, corrigir **criando uma nova migração** `supabase/migrations/20261205120009_quiz_ajustes_acesso.sql` (nunca editar as anteriores) e a interface correspondente; **se todos passarem** (esperado: a regra é herdada de `pode_ler_estudo` e das travas já criadas), registrar nas Notas, caso a caso, **por que** passou (qual regra herdada cobre) e confirmar que cada teste **falha de verdade** quando a regra correspondente é sabotada (as sabotagens da T072 cobrem isso).
- [X] T069 [US6] Revisar `src/components/QuizResponder.tsx` e `src/app/(app)/estudos/[id]/quiz/page.tsx` para os casos (a) a (g) do T067: recarregar a versão nova, descartar o rascunho local de versão antiga, manter o resultado já exibido, e nunca mostrar a correção de uma tentativa repetida (só a pontuação). Rodar `npx supabase test db`, `npm run test:integracao` e `npm run test:e2e -- quiz-mudou` até ficarem verdes (passos 12 a 14 do [quickstart.md](quickstart.md)).

**Ponto de verificação**: as regras de acesso e de integridade valem em todas as mudanças de estado do estudo, do ministério e do quiz.

---

## Fase 9: Acabamento e transversais

**Objetivo**: acessibilidade, desempenho, prova de que os testes pegam erros de verdade, documentação e fechamento.

- [X] T070 [P] Ajustar `tests/e2e/acessibilidade.spec.ts` (axe) para incluir `/estudos/<id>` (com o bloco Quiz, sem tentativa e com tentativas), `/estudos/<id>/quiz` (pergunta, revisão e resultado, com acerto e erro), `/estudos/gerenciar/<id>` (cartão Quiz), `/estudos/gerenciar/<id>/quiz` (editor em rascunho, publicado e com erros) e a prévia, em celular e computador, sem violações; conferir `h1` único por tela, foco visível, alvos ≥ 44 px, nomes acessíveis de **Subir**/**Descer**/**Remover**, ausência de rolagem horizontal a 360 px, **acerto e erro distinguíveis sem cor** (CS-009) e o percurso inteiro (responder, revisar, enviar, ver o resultado) **só com teclado**.
- [X] T071 [P] Escrever `tests/e2e/quiz-desempenho.spec.ts` (Playwright, **CS-010**): quiz de 20 perguntas × 5 alternativas; com a rede limitada como um celular comum (mesmo perfil de `scripts/auditoria/`, via `Network.emulateNetworkConditions`), a **primeira pergunta aparece em ≤ 2 s** depois do toque em **Fazer quiz** e o **resultado em ≤ 2 s** depois do envio; registrar os tempos nas Notas.
- [X] T072 Fazer o **teste do teste (sabotagem)** da [matriz §8](contracts/matriz-permissoes.md): numa branch ou stash descartável, aplicar **uma por vez** as 7 sabotagens, rodar `npx supabase test db` e `npm run test:integracao` e confirmar o que fica vermelho: **(1)** `grant select on gabaritos_quiz to authenticated` → **107**, `quiz-acesso-api` e `quiz-acesso` (rede); **(2)** tirar a comparação de `versao` em `enviar_tentativa_quiz` → **108**, **114**, `quiz-mudou`; **(3)** trocar `on conflict do nothing` por inserção simples → **108**, `quiz-enviar-concorrente`; **(4)** tirar o limite de três pessoas de `resumo_quiz` → **113**, `quiz-privacidade-api`, `quiz-privacidade`; **(5)** política de leitura de `tentativas_quiz` para administradores → **107**, **113**, `quiz-privacidade-api`; **(6)** `pode_ler_estudo` trocado por `true` na política de `quizzes` → **107**, **114**, `quiz-acesso-api`, `quiz-acesso`; **(7)** `corrigir_previa_quiz` gravando uma tentativa → **110**, `quiz-criar-publicar`. Descartar as sabotagens e registrar o resultado nas Notas (qual teste pegou qual). Se alguma sabotagem **não** deixar nada vermelho, escrever o teste que falta antes de seguir.
- [X] T073 [P] Escrever `docs/decisions/0019-quiz-gabarito-fechado-versao-e-resultados-do-dono.md` (decisões D1, D3, D6, D7, D8, D9 e D14 do [research.md](research.md): gabarito em tabela fechada, versão do quiz e travas, idempotência por chave do cliente, resultados do dono e resumo com mínimo de três (inclusive o limite conhecido R5), respostas em andamento no aparelho; a regra "novo objeto que lê `gabaritos_quiz` exige novo teste" (R1); alternativas descartadas) no formato da `0017`.
- [X] T074 [P] Atualizar `docs/estrutura.md` (a linha **Quiz** na tabela da seção 2, com telas, regras `src/lib/quiz/`, pgTAP `106–114` e "Leia também"; a linha de "Para esta tarefa, leia isto" para mudar uma permissão do quiz, apontando para `specs/011…/contracts/matriz-permissoes.md` e a ADR 0019; e a linha de **Estudos**, que ganhou o cartão Quiz), o `README.md` (lista de funcionalidades e como rodar os testes novos) e o `CONTRIBUTING.md` se houver regra nova; marcar o `Status` de [spec.md](spec.md) e de [plan.md](plan.md) como implementada; trocar em `spec.md` a premissa "limites sugeridos, para o plano confirmar" por "confirmados no plano"; **corrigir no `plan.md`** a lista de migrações (**oito**, com os nomes desta lista), a numeração dos testes pgTAP (`106` a `114`) e a árvore de componentes (acrescentar `ContinuarQuiz.tsx` e `BotaoSairCliente.tsx` se foram criados).
- [X] T075 Rodar o roteiro completo do [quickstart.md](quickstart.md) (passos 1 a 21) com `npx supabase db reset` limpo e registrar os resultados nas Notas; conferir em **aparelho real** (iPhone e Android) o `localStorage` em aba privada e o aviso (passos 7 e 17), a leitura por leitor de tela (TalkBack e VoiceOver, passo 18) e o giro de tela sem perder resposta (passo 20); cronometrar o **CS-001** (responder um quiz de 10 perguntas, vendo o resultado, em < 3 min, desde a tela inicial) e o **CS-002** (criar e publicar um quiz de 5 perguntas × 4 alternativas em ≤ 10 min, seguindo só a tela) e, se possível, o teste com 2 ou 3 líderes reais publicando o primeiro quiz (**CS-012**). Anotar o que **não** foi possível verificar.
- [X] T076 Limpeza: confirmar que nenhum arquivo de rascunho ou sabotagem foi commitado, que o `seed.sql`, as migrações e os testes só têm dados **fictícios** (procurar nomes e e-mails reais com `git grep`), que `git status` não tem sobras e que `.specify/feature.json` aponta para esta funcionalidade.
- [X] T077 Rodar `npm run lint`, `npm run typecheck`, `npm test`, `npx supabase test db`, `npm run test:integracao` e `npm run test:e2e` completos e corrigir o que falhar; conferir que **nenhuma célula** das tabelas da matriz (§3, §4, §5, §6 e §7) ficou sem teste (cada linha mapeada a um arquivo e um número de teste, registrado nas Notas); conferir os requisitos RF-001 a RF-037 e os critérios CS-001 a CS-012 contra os testes e as medições; abrir o PR para `develop` com o contexto, a mudança, a motivação, os conceitos de teste explicados (sabotagem, controle positivo, simultaneidade, rede) e o resultado da sabotagem (T072), incluindo o checklist de acessibilidade e mobile das telas novas (quality gates da constituição) e a **aprovação manual das migrações em produção** (ADR 0005): produção está atrás do `develop`, então promover para `main` continua sendo decisão explícita do mantenedor.

---

## Dependências e ordem de execução

```text
Fase 1 (Preparação)
   └─▶ Fase 2 (Fundação)  ── bloqueia tudo
          └─▶ US1 Responder (P1) 🎯 MVP ── acesso, gabarito fechado, correção, matriz de leitura
                 └─▶ US2 Criar/prévia/publicar (P1) ──┬─▶ US3 Editar/despublicar/excluir (P2)
                                                      ├─▶ US4 Refazer: última e melhor (P2)   (precisa só de US1)
                                                      ├─▶ US5 Resumo e privacidade (P2)       (precisa de US1; US2 ajuda a testar)
                                                      └─▶ US6 Acesso e mudanças (precisa de US1, US2 e US3)
                                                                                    └─▶ Acabamento
```

- **US1** depende só da Fundação (e já entrega o responder completo com o conteúdo do seed e da massa de teste).
- **US2** depende da US1 (`QuizResponder` e `ResultadoQuiz` com `modo="previa"`, `corrigir_quiz_interna`, políticas de leitura).
- **US3** depende da US2 (`salvar_quiz`, `publicar_quiz` e o editor).
- **US4** depende só da US1 (visão e bloco); **US5** depende da US1 (e usa criar/publicar da US2 nos testes de ponta a ponta).
- **US6** depende da US1, da US2 e da US3 (`despublicar_quiz` e `excluir_quiz`).
- **Dentro de cada história**: testes (vermelhos) → migração → biblioteca → componentes → páginas e ações → rodar e verificar.
- As histórias que **editam os mesmos arquivos** (`QuizResponder.tsx`, `BlocoQuiz.tsx`, `EditorQuiz.tsx`, `AcoesQuiz.tsx`, `consultas.ts`, `acoes.ts`) devem ser feitas **em sequência**, ou em paralelo só combinando a ordem dos commits.
- A Fase 9 só começa com as histórias desejadas prontas; **T072 (sabotagem) e T077 (PR)** são sempre os últimos.

## Oportunidades de paralelismo

- **Fundação**: T006, T008, T009, T010 e T011 em paralelo (arquivos diferentes); T007 só depois de T006 estar vermelho; T009 só passa depois de T007.
- **US1**: os testes T012 a T020 em paralelo (T014, T018 e T019 precisam do apoio T015); T021, T025 e T026 em paralelo com as migrações T022 e T023.
- **US2**: os testes T034 a T037 em paralelo; T040, T043 em paralelo com as migrações T038 e T039 (que são em sequência).
- **US3**: T047 a T049 em paralelo. **US4**: T053 a T055 em paralelo. **US5**: T060 a T062 em paralelo. **US6**: T066 e T067 em paralelo.
- **US4 e US5** não editam as mesmas migrações nem testes: podem ser feitas por sessões diferentes depois da US1, desde que combinem os arquivos compartilhados (`BlocoQuiz.tsx`, `consultas.ts`, `pontuacao.ts`).
- **Acabamento**: T070, T071, T073 e T074 em paralelo.

## Estratégia de implementação

1. **MVP = Fundação + US1**: o app já deixa o leitor responder e ver o resultado (quiz vindo do seed), com o **gabarito inalcançável** e **toda** a regra de acesso provada nos 13 papéis. É o trecho de maior risco (sigilo e integridade da pontuação), por isso vem primeiro.
2. **Entrega 2 = US2**: a liderança cria, prévia e publica quizzes; é o produto utilizável (as duas histórias P1).
3. **Entrega 3 = US3**: corrigir e retirar o quiz com segurança (versão e travas).
4. **Entrega 4 = US4 e US5**: evolução pessoal e resumo anônimo (privacidade).
5. **Entrega 5 = US6**: prova de que tudo continua certo quando estudo, ministério e quiz mudam.
6. **Acabamento** com a sabotagem antes de abrir o PR.
7. Um PR único da funcionalidade para `develop` (constituição: ajustes da mesma funcionalidade seguem no mesmo PR); commits pequenos por tarefa ou grupo de tarefas, em pt-BR e Conventional Commits.

## Notas de implementação

### Preparação e Fundação (T001 a T011)

- **T001**: branch `011-quiz-estudos` criada de `origin/develop` (a 010 já estava lá, PR #24). Linha de base: lint, tipos, 996 testes unitários e 105 arquivos pgTAP verdes (integração e ponta a ponta ficam para o fechamento).
- **T002 (Next 16)**: `params` e `searchParams` são `Promise` nas páginas (confirmado em `file-conventions/page.md`); as ações seguem o padrão de `resultado-acao.ts` da 010. Nada novo além do que a 010 já usa.
- **T004 (exclusão de conta)**: `perfis.id` referencia `auth.users` com `on delete cascade`, então apagar a conta apaga `perfis` e, em cascata, as tentativas (`pessoa_id ... on delete cascade`). Provado no pgTAP 106 (apagar `auth.users` de PX remove as tentativas dele e mantém as dos outros).
- **T005 (ordem de travas)**: `exigir_gestor_estudo` trava a linha de `estudos` (`for update`) e nenhuma função da 010 toca em `quizzes`; portanto a única ordem possível é `estudos → quizzes`, e `enviar_tentativa_quiz` (que não trava `estudos`, só `quizzes for share`) não cria ciclo.
- **T007**: a FK composta do gabarito usa `on delete set null (alternativa_id)` (lista de colunas obrigatória; Postgres 17). Provado no 106 (apagar a alternativa correta deixa `alternativa_id` nulo e mantém o gabarito).
- **Desvio sem consequência**: o teste 106 passou de primeira ao aplicar a migração; ele foi visto **vermelho antes** (44 de 44 falhando sem as tabelas).

### História 1: responder ao quiz (T012 a T033)

- **Vermelho antes do verde**: 107 (visibilidade, controles) e 108 (função inexistente) falharam antes das migrações 002 e 003; unitários T016/T017 falharam antes de `rascunho-local.ts` e `pontuacao.ts`. Os testes de integração e e2e (T014, T018, T019, T020) foram escritos **depois** das migrações e da tela (ficaram verdes de primeira, com controles positivos); o vermelho deles não foi visto.
- **Decisão Q5 × Q23** (conflito dentro do próprio contrato): quem **lê o estudo** mas o quiz está em rascunho ou foi despublicado recebe `quiz_mudou` (precisa disso para a mensagem "o quiz mudou", RF-021); quem **não lê o estudo** (outro ministério, pendente etc.) recebe `sem_permissao`, igual a quiz inexistente. A permissão do estudo vem antes de ver o estado do quiz, então rascunho de quiz nunca vaza para quem não lê o estudo. Provado em 108 (Q4 QY2 e Q23).
- **Envio de gestor em estudo em rascunho** (QX1): recusado com `sem_permissao` para todos, inclusive ADM (usa a prévia).
- **Repetição** (Q7): com a versão trocada depois, a segunda chamada devolve só a pontuação (`itens` nulo). Provado.
- **`corrigir_quiz_interna`** valida a forma (lista de objetos) e recusa com `respostas_incompletas` qualquer lixo, inclusive ids que não são uuid.
- **Tela**: o rascunho local é restaurado num `setTimeout(0)` (regra do lint contra `setState` síncrono em efeito). `BotaoSair` virou um invólucro de `BotaoSairCliente` (limpa `imbutanta:quiz:*` antes da ação `sair`).
- **Seed**: quiz fictício publicado em "Introdução aos Salmos"; "Fotos da nossa história" fica sem quiz.
- **Resultado do T033**: `npx supabase db reset`, `npx supabase test db` (pgTAP completo), `npm test` (1038 passam), `npm run test:integracao` (304 passam), lint e tipos limpos, e2e `quiz-responder quiz-acesso` (15 passam).

### História 2: criar, editar e publicar (T034 a T046)

- **Vermelho antes do verde**: 109 e 110 e o unitário `editor-quiz` falharam antes das migrações 004 e 005 e de `editor.ts`. O e2e `quiz-criar-publicar` foi escrito depois da tela (o fluxo principal passou de primeira; falharam e foram corrigidos três pontos de teste e um defeito real, abaixo).
- **Defeito real achado pelo e2e**: falha de rede numa Server Action **lança no cliente** (o `try/catch` do servidor não cobre isso). `EditorQuiz` e `QuizResponder` passaram a capturar a falha e manter tudo na tela, com "Tentar de novo" no envio (mesmo identificador).
- **Correção da matriz §4**: a matriz dava **LZ** como gestor de Z; na prática `eh_lider_de` exige ministério ativo (regra da 010, teste 098), então LZ não gerencia nada em Z. Matriz corrigida; o teste 109 prova (LZ recebe `sem_permissao`; só ADM recebe `ministerio_inativo` ao publicar).
- **"Duas alternativas corretas"** (Q2) não existe no modelo (o gabarito guarda uma alternativa por pergunta, chave primária); o caso se reduz a "nenhuma correta" (`correta`).
- **`corrigir_previa_quiz`** devolve `{ tentativa_id: null, acertos, total, repetida: false, itens }`; quiz inexistente ou sem perguntas = `quiz_invalido` (`pergunta=0;campo=quiz`).
- **Rotas**: `/estudos/gerenciar/*` já é coberta pelo prefixo em `REGRAS_DE_ROTA`; nada mudou em `permissoes.ts`. O líder de outro ministério (LY) chega à rota e vê a mesma tela "Estudo não disponível"; participante e membro sem ministério são levados ao início.
- **Resultado do T046**: `db reset`, pgTAP completo (110 arquivos), `npm test` (1061), integração (304), lint, tipos e e2e `quiz-criar-publicar quiz-responder quiz-acesso` (20) verdes.

*(Preenchido durante a implementação: o que mudou no Next 16 (T002), a exclusão de conta (T004), a ordem de travas (T005), o resultado das sabotagens (T072), os tempos (T071), o roteiro (T075), o mapa de cobertura da matriz e dos critérios (T077) e tudo o que ficou sem verificar.)*

### História 3: voltar a rascunho e excluir (T047 a T052)

- 111 (40 verificações) e o Q20 (envio × despublicar e envio × salvar, 20 rodadas cada, sem impasse) nasceram vermelhos e passaram com a migração 006. No Q20 o `salvar_quiz` da disputa regrava as mesmas perguntas (mesmos ids), senão o quiz esvaziado gerava `respostas_incompletas` e não `quiz_mudou`.
- `despublicar_quiz` e `excluir_quiz` não são barrados por ministério inativo (só publicar é); ambos devolvem `nao_encontrado` quando não há quiz para quem gerencia e `transicao_invalida` ao despublicar um rascunho.
- A tela (`AcoesQuiz`) usa confirmação própria em `alertdialog`, com os textos exatos do contrato, em vez de `AcaoComConfirmacao` (que é de formulário/ação de servidor e não trata queda de rede). Falha de rede mantém o quiz como estava e mostra "Sem conexão…".
- O e2e (`quiz-editar-excluir`, 4 testes) foi escrito depois da tela; o teste da mensagem de envio recusado confere o texto real ("Este quiz foi alterado enquanto você respondia").

### História 4: refazer e acompanhar a evolução (T053 a T059)

- 112 (18 verificações) e os 7 testes novos de `pontuacao-quiz` nasceram vermelhos (visão e funções ausentes) e passaram com a migração 007 e `descreverPontuacao`/`melhorEUltima`. O e2e (`quiz-refazer`, 5 testes) foi escrito depois da tela.
- Correção do meu próprio teste: a tentativa da massa de LX em QX2 (09/12) é a mais recente, então a "última" é 2/3, não a que eu inseri por último na ordem do script.
- Visão com `security_invoker`: não aceita `update`/`delete` (sem permissão) e `delete` direto na visão falha por não ser atualizável; o teste confere os privilégios em vez de executar o `delete`.
- `ContinuarQuiz` (cliente) lê o rascunho só depois da primeira pintura; o bloco continua sendo componente de servidor. "Fazer quiz" × "Refazer quiz" se confundem por substring em seletores: o e2e usa `exact`.

### História 5: resumo sem identificar ninguém (T060 a T065)

- 113 (33 verificações) nasceu vermelho (sem `resumo_quiz`) e passou com a migração 008; integração (10) e e2e (4) escritos junto/depois.
- **Achado da camada de API:** o pgTAP passou com `resumo_quiz` marcada `stable`, mas pela API pública a chamada falhou com `25006` (transação só de leitura, porque `exigir_gestor_estudo` trava a linha do estudo). Só o teste de integração com sessão real pegou; a função ficou sem `stable` e há um comentário na migração explicando.
- A média usa a soma dos acertos sobre a soma dos totais da última tentativa de cada pessoa na versão atual (ex.: 3, 1 e 2 de 3 = 6/9 = 67%).
- `tests/integration` rodou uma vez logo após `db reset` com erro P0001 transitório e passou nas rodadas seguintes (sem mudança de código); registrado como suspeita de corrida da sessão recém-criada. O `090` de informativos falha se rodado com dados de e2e sobrando no banco (sujeira de execuções anteriores, não do quiz); depois de `db reset` passa.

### História 6: mudanças de acesso no tempo (T066 a T069)

- **Nenhuma migração nova** (a `20261205120009_quiz_ajustes_acesso.sql` não foi necessária): 114 (36 verificações) e `quiz-mudou` (7 e2e) passaram de primeira contra o que já existia, como previsto. Por que cada caso passa: T1/T4/Q6/Q18 pela herança de `pode_ler_estudo` (envio e leitura passam por ela); T2/T3 pela comparação de `versao` sob `for share` (despublicar e republicar sempre trocam a versão); T5/T6/Q17 porque `pode_ler_estudo` aceita estudo arquivado e `publicar_quiz` é a única operação que checa ministério ativo; T7 pela chave primária da tentativa; T8/T10/Q15 pelas cascatas; T9 pela exclusão em cascata das tentativas; Q19 porque `salvar_quiz` nunca escreve em `estudos`. Cada teste tem controle positivo (o mesmo envio antes da mudança passa) e a sabotagem da T072 prova que falham de verdade.
- **T069 (revisão da tela):** já atende: "Começar de novo" recarrega a versão nova; `lerRascunho` apaga o rascunho local de versão antiga; o resultado já exibido não some quando o quiz muda; a resposta de tentativa repetida de quiz que já mudou traz só a pontuação (`itens` nulo), sem correção.
- **(g) duas abas:** as abas dividem o rascunho do aparelho. A aba em segundo plano hidrata atrasada e pode recuperar o rascunho da primeira (mesmo identificador = conta uma vez); se cada uma começa sozinha, contam uma cada. O teste afirma "entre 1 e 2, nunca zero nem mais que uma por aba", pois o número exato depende do tempo do navegador.

### Acabamento: acessibilidade, desempenho e sabotagem (T070 a T072)

- **T070 (axe):** `acessibilidade.spec.ts` ganhou o teste "telas do quiz" (bloco sem e com tentativas, pergunta, revisão, resultado com acerto e erro, cartão e editor — somente leitura, rascunho e com erros — e prévia, em 360 px e em computador): zero violações, um `h1` por tela, títulos em ordem, alvos ≥ 44 px, nomes únicos de Subir/Descer/Remover e o percurso inteiro de responder só com teclado. **Achado:** a tela da pergunta não tinha `h1`; entrou "Quiz" no topo. O botão do Next.js Dev Tools (32 px, só em desenvolvimento) fica fora da conferência de alvos.
- **T071 (CS-010):** quiz de 20 × 5 em rede de celular (1,6 Mbps, 150 ms), no servidor de **desenvolvimento**: primeira pergunta em **877 ms** e resultado em **322 ms** (orçamento de 2 s; no CI roda contra a produção e vale 2 s, aqui 12 s de folga). Medir de novo na produção do PR.
- **T072 (sabotagem), uma por vez, aplicada direto no banco local e desfeita com `db reset`** (sem controle: tudo verde antes de cada uma):

  | # | Sabotagem | Ficou vermelho |
  |---|-----------|----------------|
  | 1 | `grant select on gabaritos_quiz to authenticated` (com e sem política `using (true)`) | pgTAP 106 e 107; integração `quiz-acesso-api`; e2e `quiz-acesso` **só depois** de acrescentar o teste de acesso direto (antes, o e2e pela rede da página não via nada) |
  | 2 | tirar a comparação de `versao` em `enviar_tentativa_quiz` | pgTAP 108 e 114; e2e `quiz-mudou` |
  | 3 | tirar `on conflict (id) do nothing` | **nada ficou vermelho** no início: o disparo único de 10 chamadas não cai na janela da corrida. Escrito o teste que faltava (40 rodadas × 10 chamadas): falha logo na rodada 0 com `23505` |
  | 4 | tirar o limite de três pessoas em `resumo_quiz` | pgTAP 113; integração `quiz-privacidade-api`; e2e `quiz-privacidade` |
  | 5 | política de leitura de `tentativas_quiz` para administradores | pgTAP 107, 112, 113 e 114; integração `quiz-acesso-api` e `quiz-privacidade-api`; e2e `quiz-privacidade` |
  | 6 | política de `quizzes` sem o estudo (`using (true)`) | pgTAP 107 e 114; integração `quiz-acesso-api`; e2e `quiz-acesso` |
  | 7 | `corrigir_previa_quiz` gravando uma tentativa | pgTAP 110; e2e `quiz-criar-publicar` |

  Diferenças em relação à matriz §8: a 1 e a 3 exigiram teste novo (acima); a 2 não derrubou a integração (o caso "quiz mudou" está no pgTAP e no e2e); a 5 também derrubou 112 e 114, e a 6 não derrubou 114 por causa da prévia, mas sim por T4/Q18.

### Documentação (T073 e T074)

- ADR `0019` escrita no formato da `0017` (decisões D1, D3, D6, D7, D8, D9 e D14; regra R1 "objeto novo que lê `gabaritos_quiz` exige teste novo"; o limite conhecido do ataque de diferença no resumo).
- `docs/estrutura.md` (linha **Quiz**, a tarefa "mudar uma permissão do quiz" e a nota na linha de Estudos), `README.md` (seção Quiz), `spec.md` e `plan.md` (status, oito migrações com os nomes reais, pgTAP 106–114 e a árvore de componentes com `CartaoQuizGestao`, `ContinuarQuiz` e `BotaoSairCliente`). O `CONTRIBUTING.md` não ganhou regra nova.

### Fechamento (T075 a T077)

- **Rodada final** (banco recriado com `db reset`): lint e typecheck limpos; `npm test` 1070; pgTAP 114 arquivos; integração 317; e2e completo **351 passaram, 3 falharam e 3 foram ignorados** (17 min). As 3 falhas são de áreas que o quiz não tocou (`acessibilidade` de informativos, `informativos-publicos-entradas`, `regras-publicar`) e **passam quando rodadas isoladas**: instabilidade da rodada longa (dados de execuções anteriores no banco), não regressão. Registrado, não corrigido.
- **Cobertura da matriz:** §3 em 107 + `quiz-acesso-api` + `quiz-acesso`; §4 em 109, 110 e 111; §5 em 113 + `quiz-privacidade-api`; §6 Q1–Q24 em 106 a 114, `editor-quiz`, `pontuacao-quiz` e `quiz-enviar-concorrente` (Q20); §7 T1–T10 em 114 e `quiz-mudou`.
- **T075, o que NÃO foi possível verificar:** aparelho real (iPhone/Android), `localStorage` em aba privada, TalkBack/VoiceOver, giro de tela, cronômetros de CS-001, CS-002 e o teste com líderes reais (CS-012). Os equivalentes automáticos passaram (e2e, axe, desempenho em rede limitada); o resto fica para o roteiro manual do mantenedor.
- **T076:** só dados fictícios (busca por e-mails reais sem resultado), nenhuma sabotagem versionada (foram feitas direto no banco local), `.specify/feature.json` aponta para a 011. `specs/010…/descricao-pr.md` segue sem commit.
- **T077, pendente por decisão do mantenedor:** **PR não aberto**. Migrações em produção exigem aprovação manual (ADR 0005) e promover para `main` é decisão sua.
