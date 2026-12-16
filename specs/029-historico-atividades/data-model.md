# Modelo de dados: Histórico de atividades

## Tabela `historico_atividades` (só acrescenta; sem permissão para ninguém)

| Coluna | Tipo | Notas |
|---|---|---|
| `id` | `bigint` identidade | chave; também desempata a ordem |
| `criado_em` | `timestamptz not null default now()` | hora do servidor; nunca recebida de fora; mostrada em Brasília |
| `autor_id` | `uuid null` | a conta; **sem chave estrangeira** (o registro sobrevive à conta). Nulo + `autor_tipo` define "Sistema" ou "Conta excluída" |
| `autor_tipo` | `text not null` | `pessoa` \| `sistema` \| `excluida` |
| `autor_papel` | `text null` | `administrador` \| `lider` \| `membro` (papel na hora); nulo para o Sistema |
| `area` | `text not null` | uma das 13 áreas do spec (códigos em `contracts/cobertura.md`) |
| `acao` | `text not null` | `criou` `alterou` `excluiu` `publicou` `cancelou` `aprovou` `recusou` `entrou` `baixou` `gerou` `limpou` |
| `tipo_item` | `text not null` | `estudo`, `escala`, `evento`, `aviso`, `trilha`, `ministerio`, `conta`... (rótulos em `rotulos.ts`) |
| `item_id` | `text null` | id do item (texto, para aceitar chaves compostas); permite "Ver histórico deste item" |
| `nome_item` | `text null` | nome legível **da hora** (título do estudo); máx. 200; nulo para itens que são uma pessoa |
| `nome_busca` | `text not null` | `lower(unaccent(nome_item))`, para a busca |
| `ministerio_id` | `uuid null` | sem chave estrangeira; define o que o líder vê |
| `ministerio_nome` | `text null` | nome da hora |
| `alvo_id` | `uuid null` | outra pessoa afetada (quem entrou no ministério, quem foi escalada); anonimizável como o autor |
| `mudancas` | `jsonb not null default '[]'` | lista de `{campo, antes?, depois?, oculto?, texto?, pessoa?}`; limites: ≤ 40 campos, valor ≤ 160 caracteres |
| `resumo` | `jsonb null` | para lotes e cascatas: `{quantidade, detalhe}` (ex.: `{vagas: 35, mes: "2026-12"}`) |
| `aparelho` | `text null` | só em `entrou`: `celular` \| `computador` \| `desconhecido` |

**Índices**: `(criado_em desc, id desc)`; `(ministerio_id, criado_em desc, id desc)`; `(autor_id, criado_em desc)`; `(tipo_item, item_id, criado_em desc)`; trigram em `nome_busca`.

**Restrições**: `check` dos conjuntos de `area`, `acao`, `autor_tipo`, `aparelho`; `mudancas` precisa ser array; `entrou` exige `aparelho`.

**Invariantes**: nenhuma coluna guarda IP, texto do navegador, valor de telefone/sexo/senha/código/chave. Nenhuma linha de `reacoes_evento`, `presencas_evento`, `conclusoes_estudo`, `tentativas_quiz`, respostas de disponibilidade.

## Papel `historico_manutencao`

`NOLOGIN`. Dono de `historico_limpar()` e `historico_anonimizar(uuid)`. Único `current_user` aceito pelo gatilho de bloqueio.

## Transições

- Registro: criado uma vez; **nunca** muda, exceto pela anonimização (zera `autor_id`/`alvo_id`, define `autor_tipo = 'excluida'`, tira `pessoa` das mudanças) e some pela limpeza de 24 meses.
- Conta excluída: `historico_anonimizar(id)` (antes do `delete`) atualiza **só** as linhas em que ela é autora ou alvo.

## Relações lógicas

Autor/alvo → `perfis` (leitura por junção na consulta, sem FK); ministério → `ministerios` (idem). A tabela não é referenciada por nenhuma outra.

## No registro de dados pessoais (`registro.ts`)

`historico_atividades` em `LOCAIS`, seção nova **`atividades`** de "Meus dados": `autor_id` e `alvo_id` entram (as atividades que a própria pessoa fez; as em que é alvo **não** entram, são de quem as fez); `criado_em`, `area`, `acao`, `tipo_item`, `nome_item`, `ministerio_nome` entram; `mudancas`/`resumo`: `nota` = só campo e texto "alterou", sem valores de terceiros; `autor_papel`, `aparelho`: entram (a própria pessoa); demais técnicas.
