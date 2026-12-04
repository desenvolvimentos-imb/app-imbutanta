# Modelo de Dados: Estudos

**Funcionalidade**: `010-estudos-texto-video-fotos` | **Data**: 2026-12-04 | **Plano**: [plan.md](plan.md)

Estrutura do banco (Supabase Postgres) para os estudos. **Só estrutura:** nenhum conteúdo real (repositório público,
ADR 0004). Os contratos das funções estão em [contracts/banco-rpc.md](contracts/banco-rpc.md); o porquê de cada escolha,
em [research.md](research.md). Nenhuma tabela aceita escrita direta: **toda escrita passa pelas funções**.

## Diagrama

```text
ministerios 0..1 ──< estudos 1 ──< blocos_estudo 1 ──< imagens_estudo (papel foto | previa_video)
                        │                                ▲
                        └────────── imagens_estudo (papel capa, sem bloco)
perfis ──< imagens_pendentes_estudo     (área de espera; some quando o estudo é salvo)
perfis ──< estudos.criado_por           (referência; nula se a conta for excluída)
```

## Tipos

| Tipo | Valores | Observação |
|------|---------|------------|
| `situacao_estudo` | `rascunho`, `publicado`, `arquivado` | Novo, separado de `situacao_informativo` (decisão 1) |
| `tipo_bloco_estudo` | `texto`, `video`, `fotos` | |
| `papel_imagem_estudo` | `capa`, `foto`, `previa_video` | |

## `estudos`

| Coluna | Tipo | Regra |
|--------|------|-------|
| `id` | uuid, chave, padrão aleatório | |
| `ministerio_id` | uuid, nulo | Escopo: nulo = geral. `on delete restrict` (ministério nunca é apagado). **Imutável** (gatilho `escopo_imutavel`) |
| `titulo` | text | 1 a 120 caracteres sem contar espaços das pontas |
| `titulo_busca` | text, **gerada** e guardada | `lower(translate(titulo, '<com acento>', '<sem acento>'))`; usada só na busca |
| `resumo` | text | 1 a 300 caracteres sem contar espaços das pontas; texto simples (sem formatação) |
| `situacao` | `situacao_estudo` | Padrão `rascunho` |
| `publicado_em` | timestamptz, nulo | **Primeira** publicação. Obrigatório em `publicado` e `arquivado`; **mantido** ao despublicar |
| `editado_em` | timestamptz, nulo | Última edição de **conteúdo** depois da primeira publicação (RF-035) |
| `capa_id` | uuid, nulo | Cópia do id da imagem de papel `capa`, para a lista (decisão 2) |
| `capa_alt` | text, nulo | Descrição da capa, 1 a 200 caracteres. `capa_id` e `capa_alt` são ambos nulos ou ambos preenchidos |
| `criado_por` | uuid, nulo | Referência a `perfis`; `set null` ao excluir a conta (RF-046). **Não legível** pelos leitores |
| `criado_em` / `atualizado_em` | timestamptz | `atualizado_em` mantido pelo gatilho |

Restrições: `publicado_em` não nulo quando `situacao` é `publicado` ou `arquivado`; `capa_id` e `capa_alt` juntos.

Índices: `(ministerio_id, situacao, publicado_em desc)` para as listas; `(situacao, publicado_em desc)` para a lista
geral.

Gatilhos: `estudos_antes_de_alterar` (escopo imutável + `atualizado_em`) e `estudos_ao_desativar_ministerio` (ver
"Gatilho de desativação").

## `blocos_estudo`

| Coluna | Tipo | Regra |
|--------|------|-------|
| `id` | uuid, chave | **Gerado pelo navegador** e mantido ao salvar |
| `estudo_id` | uuid | Chave estrangeira, `on delete cascade` |
| `posicao` | integer | 1, 2, 3… sem buracos; único por estudo (restrição adiável: a troca de posição acontece na mesma transação) |
| `tipo` | `tipo_bloco_estudo` | |
| `texto` | text, nulo | Só em `texto`: `texto_estudo_valido(texto)` |
| `video_id` | text, nulo | Só em `video`: 11 caracteres `[A-Za-z0-9_-]` |
| `video_titulo` | text, nulo | Só em `video`: 1 a 100 caracteres |

Restrições por tipo (uma só `check`): em `texto`, `texto` preenchido e os de vídeo nulos; em `video`, `video_id` e
`video_titulo` preenchidos e `texto` nulo; em `fotos`, os três nulos. O limite de **30 blocos por estudo** é conferido por
`salvar_estudo`. Um bloco de **fotos** sem foto é recusado ao salvar (`blocos_invalidos`).

## `imagens_estudo`

| Coluna | Tipo | Regra |
|--------|------|-------|
| `id` | uuid, chave | **Identificador da versão**: imagem nova = linha nova (por isso o cache é imutável) |
| `estudo_id` | uuid | `on delete cascade` |
| `bloco_id` | uuid, nulo | `on delete cascade`; nulo apenas na `capa` |
| `papel` | `papel_imagem_estudo` | |
| `posicao` | integer | Posição da foto dentro do bloco (1…); 1 nas demais |
| `descricao` | text, nulo | Texto alternativo: **obrigatório em `capa` e `foto`**, 1 a 200 caracteres. Em `previa_video` é o título do vídeo (copiado) |
| `legenda` | text, nulo | Só em `foto`, até 150 caracteres |
| `largura`, `altura` | integer | Em pixels, 1 a 4000; evitam o salto de layout |
| `leitura` | bytea | JPEG (`FF D8 FF`), **até 500 KB** (`previa_video`: até 150 KB) |
| `miniatura` | bytea, nulo | Só na `capa`: JPEG, **até 60 KB** |
| `criado_em` | timestamptz | |

