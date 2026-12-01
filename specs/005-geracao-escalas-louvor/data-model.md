# Modelo de Dados: Geração Automática de Escalas do Louvor

Nomes em português, conforme constitution VII. SQL completo fica nas migrações
(`supabase/migrations/`), não aqui. Parte dos modelos anteriores:
[002](../002-ministerios-participantes/data-model.md),
[003](../003-escalas-ministerios/data-model.md) e [004](../004-disponibilidade-participantes/data-model.md).

**Regra geral de acesso**: todas as tabelas novas têm RLS ligada **sem nenhuma política** e sem
permissão para `anon`/`authenticated`: nada é lido nem gravado diretamente. Todo acesso é por funções
`security definer` que exigem **gestor do ministério** (líder válido ou administrador, `eh_gestor_de`)
e ministério ativo nas escritas ([banco-rpc.md](contracts/banco-rpc.md)). Participante comum nunca lê
nenhuma destas tabelas.

## Tipos enumerados (novos)

| Tipo | Valores |
|------|---------|
| `sexo_pessoa` | `masculino`, `feminino` |
| `tipo_regra` | `elegibilidade`, `limite_participacoes`, `composicao_sexo`, `dependencia_pessoas`, `afinidade_familiar`, `excecao_acumulo`, `prioridade_preenchimento` |
| `classificacao_regra` | `obrigatoria`, `preferencia` |
| `tipo_restricao_mes` | `funcao_proibida`, `funcao_em_datas`, `limite_participacoes` |

## Tabela `regras_ministerio`

