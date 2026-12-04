# Contrato do Banco: leitura e funções (RPC) do Quiz

Complementa o [data-model.md](../data-model.md) e segue o padrão do
[banco-rpc.md da 010](../../010-estudos-texto-video-fotos/contracts/banco-rpc.md). Todas as funções são
`security definer` com `set search_path = public`, **confirmam a permissão por dentro antes de qualquer trava ou
leitura** e devolvem **códigos de erro estáveis** (o texto da exceção é o código; o app os traduz em
`src/lib/quiz/erros.ts`). Todas exigem login (`auth.uid()` não nulo); `anon` não executa nenhuma. Quando o estudo ou o
quiz **não existe**, o **administrador** recebe `nao_encontrado` e **os demais** recebem `sem_permissao` (não revelar
existência, como na 010).

## Leitura (sem função)

| Origem | Quem | O que devolve |
|--------|------|---------------|
| Tabela `quizzes` (select) | `authenticated` (RLS) | Quiz do estudo que a pessoa pode ler: publicado, ou qualquer estado para quem gerencia. Colunas: `id`, `estudo_id`, `situacao`, `versao`, `atualizado_em` (**sem** `criado_por`) |
| Tabelas `perguntas_quiz` e `alternativas_quiz` (select) | `authenticated` (herdam a política do quiz) | Texto, na ordem. **Nunca** o gabarito nem a explicação |
| Tabela `gabaritos_quiz` | **ninguém** | Sem permissão: `permission denied` para qualquer consulta direta, de qualquer papel |
| Tabela `tentativas_quiz` (select) | `authenticated` (RLS) | **Só** as tentativas da própria pessoa |
| Visão `minhas_pontuacoes_quiz` | `authenticated` | Última e melhor pontuação da própria pessoa, por quiz |

O app **sempre lista as colunas** nas consultas (nunca `select *`), por hábito do projeto; a proteção do gabarito **não**
depende disso (ver D1).

A contagem de perguntas do bloco "Quiz" vem de `perguntas_quiz` (`count`), que passa pela mesma política.

## Edição

### `salvar_quiz(p_estudo, p_perguntas) → uuid`

Cria o quiz do estudo (se ainda não houver) e **substitui todas as perguntas** de forma atômica; devolve o `id` do quiz.

- **Quem**: `exigir_gestor_estudo(p_estudo)` (a função da 010: confere a permissão **antes** de qualquer trava, trava a linha
  do estudo e devolve o estudo). Administrador em qualquer estudo; líder nos do ministério que lidera.
- **Estado**: se o quiz existe e está `publicado` → `quiz_publicado`. Rascunho ou ainda inexistente: ok.
- `p_perguntas` (jsonb, array em ordem; **a ordem do array é a do quiz**):

  ```json
  [ { "id": "uuid", "enunciado": "…", "explicacao": "…|null",
      "alternativas": [ { "id": "uuid", "texto": "…" } ],
      "correta_id": "uuid|null" } ]
  ```

- **Valida** (limites, não completude): no máximo 20 perguntas (`limite_perguntas`); no máximo 5 alternativas por pergunta
  (`limite_alternativas`); enunciado ≤ 300, alternativa ≤ 150, explicação ≤ 500 caracteres (`texto_muito_longo` com o campo no
  detalhe); `id` de pergunta ou alternativa repetido, ou `correta_id` que não está nas alternativas da pergunta
  (`quiz_invalido`). **Textos vazios são aceitos** no rascunho.
- **Efeitos, na mesma transação**: trava a linha do quiz (`for update`); apaga as perguntas atuais (cascata leva as
  alternativas e os gabaritos); insere as novas com `posicao` 1, 2, 3…; grava `gabaritos_quiz` (alternativa correta e
  explicação); nova `versao`; `atualizado_em = now()`. **Não toca** em `estudos`.
- **Concorrência**: duas gravações simultâneas se enfileiram; **vale a última**.

### `ler_quiz_para_edicao(p_estudo) → jsonb`

Devolve o quiz **inteiro com o gabarito** para o editor e para a prévia: `{ "quiz_id", "situacao", "versao",
"perguntas": [ … mesma forma de salvar_quiz … ], "ministerio_ativo": bool }`; `null` se o estudo não tem quiz.

- **Quem**: só quem gerencia o estudo (`exigir_gestor_estudo`), senão `sem_permissao`. É **o único caminho**, além da
  correção, que lê `gabaritos_quiz`.

## Estados

Todas chamam `exigir_gestor_estudo(p_estudo)`, travam a linha do quiz (`for update`) e devolvem a linha de `quizzes` (sem
`criado_por`).

| Função | Transição | Erros além de `sem_permissao` / `nao_encontrado` |
|--------|-----------|---------------------------------------------------|
| `publicar_quiz(p_estudo)` | rascunho → publicado, nova `versao` | `transicao_invalida` (já publicado); `quiz_invalido` (detalhe `pergunta=N;campo=…`); `ministerio_inativo` |
| `despublicar_quiz(p_estudo)` | publicado → rascunho, nova `versao` | `transicao_invalida` (já rascunho) |
| `excluir_quiz(p_estudo)` | qualquer → apagado | Apaga o quiz, as perguntas e **todas as tentativas**; devolve vazio |

**`quiz_invalido` ao publicar**: o primeiro problema encontrado, na ordem das perguntas, com `DETAIL` no formato
`pergunta=<n>;campo=<campo>`, em que `campo` é um destes: `quiz` (nenhuma pergunta), `enunciado`, `alternativa:<m>`
(vazia), `alternativas` (menos de duas), `repetida:<m>` (igual a outra), `correta` (nenhuma marcada). O app mostra "Pergunta 3:
falta o enunciado", etc.

