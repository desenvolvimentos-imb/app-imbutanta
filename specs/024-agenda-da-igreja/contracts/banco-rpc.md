# Contrato do banco: funções da Agenda

Todas `security definer`, `set search_path = public`, `revoke … from public, anon`, `grant … to authenticated`. Erros são `raise exception '<código>'`; a tela traduz em `src/lib/agenda/erros.ts`.

## 1. Regras de acesso (leitura)

| Função | Devolve | Regra |
|---|---|---|
| `pode_ver_evento(p_ministerio uuid, p_so_lideranca boolean)` | boolean | conta **não aprovada** ou sem login: `false`; administrador: `true`; `p_so_lideranca`: só quem lidera **algum** ministério ativo; senão `true` (qualquer conta aprovada, de qualquer ministério) |
| `pode_gerir_evento(p_ministerio uuid)` | boolean | administrador aprovado; ou `p_ministerio` não nulo e `eh_lider_de(p_ministerio)`. "Igreja toda" (nulo) só administrador |

Políticas: `eventos_ler` (`pode_ver_evento(ministerio_id, so_lideranca)`); `ocorrencias_ler` (`exists` em `eventos`, que passa pela política); `reacoes_ler` e `presencas_ler` **não existem** (as tabelas não têm permissão de leitura direta: a pessoa lê pelas funções abaixo e pelos "Meus dados").

## 2. Leitura

| Função / visão | Para quê |
|---|---|
| `agenda_leitura` (visão) | lista, mês, cartão do início e "Gerenciar" (filtro por `data`, `ministerio_id`) |
| `reacoes_da_ocorrencia(p_ocorrencia uuid)` | linhas `{emoji, total, minha, nomes[]}`; vazio se a pessoa não vê o evento (mesma resposta que inexistente) |
| `presencas_da_ocorrencia(p_ocorrencia uuid)` | linhas `(resposta, total, minha, nomes)` (uma por resposta); os **nomes só vêm preenchidos se `pode_gerir_evento`**; vazio se não vê |
| `datas_da_serie(p_inicio date, p_regra repeticao_evento, p_ate date)` | `setof date`, `immutable`, sem acesso a dados (a tela usa na prévia) |
| `meus_dados()` (redefinida) | seção `agenda` com `{tipo: reacao|presenca, valor, evento (título), data, criado_em}` |

Nomes vêm de `perfis.nome` **dentro** das funções (a pessoa não lê `perfis` de outras): só de quem reagiu ou respondeu naquela ocorrência.

## 3. Escrita de eventos

| Função | Entrada | Efeito |
|---|---|---|
| `criar_evento(p_ministerio, p_titulo, p_tipo, p_data, p_hora_inicio, p_hora_fim, p_dia_inteiro, p_local, p_link, p_descricao, p_so_lideranca, p_permite_reacoes, p_pede_presenca, p_repeticao, p_repete_ate, p_avisar)` | | confere `pode_gerir_evento(p_ministerio)`, valida tudo, cria o evento e **todas** as ocorrências (≤ 60) na mesma transação; se `p_avisar`, cria avisos `evento_novo`. Devolve `evento_id` e `ocorrencia_id` da primeira |
| `editar_evento(p_evento, p_versao, p_escopo, p_ocorrencia, …campos…, p_repete_ate, p_avisar)` | `p_escopo` = `'esta'` ou `'todas'` | `esta`: só horário, dia inteiro, local e data da `p_ocorrencia`; `todas`: conteúdo do evento + horário/local das ocorrências de hoje em diante sem exceção + estender/encurtar `repete_ate`. Versão errada → `conflito_versao`. Evento sem repetição ignora o escopo e edita a única ocorrência |
| `cancelar_ocorrencias(p_evento, p_versao, p_escopo, p_ocorrencia, p_cancelar, p_avisar)` | | `esta` ou `todas` (de hoje em diante); `p_cancelar false` desfaz. Com `p_avisar` e `p_cancelar`, avisa `evento_cancelado` |
| `excluir_evento(p_evento)` | | apaga evento e, por cascata, tudo o que depende |

Todas começam por: sessão obrigatória → carregar o evento → se não existe **ou** não gerencia, `sem_permissao` (administrador recebe `nao_encontrado` quando não existe, como em informativos) → só então `for update`.
Validações: título (`btrim` 1–80), tipo, data válida, `hora_fim ≠ hora_inicio`, dia inteiro sem horas, local ≤ 120, link `https`, descrição ≤ 2000, repetição com `repete_ate` entre `primeira_data` e +1 ano, ≤ 60 ocorrências (`limite_ocorrencias`), líder só do próprio ministério.

## 4. Reação e presença

| Função | Entrada | Efeito |
|---|---|---|
| `reagir(p_ocorrencia, p_emoji)` | `p_emoji` nulo retira | `pode_ver_evento` (senão `sem_permissao`); `permite_reacoes` (senão `reacoes_desligadas`); ocorrência não cancelada (senão `evento_cancelado`); `insert … on conflict (ocorrencia_id, perfil_id) do update`. Devolve os totais da ocorrência (formato de `reacoes_da_ocorrencia`) |
| `confirmar_presenca(p_ocorrencia, p_resposta)` | `p_resposta` nula retira | idem, mais `pede_presenca` (senão `presenca_nao_pedida`) e `data ≥ hoje_sp()` para gravar (`ocorrencia_passada`) |

## 5. Avisos

| Função | Efeito |
|---|---|
| `categoria_do_tipo` (redefinida) | os 4 tipos novos → `agenda` |
| `preferencia_efetiva` (redefinida) | `agenda`: app `true`, aparelho `false` |
| `avisar_evento(p_evento, p_tipo, p_chave)` (interna, sem `grant`) | para cada conta aprovada que `pode_ver_evento` do evento, chama `criar_aviso` com `dados` `{titulo, data, horario}` (sem pessoas) e link `/agenda/<ocorrência>` |
| `gerar_lembretes_agenda(p_agora timestamptz default now())` (interna) | entre 8h e 9h59 de São Paulo, para quem respondeu `vou` numa ocorrência **de amanhã**, não cancelada, que a pessoa ainda pode ver; chave `lembrete-evento:<ocorrência>`; devolve quantos criou |
| `cron.schedule('gerar-lembretes-agenda', '*/30 * * * *', …)` | mesma frequência de `gerar-lembretes` |

## 6. Endereços e arquivo

| Rota | Comportamento |
|---|---|
| `GET /agenda/[ocorrenciaId]/evento.ics` | lê a ocorrência pela visão `agenda_leitura` (RLS); inexistente **ou** proibida: **404** com o mesmo corpo; `Content-Type: text/calendar; charset=utf-8`, `Content-Disposition: attachment; filename="evento.ics"`; sem assinatura (sem `METHOD`, sem URL de feed) |

> Ajustes feitos na implementação: `preferencia_efetiva` **não** foi redefinida (a regra atual já dá "No app" ligado e "No aparelho" desligado para a categoria `agenda`); o aviso usa `avisar_evento` (interna) sobre `criar_aviso`; e `gerar_lembretes_agenda` roda por `pg_cron` a cada 30 minutos (migração `…0006`).
