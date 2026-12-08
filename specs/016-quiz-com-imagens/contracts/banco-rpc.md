# Contrato: banco (funções) — Quiz com Imagens

Erros usam `raise exception` com **código estável** em `message` (traduzido em `src/lib/quiz/erros.ts`) e, quando há campo, `detail = 'pergunta=N;campo=...'`.

## `guardar_imagem_pendente_quiz(p_estudo uuid, p_largura int, p_altura int, p_leitura bytea, p_miniatura bytea) → uuid`
Quem: gestor do estudo (`exigir_gestor_estudo`). Erros: `sem_permissao`, `nao_encontrado` (só administrador), `imagem_invalida` (assinatura, tamanho, lados), `limite_pendentes` (50).

## `salvar_quiz(p_estudo uuid, p_perguntas jsonb) → uuid`
Formato (novo, opcional): na pergunta `"imagem": {"id": uuid, "descricao": text}` ou `null`; em cada alternativa o mesmo.
Regras novas, antes de gravar (primeiro problema, na ordem das perguntas):
- `imagem` com chaves diferentes de `id` e `descricao`, ou `id` não uuid: `quiz_invalido` (`campo=imagem` / `imagem:M`).
- descrição vazia, só espaços ou > 150: `descricao_obrigatoria` / `texto_muito_longo` (`campo=imagem` / `imagem:M`).
- mesmo id de imagem citado duas vezes: `quiz_invalido`.
- id que não é pendente **da própria pessoa** nem imagem **do mesmo quiz com o mesmo alvo**: `imagem_nao_encontrada`.
- mais de 30 imagens: `limite_imagens`.
Depois de gravar perguntas: move as pendentes, mantém as do quiz (atualizando a descrição) e **apaga as demais imagens do quiz**. Quiz publicado: `quiz_publicado` (inalterado). Tudo na mesma transação.

## `ler_quiz_para_edicao(p_estudo uuid) → jsonb`
Mesmo JSON de hoje com `imagem: {id, descricao, largura, altura} | null` em cada pergunta e alternativa.

## `validar_quiz_para_publicar(p_quiz uuid)` (interna)
Campos novos: `imagem` (da pergunta) logo depois do `enunciado`; `imagem:M` logo depois do texto da alternativa M. Falha se descrição em branco ou o alvo não existe mais. Quiz sem imagem: resultado **igual ao de hoje**.

## `ler_imagem_quiz(p_estudo uuid, p_imagem uuid, p_tamanho text) → "application/octet-stream"`
`security invoker`. `p_tamanho` ∈ `leitura`, `miniatura`. Nulo (nunca erro) para: sem permissão, quiz em rascunho para leitor, estudo arquivado ou em rascunho, imagem de outro estudo, tamanho inválido, inexistente.

## Leituras de tabela (sem bytes)
`select id, pergunta_id, alternativa_id, descricao, largura, altura from imagens_quiz where quiz_id = ...` (RLS herdada). Qualquer outra coluna: negado.
