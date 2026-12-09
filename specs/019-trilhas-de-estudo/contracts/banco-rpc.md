# Contrato: banco (funções e leituras) — Trilhas de Estudo

Erros: `raise exception` com **código estável** em `message`, traduzido em `src/lib/trilhas/erros.ts`. Todas as funções usam `auth.uid()`; nenhuma recebe ou devolve id de pessoa.

## Escrita (gestor do escopo; `security definer`)

Gestor = `pode_gerir_estudo(trilha.ministerio_id)`: administrador, ou líder do ministério (trilha da igreja: só administrador). Permissão é conferida **antes** da trava da linha. Trilha inexistente: `nao_encontrado` só para o administrador; os demais recebem `sem_permissao` (não revela existência).

### `salvar_trilha(p_id uuid, p_ministerio uuid, p_nome text, p_descricao text, p_passos jsonb, p_versao integer) → jsonb`
- `p_passos`: `[{"estudo": uuid, "observacao": text|null}, ...]` na ordem desejada (a posição é a do array, 1..n). Chaves extras: `passos_invalidos`.
- Criação (`p_id` nulo): `p_ministerio` nulo = igreja (só administrador); nasce `rascunho`, `versao = 1`; limite de 20 trilhas por escopo. Edição: `p_ministerio` é ignorado (o escopo não muda); `p_versao` tem de ser igual à atual.
- Retorno `{"id": uuid, "versao": n}`.
- Erros: `sem_permissao`, `nao_encontrado`, `conflito_versao`, `nome_invalido` (vazio, só espaços ou > 80), `descricao_longa`, `observacao_longa`, `passos_demais` (> 30), `passos_invalidos`, `passo_repetido`, `estudo_fora_do_escopo`, `estudo_nao_publicado` (estudo **novo** no passo, não publicado), `estudo_fora_do_escopo`, `limite_trilhas` (20 por escopo), `trilha_publicada_sem_passos` (publicada não pode ficar sem passos).

### `publicar_trilha(p_id, p_versao) → jsonb` · `arquivar_trilha(p_id, p_versao) → jsonb` · `reativar_trilha(p_id, p_versao) → jsonb`
Retorno `{"id", "versao"}` (versão já somada). `publicar`: de `rascunho`; confere `nome_invalido`, `sem_passos`, `passo_nao_publicado` (a mensagem do erro traz os títulos). `arquivar`: de `publicado`; limpa `comece_por_aqui`. `reativar`: de `arquivado` para `publicado`. Outros: `transicao_invalida`, `conflito_versao`.

### `excluir_trilha(p_id uuid) → void`
Apaga a trilha e os passos. **Não** apaga estudos nem conclusões.

### `marcar_comece_por_aqui(p_trilha uuid, p_marcar boolean) → void`
Só administrador (`sem_permissao` para os demais, inclusive líder). `p_marcar = true`: trilha da igreja **publicada** (`trilha_nao_marcavel`), tira a marca de qualquer outra na mesma transação. `false` limpa. Não soma `versao`.

## Totais (gestor; `security definer`)

### `totais_conclusao_trilha(p_trilha uuid) → jsonb`
`{"indisponivel": true}` se a trilha não está publicada. Senão, com menos de `limiar_totais_conclusao()` (5) pessoas com acesso: **só** `{"suficiente": false}`. Senão `{"suficiente": true, "concluiram": n, "com_acesso": m}`. "Concluíram" = pessoas com acesso que concluíram **todos** os passos publicados (e há ≥ 1). Sem datas, ids, nomes ou listas.

## Leitura (`security invoker`; a RLS de quem consulta vale)

- `select` em `trilhas`: leitor só vê `publicado` que lê; quem gerencia vê também `rascunho` e `arquivado` do escopo.
- `trilhas_leitura`: `id, ministerio_id, nome, descricao, situacao, comece_por_aqui, versao, atualizada_em, disponiveis, concluidos, gerenciavel`.
- `passos_trilha_leitura`: `trilha_id, estudo_id, posicao, observacao, titulo, concluido_em` (só estudos publicados legíveis).
- `passos_trilha_gestao`: `trilha_id, estudo_id, posicao, observacao, titulo, situacao_estudo`.
- `trilhas_do_estudo(p_estudo uuid)`: `trilha_id, nome, posicao, disponiveis, proximo_id, proximo_titulo`.
- `insert`/`update`/`delete` diretos em `trilhas` ou `passos_trilha`: **negados** por falta de permissão.

## Não existe
Nenhuma função ou visão devolve quem concluiu, quem segue ou o progresso de **outra** pessoa; nenhuma tabela liga pessoa a trilha.
