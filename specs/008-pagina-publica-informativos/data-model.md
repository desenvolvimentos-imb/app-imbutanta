# Modelo de Dados: Página Pública de Informativos

**Data**: 2026-12-03 | **Plano**: [plan.md](plan.md) | **Pesquisa**: [research.md](research.md)

Esta funcionalidade **não cria tabela, coluna, tipo, visão nem política**. Ela só **lê** dados da 007 por
funções novas. O que este documento descreve é (1) a regra que define "público", (2) quais campos saem para o
visitante, (3) o que muda de público para não público e (4) o que o banco ganha.

## 1. O que já existe e é usado (007)

`public.informativos` (colunas relevantes) e `public.imagens_informativo`:

| Coluna | Papel nesta funcionalidade |
|--------|----------------------------|
| `id` | vira o **link público** (permanente) |
| `ministerio_id` | **nulo** = informativo geral; qualquer outro valor nunca é público |
| `publico` | marcação "público" (só em geral, restrição `not publico or ministerio_id is null` da 007) |
| `situacao` | `rascunho`, `publicado` ou `arquivado` (guardada) |
| `validade` | último dia em que o informativo aparece como publicado (fuso de São Paulo) |
| `fixado` | só define a **ordem** (fixados no topo); **não** é devolvido ao visitante |
| `titulo`, `texto` | conteúdo (limites e limpeza da 007) |
| `publicado_em` | data da **primeira** publicação (ordenação e exibição) |
| `editado_em` | data da última edição de **conteúdo** ("editado em") |
| `imagem_alt`, `imagem_versao` | descrição da imagem e chave de cache; ambas nulas ou ambas preenchidas |
| `criado_por`, `criado_em`, `atualizado_em` | **nunca** saem para o visitante |
| `imagens_informativo.leitura` / `.miniatura` | bytes JPEG (≤ 500 KB e ≤ 60 KB) |

Funções já existentes reaproveitadas: `situacao_efetiva_informativo(situacao, validade)` (publicado com validade
vencida vale como arquivado; compara com `hoje_sp()`), `hoje_sp()` e `agora_sp()` (relógio único, ADR 0007).

## 2. A regra: o que é um "informativo público"

Uma única função interna (`informativo_esta_publico`) decide, e é a **única** fonte:

| # | Condição | Falha quando… |
|---|----------|---------------|
| 1 | `ministerio_id` é nulo (geral) | é de ministério |
| 2 | `publico` é verdadeiro | não foi marcado |
| 3 | `situacao_efetiva` = `publicado` | rascunho, arquivado, ou publicado com validade vencida |

Os três juntos = **público**. Não há outra condição: excluído não existe mais (a linha some, e a imagem vai em
cascata); "voltar a rascunho" cai na condição 3.

**Nada é guardado**: "público" é **calculado a cada leitura**. Por isso, validade que vence, arquivamento e
exclusão valem sem tarefa agendada e sem espera (como a situação efetiva da 007).

## 3. Campos que saem para o visitante

Cada função devolve **só isto**; qualquer outra coluna não existe na resposta.

| Campo | Lista (`listar_…`) | Leitura (`ler_informativo_publico`) | Exibido como |
|-------|:------------------:|:-----------------------------------:|--------------|
| `id` | ✔ | ✔ | link do item; endereço da imagem |
| `titulo` | ✔ | ✔ | título |
| `trecho` (400 primeiros caracteres do texto; o app corta em ~160 sem formatação) | ✔ | — | trecho do item |
| `texto` | — | ✔ | texto com a formatação original |
| `publicado_em` | ✔ | ✔ | "Publicado em …" |
| `editado_em` | — | ✔ | "Editado em …" (só se houver) |
| `imagem_alt` | ✔ | ✔ | texto alternativo; presença = "tem imagem" |
| `imagem_versao` | ✔ | ✔ | chave de cache do endereço da imagem (`?v=`) |

**Nunca devolvidos**: `ministerio_id`/nome do ministério, `situacao`, `validade`, `fixado`, `publico`,
`criado_por`, `criado_em`, `atualizado_em`, e qualquer dado de pessoa. (RF-009, RF-026.)

