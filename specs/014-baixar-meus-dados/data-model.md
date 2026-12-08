# Modelo de Dados: Baixar Meus Dados

Uma tabela nova, três funções novas e um arquivo de registro. Nenhuma coluna nova em tabelas que já existem.

## Tabela nova: `downloads_meus_dados`

Data e hora em que a pessoa baixou a cópia, **sem o conteúdo** (RF-026). Serve para a pessoa ver quando baixou e para o limite por hora.

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` | chave, `gen_random_uuid()` |
| `perfil_id` | `uuid` | `not null`, referencia `perfis (id)` **`on delete cascade`** (a exclusão da conta apaga as datas, RF-027) |
| `formato` | `text` | `check (formato in ('leitura', 'estruturado'))` |
| `baixado_em` | `timestamptz` | `not null default now()` |

- Índice `(perfil_id, baixado_em desc)` (limite por hora e "último download").
- **Fechada**: `enable row level security`, sem política, `revoke all` para `anon` e `authenticated`. Só as funções abaixo leem e escrevem (padrão do ADR 0021).
- Retenção: a função de registro mantém só as 20 linhas mais recentes de cada pessoa.

## Funções novas

Detalhe de entradas, saídas, erros e permissões em [contracts/banco-rpc.md](contracts/banco-rpc.md).

| Função | Para que serve | Quem executa |
|---|---|---|
| `meus_dados()` | devolve, em `jsonb`, as seções de "Meus dados" da pessoa logada | `authenticated` |
| `registrar_download_meus_dados(p_formato text)` | confere entrada recente e limite, grava a data, devolve a data ou o limite | `authenticated` |
| `locais_de_dados_pessoais()` | lista tabelas e colunas do esquema `public` (e quais apontam para `perfis`/`auth.users`) para a verificação do registro | **só `service_role`** |

## Resposta de `meus_dados()` (o que cada seção traz)

Todos os campos vêm só de linhas da própria pessoa. Datas em `timestamptz`/`date` (a formatação em pt-BR é da interface).

| Seção (`id`) | Campos | Fonte |
|---|---|---|
| `conta` | `nome`, `email`, `sexo`, `telefone` (E.164 e país), `papel`, `situacao`, `criado_em`, `maioridade_confirmada_em`, `ultimo_download_em` | `perfis`, `auth.users`, `dados_pessoais`, `downloads_meus_dados` |
| `ministerios` | `participacoes[]`: `ministerio`, `papel`, `desde`; `pedidos[]`: `ministerio`, `situacao`, `criado_em`, `decidido_em` | `participacoes_ministerio`, `pedidos_entrada_ministerio` + nome do ministério |
| `escalas` | `vagas[]`: `evento`, `data`, `horario`, `ministerio`, `funcao`, `rotulo`, `situacao_escala`; `respostas[]`: `evento`, `data`, `ministerio`, `resposta`, `motivo`, `respondida_em`; `trocas[]`: `lado` (`pediu` ou `foi_indicada`), `situacao`, `criado_em`, `evento`, `data`, `ministerio` | `vagas_escala`, `respostas_escala`, `pedidos_troca` |
| `disponibilidade` | `respostas[]`: `consulta`, `ministerio`, `data`, `resposta`, `atualizada_em`, `preenchida_por_lider` (booleano); `observacoes[]`: `consulta`, `ministerio`, `texto`, `atualizada_em` | `respostas_disponibilidade`, `observacoes_disponibilidade` + consulta |
| `quiz` | `tentativas[]`: `estudo` (título), `acertos`, `total`, `criado_em` | `tentativas_quiz` |
| `conteudos` | `informativos[]`: `titulo`, `criado_em`; `estudos[]`: `titulo`, `criado_em`; `quizzes[]`: `estudo` (título), `criado_em` | `informativos`, `estudos`, `quizzes` (`criado_por` = pessoa) |

Regras:

- **Nunca** entram: nome, id ou qualquer dado de outra pessoa; `decidido_por`, `adicionado_por`, `criada_por` de gestão; senha e identificadores internos de `auth.users`; texto de informativos e estudos; gabarito de quiz.
- `trocas[].lado`: `pediu` quando a pessoa é `solicitante_id`; `foi_indicada` quando é `indicada_id`. Os dois ids nunca saem.
- Seção sem dados: `[]` em cada lista (a tela escreve "Não há nada registrado"); `conta` sempre tem dados.
- Ordem: do mais recente para o mais antigo (`criado_em`/`data` decrescente), para ficar igual na tela e nos arquivos.

## O registro de dados pessoais (arquivo no repositório)

Estrutura e regras da verificação em [contracts/registro-dados-pessoais.md](contracts/registro-dados-pessoais.md). Resumo:

- `SECOES`: as 6 seções (id, título, para que serve, como corrigir ou apagar).
- `LOCAIS`: cada tabela de dados ligados a uma pessoa, com a classificação de **todas** as colunas (`entra`, `nao_entra` + motivo, `tecnica`).
- `SEM_DADOS_PESSOAIS`: cada tabela que não é pessoal, com o motivo.

## Transições e ciclo de vida

- Linha em `downloads_meus_dados`: nasce ao entregar uma cópia; some pela regra das 20 mais recentes ou ao excluir a conta. Não há edição.
- A cópia em si **não é dado do app**: existe só na resposta da requisição, na memória do servidor, e no aparelho da pessoa.
