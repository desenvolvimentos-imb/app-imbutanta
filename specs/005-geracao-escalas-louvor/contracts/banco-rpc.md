# Contrato do Banco: Funções (RPC) e Regras: Geração de Escalas do Louvor

Interface entre o app Next.js e o Supabase. Segue as convenções da 001–004
([banco-rpc.md da 004](../../004-disponibilidade-participantes/contracts/banco-rpc.md)): funções
`security definer` com `search_path` fixo, que **validam `auth.uid()` por dentro** e nunca confiam num
valor possivelmente nulo para decidir permissão; erros com código estável na mensagem; cada função tem
teste pgTAP (constitution IV). O app chama com `supabase.rpc('<nome>', {...})`.

**O banco NÃO calcula a escala.** As regras de preferência e o gerador vivem no motor TypeScript
([motor-geracao.md](motor-geracao.md)). Estas funções cuidam de **acesso, integridade e
atomicidade**.

**Papéis**: "gestor" = administrador aprovado **ou** líder válido do ministério (`eh_gestor_de`,
`exigir_gestor_ministerio`). **Toda** função abaixo exige gestor; as de escrita exigem também
ministério ativo (`ministerio_inativo`). Quem não é gestor recebe `sem_permissao` (escrita) ou `null`
(leitura), sem revelar existência.

**Ministério com geração**: o que tem regras cadastradas em `regras_ministerio`. As funções de
geração, relatório e conferência recusam outros ministérios com `geracao_sem_regras`.

## Novos códigos de erro

Somam-se aos da 001–004.

| Código | Significado | Mensagem ao usuário |
|--------|-------------|---------------------|
| `geracao_sem_regras` | ministério sem regras de geração | "Este ministério não usa a geração automática de escalas." |
| `geracao_sem_funcoes` | falta função do modelo de escala (o `detail` lista quais) | "Cadastre as funções que faltam para gerar: …" |
| `geracao_mes_invalido` | datas de meses diferentes, fora da consulta, passadas ou sem datas | "Escolha datas do mesmo mês, de hoje em diante e que estejam na consulta." |
| `geracao_dados_desatualizados` | as escalas do mês mudaram desde a leitura | "As escalas do mês mudaram enquanto você gerava. Gere de novo." |
| `sexo_invalido` | valor desconhecido ou pessoa que não participa do ministério | "Informe masculino ou feminino para um participante do ministério." |
| `grupo_invalido` | nome fora das regras ou menos de 2 integrantes | "O grupo precisa de um nome e de pelo menos duas pessoas." |
| `pessoa_em_outro_grupo` | pessoa já está em outro grupo (o `detail` traz o nome do grupo) | "Essa pessoa já está no grupo “…”." |
| `dependencia_invalida` | mesma pessoa, ou pessoa que não participa | "Escolha duas pessoas diferentes do ministério." |
| `dependencia_mutua` | B já depende de A | "A outra pessoa já depende desta. Remova essa dependência antes." |
| `excecao_invalida` | funções iguais, inativas ou sem aptidão da pessoa | "A pessoa precisa ser apta nas duas funções." |
| `restricao_invalida` | restrição fora do formato do tipo ou do mês | "Confira a restrição: tipo, função, datas do mês e limites." |

## Dados de apoio

### `definir_sexo(p_ministerio uuid, p_perfil uuid, p_sexo sexo_pessoa)` → void
Grava ou corrige o sexo de um participante ativo do ministério; `p_sexo` nulo **remove** o dado
(correção/exclusão pelo titular). Erros: `sem_permissao`, `ministerio_inativo`, `sexo_invalido`.

### `listar_dados_apoio(p_ministerio uuid)` → jsonb
`{ "participantes": [{ id, nome, sexo|null }], "grupos": [{ id, nome, integrantes: [id…] }],
"dependencias": [{ dependente_id, requerida_id }], "excecoes": [{ id, perfil_id, funcao_a, funcao_b }] }`.
Só participantes **ativos**; vínculos de quem saiu ficam ocultos (e reaparecem se voltar).

### `salvar_grupo_familiar(p_ministerio uuid, p_grupo uuid, p_nome text, p_integrantes uuid[])` → uuid
Cria (`p_grupo` nulo) ou substitui integrantes e nome; mínimo 2 integrantes ativos. Erros:
`grupo_invalido`, `pessoa_em_outro_grupo`.

### `remover_grupo_familiar(p_grupo uuid)` → void

### `salvar_dependencia(p_ministerio uuid, p_dependente uuid, p_requerida uuid)` → void
Idempotente. Erros: `dependencia_invalida`, `dependencia_mutua`.

### `remover_dependencia(p_ministerio uuid, p_dependente uuid, p_requerida uuid)` → void

### `salvar_excecao_acumulo(p_ministerio uuid, p_perfil uuid, p_funcao_a uuid, p_funcao_b uuid)` → uuid
Guarda o par em ordem canônica; idempotente. Erro: `excecao_invalida`.

### `remover_excecao_acumulo(p_excecao uuid)` → void

## Regras

### `semear_regras_louvor(p_ministerio uuid)` (interna, sem permissão para `anon`/`authenticated`)
Insere as regras padrão do Louvor (tabela do [data-model.md](../data-model.md)) com
`on conflict (ministerio_id, codigo) do nothing`. Chamada pela migração (Louvor já existente) e pelo
gatilho de `ministerios`.

### `listar_regras(p_ministerio uuid)` → jsonb
`[{ codigo, tipo, classificacao, parametros, ordem }]`, só ativas, em ordem. O texto em português
é montado pelo app (`descreverRegra`).

