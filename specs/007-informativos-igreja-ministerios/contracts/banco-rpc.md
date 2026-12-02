# Contrato do Banco: Funções (RPC), Visão e Regras: Informativos

Interface entre o app Next.js e o Supabase. Segue as convenções da 001 a 006: funções `security definer`
com `search_path` fixo, que **validam `auth.uid()` por dentro** e nunca confiam num valor possivelmente
nulo para decidir permissão (`coalesce(..., false)`); erros com **código estável** na mensagem; cada função
tem teste pgTAP (constituição IV). O app chama com `supabase.rpc('<nome>', {...})`. As tabelas e a visão
estão descritas em [data-model.md](../data-model.md).

**Novidade desta funcionalidade**: a **leitura** não passa por função: o app consulta a visão
`informativos_leitura` (e a tabela de imagens) e a **RLS decide as linhas** ([research, decisão 1](../research.md)).
Só a **escrita** e a **leitura de gestão** usam funções.

## Leitura por quem lê (RLS)

| O que | Como o app consulta | Linhas que voltam |
|-------|---------------------|-------------------|
| Lista principal | `informativos_leitura` com `situacao_efetiva = 'publicado'`, ordem `fixado desc, publicado_em desc`, `limit` | só as que a pessoa pode ler (regra única `pode_ler_informativo`) |
| "Arquivados" | idem com `situacao_efetiva = 'arquivado'`, ordem `publicado_em desc` | idem |
| Um informativo | `informativos_leitura` por `id` (`maybeSingle`) | **0 linhas** se não pode ler ou não existe: a tela mostra "não encontrado" |
| Imagem | `imagens_informativo` por `informativo_id` (pela rota de imagem) | 0 linhas = 404 |
| Filtro "Gerais" / ministério | `ministerio_id is null` / `ministerio_id = X` | mesma regra |
| Tela inicial | lista principal com `limit 5` | mesma regra |

Quem não pode ler recebe **a mesma resposta de um informativo inexistente** (RF-039): nunca "sem permissão".

## Códigos de erro (escrita e gestão)

Somam-se aos da 001–006 (`sem_permissao`, `nao_encontrado`, `ministerio_inativo` já existem).

| Código | Quando | Mensagem ao usuário |
|--------|--------|---------------------|
| `titulo_invalido` | título vazio, só espaços ou maior que 120 | "Informe um título de até 120 caracteres." |
| `texto_invalido` | texto vazio, maior que 10.000 ou com marcas de HTML / link de endereço não permitido (que o app já limpou; chega aqui só por chamada direta) | "Informe o texto (até 10.000 caracteres), sem códigos ou links não permitidos." |
| `validade_passada` | validade nova anterior a hoje | "A validade não pode ser anterior a hoje." |
| `validade_vencida` | publicar ou voltar a publicar mantendo validade que já passou | "A validade já passou. Informe uma nova validade ou remova a validade para publicar." |
| `publico_so_geral` | marcar "público" em informativo de ministério | "Só informativos gerais podem ser marcados como públicos." |
| `limite_fixados` | passaria de 3 fixados publicados no escopo | "Já há 3 informativos fixados neste escopo. Desafixe outro antes." |
| `transicao_invalida` | ação que a situação não permite (arquivar rascunho, publicar o já publicado…) | "Esta ação não é possível na situação atual do informativo." |
| `imagem_invalida` | arquivo que não é JPEG reconhecido, ou maior que o limite | "Não foi possível usar esta imagem. Tente outra." |
| `descricao_obrigatoria` | imagem sem descrição, ou descrição fora de 1 a 200 caracteres | "Escreva uma descrição curta da imagem, para quem usa leitor de tela." |

Informativo inexistente: o **administrador** recebe `nao_encontrado`; os demais recebem `sem_permissao` (não
revelar quais informativos existem), igual a `exigir_gestor_consulta` da 004.

## Auxiliares

Executáveis por `authenticated` (usadas pelas políticas e pela visão):
`pode_ler_informativo(uuid, situacao_informativo)`, `pode_gerir_informativo(uuid)`,
`situacao_efetiva_informativo(situacao_informativo, date)`, `informativo_novo(timestamptz)`,
`nome_do_ministerio(uuid)`.

Internas (sem permissão para `anon`/`authenticated`):

- `exigir_gestor_informativo(p_id)` → `informativos`: exige `pode_gerir_informativo` sobre o ministério do
  informativo (a permissão é conferida **antes** da trava, para quem não pode não conseguir bloquear a
  linha), **trava a linha** (`for update`) e a devolve.
- `exigir_fixados_livres(p_ministerio, p_ignorar_id)`: pega a trava consultiva do escopo e levanta
  `limite_fixados` se já houver 3 publicados efetivos e fixados no escopo (decisão 6).
- `exigir_ministerio_ativo_para_publicar(p_ministerio)`: levanta `ministerio_inativo` se o ministério for
  desativado (geral: não faz nada).

## Escrita (gestor: administrador, ou líder do ministério do informativo)

### `criar_informativo(p_ministerio uuid, p_titulo text, p_texto text, p_fixado boolean, p_publico boolean, p_validade date)` → `informativos`
`p_ministerio` **nulo = geral**. Cria **rascunho**, registra `criado_por`.

- Geral: só administrador. De ministério: administrador ou líder **desse** ministério, ministério ativo
  (`ministerio_inativo`).
- `p_publico` verdadeiro: só se geral e administrador (`publico_so_geral`; líder recebe `sem_permissao`
  antes de qualquer outra checagem).
