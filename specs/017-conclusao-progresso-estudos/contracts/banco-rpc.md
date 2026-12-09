# Contrato: banco (funções) — Conclusão e Progresso dos Estudos

Erros usam `raise exception` com **código estável** em `message` (traduzido em `src/lib/progresso/erros.ts`). Todas as funções usam `auth.uid()`; nenhuma recebe o id da pessoa.

## `marcar_conclusao_estudo(p_estudo uuid) → timestamptz`
Quem: conta aprovada que **pode ler** o estudo. Só estudo `publicado`.
Efeito: `insert into conclusoes_estudo (estudo_id, pessoa_id) values (p_estudo, auth.uid()) on conflict do nothing`; devolve `concluido_em` da linha que ficou (a primeira vale).
Erros: `nao_autenticado`; `estudo_indisponivel` (**o mesmo** para estudo inexistente, em rascunho, arquivado, de outro ministério ou id mal formado).

## `desmarcar_conclusao_estudo(p_estudo uuid) → void`
Apaga a conclusão **da própria pessoa** (`pessoa_id = auth.uid()`). Sem erro se não havia. Vale mesmo que o estudo esteja arquivado ou a pessoa tenha saído do ministério (é um dado dela).

## `limpar_meu_progresso() → integer`
Apaga todas as conclusões da própria pessoa; devolve quantas. Sem erro se não havia.

## `resumo_progresso() → jsonb` (security invoker)
`{"total": n, "concluidos": m}`: estudos `publicado` que a pessoa pode ler (RLS de `estudos`) e quantos tem conclusão dela. `concluidos <= total` sempre.

## `totais_conclusao_estudo(p_estudo uuid) → jsonb`
Quem: `exigir_gestor_estudo` (administrador, ou líder do ministério do estudo). Erros: `sem_permissao`, `nao_encontrado` (só para o administrador).
Retorno: `{"suficiente": false}` se as pessoas com acesso são **menos de 5** (nenhuma outra chave); senão `{"suficiente": true, "concluiram": n, "com_acesso": m}`.
"Com acesso": contas aprovadas que podem ler (geral: todas; de ministério: participantes aprovados + administradores aprovados). "Concluíram": conclusões **dessas** pessoas. Sem datas, ids, nomes ou listas.

## `meus_dados()` (redefinida)
Mesmo JSON de hoje **mais** `"progresso": {"conclusoes": [{"estudo": titulo | "Estudo de um ministério do qual você não participa mais", "concluido_em": ts}]}`, da própria pessoa, da mais recente à mais antiga. Título só se `pode_ler_estudo`.

## Leituras de tabela e visão
- `select * from conclusoes_estudo` devolve **só as da própria pessoa** (RLS), inclusive para administrador e líder.
- `estudos_com_progresso`: colunas de `estudos_leitura` + `concluido_em`; filtros `concluido_em is null` / `is not null`; ordem `concluido_em desc nulls first, publicado_em desc, id`.
- Qualquer `insert`, `update` ou `delete` direto em `conclusoes_estudo`: **negado** por falta de permissão.