Regras do ministério como dados (RF-008, RF-009; [Decisão 3](research.md#decisao-3)).

| Campo | Tipo | Regras |
|-------|------|--------|
| `id` | uuid, chave primária | `gen_random_uuid()` |
| `ministerio_id` | uuid | referencia `ministerios(id)`, `on delete restrict` |
| `codigo` | texto, obrigatório | identificador estável da regra (ex.: `composicao_vocal`); único por ministério |
| `tipo` | `tipo_regra` | tipo conhecido do sistema |
| `classificacao` | `classificacao_regra` | obrigatória ou preferência |
| `parametros` | jsonb | parâmetros do tipo; validados por Zod no motor (ver abaixo) |
| `ordem` | inteiro | posição na tela de leitura |
| `ativa` | booleano | padrão `true` |

Chave única `(ministerio_id, codigo)`. **Sem nomes de pessoas**: os parâmetros são números, nomes de
funções e listas de prioridade, nunca pessoas.

### Regras já cadastradas para o Louvor (versionadas, genéricas)

| Código | Tipo | Classificação | Parâmetros (resumo) |
|--------|------|---------------|---------------------|
| `elegibilidade` | `elegibilidade` | obrigatória | só "disponível"; participante ativo; aptidão principal ou secundária |
| `composicao_vocal` | `composicao_sexo` | obrigatória | vagas Ministro de Louvor, Vocal 1, Vocal 2; 2 feminino e 1 masculino; função Vocal 3 não completa |
| `vocal3_complementar` | `limite_participacoes` | obrigatória | função Vocal 3: não ocupa Ministro de Louvor, Vocal 1 nem Vocal 2 e não completa a composição vocal (outras vagas com aptidão, como Áudio, são permitidas); no máximo 1 participação por mês |
| `uma_funcao_por_culto` | `excecao_acumulo` | obrigatória | máximo 1 vaga por pessoa por culto, salvo exceções cadastradas; conta 1 participação |
| `dependencia_pessoas` | `dependencia_pessoas` | obrigatória | dependente só é escalado com a pessoa requerida no mesmo culto |
| `limite_mensal` | `limite_participacoes` | preferência | 2 participações por pessoa por mês; pode ser ultrapassado para vaga principal ou 1 pessoa no Áudio |
| `equilibrio` | `prioridade_preenchimento` | preferência | variante `equilibrio`: menos participações primeiro; Vocal 3 não é igualada |
| `audio_duas_pessoas` | `prioridade_preenchimento` | preferência | variante `audio`: buscar 2; admite 1 com limitação; nenhuma pessoa passa de 2 só para a 2ª vaga |
| `instrumento_antes_audio` | `prioridade_preenchimento` | preferência | variante `instrumento_antes_audio` |
| `dependente_no_audio` | `prioridade_preenchimento` | preferência | variante `dependente_no_audio`: dependente cuja requerida está escalada vai ao Áudio |
| `afinidade_familiar` | `afinidade_familiar` | preferência | escalar juntos os integrantes do mesmo grupo, quando possível |
| `ordem_de_conflito` | `prioridade_preenchimento` | obrigatória (a ordem é fixa) | lista ordenada: vagas principais, 1 no Áudio, limite e equilíbrio, Áudio 2, família |

Os "ministros definidos pelo líder" e as "restrições do mês" (RF-031, RF-034) **não** são linhas desta
tabela: são insumos de cada geração; a tela de regras os descreve em um aviso fixo.

## Tabela `sexos_participantes`

Sexo do participante, usado só na composição vocal (RF-001; [Decisão 10](research.md#decisao-10)).

| Campo | Tipo | Regras |
|-------|------|--------|
| `ministerio_id` | uuid | referencia `ministerios(id)`, `on delete restrict` |
| `perfil_id` | uuid | referencia `perfis(id)`, `on delete cascade` (exclusão de conta apaga, LGPD) |
| `sexo` | `sexo_pessoa` | masculino ou feminino |
| `atualizado_por` | uuid, anulável | referencia `perfis(id)`, `on delete set null` |
| `atualizado_em` | timestamptz | padrão `now()` |

Chave primária `(ministerio_id, perfil_id)`. Só participantes do ministério podem ter sexo
registrado (validado pela função de escrita). Remover a pessoa do ministério **mantém** a linha
(oculta nas leituras, como as aptidões); remover o dado é apagar a linha (correção/exclusão pedida
pelo titular).

## Tabelas `grupos_familiares` e `integrantes_grupo`

Grupos familiares (RF-002).

`grupos_familiares`:

| Campo | Tipo | Regras |
|-------|------|--------|
| `id` | uuid, chave primária | `gen_random_uuid()` |
| `ministerio_id` | uuid | referencia `ministerios(id)` |
| `nome` | texto, obrigatório | 2 a 60 caracteres; único por ministério ignorando caixa e acento |

Chave única `(id, ministerio_id)` (alvo da chave composta abaixo).

`integrantes_grupo`:

| Campo | Tipo | Regras |
|-------|------|--------|
| `grupo_id` | uuid | referencia `grupos_familiares(id)`, `on delete cascade` |
| `ministerio_id` | uuid | chave estrangeira composta `(grupo_id, ministerio_id)` |
| `perfil_id` | uuid | referencia `perfis(id)`, `on delete cascade` |

Chave primária `(grupo_id, perfil_id)`. **Índice único `(ministerio_id, perfil_id)`**: cada pessoa
em no máximo um grupo, garantido pelo banco mesmo em corrida. Um grupo precisa ter ao menos dois
integrantes (validado pela função; grupo com menos de dois some ao remover integrantes).

## Tabela `dependencias_pessoas`

"A só pode ser escalada quando B também estiver escalada no mesmo culto" (RF-003).

| Campo | Tipo | Regras |
|-------|------|--------|
| `ministerio_id` | uuid | referencia `ministerios(id)` |
| `dependente_id` | uuid | A; referencia `perfis(id)`, `on delete cascade` |
| `requerida_id` | uuid | B; referencia `perfis(id)`, `on delete cascade` |

Chave primária `(ministerio_id, dependente_id, requerida_id)`; `check (dependente_id <> requerida_id)`.
A **dependência mútua** (A→B e B→A) é recusada pela função de escrita (`dependencia_mutua`). Uma
pessoa pode depender de mais de uma; nesse caso **todas** precisam estar escaladas.

## Tabela `excecoes_acumulo`

Pessoa autorizada a exercer duas funções no mesmo culto (RF-004).

| Campo | Tipo | Regras |
|-------|------|--------|
| `id` | uuid, chave primária | `gen_random_uuid()` |
| `ministerio_id` | uuid | referencia `ministerios(id)` |
| `perfil_id` | uuid | referencia `perfis(id)`, `on delete cascade` |
| `funcao_a`, `funcao_b` | uuid | referenciam `funcoes_ministerio(id)`; `check (funcao_a < funcao_b)` (par em ordem canônica) |

Chave única `(perfil_id, funcao_a, funcao_b)`. A pessoa precisa ter aptidão nas duas funções (função
de escrita). "Só um instrumento por culto" decorre de cada linha autorizar **um par**: ministro +
guitarra e ministro + teclado são duas linhas, e o par guitarra + teclado não existe.

## Tabela `restricoes_mes`

Restrições válidas só para o mês informado (RF-034; [Decisão 4](research.md#decisao-4)).

| Campo | Tipo | Regras |
|-------|------|--------|
| `id` | uuid, chave primária | `gen_random_uuid()` |
| `ministerio_id` | uuid | referencia `ministerios(id)` |
| `mes` | date | **primeiro dia do mês** (`check (date_trunc('month', mes) = mes)`) |
| `tipo` | `tipo_restricao_mes` | ver abaixo |
| `perfil_id` | uuid | referencia `perfis(id)`, `on delete cascade` |
| `funcao_id` | uuid, anulável | referencia `funcoes_ministerio(id)`; obrigatório nos dois primeiros tipos |
| `datas` | date[] | só para `funcao_em_datas`; todas dentro do mês |
| `limite_preferido` | inteiro, anulável | só para `limite_participacoes`; 0 a 10 |
| `limite_maximo` | inteiro, anulável | só para `limite_participacoes`; ≥ preferido; nunca ultrapassado |
| `criada_por`, `criada_em` | uuid, timestamptz | autoria |

`check` por tipo garante que só os campos do tipo estejam preenchidos. Índice `(ministerio_id, mes)`.
**Nunca é lida para outro mês**: toda leitura filtra pelo mês pedido. Sem exclusão automática (histórico
do mês).

## Tabelas `geracoes_escala` e `limitacoes_geracao`

Última geração do ministério e suas limitações (RF-035). **Só a última é guardada**: gerar de novo
substitui a linha e, por cascata, as limitações.

`geracoes_escala`:

| Campo | Tipo | Regras |
|-------|------|--------|
| `ministerio_id` | uuid, chave primária | referencia `ministerios(id)` |
| `consulta_id` | uuid, anulável | referencia `consultas_disponibilidade(id)`, `on delete set null` |
| `mes` | date | primeiro dia do mês de referência |
| `datas` | date[] | datas geradas (as puladas por escala publicada não entram) |
| `evento`, `horario` | texto, time | aplicados às escalas criadas |
| `ministros` | jsonb | lista informada `[{ "perfil_id": …, "data": "2026-11-08" \| null }]`; só para preencher o formulário ao gerar de novo o mês |
| `resumo` | jsonb | contagens (escalas criadas, vagas em aberto, limitações), para o painel |
| `gerada_por`, `gerada_em` | uuid, timestamptz | autoria; `gerada_por` `on delete set null` |

`limitacoes_geracao`:

| Campo | Tipo | Regras |
|-------|------|--------|
| `id` | uuid, chave primária | `gen_random_uuid()` |
| `ministerio_id` | uuid | referencia `geracoes_escala(ministerio_id)`, `on delete cascade` |
| `data` | date | data da limitação |
| `vaga` | texto, anulável | rótulo da vaga envolvida (ex.: "Bateria"); nulo se for regra |
| `regra` | texto, anulável | código da regra envolvida (ex.: `composicao_vocal`) |
| `motivo` | texto, obrigatório | motivo concreto em pt-BR; nunca chama de "indisponível" quem apenas não respondeu |
| `gravidade` | texto | `limitacao` ou `decisao_do_lider` (Áudio sem ninguém: RF-026) |
| `ordem` | inteiro | ordem de exibição (data, depois vaga) |

Índice `(ministerio_id, data, ordem)`.

## Tabela `excecoes_do_lider`

Registro de que o líder, avisado, ultrapassou um limite obrigatório (RF-041;
[Decisão 7](research.md#decisao-7)).

| Campo | Tipo | Regras |
|-------|------|--------|
| `id` | uuid, chave primária | `gen_random_uuid()` |
| `ministerio_id` | uuid | referencia `ministerios(id)` |
| `escala_id` | uuid | referencia `escalas(id)`, `on delete cascade` (some com a escala) |
| `perfil_id` | uuid | referencia `perfis(id)`, `on delete cascade` |
| `regra` | texto | código da regra ultrapassada (`vocal3_complementar` ou `uma_funcao_por_culto`) |
| `criada_por`, `criada_em` | uuid, timestamptz | autoria |

Chave única `(escala_id, perfil_id, regra)` (idempotente). É só **marca**: a conferência rotula uma
violação como "exceção do líder" se existir uma linha para ela; se a violação some, a linha é ignorada.

## Mudanças em estruturas anteriores

- `ministerios`: novo gatilho `after insert or update of nome, ativo` que chama
  `semear_regras_louvor` quando o nome normalizado é "louvor" (idempotente; não apaga nem altera
  regras existentes).
- Nenhuma tabela da 003/004 é alterada. As funções `salvar_vaga`, `avisos_para_vaga` e
  `desativar_ministerio` **não mudam** ([Decisão 7](research.md#decisao-7)).
- `escalas` ganha apenas novas linhas criadas por `salvar_geracao` (situação `rascunho`).

## Regras de acesso (resumo)

| Quem | O que vê e faz |
|------|----------------|
| Administrador / líder do Louvor | tudo desta funcionalidade, no Louvor (e no ministério que lidera, se tiver regras) |
| Líder de outro ministério | nada do Louvor |
| Participante comum | só as escalas publicadas (como na 003); nenhum dado desta funcionalidade |
| Visitante | nada |

## Volume e retenção

Dados de apoio: dezenas de linhas. Regras: ~12 por ministério. Restrições do mês: poucas por mês e
sem expiração. Uma geração e suas limitações por ministério. Exclusão de conta apaga sexo,
vínculos, restrições e exceções da pessoa; escalas dela ficam "em aberto" (003).

## Migrações desta funcionalidade (numeração real)

Todas novas; nenhuma migração anterior foi editada.

| Arquivo | Conteúdo |
|---|---|
| `20261125120001_louvor_tipos_e_tabelas.sql` | 4 tipos enumerados e as 10 tabelas, mais `normalizar_nome_grupo` e `datas_todas_no_mes` |
| `20261125120002_louvor_acesso.sql` | RLS sem políticas, revogações, `exigir_ministerio_com_regras`, `versao_das_escalas_do_mes` |
| `20261125120003_louvor_regras_padrao.sql` | `semear_regras_louvor` (12 regras) e gatilho do ministério "Louvor" |
| `20261125120004_louvor_cadastros_apoio.sql` | sexo, grupos familiares, dependências e exceções de acúmulo |
| `20261125120005_louvor_leitura_mes.sql` | `ler_dados_louvor` (retrato do mês) e `ler_ultima_geracao` |
| `20261125120006_louvor_salvar_geracao.sql` | `salvar_geracao` (atômica, com trava, versão e confirmação) |
| `20261125120007_louvor_restricoes_mes.sql` | restrições válidas só para o mês |
| `20261125120008_louvor_excecoes_lider.sql` | `registrar_excecao_lider` e `avisos_da_vaga` |
