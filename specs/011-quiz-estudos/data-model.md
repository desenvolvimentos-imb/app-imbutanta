# Modelo de Dados: Quiz dos Estudos

**Spec**: [spec.md](spec.md) | **Decisões**: [research.md](research.md) | **Funções**: [contracts/banco-rpc.md](contracts/banco-rpc.md)

Tudo vive no Postgres do Supabase, em **5 tabelas**, **1 tipo**, **1 visão** e **10 funções** novas (8 públicas e 2 internas). **Nenhuma tabela
nem função existente é alterada** (a leitura herda a política de `estudos` chamando a função `pode_ler_estudo` e a
exclusão do estudo apaga o quiz por cascata). Ninguém escreve direto: não há política nem permissão de
`insert/update/delete` para `authenticated`; só as funções `security definer`.

## Visão geral

```text
estudos (010) 1 ──── 0..1 quizzes 1 ──── 1..20 perguntas_quiz 1 ──── 2..5 alternativas_quiz
                         │                          │
                         │                          └── 1 gabaritos_quiz   (alternativa correta + explicação; ninguém lê direto)
                         │
                         └── 0..n tentativas_quiz ──── 1 perfis (001)   (só pontuação; sem alternativas marcadas)
```

Excluir o estudo apaga o quiz, as perguntas, as alternativas, os gabaritos e as tentativas (cascata). Excluir a conta
(`perfis`) apaga as tentativas da pessoa (RF-034).

## Tipo

| Tipo | Valores |
|------|---------|
| `situacao_quiz` | `rascunho`, `publicado` |

## Tabelas

### `quizzes`

| Coluna | Tipo | Regra |
|--------|------|-------|
| `id` | uuid, PK | `gen_random_uuid()` |
| `estudo_id` | uuid, **único**, não nulo | FK `estudos(id)` `on delete cascade`; **um quiz por estudo** (RF-001) |
| `situacao` | `situacao_quiz`, não nulo | padrão `rascunho` (RF-002) |
| `versao` | uuid, não nulo | muda a cada `salvar_quiz`, `publicar_quiz` e `despublicar_quiz` (D3) |
| `criado_por` | uuid, anulável | FK `perfis(id)` `on delete set null`; só referência; **não legível** pelos leitores |
| `criado_em`, `atualizado_em` | timestamptz | padrão `now()`; `atualizado_em` muda junto com a versão |

Índice único em `estudo_id` já serve de busca por estudo.

### `perguntas_quiz`

| Coluna | Tipo | Regra |
|--------|------|-------|
| `id` | uuid, PK | **vem do editor** (uuid gerado no cliente), para a correção citar a pergunta |
| `quiz_id` | uuid, não nulo | FK `quizzes(id)` `on delete cascade` |
| `posicao` | smallint, não nulo | 1 a 20; único por quiz (`unique (quiz_id, posicao)`) |
| `enunciado` | text, não nulo | até 300 caracteres (RF-003, limites sugeridos). **Pode estar vazio no rascunho** (a completude é exigida só ao publicar) |

### `alternativas_quiz`

| Coluna | Tipo | Regra |
|--------|------|-------|
| `id` | uuid, PK | vem do editor |
| `pergunta_id` | uuid, não nulo | FK `perguntas_quiz(id)` `on delete cascade` |
| `posicao` | smallint, não nulo | 1 a 5; único por pergunta |
| `texto` | text, não nulo | até 150 caracteres; **pode estar vazio no rascunho** |

> **Não existe coluna "correta" aqui.** Essa é a decisão central (D1): o gabarito mora em outra tabela.

### `gabaritos_quiz`

| Coluna | Tipo | Regra |
|--------|------|-------|
| `pergunta_id` | uuid, PK | FK `perguntas_quiz(id)` `on delete cascade` (uma linha por pergunta) |
| `alternativa_id` | uuid, **anulável** | FK composta `(pergunta_id, alternativa_id)` → `alternativas_quiz (pergunta_id, id)` com `on delete set null (alternativa_id)` (a lista de colunas é obrigatória: sem ela o Postgres tentaria anular também `pergunta_id`, que é a chave primária; vale no Postgres 15 ou mais, o projeto usa o 17). Nulo = "ainda não marcou a correta" (rascunho); remover a alternativa correta deixa a pergunta sem correta, e a publicação a recusa |
| `explicacao` | text, anulável | até 500 caracteres; nulo ou vazio = sem explicação |

Restrição: a alternativa marcada **pertence à mesma pergunta** (`gabaritos_quiz` confere por gatilho de validação ou por
FK composta `(pergunta_id, alternativa_id)` → `alternativas_quiz(pergunta_id, id)`; a FK composta é a preferida, por não
depender de código). **Sem nenhuma permissão** para `anon` ou `authenticated` (RF-012).

### `tentativas_quiz`

