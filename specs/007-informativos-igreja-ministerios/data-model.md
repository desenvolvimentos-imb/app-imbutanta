# Modelo de Dados: Informativos da Igreja e dos Ministérios

**Plano**: [plan.md](plan.md) | **Spec**: [spec.md](spec.md) | **Decisões**: [research.md](research.md)

Esboço do que existe no banco (Postgres/Supabase) e por quê. Não é a migração: é o contrato que as
migrações devem cumprir. Reaproveita sem alterar: `perfis`, `ministerios`, `participacoes_ministerio` (001 e
002), `papel_aprovado_atual()`, `eh_lider_de()`, `eh_participante_de()` (002/003) e o relógio `agora_sp()`/
`hoje_sp()` (003).

## Tipo novo

| Tipo | Valores | Observação |
|------|---------|------------|
| `situacao_informativo` | `rascunho`, `publicado`, `arquivado` | Valor **guardado**. A situação que a pessoa enxerga ("efetiva") também considera a validade (abaixo) |

## Tabela `informativos`

Um informativo geral ou de um ministério. **Nenhuma escrita direta**: só as funções do contrato.

| Campo | Tipo | Regras |
|-------|------|--------|
| `id` | uuid, chave | gerado |
| `ministerio_id` | uuid, **nulo = informativo geral** | referência a `ministerios` (`on delete restrict`: ministério nunca é apagado). **Imutável** (RF-001): um gatilho recusa qualquer mudança depois de criado |
| `titulo` | texto, obrigatório | 1 a 120 caracteres após remover espaços das pontas (RF-008) |
| `texto` | texto, obrigatório | 1 a 10.000 caracteres; subconjunto de Markdown ([contracts/formato-texto.md](contracts/formato-texto.md)); **sem marcas de HTML** (CHECK, RF-009) e links só `http://`, `https://` ou `mailto:` |
| `situacao` | `situacao_informativo`, padrão `rascunho` | transições abaixo |
| `fixado` | booleano, padrão falso | o limite de 3 é verificado pelas funções (decisão 6) |
| `publico` | booleano, padrão falso | CHECK: só pode ser verdadeiro se `ministerio_id` for nulo (RF-023). **Não** legível pelos leitores (coluna fora da permissão) |
| `validade` | data, opcional | último dia em que aparece como publicado (premissa da spec) |
| `publicado_em` | data e hora, opcional | **primeira** publicação; CHECK: nulo **se e somente se** a situação é `rascunho` (RF-014) |
| `editado_em` | data e hora, opcional | última edição de **conteúdo** depois de publicado (RF-015) |
| `imagem_alt` | texto, opcional | 1 a 200 caracteres; obrigatório quando há imagem |
| `imagem_versao` | data e hora, opcional | muda a cada nova imagem; vai na URL da imagem para o cache. CHECK: `imagem_alt` e `imagem_versao` são ambos nulos ou ambos preenchidos (RF-010) |
| `criado_por` | uuid, opcional | referência a `perfis` com `on delete set null` (RF-041). **Não** legível pelos leitores; nenhuma tela o lê |
| `criado_em`, `atualizado_em` | data e hora | `now()`; `atualizado_em` muda em toda alteração |

Índices: `(ministerio_id, situacao, fixado desc, publicado_em desc)` para as listas; e um índice parcial
`(ministerio_id) where fixado and situacao = 'publicado'` para a contagem de fixados.

### Situação efetiva (calculada, sem tarefa agendada)

```text
situacao_efetiva = 'arquivado'   se situacao = 'publicado' e validade < hoje_sp()
                 = situacao      nos demais casos
```

- Vale para a **lista**, o "Arquivados", a **contagem de fixados** e a gestão.
- É uma função `security definer` (`situacao_efetiva_informativo(situacao, validade)`), para a visão do
  leitor poder usá-la sem expor o relógio (research, decisão 2).

### Transições (únicas permitidas; qualquer outra levanta `transicao_invalida`)

```text
            publicar                arquivar
 rascunho ───────────▶ publicado ───────────▶ arquivado
                          ▲                        │
                          └──── voltar a publicar ─┘
```

- Um **rascunho nunca é arquivado** e um informativo **nunca volta a rascunho**.
- Desativar o ministério leva `publicado` a `arquivado` (gravação); rascunhos ficam como estão (RF-019).
- **Excluir** vale em qualquer situação e apaga a imagem junto (cascata).
- Validade vencida: o informativo ainda está `publicado` no banco, mas **vale como arquivado**; ao voltar a
  publicar, a função exige nova validade ou a remoção dela (RF-017).

## Tabela `imagens_informativo`

Uma linha por informativo **com** imagem. Separada para a lista nunca carregar bytes de imagem.

