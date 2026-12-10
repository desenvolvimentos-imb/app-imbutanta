# Modelo de dados: Agenda da Igreja

Todas as tabelas têm **RLS ligada e nenhuma permissão de escrita** para `anon` e `authenticated`; a escrita é só pelas funções de [contracts/banco-rpc.md](contracts/banco-rpc.md). Datas e horas são **locais de Brasília**, sem fuso.

## Tipos novos

| Tipo | Valores |
|---|---|
| `tipo_evento` | `culto`, `reuniao`, `estudo`, `especial`, `outro` |
| `repeticao_evento` | `nao_repete`, `semanal`, `quinzenal`, `mensal` |
| `emoji_reacao` | `curtir`, `amei`, `orar`, `celebrar`, `sorriso` |
| `resposta_presenca` | `vou`, `nao_vou` |

Em `…0001`, valores novos nos enums da 015: `categoria_aviso` + `agenda`; `tipo_aviso` + `evento_novo`, `evento_alterado`, `evento_cancelado`, `lembrete_evento_vespera`.

## `eventos`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | uuid, PK | |
| `ministerio_id` | uuid, nulo, FK `ministerios` (`on delete restrict`) | nulo = "Igreja toda"; **não muda depois de criado** pela função (o escopo é definido na criação) |
| `titulo` | text | `btrim` entre 1 e 80 caracteres |
| `tipo` | `tipo_evento` | |
| `local` | text, nulo | até 120 |
| `link` | text, nulo | até 300, `^https://` |
| `descricao` | text, nulo | até 2000 |
| `so_lideranca` | boolean | padrão `false` |
| `permite_reacoes` | boolean | padrão `true` |
| `pede_presenca` | boolean | padrão `false` |
| `repeticao` | `repeticao_evento` | padrão `nao_repete` |
| `primeira_data` | date | âncora da série |
| `repete_ate` | date, nulo | obrigatória se repete; ≤ `primeira_data` + 1 ano; nula se `nao_repete` |
| `versao` | integer | começa em 1; +1 a cada edição (edição simultânea) |
| `criado_por` | uuid, nulo, FK `perfis` (`on delete set null`) | autoria de ato de gestão (como em informativos) |
| `criado_em`, `atualizado_em` | timestamptz | |
| `editado_em` | timestamptz, nulo | preenchido só em edição de conteúdo (mostra "editado em") |

**O escopo não muda**: para mover um evento de ministério, exclua e crie outro (igual aos informativos, RF-001 da 007).

## `ocorrencias_evento`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | uuid, PK | estável; reações e presenças apontam para ele |
| `evento_id` | uuid, FK `eventos` `on delete cascade` | |
| `data` | date | |
| `hora_inicio`, `hora_fim` | time, nulos | nulos se `dia_inteiro`; `hora_fim ≠ hora_inicio`; `hora_fim < hora_inicio` = dia seguinte |
| `dia_inteiro` | boolean | |
| `local` | text, nulo | substitui o do evento quando preenchido em exceção; até 120 |
| `cancelada` | boolean | padrão `false` |
| `cancelada_em` | timestamptz, nulo | |
| `excecao` | boolean | `true` quando alterada "só esta"; "Todas" a deixa como está |

Índices: `(data)`; `(evento_id, data)` único; `(evento_id) where not excecao`. No máximo **60** linhas por evento (conferido em `criar_evento` e `editar_evento`).

## `reacoes_evento`

| Coluna | Tipo | Regra |
|---|---|---|
| `ocorrencia_id` | uuid, FK `ocorrencias_evento` `on delete cascade` | |
| `perfil_id` | uuid, FK `perfis` `on delete cascade` | |
| `emoji` | `emoji_reacao` | |
| `criado_em` | timestamptz | |

PK `(ocorrencia_id, perfil_id)`: **uma reação por pessoa e ocorrência**. Índice por `ocorrencia_id`.

## `presencas_evento`

Mesma forma, com `resposta resposta_presenca` no lugar de `emoji`. PK `(ocorrencia_id, perfil_id)`.

## Mudança em `avisos` (015)

`evento_id uuid references eventos (id) on delete cascade` (índice parcial) e o `check (num_nonnulls(...) <= 1)` recriado com a coluna nova. `dados` continua com as chaves permitidas (`titulo`, `data`, `horario`, `ministerio`): o aviso de evento não leva nome de pessoa.

## Visão `agenda_leitura` (`security_invoker`)

Uma linha por ocorrência **que a pessoa pode ver**: `ocorrencia_id`, `evento_id`, `titulo`, `tipo`, `ministerio_id`, `ministerio_nome`, `local` (da ocorrência ou do evento), `data`, `hora_inicio`, `hora_fim`, `dia_inteiro`, `cancelada`, `repeticao`, `so_lideranca`, `permite_reacoes`, `pede_presenca`, `link`, `descricao`, `editado_em`, `versao`. **Sem** `criado_por`, sem nomes de pessoas.

## Relações e ciclo de vida

```text
perfis 1—* reacoes_evento *—1 ocorrencias_evento *—1 eventos *—0..1 ministerios
perfis 1—* presencas_evento *—1 ocorrencias_evento
eventos 1—* avisos (evento_id, cascata)
```

- Excluir **evento** → apaga ocorrências, reações, presenças e avisos dele.
- Excluir **conta** → apaga as reações e presenças da pessoa (`perfil_id`), mantém o evento (`criado_por` fica nulo).
- **Ministério desativado**: eventos ficam; a gestão passa à administração (`eh_lider_de` só vale com ministério ativo).
- Transições da ocorrência: `ativa → cancelada → ativa` (desfazer); reação e presença só em `ativa`; presença só até o dia da ocorrência.
- `excecao` só vira `true` (por "só esta"); nunca volta a `false`.

## Registro de dados pessoais (014)

| Tabela | Seção | Colunas que entram na cópia |
|---|---|---|
| `reacoes_evento` | `agenda` | `emoji`, `criado_em` (e o título e a data do evento, por junção) |
| `presencas_evento` | `agenda` | `resposta`, `criado_em` (idem) |
| `eventos` | — (conteúdo da igreja) | `criado_por`: "autoria de ato de gestão", não entra |
| `ocorrencias_evento` | — | só técnicas e conteúdo |

`ocorrencia_id` e `perfil_id` são técnicas. `avisos.evento_id` é técnica.