Restrições por papel: `capa` (sem `bloco_id`, com `descricao` e `miniatura`); `foto` (com `bloco_id`, `descricao`, sem
`miniatura`); `previa_video` (com `bloco_id`, sem `legenda` e sem `miniatura`). Únicos: **uma capa por estudo**
(índice parcial), **uma pré-visualização por bloco** (índice parcial) e `(bloco_id, posicao)` nas fotos. Que uma `foto`
só ligue a bloco de tipo `fotos` e uma `previa_video` só a bloco de tipo `video` é conferido por `salvar_estudo` e
**testado no pgTAP** (não há escrita direta que burle isso). O limite de **20 fotos por estudo** (capa incluída) também é de
`salvar_estudo`.

## `imagens_pendentes_estudo` (área de espera)

| Coluna | Tipo | Regra |
|--------|------|-------|
| `id` | uuid, chave | É o identificador que o navegador devolve a `salvar_estudo` |
| `criado_por` | uuid | `perfis(id)` com `on delete cascade`: quem enviou |
| `papel` | `papel_imagem_estudo` | |
| `largura`, `altura`, `leitura`, `miniatura` | como em `imagens_estudo` | Mesmas conferências de JPEG e tamanho |
| `criado_em` | timestamptz | Pendentes com mais de 24 h são apagadas por `guardar_imagem_pendente_estudo` e por `salvar_estudo` |

**Sem política e sem permissão de tabela** para `anon` e `authenticated`: só as funções `security definer` a tocam. Cada
pessoa pode ter **no máximo 50** pendentes (`limite_pendentes`).

## Visão `estudos_leitura` (o que os leitores consultam)

`security_invoker = true`: a RLS de `estudos` vale por baixo, com a identidade de quem consulta.

| Coluna | Origem |
|--------|--------|
| `id`, `ministerio_id`, `titulo`, `titulo_busca`, `resumo`, `situacao`, `publicado_em`, `editado_em`, `capa_id`, `capa_alt` | `estudos` |
| `ministerio_nome` | `nome_do_ministerio(ministerio_id)` (função existente da 007) |
| `novo` | `estudo_novo(publicado_em)`: até 7 dias, pelo dia de São Paulo |
| `gerenciavel` | `pode_gerir_estudo(ministerio_id)`: a tela de gestão lista só o que esta coluna marca |

Fica **de fora** da visão e da permissão de coluna: `criado_por` (e `criado_em`/`atualizado_em` não são necessários).

## Acesso (resumo; a matriz completa está em [contracts/matriz-permissoes.md](contracts/matriz-permissoes.md))

- `pode_ler_estudo(ministerio, situacao)` e `pode_gerir_estudo(ministerio)`: regras da decisão 1 do research.
- Política de `estudos`: `select` para `authenticated` usando `pode_ler_estudo`. Sem `insert`/`update`/`delete`.
- Política de `blocos_estudo` e `imagens_estudo`: `select` quando `exists (select 1 from estudos e where e.id = estudo_id)`
  (a subconsulta passa pela política de `estudos`).
- `anon` não recebe permissão em nada.
- Funções de apoio novas, todas `security definer`, `set search_path = public`, com `revoke ... from public, anon` e
  `grant ... to authenticated` (as internas, sem `grant`): `pode_ler_estudo`, `pode_gerir_estudo`, `estudo_novo`,
  `texto_estudo_valido`, `exigir_gestor_estudo`.

## Gatilho de desativação do ministério

`estudos_ao_desativar_ministerio` roda **depois** de `update of ativo on ministerios`, quando `old.ativo` é verdadeiro e
`new.ativo` é falso, e faz `update estudos set situacao = 'arquivado' where ministerio_id = new.id and situacao =
'publicado'`. Rascunhos e arquivados ficam como estão. **Reativar não faz nada** (só `desarquivar_estudo` volta a publicar).
Não altera `desativar_ministerio` nem nenhuma outra função existente.

## Transições de estado

```text
              publicar                    arquivar
  rascunho ───────────▶ publicado ───────────────────▶ arquivado
     ▲                    │  ▲                            │
     │   despublicar      │  └──────── desarquivar ───────┘
     └────────────────────┘
  (qualquer estado) ──excluir──▶ apagado (cascata em blocos e imagens)
```

- `publicado_em` é gravado **uma vez**, na primeira publicação; nenhuma transição o apaga.
- Editar o conteúdo (qualquer estado) atualiza `editado_em` **somente se** `publicado_em` já existe.
- Desativar o ministério: `publicado → arquivado` (gatilho). Rascunho e arquivado não mudam.
- Publicar e desarquivar em ministério desativado: erro `ministerio_inativo`.

## Limites (todos conferidos no banco)

| Item | Limite |
|------|--------|
| Título | 120 caracteres |
| Resumo | 300 caracteres |
| Texto de cada bloco | 10.000 caracteres |
| Blocos por estudo | 30 |
| Fotos por estudo (capa incluída) | 20 |
| Título do vídeo | 100 caracteres |
| Descrição da imagem | 200 caracteres |
| Legenda | 150 caracteres |
| Imagem guardada | 500 KB (miniatura da capa 60 KB; pré-visualização do vídeo 150 KB) |
| Arquivo escolhido (antes de reduzir) | 10 MB; JPEG, PNG ou WebP |
| Imagens pendentes por pessoa | 50 |

## Seed (só dados fictícios)

`supabase/seed.sql` ganha estudos fictícios para ver as telas: um geral publicado só com texto, um geral com capa e fotos
(JPEG mínimo válido), um de ministério com vídeo (identificador fictício e sem pré-visualização), um rascunho e um
arquivado. Nomes de pessoas: "Pessoa NN"; endereços `@teste.local`.
