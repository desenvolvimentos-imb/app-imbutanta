# Contrato do Banco: leitura e funções (RPC) dos Estudos

Complementa o [data-model.md](../data-model.md). Todas as funções são `security definer` com `set search_path = public`,
**confirmam a permissão por dentro antes de qualquer trava ou leitura** e devolvem **códigos de erro estáveis** (o texto
da exceção é o código; o app os traduz em `lib/estudos/erros.ts`). Todas exigem login (`auth.uid()` não nulo); `anon` não
executa nenhuma. Quando o estudo não existe, **o administrador** recebe `nao_encontrado` e **os demais** recebem
`sem_permissao` (não revelar a existência, igual à 007).

## Leitura

| Origem | Quem | O que devolve |
|--------|------|---------------|
| Visão `estudos_leitura` | `authenticated` (RLS por baixo) | Estudos que a pessoa pode ler, **sem** `criado_por`; inclui `novo`, `ministerio_nome`, `gerenciavel`, `titulo_busca` |
| Tabela `blocos_estudo` (select) | `authenticated` (RLS herdada de `estudos`) | Blocos do estudo que a pessoa pode ler, em `posicao` |
| Tabela `imagens_estudo` (select) | `authenticated` (RLS herdada) | Imagens (dados e bytes) do estudo que a pessoa pode ler; **a rota de imagem lê daqui** |
| `ministerios_para_estudo()` | `authenticated` | `(id, nome)` dos ministérios **ativos** que a pessoa gerencia (administrador: todos). Define as opções de escopo na criação |

O app **sempre lista as colunas** nas consultas à tabela de imagens (nunca `select *`), para as telas de lista e leitura
não carregarem bytes.

## Imagens pendentes

### `guardar_imagem_pendente_estudo(p_papel, p_largura, p_altura, p_leitura, p_miniatura) → uuid`

Guarda **uma** imagem já reduzida na área de espera e devolve o identificador.

- **Quem**: qualquer pessoa que **gerencie algo** (administrador ou líder de ministério ativo); senão `sem_permissao`.
  (A conferência fina de **onde** a imagem será usada é feita em `salvar_estudo`.)
- `p_papel`: `capa` ou `foto` (a `previa_video` é gravada pelo servidor por esta mesma função, com o papel `previa_video`).
- **Valida**: `imagem_invalida` se não for JPEG (assinatura `FF D8 FF`), se passar do teto (500 KB; `previa_video` 150 KB;
  miniatura 60 KB), se faltar a miniatura na `capa` ou se vier miniatura em `foto`/`previa_video`, ou se `p_largura` ou
  `p_altura` estiverem fora de 1 a 4000.
- **Limite**: `limite_pendentes` quando a pessoa já tem 50 pendentes (depois de apagar as de mais de 24 h).
- **Efeito colateral**: apaga as pendentes com mais de 24 horas, de qualquer pessoa.

## Salvar o conteúdo

### `salvar_estudo(p_id, p_ministerio, p_titulo, p_resumo, p_capa, p_blocos) → uuid`

Cria ou atualiza o **conteúdo inteiro** do estudo, de forma atômica, e devolve o `id`.

- **Criar**: `p_id` nulo. `p_ministerio` é o escopo (nulo = geral). Exige `pode_gerir_estudo(p_ministerio)` (o geral, só o
  administrador) e ministério **ativo** (`ministerio_inativo`). O estudo nasce `rascunho`.
- **Atualizar**: `p_id` do estudo. Exige `exigir_gestor_estudo(p_id)`. `p_ministerio` deve ser nulo ou **igual** ao do
  estudo; se diferir, `escopo_imutavel`. Funciona em qualquer estado (rascunho, publicado, arquivado).
- `p_titulo`: 1 a 120 (`titulo_invalido`). `p_resumo`: 1 a 300 (`resumo_invalido`).
- `p_capa` (jsonb): `null` (sem capa) ou `{"imagem_id": uuid, "descricao": text}`. O `imagem_id` é de uma **pendente da
  própria pessoa** (papel `capa`) ou da **capa atual** do estudo. Descrição de 1 a 200: `descricao_obrigatoria`.