- Rascunho fixado é permitido (o limite só vale ao publicar).
- Erros: `sem_permissao`, `ministerio_inativo`, `titulo_invalido`, `texto_invalido`, `validade_passada`,
  `publico_so_geral`.

### `editar_informativo(p_id uuid, p_titulo text, p_texto text, p_fixado boolean, p_publico boolean, p_validade date)` → `informativos`
Altera os campos (o escopo **não** é um parâmetro). Em qualquer situação.

- `editado_em = agora_sp()` **somente se** título ou texto mudaram **e** `publicado_em` não é nulo
  (RF-015); fixado, público e validade não contam.
- `fixado` passando de falso a verdadeiro em informativo **efetivamente publicado**: `exigir_fixados_livres`.
- `p_validade` **diferente da atual** e anterior a hoje: `validade_passada`. Validade igual à atual,
  mesmo vencida, é aceita (para editar um arquivado sem mexer na validade).
- `p_publico` diferente do atual: só administrador e só em geral.
- Erros: `sem_permissao`, `nao_encontrado`, `titulo_invalido`, `texto_invalido`, `validade_passada`,
  `publico_so_geral`, `limite_fixados`.

### `publicar_informativo(p_id uuid, p_nova_validade date default null, p_alterar_validade boolean default false)` → `informativos`
De `rascunho` ou `arquivado` para `publicado`. Serve ao "publicar" e ao "voltar a publicar".

- Ministério desativado: `ministerio_inativo` (inclusive administrador, RF-019).
- Se `p_alterar_validade`, grava `p_nova_validade` (nulo = remover); `validade_passada` se anterior a hoje.
- Validade **que continua vencida** depois disso: `validade_vencida`.
- `publicado_em` é preenchido **só na primeira vez** (`coalesce`); voltar a publicar não o muda (RF-014).
- Fixado: `exigir_fixados_livres` antes de publicar.
- Erros: `sem_permissao`, `nao_encontrado`, `ministerio_inativo`, `transicao_invalida`, `validade_passada`,
  `validade_vencida`, `limite_fixados`.

### `arquivar_informativo(p_id uuid)` → `informativos`
De `publicado` para `arquivado`. Erros: `sem_permissao`, `nao_encontrado`, `transicao_invalida`
(rascunho ou já arquivado). Permitido ao administrador mesmo em ministério desativado.

### `excluir_informativo(p_id uuid)` → void
Apaga o informativo e, em cascata, sua imagem. **Definitivo**; a confirmação é da interface (RF-018). Erros:
`sem_permissao`, `nao_encontrado`.

### `salvar_imagem_informativo(p_id uuid, p_descricao text, p_leitura bytea, p_miniatura bytea)` → `informativos`
Cria ou **substitui** a imagem. Confere: descrição de 1 a 200 caracteres (`descricao_obrigatoria`), tamanhos
máximos e assinatura de JPEG (`imagem_invalida`). Atualiza `imagem_alt`, `imagem_versao` e, se o informativo já
foi publicado, `editado_em`. Tudo na mesma transação.

### `remover_imagem_informativo(p_id uuid)` → `informativos`
Apaga a imagem, zera `imagem_alt` e `imagem_versao` e, se já publicado, atualiza `editado_em`. Sem imagem:
não faz nada.

## Leitura de gestão (só devolve a quem pode gerir)

### `listar_informativos_gestao(p_escopo text default 'todos', p_ministerio uuid default null, p_situacao text default null, p_limite integer default 20)` → tabela
- `p_escopo`: `'todos'`, `'geral'` ou `'ministerio'` (com `p_ministerio`).
- `p_situacao`: nulo (todas), `'rascunho'`, `'publicado'` ou `'arquivado'`; compara com a situação
  **efetiva** (um publicado vencido aparece em `arquivado`).
- Devolve apenas o que a pessoa **gere**: administrador, todos; líder, os dos ministérios que lidera (ativos);
  os demais, **nenhuma linha**.
- Colunas: `id`, `ministerio_id`, `ministerio_nome`, `titulo`, `situacao`, `situacao_efetiva`, `fixado`,
  `publico`, `validade`, `publicado_em`, `editado_em`, `criado_em`, `atualizado_em`, `tem_imagem`.
- Ordem: data de referência (`coalesce(publicado_em, criado_em)`) decrescente; `p_limite` entre 1 e 100.

### `ler_informativo_gestao(p_id uuid)` → linha com **todas** as colunas, inclusive `texto`, `publico` e `imagem_alt`
Nulo para quem não gere (não revela existência).

### `ministerios_para_informativo()` → `id`, `nome`
Ministérios **ativos** em que a pessoa pode **criar** informativos: todos, para o administrador; os que lidera,
para o líder; vazio para os demais. Alimenta o seletor de escopo da criação (o escopo "geral" só aparece ao
administrador, decidido pela tela a partir do papel).

## Funções existentes alteradas

### `desativar_ministerio(p_id uuid)`
Mantém o comportamento da versão da 004 (só administrador; cancela escalas futuras; fecha consultas abertas;
nada é apagado; idempotente) e acrescenta, na **mesma transação**, `situacao = 'arquivado'` para os
informativos `publicado` do ministério. Rascunhos e arquivados não mudam. Redefinida por **migração nova**.

## Garantias gerais

- Nenhuma tabela aceita `insert`/`update`/`delete` direto; só as funções acima.
- Falha em qualquer passo desfaz tudo (nenhum informativo publicado sem `publicado_em`; nenhuma imagem
  ligada a informativo inexistente).
- O visitante sem login (`anon`) não executa nenhuma função e não lê nenhuma tabela ou visão desta
  funcionalidade.
