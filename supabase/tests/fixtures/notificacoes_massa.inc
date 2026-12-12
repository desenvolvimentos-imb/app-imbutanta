-- Massa de teste de NOTIFICAÇÕES (feature 015). Incluída por `\ir fixtures/notificacoes_massa.inc` DENTRO de um teste pgTAP, depois de `begin;` e
-- `create extension ... pgtap`. Vive na transação do teste (termina em `rollback`) e usa SÓ dados fictícios (repositório público, ADR 0004).
-- Extensão `.inc` para o `supabase test db` não a executar como teste.
--
-- Parte da massa da 013 (atores ADM, LX, LY, LXY, PX, REB, EXP, ENT, NM, PY, PEN, REC, PZ, LZ; ministérios X, Y, Z) e da 014 (escala E1 do ministério X
-- com PX e LX, pedido de troca, consulta, aviso e estudo). Os gatilhos de notificações disparam ao criar essa massa; por isso, no FIM deste arquivo,
-- todas as notificações são apagados e cada teste começa de uma tabela de notificações VAZIA. Auxiliares em `pg_temp`: `notificacoes_de` (quantos notificações o ator tem, como
-- dono do banco) e `notificacoes_tipo` (quantos de um tipo).

\ir meus_dados_massa.inc

-- As notificações criados pelos gatilhos ao montar a massa não interessam aos testes.
delete from public.entregas_notificacao;
delete from public.notificacoes;

-- Quantas notificações (opcionalmente de um tipo) a pessoa tem, lidas como DONO do banco (sem RLS).
create function pg_temp.notificacoes_de(p_ator text, p_tipo text default null) returns bigint language sql as $$
  select count(*) from public.notificacoes a
   where a.perfil_id = pg_temp.ator(p_ator) and (p_tipo is null or a.tipo::text = p_tipo)
$$;

-- Quantas notificações de um tipo existem no total.
create function pg_temp.notificacoes_tipo(p_tipo text) returns bigint language sql as $$
  select count(*) from public.notificacoes a where a.tipo::text = p_tipo
$$;

reset role;
