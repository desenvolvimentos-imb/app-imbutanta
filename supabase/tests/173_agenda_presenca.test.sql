-- T055 (feature 024): CONFIRMAÇÃO DE PRESENÇA (matriz A11 e A12). Só em evento que pede presença, não cancelado e até o dia da ocorrência; retirar sempre; totais
-- para todos que veem; NOMES só para quem gerencia o evento; presença vale por ocorrência. Só dados fictícios (hoje = 2026-12-10).
begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

\ir fixtures/agenda_massa.inc

create function pg_temp.presenca(p_ator text, p_codigo text, p_resposta text, p_data date default null) returns text language sql as $$
  select pg_temp.exec(p_ator, format('select string_agg(resposta || '':'' || total, '','' order by resposta) from public.confirmar_presenca(%L, %L)', pg_temp.oc(p_codigo, p_data), p_resposta))
$$;
create function pg_temp.nomes(p_ator text, p_codigo text, p_data date default null) returns text language sql as $$
  select pg_temp.ler(p_ator, format('select coalesce(sum(coalesce(array_length(nomes, 1), 0)), 0)::text from public.presencas_da_ocorrencia(%L)', pg_temp.oc(p_codigo, p_data)))
$$;

select ok(pg_temp.agenda_ok(), 'a massa de teste da agenda existe');

-- A11: só quando pedido, não cancelado e até o dia ---------------------------------------------------------------------------------------------------------
select is(pg_temp.presenca('NM', 'EV5', 'vou'), 'ok:vou:1', 'controle positivo: membro confirma presença em evento que pede');
select is(pg_temp.presenca('PX', 'EV5', 'nao_vou'), 'ok:vou:1,nao_vou:1', 'outra pessoa responde "não vou"');
select is(pg_temp.presenca('NM', 'EV5', 'nao_vou'), 'ok:nao_vou:2', 'trocar a resposta não duplica');
select is(pg_temp.presenca('NM', 'EV5', null), 'ok:nao_vou:1', 'retirar a resposta');
select is(pg_temp.presenca('NM', 'EV1', 'vou'), 'presenca_nao_pedida', 'evento que não pede presença recusa');
select is(pg_temp.presenca('NM', 'EV3', 'vou'), 'sem_permissao', 'evento que a pessoa não vê: o mesmo erro de inexistente');
select is(pg_temp.presenca('PEN', 'EV5', 'vou'), 'sem_permissao', 'conta pendente não responde');
select is(pg_temp.presenca('ANO', 'EV5', 'vou'), 'negado_banco', 'visitante não executa');

-- Ocorrência cancelada e passada; presença é POR ocorrência -------------------------------------------------------------------------------------------------
reset role;
update public.ocorrencias_evento set cancelada = true where id = pg_temp.oc('EV8', '2026-12-24');
select is(pg_temp.presenca('NM', 'EV8', 'vou', '2026-12-24'), 'evento_cancelado', 'ocorrência cancelada recusa');
select is(pg_temp.presenca('NM', 'EV8', 'vou', '2026-12-03'), 'ocorrencia_passada', 'ocorrência de ontem para trás recusa resposta nova');
select is(pg_temp.presenca('NM', 'EV8', 'vou', '2026-12-10'), 'ok:vou:1', 'no próprio dia da ocorrência ainda vale');
select is(pg_temp.presenca('PX', 'EV8', 'vou', '2026-12-17'), 'ok:vou:1', 'outra ocorrência da série tem a sua própria contagem');
select is(pg_temp.nomes('LX', 'EV8', '2026-12-10'), '1', 'a ocorrência de hoje tem só a resposta de NM');
reset role;
insert into public.presencas_evento (ocorrencia_id, perfil_id, resposta) values (pg_temp.oc('EV8', '2026-12-03'), pg_temp.ator('NM'), 'vou');
select is(pg_temp.presenca('NM', 'EV8', null, '2026-12-03'), 'ok:', 'retirar a resposta de data passada funciona (e não sobra linha)');

-- A12: totais para todos, nomes só para quem gerencia ----------------------------------------------------------------------------------------------------------
select is(pg_temp.nomes('NM', 'EV5'), '0', 'membro vê os totais, mas nenhum nome');
select is(pg_temp.nomes('PX', 'EV5'), '0', 'participante de outro ministério também não vê nomes');
select ok(pg_temp.ler('NM', format('select sum(total)::text from public.presencas_da_ocorrencia(%L)', pg_temp.oc('EV5'))) = '1', 'o total aparece para o membro');
select is(pg_temp.nomes('LY', 'EV5'), '1', 'líder do ministério do evento vê o nome');
select is(pg_temp.nomes('LX', 'EV5'), '0', 'líder de OUTRO ministério vê só totais');
select is(pg_temp.nomes('ADM', 'EV5'), '1', 'administrador vê os nomes de todos os eventos');

select * from finish();
rollback;
