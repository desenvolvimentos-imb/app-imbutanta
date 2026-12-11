# Matriz de permissões: Agenda da Igreja

**A fonte de verdade é o banco.** `permissoes.ts` só decide rotas e atalhos. Atores dos testes (fictícios): **visitante** (sem login), **pendente** (conta não aprovada), **membro** (aprovado, sem ministério), **participante A**, **líder A**, **líder B**, **administrador**.

## 1. Quem faz o quê

| Ação | visitante | pendente | membro | participante A | líder A | líder B | administrador |
|---|---|---|---|---|---|---|---|
| Ver evento comum (ministério ou "Igreja toda") | não | não | **sim** | **sim** | **sim** | **sim** | **sim** |
| Ver evento "só liderança" | não | não | não | não | **sim** | **sim** (qualquer líder) | **sim** |
| Criar/editar/cancelar/excluir evento do ministério A | não | não | não | não | **sim** | não | **sim** |
| Criar/editar/cancelar/excluir evento "Igreja toda" | não | não | não | não | não | não | **sim** |
| Reagir (evento visível, reações ligadas, não cancelado) | não | não | **sim** | **sim** | **sim** | **sim** | **sim** |
| Responder presença (visível, pedida, não cancelado, data ≥ hoje) | não | não | **sim** | **sim** | **sim** | **sim** | **sim** |
| Ver **totais** de reações e de presença | não | não | sim | sim | sim | sim | sim |
| Ver **nomes** de quem reagiu | não | não | sim | sim | sim | sim | sim |
| Ver **nomes** de presença | não | não | não | não | **sim** (só A) | não | **sim** |
| Ver reação/presença **de outra pessoa sem passar pelas funções** (tabela direta) | não | não | não | não | não | não | não |

## 2. Regras testadas (pgTAP 168–176, API e e2e)

| # | Regra | Como se prova |
|---|---|---|
| **A1** | Visitante e pendente não leem `eventos`, `ocorrencias_evento`, `agenda_leitura` nem chamam nenhuma função | pgTAP com controle positivo (membro lê) |
| **A2** | Membro lê evento comum de ministério em que **não** participa | pgTAP |
| **A3** | "Só liderança": membro e participante recebem 0 linhas; líder de qualquer ministério e administrador, 1 | pgTAP + API |
| **A4** | Evento proibido e evento inexistente dão a **mesma resposta** (0 linhas na API, 404 na tela e no `.ics`) | integração + e2e |
| **A5** | Nenhuma tabela da agenda aceita `insert/update/delete` direto de `authenticated` | pgTAP (`has_table_privilege`) |
| **A6** | Líder A cria/edita/cancela/exclui evento de A; **não** de B nem "Igreja toda" (`sem_permissao`) | pgTAP + API direta |
| **A7** | Administrador gerencia qualquer evento | pgTAP |
| **A8** | Participante comum e membro não criam, editam, cancelam nem excluem (`sem_permissao`, igual para "não existe") | pgTAP |
| **A9** | Líder que deixa de liderar A (ou ministério desativado) deixa de gerenciar | pgTAP |
| **A10** | Reagir exige: ver, reações ligadas, não cancelado; uma reação por pessoa; trocar e retirar; dois toques simultâneos → uma linha | pgTAP + concorrência |
| **A11** | Totais de presença para todos; nomes só para `pode_gerir_evento` | pgTAP + e2e |
| **A12** | Líder B não vê nomes de presença de evento do ministério A (vê totais) | pgTAP |
| **A13** | Editar "Todas" mantém os `id` das ocorrências passadas, e suas reações e presenças | pgTAP |
| **A14** | Sem `p_avisar` ninguém recebe aviso; com `p_avisar` só quem pode ver (só liderança → administradores e líderes), nunca quem agiu; mudar só título não avisa | pgTAP |
| **A15** | Excluir evento remove ocorrências, reações, presenças e avisos; excluir conta remove as reações e presenças dela | pgTAP |
| **A16** | `registro.ts` classifica as duas tabelas; `meus_dados()` traz reações e presenças **só da própria pessoa** | integração + unitário |
| **A17** | Versão antiga em `editar_evento` e `cancelar_ocorrencias` → `conflito_versao`, sem gravar | pgTAP + concorrência |
| **A18** | Lembrete de véspera só a quem respondeu "Vou", só na janela 8h–9h59, uma vez, respeitando "No app" da categoria | pgTAP com datas fixas |

## 3. Sabotagens (teste do teste)

| # | Estrago de propósito | Testes que devem ficar vermelhos |
|---|---|---|
| **S1** | `pode_ver_evento` ignora `so_lideranca` | A3, A4 |
| **S2** | `pode_gerir_evento` deixa qualquer líder gerir qualquer ministério | A6 |
| **S3** | `reagir` deixa de conferir `permite_reacoes` ou cancelamento | A10 |
| **S4** | `presencas_da_ocorrencia` devolve nomes a quem não gerencia | A11, A12 |
| **S5** | `editar_evento` `todas` apaga e recria ocorrências | A13 |
| **S6** | `avisar_evento` ignora `pode_ver_evento` (avisa todos em evento só liderança) | A14 |
| **S7** | `grant insert` direto em `reacoes_evento` | A5 |

## 4. Sabotagens executadas (registro)

| Sabotagem | Resultado | Data |
|---|---|---|
| **S1** `pode_ver_evento` ignora `so_lideranca` | pgTAP 168 ficou **vermelho** (7 de 38 falharam); regra restaurada, tudo verde | 2026-12-10 |
| **S2** qualquer líder gere qualquer ministério | pgTAP 169 ficou **vermelho** (9 de 34); restaurada | 2026-12-10 |
| **S5** "Todas" também altera o passado | pgTAP 170 ficou **vermelho** (1 de 36); restaurada | 2026-12-10 |
| **S3** `reagir` deixa de conferir reações ligadas e cancelamento | pgTAP 172 ficou **vermelho** (6 de 20); restaurada | 2026-12-10 |
| **S4** `presencas_da_ocorrencia` devolve nomes a todos | pgTAP 173 ficou **vermelho** (3 de 21); restaurada | 2026-12-10 |
| **S7** `grant insert` + política de insert em `reacoes_evento` (só o `grant` não basta: a RLS recusa do mesmo jeito) | pgTAP 172 ficou **vermelho**; removida | 2026-12-10 |
| **S6** `pessoas_que_veem_evento` devolve todas as contas (ignora "só liderança") | pgTAP 174 ficou **vermelho** (1 de 25) e 175 também (3 de 10); restaurada | 2026-12-10 |
