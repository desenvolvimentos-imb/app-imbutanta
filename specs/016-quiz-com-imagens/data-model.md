# Modelo de Dados: Quiz com Imagens

Duas tabelas novas e três funções redefinidas. Tudo nasce **fechado** (RLS ligada, sem permissão); a leitura entra por política e a escrita só por funções `security definer`.

## `imagens_quiz`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | uuid PK | `gen_random_uuid()`; identifica a **versão** (imagem nova = linha nova = cache imutável). Nunca derivado do id da alternativa |
| `quiz_id` | uuid not null → `quizzes(id)` **on delete cascade** | âncora do ciclo de vida (excluir quiz ou estudo apaga) |
| `pergunta_id` | uuid not null | pergunta dona (sem FK: ver D2) |
| `alternativa_id` | uuid nulo | nulo = imagem da pergunta; preenchido = imagem dessa alternativa (sem FK) |
| `descricao` | text not null | `char_length(btrim(descricao)) between 1 and 150` |
| `largura`, `altura` | integer not null | 1 a 4000 (reserva o espaço) |
| `leitura` | bytea not null | JPEG (`ffd8ff`), ≤ 512000 bytes |
| `miniatura` | bytea not null | JPEG, ≤ 61440 bytes |
| `criado_em` | timestamptz | **sem permissão de leitura** (não revela ordem de envio) |

Índices/unicidade: `unique (pergunta_id) where alternativa_id is null`; `unique (alternativa_id) where alternativa_id is not null`; índice em `(quiz_id)`.
Limite por quiz (30): conferido em `salvar_quiz`, que é o único escritor.
**Permissão**: `grant select (id, quiz_id, pergunta_id, alternativa_id, descricao, largura, altura, leitura, miniatura)` para `authenticated` (só `criado_em` fica de fora); **nenhum** grant de escrita. A rota entrega os bytes pela função `ler_imagem_quiz`; a coluna lida direto pela mesma RLS não revela nada a mais do que a função.
**Política**: `imagens_quiz_ler` (select): `exists (select 1 from public.quizzes q where q.id = quiz_id)`.

## `imagens_pendentes_quiz` (área de espera)

`id` (default aleatório), `criado_por` (→ `perfis` on delete cascade), `largura`, `altura`, `leitura`, `miniatura`, `criado_em`, com as mesmas `check` de formato e tamanho. **Sem política e sem permissão**: só as funções. Pendentes com mais de 24 h são apagadas pelas duas funções de escrita; no máximo 50 por pessoa.

## Funções

| Função | Tipo | O que faz |
|---|---|---|
| `guardar_imagem_pendente_quiz(p_estudo, p_largura, p_altura, p_leitura, p_miniatura)` | definer, `authenticated` | `exigir_gestor_estudo`; confere assinatura e tamanhos; limpa pendentes antigas; limita 50; devolve o id |
| `salvar_quiz(p_estudo, p_perguntas)` | definer (redefinida) | como hoje **mais** `imagem {id, descricao}` na pergunta e em cada alternativa (opcional); valida; move pendentes da própria pessoa ou mantém a do quiz (mesmo alvo); apaga as não citadas; limite 30 |
| `ler_quiz_para_edicao(p_estudo)` | definer (redefinida) | como hoje **mais** `imagem {id, descricao, largura, altura}` (ou nulo) na pergunta e em cada alternativa |
| `validar_quiz_para_publicar(p_quiz)` | interna (redefinida) | como hoje **mais** os campos `imagem` e `imagem:M` |
| `ler_imagem_quiz(p_estudo, p_imagem, p_tamanho)` | **invoker**, stable, `authenticated` | bytes (`leitura` ou `miniatura`) ou **nulo** para qualquer negativa |

Nenhuma função de imagem lê `gabaritos_quiz`.

## Estados e ciclo de vida

| Evento | Efeito nas imagens |
|---|---|
| Salvar (rascunho) citando a imagem | mantida; descrição atualizável |
| Salvar sem citar / trocar | a antiga **é apagada** na mesma transação |
| Remover pergunta ou alternativa | imagens dela apagadas (não citadas) |
| Publicar | conferência de descrição; imagens iguais |
| Quiz publicado | `salvar_quiz` recusa (`quiz_publicado`); nenhuma outra porta de escrita |
| Despublicar | leitores deixam de ver (RLS de `quizzes`); imagens mantidas para quem gerencia |
| Estudo volta a rascunho ou é arquivado | leitores deixam de ver (RLS de `estudos`) |
| Excluir quiz / estudo | cascata apaga as linhas |
| Envio nunca salvo | pendente apagada em 24 h |

## Registro de dados pessoais
`imagens_quiz` → `SEM_DADOS_PESSOAIS`; `imagens_pendentes_quiz` → tabela com `criado_por` classificado como "não entra, temporário". `meus_dados()` e a página de privacidade **não mudam**.
