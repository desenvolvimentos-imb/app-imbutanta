# Matriz de permissões: Folha do culto

**A fonte de verdade é o banco.** `permissoes.ts` não muda: qualquer conta aprovada chega à rota e o banco decide (a tela só esconde botões). Atores dos testes (todos fictícios,
`@teste.local`): **visitante** (sem login), **pendente** (conta não aprovada), **recusada**, **acesso removido**, **membro** (aprovado, sem ministério), **escalada A** (vaga em escala
publicada de A ligada ao culto X), **escalada B** (idem, ministério B, mesmo culto X), **escalada que recusou**, **escalada só em rascunho**, **escalada só em escala cancelada**,
**escalada só no culto Y** (outro), **líder A sem vaga**, **líder B sem vaga**, **administrador**.

## 1. Quem faz o quê

| Ação | visitante / pendente / recusada / removido | membro (sem vaga) | líder sem vaga | escalada (A, B ou que recusou) | escalada só em rascunho/cancelada | escalada só em **outro** culto | administrador |
|---|---|---|---|---|---|---|---|
| Abrir a folha de X (tela, `ler_folha_culto`) | **não** | **não** | **não** | **sim** | **não** | **não** | **sim** (qualquer culto) |
| Ver **todas** as escalas publicadas ligadas a X (todos os ministérios) | não | não | não | **sim** | não | não | sim |
| Ver rascunhos e canceladas na folha | — | — | — | **não** | — | — | **não** (só publicadas, também para ele) |
| Ver **resposta**, **motivo de recusa**, observação da escala, telefone, sexo, e-mail | não | não | não | **não** | não | não | **não** (a folha nunca traz) |
| Ver a ordem **publicada** | não | não | não | **sim** | não | não | sim |
| Ver a ordem **em edição** | não | não | não | **não** | não | não | **sim** |
| Criar, editar, remover, reordenar momentos; copiar ordem; publicar; despublicar | não | não | não | não | não | não | **sim** |
| Imprimir / PDF / apresentar | não | não | não | sim | não | não | sim |
| Ligar escala ao culto (`ligar_escala_culto`) | não | não | **sim, só de escala do próprio ministério** | só se for gestor do ministério da escala | idem | idem | **sim** |
| Ver `listar_cultos_para_escala`, `divergencias_do_ministerio` | não | não | **sim, só do próprio ministério** | só gestor | — | — | sim |
| Ver `listar_ordens_para_copiar` | não | não | não | não | não | não | **sim** |
| Ler/gravar `ordens_culto`, `momentos_culto` direto (API/tabela) | **ninguém** (nem administrador, nem `service_role` para o app) | | | | | | |

Observação (Q7): o **líder sem vaga** não abre a folha. Q2-A: `so_lideranca` não influencia a folha.

## 2. Regras testadas (pgTAP 191–195, API e e2e)

