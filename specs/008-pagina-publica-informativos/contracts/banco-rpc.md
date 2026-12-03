# Contrato do Banco: funções públicas de informativos

**Data**: 2026-12-03 | **Plano**: [../plan.md](../plan.md) | **Modelo**: [../data-model.md](../data-model.md)

Descreve **o que o banco oferece** ao visitante: 3 funções chamadas pela API do Supabase (`/rest/v1/rpc/<nome>`)
e 1 função interna. É um contrato de **comportamento**, sem o corpo do SQL (que vive na migração).

## 1. Princípios

- O visitante (`anon`) **não recebe permissão em tabela nenhuma** por causa desta funcionalidade.
- As funções são `security definer` com caminho de busca fixo (`public`), como as da 007, e **só leem**.
- **Nenhuma função escreve.** Nada é registrado sobre quem chamou.
- Em caso de "não público" as funções **não dão erro**: devolvem **zero linhas** (leitura e lista) ou **nulo**
  (imagem). Quem decide a tela é a aplicação. Isso evita que uma mensagem de erro revele existência.
- A permissão padrão do Supabase para funções novas **é revogada** e depois concedida só ao que está abaixo.

## 2. Função interna (a regra única)

| Função | Quem executa | Devolve |
|--------|--------------|---------|
| `informativo_esta_publico(p_ministerio uuid, p_publico boolean, p_situacao situacao_informativo, p_validade date) → boolean` | **ninguém** além do dono (chamada só por dentro das 3 públicas) | `verdadeiro` se `p_ministerio` é nulo **e** `p_publico` **e** `situacao_efetiva_informativo(p_situacao, p_validade) = 'publicado'` |

Valores nulos de entrada resultam em `falso` (nunca em erro nem em `verdadeiro`).

## 3. Funções públicas

### 3.1 `listar_informativos_publicos(p_limite integer default 10)`

| | |
|---|---|
| **Executam** | `anon`, `authenticated` |
| **Devolve** | conjunto de `(id uuid, titulo text, trecho text, publicado_em timestamptz, imagem_alt text, imagem_versao timestamptz)` |
| **Filtro** | só linhas para as quais a regra (§2) é verdadeira |
| **Ordem** | `fixado` decrescente, `publicado_em` decrescente, `id` crescente (o `fixado` **não** é devolvido) |
| **Limite** | `p_limite` nulo → 10; menor que 1 → 1; maior que 101 → 101 |
| **`trecho`** | os 400 primeiros caracteres do `texto` (o corte final de ~160 e a retirada de formatação são da aplicação) |
| **Vazio** | zero linhas |

### 3.2 `ler_informativo_publico(p_id uuid)`

| | |
|---|---|
| **Executam** | `anon`, `authenticated` |
| **Devolve** | zero ou uma linha `(id, titulo, texto, publicado_em, editado_em, imagem_alt, imagem_versao)` |
| **Zero linhas quando** | `p_id` nulo; o informativo não existe; **ou** a regra (§2) é falsa (rascunho, ministério, geral não público, arquivado, vencido) |
| **Observação** | "não existe" e "não é público" são **indistinguíveis** na resposta |

### 3.3 `ler_imagem_informativo_publica(p_id uuid, p_tamanho text)`

| | |
|---|---|
| **Executam** | `anon`, `authenticated` |
| **Devolve** | `bytea` (os bytes do JPEG) ou **nulo** |
| **`p_tamanho`** | `'leitura'` ou `'miniatura'`; qualquer outro valor (inclusive nulo) → **nulo** |
| **Nulo quando** | `p_id` nulo; informativo inexistente ou **não público** (regra §2); informativo público **sem imagem**; tamanho inválido |
| **Imutável** | a função não aceita nenhum parâmetro que permita escolher outra tabela, coluna ou linha |

## 4. O que **não** muda (garantias)

- `informativos`, `imagens_informativo` e `informativos_leitura`: **nenhuma permissão nova**, nenhuma política
  nova. `anon` continua **sem** `select` nelas (a leitura por membros segue a RLS da 007).
- As colunas `publico` e `criado_por` continuam fora da permissão dos leitores.
- Funções de escrita e de gestão da 007: sem alteração.
- O `select` do visitante nas 4 colunas de `ministerios` (concedido pela 002 para o cadastro) **não é tocado** e
  **não é usado** pela página pública.

## 5. Códigos e mensagens

Não há códigos de erro novos: as funções não lançam exceção para "não público". Erros de **conexão** ou do
servidor chegam à aplicação como falha da chamada e viram a tela de erro amigável (rotas, §6). Entrada de tipo
errado na API (por exemplo, `p_id` que não é UUID) é recusada pelo próprio PostgREST antes de chegar ao
banco; a aplicação **valida o id antes** e nunca depende disso.

## 6. Verificação (resumo; detalhe na [matriz](matriz-acesso-publico.md))

| O quê | Teste |
|-------|-------|
| a regra nos 14 casos | pgTAP `092` |
| campos devolvidos, ordem, limite e `trecho` | pgTAP `093` |
| imagem: público, não público, sem imagem, tamanho inválido | pgTAP `094` |
| fotografia de privilégios do visitante (tabelas, colunas, funções) | pgTAP `095` |
| as mesmas 3 funções chamadas pela API real, como visitante e como membro | integração `informativos-publicos-api` |
