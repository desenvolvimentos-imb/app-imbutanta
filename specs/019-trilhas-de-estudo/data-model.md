# Modelo de Dados: Trilhas de Estudo

Duas tabelas, quatro visões/funções de leitura, sete funções de escrita. Tudo nasce **fechado** (RLS ligada, sem permissão de escrita). **Nenhuma coluna guarda pessoa.**

## Tipo `situacao_trilha`
`rascunho` | `publicado` | `arquivado`.

## `trilhas`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | uuid pk default `gen_random_uuid()` | |
| `ministerio_id` | uuid null → `ministerios(id)` on delete cascade | nulo = trilha da igreja; **não muda depois de criada** (gatilho) |
| `nome` | text not null | `btrim` não vazio, ≤ 80 |
| `descricao` | text not null default '' | ≤ 300 |
| `situacao` | `situacao_trilha` not null default `rascunho` | transições: rascunho→publicado, publicado→arquivado, arquivado→publicado |
| `comece_por_aqui` | boolean not null default false | só trilha da igreja **publicada**; índice único parcial `where comece_por_aqui` (uma só) |
| `versao` | integer not null default 1 | soma 1 em cada gravação de conteúdo ou de estado (não em marcar/desmarcar "Comece por aqui") |
| `criada_em`, `atualizada_em` | timestamptz not null default `now()` | |

Índices: `(ministerio_id, situacao)`. **RLS** `trilhas_ler`: `pode_ler_trilha(ministerio_id, situacao)`. Permissão: `grant select` para `authenticated`; nenhuma de escrita.

## `passos_trilha`

| Coluna | Tipo | Regra |
|---|---|---|
| `trilha_id` | uuid not null → `trilhas(id)` on delete cascade | |
| `estudo_id` | uuid not null → `estudos(id)` on delete cascade | excluir o estudo remove o passo; excluir a trilha **não** toca no estudo |
| `posicao` | integer not null | 1..30, única por trilha (`unique (trilha_id, posicao) deferrable initially deferred`) |
| `observacao` | text null | ≤ 200 |

Chave primária `(trilha_id, estudo_id)` (um estudo não repete na trilha). Índice `(estudo_id)`. **RLS** `passos_trilha_ler`: `exists` da trilha visível (herda a RLS de `trilhas`). Gatilho: o estudo cabe no escopo da trilha (defesa em profundidade; a função já confere).

## Visões e funções de leitura (todas `security invoker`)

| Objeto | O que entrega |
|---|---|
| `trilhas_leitura` | colunas de `trilhas` mais `disponiveis` (passos cujo estudo está publicado) e `concluidos` (desses, os que a pessoa concluiu, via `conclusoes_estudo` da própria pessoa); `gerenciavel` (`pode_gerir_estudo`) |
| `passos_trilha_leitura` | `trilha_id, estudo_id, posicao, observacao, titulo, concluido_em` só de estudos **publicados** (a RLS de `estudos` já esconde o resto) |
| `passos_trilha_gestao` | todos os passos com `situacao_estudo` e título (quem gerencia lê rascunhos do escopo); alimenta o editor e o aviso "passo indisponível" |
| `trilhas_do_estudo(p_estudo)` | para cada trilha publicada que a pessoa lê e contém o estudo: `trilha_id, nome, posicao, disponiveis, proximo_id, proximo_titulo` |

## Funções de escrita (`security definer`, `authenticated`, todas por `auth.uid()`)

| Função | Quem | Efeito |
|---|---|---|
| `salvar_trilha(p_id, p_ministerio, p_nome, p_descricao, p_passos jsonb, p_versao)` | gestor do escopo | cria (rascunho, `p_id` nulo) ou substitui dados e passos; confere versão, limites, escopo |
| `publicar_trilha(p_id, p_versao)` | gestor | confere nome, ≥ 1 passo, todos os estudos publicados |
| `arquivar_trilha(p_id, p_versao)` / `reativar_trilha(p_id, p_versao)` | gestor | arquivar limpa a marca |
| `excluir_trilha(p_id)` | gestor | apaga trilha e passos |
| `marcar_comece_por_aqui(p_trilha, p_marcar boolean)` | administrador | uma só; só trilha da igreja publicada |
| `totais_conclusao_trilha(p_trilha)` | gestor | `{suficiente:false}` \| `{suficiente:true, concluiram, com_acesso}` \| `{indisponivel:true}` |

Constantes no banco: `limite_passos_trilha() = 30`, `limite_trilhas_por_escopo() = 20`; `src/lib/trilhas/limites.ts` repete os números e um teste confere os dois lados.

## Ciclo de vida

| Evento | Efeito |
|---|---|
| Estudo de um passo vai a rascunho/arquivado | passo mantido; some para leitores e do cálculo; gestor vê "indisponível" |
| Estudo excluído | cascata remove o passo |
| Pessoa deixa o ministério | nada é apagado; passos exclusivos somem para ela; voltando, tudo como estava |
| Trilha arquivada | some das listas e dos totais; marca "Comece por aqui" é limpa |
| Trilha excluída | passos apagados; estudos e conclusões intactos |
| Conta excluída | **nada a fazer**: trilhas não guardam pessoas |

## Registro de dados pessoais
`trilhas` e `passos_trilha` → **conteúdo da igreja** (nenhum dado pessoal). `meus_dados()` inalterada. Teste: nenhuma coluna nova referencia `perfis` ou `auth.users`.
