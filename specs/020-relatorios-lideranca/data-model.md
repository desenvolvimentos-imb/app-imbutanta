# Modelo de Dados: Relatórios para a Liderança (020)

Os relatórios **não guardam** nada, com uma exceção anônima (abaixo). Tudo o mais é cálculo sobre `escalas`, `vagas_escala`, `respostas_escala`, `pedidos_troca`, `consultas_disponibilidade`, `datas_consulta`, `respostas_disponibilidade`, `participacoes_ministerio`, `pedidos_entrada_ministerio`, `estudos`, `trilhas`, `quizzes` e as conclusões (lidas só pelas funções de totais da 017/019).

## Tabela nova: `saidas_ministerio` (D2)

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | uuid, pk | `gen_random_uuid()` |
| `ministerio_id` | uuid | `references ministerios(id) on delete restrict`, índice com `saiu_em` |
| `saiu_em` | date | `hoje_sp()` no momento da saída |

- **Sem coluna de pessoa.** RLS ligada, **sem política** e sem `grant` a `anon`/`authenticated`: só as funções `security definer` leem.
- Gatilho `after delete on participacoes_ministerio` (security definer) insere 1 linha; se o ministério for apagado em cascata de conta, o gatilho ainda registra a saída.
- Classificada em `registro.ts` como **não pessoal**; `meus_dados()` não muda.

## Funções (leitura; ver [contracts/banco-rpc.md](contracts/banco-rpc.md))

| Função | Devolve | Pessoas? |
|---|---|---|
| `exigir_acesso_relatorio(p_ministerio)` | nada (erro `sem_permissao`) | — |
| `validar_periodo_relatorio(p_de, p_ate)` | nada (erro `periodo_invalido`) | — |
| `relatorio_resumo(p_ministerio, p_de, p_ate)` | `jsonb`: escalas, vagas, respostas, trocas, pessoas (entradas, saídas, ativos, pedidos pendentes) | não |
| `relatorio_pendencias(p_ministerio)` | linhas: escala, data, evento, vagas sem pessoa, respostas pendentes (próximos 14 dias) | não |
| `relatorio_disponibilidade(p_ministerio, p_de, p_ate)` | linhas: consulta, aberta/encerrada, % respondido, faltam | não |
| `relatorio_estudos(p_ministerio)` | `jsonb`: estudos, trilhas, quizzes com totais ou `suficiente:false` | não |
| `relatorio_equilibrio(p_ministerio, p_de, p_ate)` | linhas: nome, vezes | **sim (única)** |
| `relatorio_visao_geral(p_de, p_ate)` | linhas por ministério ativo: nome, vagas preenchidas, respostas pendentes, trocas em aberto | não |

## Regras de contagem (premissas da spec)

- **Escalas do período**: `escalas.data` dentro de `[de, ate]`, agrupadas por `situacao`.
- **Vagas e respostas**: só escalas **publicadas** do período. Vaga preenchida = `perfil_id` não nulo. Resposta de uma pessoa escalada: `respostas_escala` por (escala, pessoa); **pendente** = escalada sem resposta; percentuais sobre as pessoas escaladas (uma pessoa em duas vagas da mesma escala conta uma vez por escala).
- **Trocas** (por `escalas.ministerio_id`, `pedidos_troca.criado_em` no período, em dia de São Paulo): feitos = todos os pedidos; resolvidos = `aprovado`; recusados = `recusado_indicada` + `recusado_lider`; em aberto = `aguardando_*` pela `situacao_efetiva_troca` (a que ficou `sem_efeito` não conta como aberta). `cancelado` e `sem_efeito` entram só em "feitos".
- **Pendências**: escalas publicadas de hoje até hoje + 14 dias com alguma vaga sem pessoa ou alguma pessoa escalada sem resposta.
- **Disponibilidade**: consultas com `criada_em` no período ou fechadas com `atualizada_em` no período; `% respondido` = participantes do ministério com ao menos uma resposta ÷ participantes; "faltam" = participantes − respondentes (só abertas).
- **Pessoas**: ativos = participantes de contas aprovadas; entradas = `participacoes_ministerio.desde` no período; saídas = `saidas_ministerio.saiu_em` no período; pedidos pendentes = `pedidos_entrada_ministerio` pendentes.
- **Divisão por zero**: percentual sem base devolve `null` (a tela mostra "nada neste período").