- `p_blocos` (jsonb, array em ordem; **a ordem do array é a ordem do estudo**), no máximo 30 (`limite_blocos`), cada um:

  ```json
  { "id": "uuid", "tipo": "texto", "texto": "…" }
  { "id": "uuid", "tipo": "video", "video_id": "dQw4w9WgXcQ", "titulo": "…", "previa_id": "uuid|null" }
  { "id": "uuid", "tipo": "fotos", "fotos": [ { "imagem_id": "uuid", "descricao": "…", "legenda": "…|null" } ] }
  ```

  - `id` repetido, tipo desconhecido ou campo de outro tipo: `blocos_invalidos`. Bloco `fotos` sem nenhuma foto:
    `blocos_invalidos`. Um `id` de bloco que já pertence a **outro estudo**: `blocos_invalidos`.
  - `texto`: `texto_estudo_valido` (`texto_invalido`).
  - `video`: `video_id` com 11 caracteres válidos e título de 1 a 100 (`video_invalido`); `previa_id`, quando presente, é de
    uma pendente da pessoa (papel `previa_video`) ou da pré-visualização atual **desse mesmo bloco**.
  - `fotos[].imagem_id`: pendente da pessoa (papel `foto`) ou foto **já gravada neste estudo**; `descricao` de 1 a 200
    (`descricao_obrigatoria`), `legenda` de até 150 (`legenda_invalida`). Imagem inexistente, de outra pessoa ou de outro
    estudo: `imagem_nao_encontrada`.
  - Mais de 20 fotos contando a capa: `limite_fotos`.
- **Efeitos, todos na mesma transação**:
  1. grava ou atualiza `estudos` (título, resumo, `capa_id`, `capa_alt`);
  2. insere ou atualiza cada bloco por `id` e apaga os blocos que não estão mais no array;
  3. **move** as pendentes citadas para `imagens_estudo`, atualiza descrição, legenda e posição das já gravadas e **apaga**
     as imagens do estudo que deixaram de ser citadas (foto removida, capa trocada, bloco removido);
  4. se o estudo já tem `publicado_em`, grava `editado_em = agora_sp()` (**só na atualização**, nunca na criação);
  5. apaga as pendentes com mais de 24 h.
- **Concorrência**: trava a linha do estudo (`for update`). Duas gravações simultâneas se enfileiram e **vale a última**
  (RF: última gravação); o estudo nunca fica com blocos de uma e imagens de outra.

## Estados

Todas chamam `exigir_gestor_estudo(p_id)` (que trava a linha) e devolvem a linha de `estudos`.

| Função | Transição | Erros além de `sem_permissao` / `nao_encontrado` |
|--------|-----------|---------------------------------------------------|
| `publicar_estudo(p_id)` | rascunho → publicado | `transicao_invalida` (não era rascunho); `estudo_sem_blocos`; `ministerio_inativo`. Grava `publicado_em = agora_sp()` se nulo |
| `despublicar_estudo(p_id)` | publicado → rascunho | `transicao_invalida`. Mantém `publicado_em` |
| `arquivar_estudo(p_id)` | publicado → arquivado | `transicao_invalida` |
| `desarquivar_estudo(p_id)` | arquivado → publicado | `transicao_invalida`; `ministerio_inativo` |
| `excluir_estudo(p_id)` | qualquer → apagado | Apaga o estudo; blocos e imagens vão em cascata; devolve vazio |

A confirmação de excluir e a sugestão de arquivar são **da interface** (RF-040), como na 007.

## Funções de apoio

| Função | Papel |
|--------|-------|
| `pode_ler_estudo(ministerio, situacao)` | Regra única de leitura (política de `estudos`) |
| `pode_gerir_estudo(ministerio)` | Regra única de gestão |
| `estudo_novo(publicado_em)` | `true` se publicado há 7 dias ou menos (dia de São Paulo) |
| `texto_estudo_valido(texto)` | Contrato do texto (imutável, usada na restrição e em `salvar_estudo`) |
| `exigir_gestor_estudo(id)` | Confere permissão **antes** de qualquer outra coisa, trava a linha e devolve o estudo (interna) |
| `estudos_ao_desativar_ministerio()` | Gatilho: arquiva os publicados do ministério desativado (interna) |

## Códigos de erro

`sem_permissao`, `nao_encontrado` (só administrador), `escopo_imutavel`, `titulo_invalido`, `resumo_invalido`,
`texto_invalido`, `blocos_invalidos`, `limite_blocos`, `limite_fotos`, `limite_pendentes`, `descricao_obrigatoria`,
`legenda_invalida`, `video_invalido`, `imagem_invalida`, `imagem_nao_encontrada`, `estudo_sem_blocos`, `ministerio_inativo`,
`transicao_invalida`.

`nao_encontrado`, `transicao_invalida` e `ministerio_inativo` já existem com textos de outros assuntos; `erros.ts` de
estudos dá a elas o texto certo, como a 007 fez, e o resto segue `traduzirErro`.

## Permissões das tabelas

| Objeto | `anon` | `authenticated` |
|--------|--------|-----------------|
| `estudos` | nada | `select` das colunas **menos** `criado_por` (e a política `pode_ler_estudo`) |
| `blocos_estudo`, `imagens_estudo` | nada | `select` (política que herda a de `estudos`) |
| `imagens_pendentes_estudo` | nada | **nada** (só as funções) |
| `estudos_leitura` | nada | `select` |
| funções de escrita e de apoio públicas | nada | `execute` |
| funções internas | nada | nada |

Nenhuma permissão de `insert`, `update` ou `delete` direto em lugar nenhum.