A lista é ordenada por **`fixado` decrescente, `publicado_em` decrescente, `id` crescente** (desempate estável,
como na lista dos membros). `fixado` só é usado para ordenar dentro do banco.

A imagem (`ler_imagem_informativo_publica`) devolve **um** dos dois JPEGs (`leitura` ou `miniatura`), ou nulo.

## 4. Quando um informativo entra e sai da página pública

Todas as linhas abaixo valem **na próxima leitura** (prazo máximo exigido pela spec: 5 minutos; a imagem pode
levar até 5 min por causa do cache de CDN, ver [research.md](research.md), decisão 4).

| Evento | Origem | Efeito na página pública |
|--------|--------|--------------------------|
| Administrador marca "público" em geral **publicado** | 007 (editar) | **entra** |
| Administrador marca "público" em geral **rascunho** | 007 | **não entra** ainda; entra ao publicar |
| Administrador publica um geral **já marcado** | 007 (publicar) | **entra** |
| Administrador desmarca "público" | 007 (editar) | **sai** (link e imagem passam ao 404) |
| Arquivar (manual) | 007 | **sai** |
| Validade vence (fim do dia, São Paulo) | calculada | **sai** |
| Voltar a publicar um arquivado (com a marcação mantida e validade válida) | 007 | **volta**, **no mesmo link** |
| Excluir | 007 | **sai**; a imagem é apagada em cascata |
| Voltar a rascunho (a 007 não oferece; vale se existir) | — | **sai** |
| Editar título, texto ou imagem de um público | 007 | o conteúdo novo aparece; o **link não muda** |
| Fixar ou desafixar | 007 | muda só a **ordem** |
| Desativar um ministério | 002/007 | **sem efeito** (só afeta informativos de ministério, que nunca são públicos) |

## 5. O que esta funcionalidade acrescenta ao banco

Duas migrações (nenhuma migração anterior é editada, constituição 1.3.0):

| Migração | Conteúdo |
|----------|----------|
| `20261203120001_informativos_publicos_leitura.sql` | função interna `informativo_esta_publico`; índice parcial; funções `listar_informativos_publicos` e `ler_informativo_publico`; permissões |
| `20261203120002_informativos_publicos_imagem.sql` | função `ler_imagem_informativo_publica`; permissões |

**Índice parcial** (lista pública barata mesmo com muitos informativos):

```text
informativos (fixado desc, publicado_em desc, id) onde ministerio_id é nulo e publico e situacao = 'publicado'
```

A validade não entra no índice (muda com o relógio); a função a confere em cima do conjunto já pequeno que o
índice devolve.

**Permissões** (detalhe em [contracts/banco-rpc.md](contracts/banco-rpc.md)): as 3 funções públicas executam por
`anon` e `authenticated`; a interna não executa por ninguém além do dono; **nenhuma permissão de tabela muda**.

## 6. Validações e limites

| O quê | Regra | Onde |
|-------|-------|------|
| `p_limite` da lista | mínimo 1, máximo 101 (a página pede `limite + 1` com limite ≤ 100); fora disso, o banco ajusta | função (anti-abuso: mesmo chamando a API direto, não se leva a tabela inteira) |
| `p_tamanho` da imagem | `leitura` ou `miniatura`; outro valor → nulo | função |
| `id` da página | precisa ser um UUID; senão vai direto à tela "não disponível", sem consultar o banco | aplicação (`url-publica.ts`) |
| `limite` da URL (`?limite=`) | inteiro de 10 a 100, de 10 em 10; lixo vira 10 | aplicação |

## 7. Privacidade (LGPD)

- **Nenhum dado pessoal novo** é criado ou guardado. Não há registro de visitante, de acesso nem de leitura.
- O visitante **não recebe** `criado_por` nem qualquer referência a pessoa; o `texto`, o `titulo` e a imagem são do
  próprio informativo e a responsabilidade por não incluir dados pessoais é de quem publica (aviso reforçado,
  RF-021).
- A regra de acesso está **no banco**: mesmo chamando a API diretamente, o visitante só obtém o que as três
  funções permitem.