### `ministerio_tem_geracao(p_ministerio uuid)` → boolean
Verdadeiro se o chamador é gestor e o ministério tem regras. Usada para mostrar o atalho "Louvor".

## Leitura para o motor, relatório e conferência

### `ler_dados_louvor(p_ministerio uuid, p_mes date)` → jsonb
O **retrato** do mês, numa chamada. `p_mes` é qualquer dia do mês. A geração, o relatório e a
conferência usam **a mesma leitura**: ela traz as respostas de **todas** as consultas do ministério
com datas no mês, sem precisar de uma consulta escolhida. Conteúdo
([motor-geracao.md](motor-geracao.md#retrato-de-entrada) tem os tipos):

- `ministerio`, `mes`, `hoje` (data de hoje em Brasília, para o motor não usar relógio)
- `regras` (como em `listar_regras`)
- `funcoes` ativas com id e nome; `participantes` ativos com nome, sexo e aptidões (função, tipo)
- `grupos`, `dependencias`, `excecoes`
- `restricoes_mes` do `p_mes` (nunca de outro mês)
- `escalas` do mês **não canceladas** do ministério, com situação e vagas (função, rótulo, pessoa)
- `consultas`: as consultas do ministério que têm datas **dentro do mês** (uma data está em no máximo
  uma consulta, garantido pela 004), cada uma com id, título, aberta, prazo e **só as datas do mês**
  e, por data e pessoa, a resposta ("disponivel", "indisponivel"; sem linha = sem resposta)
  **apenas de participantes ativos**; sem consulta no mês, a lista vem vazia
- `ultima_geracao`: ministros informados anteriormente (para pré-preencher) quando for o mesmo mês
- `versao`: impressão digital das escalas do mês não canceladas (ids e `atualizada_em`), para o
  `salvar_geracao`

Retorna `null` se o chamador não for gestor. Erro: `geracao_sem_regras`.

### `ler_ultima_geracao(p_ministerio uuid)` → jsonb
`{ "mes", "datas", "evento", "horario", "gerada_em", "gerada_por_nome", "resumo",
"limitacoes": [{ data, vaga, regra, motivo, gravidade }] }` ou `null` se nunca houve.

## Restrições do mês

### `salvar_restricoes_mes(p_ministerio uuid, p_mes date, p_restricoes jsonb)` → void
**Substitui** o conjunto de restrições daquele mês (nunca mexe em outro mês). Cada item:
`{ "tipo": "funcao_proibida", "perfil_id", "funcao_id" }`, ou
`{ "tipo": "funcao_em_datas", "perfil_id", "funcao_id", "datas": ["2026-11-29"] }`, ou
`{ "tipo": "limite_participacoes", "perfil_id", "limite_preferido": 2, "limite_maximo": 3 }`.
Erros: `restricao_invalida`, `ministerio_inativo`.

## Aplicar a geração

### `salvar_geracao(p_ministerio uuid, p_consulta uuid, p_resultado jsonb, p_versao text, p_substituir boolean default false)` → jsonb
`p_resultado` é a saída do motor: `{ "mes", "evento", "horario", "ministros": […], "escalas": [{ "data",
"vagas": [{ "funcao_id", "rotulo", "perfil_id"|null }] }], "limitacoes": […], "resumo": {…} }`.

Numa **única transação**, na ordem:

1. exige gestor, ministério ativo e ministério com regras; **trava o ministério** (`for update`);
2. confere `p_versao` contra as escalas atuais do mês; se mudou, `geracao_dados_desatualizados`;
3. valida: todas as datas do mesmo mês, **hoje ou futuras** e presentes em `datas_consulta` da
   consulta do ministério (`geracao_mes_invalido`); funções do ministério; pessoas participantes;
4. separa as datas: **com escala publicada** (puladas, nunca alteradas), **com rascunho** (a
   substituir) e livres; canceladas são ignoradas;
5. se houver rascunho e `p_substituir` for falso: **não grava nada** e devolve
   `{ "salva": false, "confirmacao_necessaria": true, "datas_com_rascunho": […], "datas_publicadas": […] }`;
6. com `p_substituir` verdadeiro (ou sem rascunhos): apaga os rascunhos das datas, cria uma escala em
   **rascunho** por data livre com as vagas (inclusive as em aberto) e substitui a última geração e
   as limitações;
7. devolve `{ "salva": true, "escalas_criadas": N, "datas_puladas": […], "escalas": [ids] }`.

Falha em qualquer ponto desfaz tudo. Erros: `sem_permissao`, `ministerio_inativo`,
`geracao_sem_regras`, `geracao_mes_invalido`, `geracao_dados_desatualizados`. O app **sempre** pede a
confirmação ao líder antes de repetir a chamada com `p_substituir = true`.

## Exceções feitas pelo líder

### `registrar_excecao_lider(p_escala uuid, p_perfil uuid, p_regra text)` → void
Registra (idempotente) que o líder continuou depois do aviso. `p_regra` ∈ {`vocal3_complementar`,
`uma_funcao_por_culto`}; a pessoa precisa ocupar vaga na escala. Exige gestor e escala editável
(`exigir_escala_editavel`). Erros: `sem_permissao`, `nao_encontrado`, `regra_desconhecida`.

## Auxiliares (internas, sem permissão para `anon`/`authenticated`)

- `exigir_ministerio_com_regras(p_ministerio)`: levanta `geracao_sem_regras`.
- `versao_das_escalas_do_mes(p_ministerio, p_mes)` → texto: usada por `ler_dados_louvor` e por
  `salvar_geracao`.
- `normalizar_nome_grupo(texto)`: mesma ideia de `normalizar_nome_funcao` da 003.