| Coluna | Tipo | Regra |
|--------|------|-------|
| `id` | uuid, PK | **gerado no aparelho** antes do envio: é a chave de idempotência (D6) |
| `quiz_id` | uuid, não nulo | FK `quizzes(id)` `on delete cascade` |
| `pessoa_id` | uuid, não nulo | FK `perfis(id)` `on delete cascade` (exclusão de conta apaga os resultados) |
| `versao` | uuid, não nulo | versão do quiz respondida; usada no resumo (D14) |
| `acertos` | smallint, não nulo | `0 ≤ acertos ≤ total` |
| `total` | smallint, não nulo | 1 a 20 |
| `criado_em` | timestamptz, não nulo | padrão `now()`; exibido em fuso de São Paulo |

Índice `(quiz_id, pessoa_id, criado_em desc)` (visão de pontuações e resumo). **Não há coluna com alternativas
marcadas** (RF-033). Tentativas em prévia **nunca** entram aqui.

## Visão

### `minhas_pontuacoes_quiz` (`security_invoker`)

Uma linha por quiz em que **a pessoa que consulta** tem tentativa (a política de dono de `tentativas_quiz` faz o filtro):
`quiz_id`, `ultima_acertos`, `ultima_total`, `ultima_em`, `melhor_acertos`, `melhor_total`, `melhor_em`, `tentativas`.
"Melhor" = maior `acertos/total`; empate: a mais recente (D13).

## Acesso (resumo; matriz completa em [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md))

| Objeto | `anon` | `authenticated` |
|--------|--------|-----------------|
| `quizzes` | nada | `select` com política `quiz_ler` (estudo legível **e** publicado, ou gestor do estudo); sem `criado_por` |
| `perguntas_quiz`, `alternativas_quiz` | nada | `select`, política que herda a de `quizzes` |
| `gabaritos_quiz` | nada | **nada** |
| `tentativas_quiz` | nada | `select` **só** com `pessoa_id = auth.uid()`; nenhuma escrita |
| `minhas_pontuacoes_quiz` | nada | `select` |
| funções públicas | nada | `execute` (ver o contrato) |

## Regras e transições

**Estado do quiz**

| De | Para | Por | Condições |
|----|------|-----|-----------|
| (não existe) | rascunho | `salvar_quiz` | gestor do estudo |
| rascunho | rascunho | `salvar_quiz` | regrava tudo; nova `versao` |
| rascunho | publicado | `publicar_quiz` | quiz completo (abaixo); ministério ativo; nova `versao` |
| publicado | rascunho | `despublicar_quiz` | nova `versao` |
| qualquer | (apagado) | `excluir_quiz` | apaga perguntas, gabaritos e **todas as tentativas** |

`salvar_quiz` em quiz publicado → `quiz_publicado`.

**Quiz completo para publicar** (RF-026): 1 a 20 perguntas; cada uma com enunciado preenchido (sem contar espaços),
2 a 5 alternativas, **todas preenchidas** (uma alternativa vazia é recusada com o campo indicado, conforme "textos
vazios são recusados"; a publicação nunca descarta nem altera o que a pessoa escreveu), diferentes entre si (sem
diferenciar maiúsculas, acento e espaços nas pontas) e exatamente uma correta marcada.

**Limites** (por restrição de tabela **e** conferidos em `salvar_quiz`): até 20 perguntas; até 5 alternativas por
pergunta; enunciado até 300; alternativa até 150; explicação até 500 caracteres.

**Pontuação**: `acertos` = perguntas em que a alternativa marcada é a do gabarito; `total` = número de perguntas do quiz
na versão; todas valem o mesmo (RF-004).

**Resumo** (`resumo_quiz`): considera a última tentativa de cada pessoa **na versão atual**; só devolve números se houver
**3 ou mais pessoas** (D8, D14).

## Mapa dos requisitos para o modelo

| Requisito | Onde é garantido |
|-----------|------------------|
| RF-001 um quiz por estudo | `unique (estudo_id)` |
| RF-003 limites de perguntas e alternativas | restrições em `perguntas_quiz`/`alternativas_quiz` + `salvar_quiz` |
| RF-006 a RF-011 acesso herdado | política `quiz_ler` sobre `estudos_ler` |
| RF-012 gabarito não chega | `gabaritos_quiz` sem permissão (teste dos 13 papéis) |
| RF-019 tentativa única | `tentativas_quiz.id` como PK + `on conflict do nothing` |
| RF-021 quiz mudou | `versao` + `for share`/`for update` |
| RF-031 resultado só do dono | política `tentativas_quiz` por `pessoa_id` |
| RF-032 resumo e limite de três | `resumo_quiz` |
| RF-033 sem alternativas guardadas | não há coluna; teste confere o esquema |
| RF-034 exclusão da conta | `on delete cascade` em `pessoa_id` |
| RF-008 excluir estudo | `on delete cascade` em `estudo_id` |
