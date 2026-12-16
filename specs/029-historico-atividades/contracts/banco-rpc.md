# Contrato do banco: Histórico de atividades

Todos os erros são `raise exception` com um destes textos (o app traduz): `sem_permissao`, `filtro_invalido`, `historico_falhou`, `limite_excedido`.

## Funções internas (sem `EXECUTE` para `anon`, `authenticated` nem `service_role`)

| Função | O que faz |
|---|---|
| `historico_gravar(area, acao, tipo_item, item_id, nome_item, ministerio_id, ministerio_nome, alvo_id, mudancas, resumo, aparelho)` | Calcula autor (`auth.uid()` ou Sistema), papel da hora e `nome_busca`; valida limites; insere. Qualquer erro vira `historico_falhou`. |
| `historico_gatilho()` | Gatilho por linha. Argumento único (texto JSON): `{area, tipo_item, nome, ministerio, alvo, ignorar[], ocultas[], pessoas[], acao_fixa, transicoes{coluna:{valor:acao}}}`. Em `INSERT` = `criou`; `DELETE` = `excluiu` (guarda o nome); `UPDATE` = `alterou` (ou a ação de `transicoes`), só se algo além de `ignorar` mudou. Não grava se `current_setting('historico.lote', true)` não é vazio, nem em `DELETE` com `pg_trigger_depth() > 1`. |
| `historico_cobrir(tabela, config jsonb)` | Cria os três gatilhos da tabela (idempotente). Usada só nas migrações. |
| `historico_lote_iniciar(texto)` / `historico_lote_resumir(...)` | Liga o sinal da transação e grava o registro-resumo (`resumo`). Usadas pelas RPCs de lote. |
| `historico_limpar()` | Dono `historico_manutencao`. Apaga registros com mais de 24 meses; grava um do Sistema. Agendada por `pg_cron`. |
| `historico_anonimizar(p_conta uuid)` | Dono `historico_manutencao`. Zera `autor_id`/`alvo_id` e `pessoa` nas mudanças. Chamada pelo gatilho `BEFORE DELETE` de `perfis`. |
| `exigir_acesso_historico()` | Administrador aprovado: ok; líder válido: ok (restringe pela lista); outros: `sem_permissao`. |

## Funções chamáveis (`authenticated`)

| Função | Quem | Entrada | Saída |
|---|---|---|---|
| `historico_listar(p_filtros jsonb, p_depois_criado timestamptz, p_depois_id bigint, p_limite int default 30)` | admin, líder | filtros: `autor` uuid, `area` text, `acao` text, `ministerio` uuid, `de`/`ate` date (Brasília), `texto` text, `item_tipo`/`item_id` text | até `p_limite + 1` linhas (`id, criado_em, autor_id, autor_tipo, autor_nome, autor_papel, area, acao, tipo_item, item_id, nome_item, ministerio_id, ministerio_nome, alvo_nome, resumo`), ordenadas por `criado_em desc, id desc`; o `+1` indica "há mais". Máximo 100 por chamada. Líder: sempre restringido a `ministerios_que_lidero()` e a `ministerio_id is not null`. |
| `historico_detalhe(p_id bigint)` | admin, líder | id | uma linha com tudo (`mudancas` com `pessoa` resolvida para nome ou "Conta excluída"); fora do alcance = `sem_permissao` (mesma resposta de inexistente) |
| `historico_inicio()` | admin, líder | — | `{desde timestamptz, meses_guarda 24}` (para líder, do que ele pode ver) |
| `historico_opcoes()` | admin, líder | — | autores, ministérios e áreas **que aparecem no alcance da pessoa**, para os filtros |
| `historico_exportar(p_filtros jsonb)` | **só administrador** | os mesmos filtros | até 10 000 linhas e, **na mesma chamada**, grava o registro `baixou` ("planilha do histórico", com o resumo do filtro); acima do limite: `limite_excedido` |
| `historico_registrar_entrada(p_aparelho text)` | qualquer conta aprovada | `celular` \| `computador` \| `desconhecido` | grava `entrou` para `auth.uid()`; outro valor: `filtro_invalido` |

## Gatilhos de bloqueio em `historico_atividades`

`BEFORE UPDATE OR DELETE` (linha) e `BEFORE TRUNCATE` (comando): `raise exception 'historico_imutavel'` salvo `current_user = 'historico_manutencao'`.

## `meus_dados()` (nova migração, `create or replace`)

Acrescenta a seção `atividades`: as linhas com `autor_id = auth.uid()` (momento, área, ação, tipo e nome do item, ministério, campos alterados **sem valores**), até 5 000 mais recentes, e a contagem total.

## Ação sem tabela: baixar a planilha dos relatórios (020)

`historico_registrar_download_relatorio(p_ministerio uuid, p_de date, p_ate date)`: qualquer admin ou líder válido do ministério (mesma porta de `exigir_acesso_relatorio`); grava `baixou`, área `relatorios`, ministério e período. A rota `relatorios/planilha` chama antes de montar o arquivo; se falhar, não entrega o arquivo.