## Responder

### `enviar_tentativa_quiz(p_tentativa, p_quiz, p_versao, p_respostas) → jsonb`

Confere, corrige, grava a pontuação e devolve a correção. Idempotente pelo `p_tentativa` (D6).

- **Quem**: qualquer pessoa **que possa ler o estudo** do quiz (`pode_ler_estudo` sobre o estudo **e** o estudo em `publicado` ou `arquivado`: a `pode_ler_estudo` deixa administrador e líder lerem rascunho, mas **rascunho de estudo não aceita tentativa**, quem gerencia usa a prévia (Q4); `pode_ler_estudo` já exclui conta
  não aprovada, estudo em rascunho, outro ministério e ex-participante). Senão `sem_permissao` (ou `nao_encontrado` para o
  administrador quando o quiz não existe).
- `p_respostas` (jsonb): `[ { "pergunta_id": "uuid", "alternativa_id": "uuid" } ]`.
- **Ordem das conferências**:
  1. login e permissão (acima);
  2. trava `for share` na linha do quiz;
  3. **tentativa já existente**: se o `p_tentativa` existe para **outra pessoa** → `tentativa_invalida`; se existe da
     **mesma pessoa** → devolve a pontuação guardada, com a correção só se a `versao` ainda for a atual
     (`"repetida": true`);
  4. quiz fora de `publicado` **ou** `p_versao` diferente da versão atual → `quiz_mudou` (nada gravado);
  5. respostas: uma para **cada** pergunta do quiz, sem pergunta de fora nem repetida (`respostas_incompletas`), e cada
     alternativa pertence à pergunta (`resposta_invalida`);
  6. calcula `acertos` e `total` e grava com `insert … on conflict (id) do nothing`.
- **Devolve**:

  ```json
  { "tentativa_id": "uuid", "acertos": 7, "total": 10, "repetida": false,
    "itens": [ { "pergunta_id": "uuid", "marcada_id": "uuid", "correta_id": "uuid",
                 "acertou": true, "explicacao": "…|null" } ] }
  ```

  `itens` está na ordem das perguntas. É a **única** resposta que contém o gabarito para um leitor, e só depois de gravar.
- **Efeitos**: uma linha em `tentativas_quiz` (id, quiz, pessoa, versão, acertos, total). **Nenhuma alternativa marcada é
  guardada.**

### `corrigir_previa_quiz(p_estudo, p_respostas) → jsonb`

Mesma forma de saída, para quem gerencia testar o quiz **sem contar** a tentativa.

- **Quem**: `exigir_gestor_estudo(p_estudo)`; funciona com o quiz em **qualquer** estado (inclusive rascunho).
- Valida as respostas como acima (`respostas_incompletas`, `resposta_invalida`); quiz sem perguntas → `quiz_invalido`. **Não
  tem `insert`** nem `update`: nenhuma linha muda.

### `resumo_quiz(p_estudo) → jsonb`

Resumo para quem gerencia, sem identificar ninguém.

- **Quem**: `exigir_gestor_estudo(p_estudo)`.
- Devolve `{ "suficiente": false }` quando **menos de 3 pessoas** têm tentativa da **versão atual**, **sem quantidade nem
  média** (RF-032). Caso contrário `{ "suficiente": true, "pessoas": N, "media_percentual": P }`, em que `P` é
  `round(100 * sum(acertos) / sum(total))` sobre a **última tentativa de cada pessoa na versão atual**.
- Não devolve datas, ids de pessoas nem listas.

## Funções de apoio (internas, sem permissão para ninguém)

| Função | Papel |
|--------|-------|
| `corrigir_quiz_interna(quiz, respostas)` | Valida as respostas e devolve `(acertos, total, itens)`; **única** implementação do cálculo, usada por `enviar_tentativa_quiz` e `corrigir_previa_quiz` |
| `validar_quiz_para_publicar(quiz)` | Devolve o primeiro problema (`pergunta`, `campo`) ou nulo; usada por `publicar_quiz` |

`exigir_gestor_estudo` e `pode_ler_estudo` **já existem** (010) e são reaproveitadas sem alteração.

## Códigos de erro

Novos: `quiz_publicado`, `quiz_invalido`, `quiz_mudou`, `limite_perguntas`, `limite_alternativas`, `texto_muito_longo`,
`respostas_incompletas`, `resposta_invalida`, `tentativa_invalida`.
Reaproveitados: `sem_permissao`, `nao_encontrado`, `transicao_invalida`, `ministerio_inativo` (a tradução em
`erros.ts` do quiz dá a eles o texto certo, como a 010 fez).

## Permissões

| Objeto | `anon` | `authenticated` |
|--------|--------|-----------------|
| `quizzes`, `perguntas_quiz`, `alternativas_quiz` | nada | `select` (políticas) |
| `gabaritos_quiz` | nada | **nada** |
| `tentativas_quiz` | nada | `select` (política de dono) |
| `minhas_pontuacoes_quiz` | nada | `select` |
| `salvar_quiz`, `ler_quiz_para_edicao`, `publicar_quiz`, `despublicar_quiz`, `excluir_quiz`, `enviar_tentativa_quiz`, `corrigir_previa_quiz`, `resumo_quiz` | nada | `execute` |
| funções internas | nada | nada |