| # | Regra | Como se prova |
|---|---|---|
| **F1** | Visitante, pendente, recusada e acesso removido: `ler_folha_culto` devolve `null` e **nenhuma** função de escrita funciona (`sem_permissao`) | pgTAP 192 com controle positivo (escalada lê) |
| **F2** | Membro sem vaga e líder sem vaga recebem `null`; a mesma resposta de uma folha que não existe | pgTAP 192 + API + e2e (digitar o endereço) |
| **F3** | Escalada em rascunho, ou só em escala cancelada, recebe `null`; ao publicar, passa a ler; ao cancelar, perde | pgTAP 192 (transições) |
| **F4** | Escalada só no culto Y não abre X, nem a ordem de X (mesmo evento semanal, outra data) | pgTAP 192 |
| **F5** | Quem recusou a escala mantém a vaga e o acesso (FR-025); recusa não aparece na folha | pgTAP 192 |
| **F6** | Remover a última vaga, desativar o ministério, cancelar a escala ou excluir a conta revoga o acesso na leitura seguinte | pgTAP 192 |
| **F7** | A folha **nunca** traz resposta, motivo, observação da escala, telefone, sexo, e-mail, `criado_por`, descrição/link do evento; só o nome (FR-004/005) | pgTAP (varredura recursiva das chaves do jsonb) + Vitest em `visao.ts` |
| **F8** | Pessoa escalada não vê a ordem em edição; vê a publicada; despublicar a esconde; **salvar** ordem publicada aparece sem republicar | pgTAP 193 + e2e |
| **F9** | Administrador abre a folha de **qualquer** culto (inclusive cancelado e sem escalas); em outro tipo de evento (reunião) recebe `null` | pgTAP 192 |
| **F10** | Ninguém além do administrador grava ordem (`sem_permissao`, igual para "culto não existe"); líder e escalada recebem o mesmo erro | pgTAP 193 + API direta |
| **F11** | `insert/update/delete/select` direto em `ordens_culto` e `momentos_culto` por `authenticated`/`anon` falham (RLS fechada e sem `grant`) | pgTAP 191 (`has_table_privilege`) + integração |
| **F12** | `salvar_ordem_culto`: versão antiga → `conflito_versao` sem gravar; > 40 momentos, título vazio/longo, duração fora, dois responsáveis → erro sem gravar; responsável que **não** está escalado no culto → `responsavel_invalido` | pgTAP 193 + concorrência |
| **F13** | Responsável pessoa continua aparecendo (com o nome) depois de sair da escala; conta excluída deixa o momento sem responsável; texto digitado nunca vira vínculo | pgTAP 193 |
| **F14** | `copiar_ordem_culto`: copia títulos, durações, observações; pessoa vira texto; destino nasce em edição; origem **não** muda; destino com momentos pede `p_substituir` | pgTAP 193 |
| **F15** | `ligar_escala_culto`: gestor do ministério da escala sim; líder de **outro** ministério não; escala cancelada/encerrada recusa; culto cancelado ou de outro tipo recusa; uma escala, um culto; desligar funciona; **respostas e data ficam** | pgTAP 194 |
| **F16** | Mudar data/horário do culto na Agenda **não** altera a escala nem apaga respostas; `divergente` fica verdadeiro; `cancelada` aparece | pgTAP 194 |
| **F17** | Culto que deixa de ser "culto": a folha some (`null`), a escala continua funcionando, e voltando ao tipo tudo volta; culto excluído: escala sem culto, ordem apagada | pgTAP 194 |
| **F18** | Histórico: criar/salvar/remover/publicar/despublicar/copiar ordem e ligar/desligar escala geram registro; **nenhum nome digitado ou título de momento** no registro; autor correto | pgTAP 195 |
| **F19** | `historico-cobertura` e `registro-dados-pessoais` continuam passando com as tabelas e colunas novas | integração existente |
| **F20** | Impressão e apresentação respondem **igual** à folha para quem não tem acesso (404 com a mesma página) | integração (HTTP) + e2e |

## 3. Sabotagens (teste do teste)

| # | Estrago de propósito | Testes que devem ficar vermelhos |
|---|---|---|
| **S1** | `pode_ver_folha` deixa de exigir `situacao = 'publicada'` | F3 |
| **S2** | `pode_ver_folha` aceita qualquer participante do ministério (em vez de vaga) | F2, F4 |
| **S3** | `pode_ver_folha` ignora `culto_ocorrencia_id` (olha qualquer escala da pessoa) | F4 |
| **S4** | `ler_folha_culto` inclui `resposta`/`motivo` | F7 |
| **S5** | `ler_folha_culto` devolve a ordem em edição à pessoa escalada | F8 |
| **S6** | `salvar_ordem_culto` não chama `exigir_administrador` | F10 |
| **S7** | `grant select` em `momentos_culto` a `authenticated` | F11 |
| **S8** | `salvar_ordem_culto` ignora `p_versao` | F12 |
| **S9** | `ligar_escala_culto` apaga respostas ao ligar (copiando o comportamento de `editar_escala`) | F15, F16 |
| **S10** | `copiar_ordem_culto` copia `responsavel_perfil_id` e a situação `publicada` | F14 |
| **S11** | `ler_folha_culto` devolve o telefone junto do nome | F7 |

Cada sabotagem executada vira linha no registro (como em `specs/024…/contracts/matriz-permissoes.md` §4) no relatório de validação.

## 4. Ampliação de visibilidade (registrar no ADR 0044 e na privacidade)

Em 003 (ADR 0006) o participante lê só as escalas do próprio ministério. Na folha, a pessoa escalada lê **nome e função de pessoas de outros ministérios** do mesmo culto. É decisão do
spec (FR-001, FR-005); limites: só nome, só escala **publicada**, só enquanto tiver vaga, nada de resposta ou contato.
