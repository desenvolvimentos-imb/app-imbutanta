# Matriz de permissões: sexo e telefone

A fonte de verdade é o **banco** (função `pode_ver_dados_de` e as funções do [banco-rpc.md](banco-rpc.md)). Esta matriz vira os testes pgTAP 115 a 121 e o teste pela API.

## 1. Atores (os mesmos 13 de `supabase/tests/fixtures/estudos_matriz.inc`)

| Sigla | Quem é |
|---|---|
| ADM | administrador aprovado |
| LX, LY, LXY | líder do ministério X, do Y, dos dois |
| PX, PY | participante comum de X, de Y |
| REB | ex-líder de X, rebaixado a participante |
| EXP | ex-participante de X, removido |
| ENT | participante de X que entrou há pouco |
| NM | membro aprovado sem ministério |
| PEN, REC | conta pendente, conta recusada (ambas **com** dados completos) |
| ANO | visitante sem conta |
| (Z) | ministério Z desativado, com PZ e LZ |

Todos os atores da matriz recebem, na massa de teste, sexo e telefone fictícios (`+5511900000001`, `+5511900000002`, … e um número português fictício).

## 2. Quem lê sexo e telefone de quem (`pode_ver_dados_de`)

| Quem lê → de quem ↓ | ADM | LX | LY | LXY | PX | NM | PEN/REC | ANO |
|---|---|---|---|---|---|---|---|---|
| Si mesmo | sim | sim | sim | sim | sim | sim | sim | n/a |
| Participante aprovado de X (PX, ENT, REB) | sim | **sim** | não | **sim** | não | não | não | não |
| Participante aprovado só de Y (PY) | sim | não | **sim** | **sim** | não | não | não | não |
| Membro sem ministério (NM) | sim | não | não | não | não | não | não | não |
| Ex-participante removido de X (EXP) | sim | **não** | não | não | não | não | não | não |
| Pendente ou recusado (PEN, REC) | **não** | **não** | não | não | não | não | não | não |
| Participante de ministério desativado (PZ) | sim | não | não | não | não | não | não | não |
| Ex-líder rebaixado (REB), como quem lê | n/a | n/a | n/a | n/a | n/a | n/a | n/a | n/a |

Regras complementares:

- REB (rebaixado) **não** lê mais os dados de X (deixou de liderar): imediato, sem tarefa de limpeza.
- Líder lê só os **participantes aprovados** dos ministérios **ativos** que lidera; participar de dois ministérios do mesmo líder não duplica a linha.
- Participante comum (PX) e membro sem ministério (NM) **nunca** leem sexo ou telefone de ninguém, nem de colegas; `listar_participantes` continua devolvendo só nome e papel.
- ANO (anon): zero linhas e erro de permissão em tudo.

## 3. Funções e tabelas, por papel

| Objeto | ANO | NM/PX | LX | ADM |
|---|---|---|---|---|
| `dados_pessoais` (select/insert/update/delete direto) | negado | negado | negado | negado |
| `paises_telefone` (select direto) | negado | negado | negado | negado |
| `ver_meus_dados` | nulo | próprios | próprios | próprios |
| `salvar_meus_dados` | `sem_permissao` | só os próprios | só os próprios | só os próprios |
| `listar_contatos_ministerio(X)` | 0 linhas | 0 linhas | participantes de X | participantes de X |
| `listar_contatos_ministerio(Y)` (não lidera) | 0 linhas | 0 linhas | 0 linhas | participantes de Y |
| `listar_contatos_aprovados` | 0 linhas | 0 linhas | 0 linhas | todos os aprovados |
| `definir_sexo` | **não existe mais** | idem | idem | idem |
| `pode_ver_dados_de`, `recalcular_cadastro_completo` | sem `execute` | idem | idem | idem |

## 4. Fila de aprovação

| Conta | Aparece na fila (administrador e líder do ministério pedido) |
|---|---|
| Pendente, e-mail confirmado, `cadastro_completo` verdadeiro | sim |
| Pendente, e-mail confirmado, incompleta (Google novo ou metadados inválidos) | **não** |
| Pendente, e-mail não confirmado | não (como hoje) |

## 5. Sabotagens (devem deixar testes vermelhos)

| # | Sabotagem | Testes que devem falhar |
|---|---|---|
| S1 | `grant select on public.dados_pessoais to authenticated` | pgTAP de acesso a tabela (116), teste pela API, e2e de acesso direto |
| S2 | `pode_ver_dados_de` sem exigir que o alvo seja aprovado | 116 (linhas PEN e REC) |
| S3 | `pode_ver_dados_de` sem exigir ministério ativo ou participação aprovada | 116 (PZ, EXP) |
| S4 | `listar_contatos_ministerio` sem `eh_gestor_de` | 116 (PX, NM) e API |
| S5 | `listar_participantes` devolvendo telefone | 116 (colunas) e unitário de varredura |
| S6 | `validar_telefone` aceitando fixo brasileiro | 118 (exemplos) |
| S7 | `salvar_meus_dados` aceitando telefone vazio | 117 |
| S8 | Fila sem filtro de `cadastro_completo` | 119 |
| S9 | Louvor lendo sexo de outro lugar ou aceitando escrita do líder | 120 |
| S10 | Telefone junto de nome em exportação para IA (`prompt-ia.ts`, `relatorio.ts`, arquivo de regras) | varredura (unitário) e 120 |

Regra de manutenção (como a R1 do quiz): qualquer objeto novo que leia `dados_pessoais` **exige** teste novo de acesso na mesma mudança.
