-- Feature 031, FR-020: a geração do Louvor liga a escala ao culto da data; com mais de um culto no dia, não liga e avisa quais datas.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);
\ir fixtures/culto_massa.inc

reset role;
select public.semear_regras_louvor(pg_temp.mi('X'));
insert into public.ocorrencias_evento (evento_id, data, hora_inicio) values (pg_temp.ev('EV2'), '2026-12-21', '09:00');
delete from public.ocorrencias_evento where evento_id = pg_temp.ev('EV7');
insert into public.ocorrencias_evento (evento_id, data, hora_inicio) values (pg_temp.ev('EV3'), '2026-12-21', '17:00');
insert into public.consultas_disponibilidade (id, ministerio_id, titulo) values ('00000000-0000-0000-0000-00000031d001', pg_temp.mi('X'), 'Geracao 031');
insert into public.datas_consulta (consulta_id, ministerio_id, data)
select '00000000-0000-0000-0000-00000031d001', pg_temp.mi('X'), d from unnest(array['2026-12-20', '2026-12-21', '2026-12-22']::date[]) d;

create temp table t_ger as
select jsonb_build_object('mes', '2026-12-01', 'evento', 'Culto gerado', 'horario', '20:30',
         'escalas', (select jsonb_agg(jsonb_build_object('data', d, 'vagas', '[]'::jsonb)) from unnest(array['2026-12-20', '2026-12-21', '2026-12-22']) d)) as payload,
       public.versao_das_escalas_do_mes(pg_temp.mi('X'), '2026-12-01') as versao,
       public.versao_vigente_id(pg_temp.mi('X')) as regras;
grant select on t_ger to public;

select is(pg_temp.ler('LX', format('select (public.salvar_geracao(%L, %L, payload, versao, regras, false)) ->> ''datas_com_varios_cultos'' from t_ger',
                                   pg_temp.mi('X'), '00000000-0000-0000-0000-00000031d001')), '["2026-12-21"]', 'avisa a data com dois cultos');
reset role;
select is((select ocorrencia_id from public.escalas where ministerio_id = pg_temp.mi('X') and data = '2026-12-20'), pg_temp.oc('EV1'), 'um culto: nasce ligada');
select is((select horario::text from public.escalas where ministerio_id = pg_temp.mi('X') and data = '2026-12-20'), '19:00:00', 'com o horário do culto');
select ok((select ocorrencia_id is null and horario = '20:30' from public.escalas where ministerio_id = pg_temp.mi('X') and data = '2026-12-21'), 'dois cultos: não liga');
select ok((select ocorrencia_id is null and horario = '20:30' from public.escalas where ministerio_id = pg_temp.mi('X') and data = '2026-12-22'), 'sem culto: como antes');

select * from finish();
rollback;