| Campo | Tipo | Regras |
|-------|------|--------|
| `informativo_id` | uuid, chave | referência a `informativos`, `on delete cascade` |
| `leitura` | bytea, obrigatório | até 512.000 bytes (**500 KB**, CS-005); começa com a assinatura de JPEG |
| `miniatura` | bytea, obrigatório | até 61.440 bytes (**60 KB**); assinatura de JPEG |

Uma troca de imagem substitui a linha (e muda `informativos.imagem_versao`) na mesma transação.

## Visão `informativos_leitura` (o que os leitores consultam)

Criada com `security_invoker = true` (a RLS da tabela vale por baixo, decisão 2). Colunas:

`id`, `ministerio_id`, `ministerio_nome` (nulo no geral), `titulo`, `texto`, `trecho` (primeiros 400
caracteres do texto), `situacao`, `situacao_efetiva`, `fixado`, `validade`, `publicado_em`, `editado_em`,
`novo` (publicado há ≤ 7 dias, por data em São Paulo), `imagem_alt`, `imagem_versao`.

**Não contém** `publico` nem `criado_por`. O nome do ministério vem de uma função `security definer`
mínima (`nome_do_ministerio(id)`), porque a RLS de `ministerios` esconde ministérios desativados de quem
não é administrador e o "Arquivados" precisa do nome deles; o nome de ministério não é dado pessoal (a 002
já o mostra a visitantes).

## Regras de acesso (RLS e funções)

Auxiliares novas (todas `security definer`, `search_path` fixo, executáveis só por `authenticated`):

| Função | Resposta | Regra |
|--------|----------|-------|
| `pode_ler_informativo(ministerio_id, situacao)` | booleano | a regra da decisão 1, **única fonte** das políticas |
| `pode_gerir_informativo(ministerio_id)` | booleano | administrador aprovado; ou, com `ministerio_id` não nulo, líder válido (`eh_lider_de`) |
| `situacao_efetiva_informativo(situacao, validade)` | texto | acima |
| `informativo_novo(publicado_em)` | booleano | `hoje_sp() - data_em_SP(publicado_em) <= 7` |
| `nome_do_ministerio(id)` | texto | só o nome |

Políticas (`enable row level security` nas duas tabelas):

| Tabela | Comando | Quem | Condição |
|--------|---------|------|----------|
| `informativos` | `select` | `authenticated` | `pode_ler_informativo(ministerio_id, situacao)` |
| `imagens_informativo` | `select` | `authenticated` | existe o informativo correspondente **visível** (a consulta interna passa pela política acima) |
| ambas | `insert`, `update`, `delete` | ninguém | sem política e sem permissão de tabela: só as funções escrevem |

Permissões de tabela: `revoke all … from anon, authenticated`; depois
`grant select (todas as colunas, exceto publico e criado_por) on informativos to authenticated`,
`grant select on imagens_informativo to authenticated` e `grant select on informativos_leitura to
authenticated`. O visitante (`anon`) **não recebe nada**.

### Quem lê o quê (resumo; a matriz completa está em [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md))

| Informativo | Administrador | Líder do ministério | Participante | Ex-participante / outro ministério / sem ministério | Conta pendente ou visitante |
|-------------|:--:|:--:|:--:|:--:|:--:|
| **Geral** rascunho | ✓ | ✗ | ✗ | ✗ | ✗ |
| **Geral** publicado ou arquivado | ✓ | ✓ | ✓ | ✓ | ✗ |
| **De ministério** rascunho | ✓ | ✓ | ✗ | ✗ | ✗ |
| **De ministério** publicado ou arquivado | ✓ | ✓ | ✓ | ✗ | ✗ |

## Funções de leitura de gestão (para quem gerencia)

`listar_informativos_gestao(...)` e `ler_informativo_gestao(id)` devolvem, **só a quem pode gerir**, as
linhas com `publico`, situação efetiva e contagens; para os demais devolvem vazio (nunca erro que revele
a existência). Detalhes em [contracts/banco-rpc.md](contracts/banco-rpc.md).

## Alterações em funções existentes

| Função | Mudança | Motivo |
|--------|---------|--------|
| `desativar_ministerio` (002 → 003 → 004) | mantém tudo e acrescenta: `publicado` → `arquivado` para os informativos do ministério, na mesma transação | RF-019. Redefinida por **migração nova** (a anterior não é editada, constituição) |

Nenhuma outra tabela existente muda. Sem dado pessoal novo além de `criado_por` (referência, sem texto).

## Exclusão de conta (LGPD)

`criado_por` vira nulo; os informativos permanecem (pertencem à igreja, RF-041). Não há nenhuma outra
referência a pessoas.

## Massa de dados para testes (fictícia)

O `seed.sql` ganha, no final, **só dados fictícios** (ADR 0010: repositório público): um informativo geral
publicado fixado, um geral publicado comum, um do "Louvor" publicado, um rascunho do "Louvor" e um arquivado
do "Recepção". Os testes de banco criam a própria massa dentro da transação (com `rollback` no fim).
