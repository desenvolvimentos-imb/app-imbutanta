-- Feature 031: consulta de disponibilidade por culto (FR-021 a FR-023).
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);
\ir fixtures/culto_massa.inc

reset role;
insert into public.ocorrencias_evento (id, evento_id, data, hora_inicio) values ('00000000-0000-0000-0000-00000031c003', pg_temp.ev('EV2'), '2026-12-20', '09:00');
create function pg_temp.consulta(p_datas jsonb) returns text language sql as $$
  select pg_temp.exec('LX', format('select id::text from public.criar_consulta(%L, ''Cultos'', '''', null, %L)', pg_temp.mi('X'), p_datas))
$$;
create function pg_temp.datas() returns text language sql as $$
  select string_agg(data || ' ' || rotulo, ' | ' order by data, rotulo) from public.datas_consulta where ministerio_id = pg_temp.mi('X')
$$;

select ok(pg_temp.consulta(jsonb_build_array(
  jsonb_build_object('ocorrencia_id', pg_temp.oc('EV1')), jsonb_build_object('ocorrencia_id', '00000000-0000-0000-0000-00000031c003'))) like 'ok:%', 'dois cultos no mesmo dia');
select is(pg_temp.datas(), '2026-12-20 09h00 · Evento EV2 | 2026-12-20 19h00 · Evento EV1', 'data e horário vêm do culto');
select is(pg_temp.consulta(jsonb_build_array(jsonb_build_object('ocorrencia_id', pg_temp.oc('EV1')))), 'data_duplicada', 'o mesmo culto não entra duas vezes');
select is(pg_temp.consulta('[{"data":"2026-12-20"}]'), 'data_duplicada', 'data avulsa no dia de um culto perguntado');
select ok(pg_temp.consulta('[{"data":"2026-12-22"}]') like 'ok:%', 'data avulsa continua possível');
select is(pg_temp.consulta(jsonb_build_array(jsonb_build_object('ocorrencia_id', pg_temp.oc('EV6')))), 'culto_invalido', 'culto cancelado não entra');

reset role;
insert into public.respostas_disponibilidade (data_id, perfil_id, resposta)
select id, pg_temp.ator('PX'), case when ocorrencia_id = pg_temp.oc('EV1') then 'disponivel' else 'indisponivel' end::public.resposta_disponibilidade
  from public.datas_consulta where ministerio_id = pg_temp.mi('X') and de_culto;

select is(pg_temp.nova('LX', 'x1', 'X', pg_temp.oc('EV1')), 'ok', 'escala do culto da noite');
select is(pg_temp.ler('LX', format('select resposta from public.disponibilidade_da_escala(%L) where perfil_id = %L', pg_temp.es('x1'), pg_temp.ator('PX'))), 'disponivel', 'o líder vê a resposta daquele culto');

reset role;
update public.ocorrencias_evento set hora_inicio = '18:00' where id = pg_temp.oc('EV1');
select ok(pg_temp.datas() like '%18h00 · Evento EV1%', 'o rótulo acompanha o horário');
select is((select count(*)::integer from public.respostas_disponibilidade r join public.datas_consulta d on d.id = r.data_id where d.ocorrencia_id = pg_temp.oc('EV1')), 1, 'mudar só o horário mantém a resposta');
update public.ocorrencias_evento set cancelada = true, cancelada_em = now() where id = pg_temp.oc('EV1');
select ok(pg_temp.datas() like '%Cancelado · 18h00%', 'cancelado aparece no rótulo');
update public.ocorrencias_evento set data = '2026-12-27' where id = pg_temp.oc('EV1', '2026-12-20');
select ok(pg_temp.datas() like '%2026-12-27%', 'a data acompanha');
select is((select count(*)::integer from public.respostas_disponibilidade r join public.datas_consulta d on d.id = r.data_id where d.ocorrencia_id = pg_temp.oc('EV1')), 0, 'mudar o dia descarta a resposta');
delete from public.eventos where id = pg_temp.ev('EV1');
select is((select count(*)::integer from public.datas_consulta where ministerio_id = pg_temp.mi('X') and de_culto and ocorrencia_id is null), 1, 'excluir o culto preserva a data da consulta');

select * from finish();
rollback;
