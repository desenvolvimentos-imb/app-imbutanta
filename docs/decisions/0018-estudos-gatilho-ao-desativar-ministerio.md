# 0018 — Estudos: um gatilho arquiva os estudos publicados quando o ministério é desativado

- **Data**: 2026-12-04
- **Situação**: Aceita e implementada
- **Origem**: plano de `010-estudos-texto-video-fotos` ([research](../../specs/010-estudos-texto-video-fotos/research.md), decisão 10)

## Contexto

Quando o administrador desativa um ministério, os estudos **publicados** dele passam a **arquivados** (como os informativos): saem
da lista principal, mas quem participa continua lendo. Rascunhos e arquivados ficam como estão, e **reativar o ministério não
republica nada**. A função `desativar_ministerio` já foi redefinida três vezes (migrações 003, 004 e 007), cada cópia levando a
anterior inteira (cancelar pedidos de troca e escalas futuras, fechar consultas, arquivar informativos). Uma quarta cópia seria o
ponto de maior risco de regressão.

## Decisão

1. **Um gatilho** `estudos_ao_desativar_ministerio` em `ministerios`, `after update of ativo ... for each row when (old.ativo is true
   and new.ativo is false)`, executa `update public.estudos set situacao = 'arquivado' where ministerio_id = new.id and situacao =
   'publicado'`. A função do gatilho é `security definer`, com `search_path = public`, interna (sem permissão para ninguém).
2. **`desativar_ministerio` não foi reescrita.** O arquivamento acontece na mesma transação da desativação, venha ela da função ou de
   um `UPDATE` direto na tabela (o gatilho age na **mudança do dado**).
3. Reativar não faz nada: só `desarquivar_estudo` volta a publicar (e exige ministério ativo).

## Consequências

- Nenhuma função existente foi tocada: o risco de regressão nas escalas, nas consultas e nos informativos é só o do gatilho novo.
- **Teste de regressão**: o pgTAP `102_mudancas_participacao_estudos` cobre T7 e T8 da matriz (a função e o `UPDATE` direto),
  que rascunho e arquivado ficam como estão, que publicar e desarquivar dão `ministerio_inativo`, e mantém a regressão de
  `desativar_ministerio` (só administrador, idempotente, ministério inexistente, informativos arquivados). Os testes 013, 039 e 046
  seguem valendo para a escala, a troca de turno e as consultas, e continuam verdes.
- Quem desativa o ministério pelo banco, fora da tela, também arquiva os estudos (era o que se queria).

## Alternativas descartadas

- Quinta redefinição de `desativar_ministerio`: copia mais uma vez uma função que já guarda quatro efeitos.
- Arquivar na camada do app depois de chamar a função: fora da transação, pode deixar o ministério desativado com estudos ainda
  publicados se a segunda chamada falhar.
