# Modelo de dados: Folha do culto

Convenções do projeto: datas e horas **locais de Brasília, sem fuso** (como a Agenda, ADR 0033); tabelas fechadas (RLS ligada, `revoke all` de `anon` e `authenticated`); escrita só por
funções `security definer` (`set search_path = public`); migração nova, nunca editar a antiga. Decisões em [research.md](research.md).

## Visão geral

```text
eventos (024) ──< ocorrencias_evento (024)  ←── escalas.culto_ocorrencia_id   (0..1 culto por escala; set null)
   tipo = 'culto'        │ id = "o culto"                │
                         │                               └──< vagas_escala (003) ── perfis      (quem dá acesso à folha)
                         └──0..1 ordens_culto ──< momentos_culto ── perfis (responsável, opcional)
```

## Tipo novo

```sql
create type public.situacao_ordem_culto as enum ('em_edicao', 'publicada');
```

## Coluna nova em `escalas`

| Coluna | Tipo | Regra |
|---|---|---|
| `culto_ocorrencia_id` | `uuid null references public.ocorrencias_evento (id) on delete set null` | No máximo um culto por escala. Nulo = escala sem culto (todas as existentes). Mudar só por `ligar_escala_culto`. Índice parcial `escalas_culto_idx on escalas (culto_ocorrencia_id) where culto_ocorrencia_id is not null` |

Nenhuma outra coluna de `escalas`, `vagas_escala` ou `respostas_escala` muda. A escala **mantém** `data`, `horario` e as respostas quando o culto muda (FR-024).

## `ordens_culto`

Uma por culto; criada no primeiro salvamento.

| Coluna | Tipo | Regra |
|---|---|---|
| `ocorrencia_id` | `uuid primary key references ocorrencias_evento (id) on delete cascade` | A ordem pertence a **uma** ocorrência. Apagar a ocorrência (excluir evento ou encurtar a série) apaga a ordem |
| `situacao` | `situacao_ordem_culto not null default 'em_edicao'` | `publicada` = visível à pessoa escalada |
| `publicada_em` | `timestamptz` | Preenchida ao publicar; nula em edição. `check ((situacao = 'publicada') = (publicada_em is not null))` |
| `versao` | `integer not null default 1` | Cada salvamento confere e soma 1 (`conflito_versao`) |
| `criado_por` | `uuid references perfis (id) on delete set null` | Autoria de ato de gestão; ninguém lê direto |
| `criado_em`, `atualizado_em` | `timestamptz not null default now()` | |

Transições: `em_edicao → publicada` (publicar, exige ≥ 1 momento); `publicada → em_edicao` (despublicar); salvar não muda a situação.

## `momentos_culto`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid primary key default gen_random_uuid()` | |
| `ocorrencia_id` | `uuid not null references ordens_culto (ocorrencia_id) on delete cascade` | |
| `posicao` | `integer not null check (posicao >= 1)` | Sequência 1..n. `unique (ocorrencia_id, posicao) deferrable initially deferred` (permite reordenar numa transação) |
| `titulo` | `text not null check (char_length(btrim(titulo)) between 1 and 80)` | Referências bíblicas aqui e na observação viram link (FR-012) |
| `duracao_minutos` | `smallint check (duracao_minutos is null or duracao_minutos between 1 and 600)` | Opcional |
| `responsavel_perfil_id` | `uuid references perfis (id) on delete set null` | Pessoa **escalada naquele culto** quando foi escolhida (conferido ao salvar). Exibe o nome **atual** da conta |
| `responsavel_texto` | `text check (responsavel_texto is null or char_length(btrim(responsavel_texto)) between 1 and 80)` | Nome digitado. Só texto: **não** vincula a nenhuma conta |
| `observacao` | `text not null default '' check (char_length(observacao) <= 600)` | Texto livre (músicas e liturgia entram aqui, provisoriamente) |
| | | `check (num_nonnulls(responsavel_perfil_id, responsavel_texto) <= 1)` |

Limite de 40 momentos por ordem: conferido em `salvar_ordem_culto` (não dá para `check` por tabela), com o mesmo número em `src/lib/folha-culto/limites.ts`.
Índice: `momentos_culto (ocorrencia_id, posicao)` (a própria `unique`).

## Acesso (ambas as tabelas novas)

`enable row level security`; `revoke all … from anon, authenticated`; **nenhuma política**. Leitura só por `ler_folha_culto`; escrita só por `salvar_ordem_culto`,
`publicar_ordem_culto` e `copiar_ordem_culto` (administrador). Ver [contracts/banco-rpc.md](contracts/banco-rpc.md) e [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md).

## Regras que o banco impõe (não só a tela)

| Regra | Onde |
|---|---|
| Culto = ocorrência de evento com `tipo = 'culto'` | `eh_culto`, chamada por toda função da folha |
| Acesso à folha = aprovado e (administrador ou vaga em escala **publicada** ligada ao culto) | `pode_ver_folha` |
| Só administrador grava ordem | `exigir_administrador()` nas três funções de escrita |
| Responsável pessoa precisa estar escalada naquele culto ao salvar | `salvar_ordem_culto` (`responsavel_invalido`) |
| ≤ 40 momentos, textos nos limites, duração 1–600, responsável pessoa **ou** texto | `salvar_ordem_culto` e `check`s |
| Edição simultânea | `versao` + `for update` na ordem (e na ocorrência, ao criar a primeira vez) |
| Uma escala, um culto; só culto não cancelado; só gestor; só escala editável | `ligar_escala_culto` |
| Escala segue funcionando se o culto some | `on delete set null` |

## Entradas de dados pessoais (`src/lib/meus-dados/registro.ts`)

| Tabela.coluna | Classificação | Motivo |
|---|---|---|
| `ordens_culto` (todas exceto abaixo) | técnica | controle e carimbos |
| `ordens_culto.criado_por` | `nao(AUTORIA)` | autoria de ato de gestão |
| `momentos_culto.id, ocorrencia_id, posicao, titulo, duracao_minutos, observacao` | técnica | conteúdo da igreja |
| `momentos_culto.responsavel_perfil_id` | `nao(...)` (Q3, recomendado) | atribuição operacional do administrador; sem `meus_dados()` novo |
| `momentos_culto.responsavel_texto` | `nao(TEXTO_DE_GESTAO)` | texto livre do administrador, sem vínculo com conta |
| `escalas.culto_ocorrencia_id` | técnica | referência a conteúdo da Agenda |

## Histórico (029)

| Tabela | Tratamento | Detalhe |
|---|---|---|
| `ordens_culto` | `registrada`, área `agenda`, tipo `ordem_culto` | `transicoes: situacao → publicada = "publicou"`; despublicar = "alterou" |
| `momentos_culto` | `no_pai` (`ordens_culto`) | "alterou o conteúdo"; **nunca** grava título, responsável ou texto digitado |
| `escalas` | já `registrada` | `culto_ocorrencia_id` em `ignorar`; a ligação é registrada por `ligar_escala_culto` (resumo com título e data do culto) |
| cópia da ordem | lote | um registro "criou a ordem do culto" com `copiada_de` e a quantidade |

## Migração e dados existentes

Só acrescenta: tipo, duas tabelas, uma coluna (nula), índices, funções. Nenhuma escala existente aparece em folha até ser ligada (FR-016). Compatível com o código anterior (que
ignora a coluna). Sem preenchimento retroativo.

## Estimativa de volume

≈ 2 cultos por semana × ≤ 40 momentos × ~200 B = < 1 MB por ano.
