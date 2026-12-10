-- T017 (feature 024): eventos que se repetem (matriz A13 e regras de série). `datas_da_serie`, criação de todas as ocorrências, "Todas" que não apaga o passado,
-- "Só esta" que não mexe nos outros dias, encurtar e estender a data final. Hoje = 2026-12-10. Só dados fictícios.
-- Nota: o limite de 60 ocorrências é um teto de segurança; nenhuma regra válida o alcança (semanal por um ano dá 53), então não há como testá-lo pela API.
begin;
create extension if not exists pgtap with schema extensions;
select plan(36);

\ir fixtures/agenda_massa.inc

create function pg_temp.serie(p_ator text, p_min text, p_data date, p_regra text, p_ate date, p_titulo text default 'Série de teste') returns text language sql as $$
  select pg_temp.exec(p_ator, format('select evento_id::text from public.criar_evento(%L, %L, ''reuniao'', %L, ''19:00'', ''20:00'', false, null, null, null, false, true, false, %L, %L, false)',
                                     pg_temp.mi(p_min), p_titulo, p_data, p_regra, p_ate))
$$;
create function pg_temp.edita(p_ator text, p_evento uuid, p_versao integer, p_escopo text, p_oc uuid default null, p_data date default null,
                              p_hi time default '19:00', p_hf time default '20:00', p_ate date default null, p_dia_inteiro boolean default false) returns text language sql as $$
  select pg_temp.exec(p_ator, format('select public.editar_evento(%L, %L, %L, %L, ''Título novo'', ''culto'', %L, %L, %L, %L, null, null, null, false, true, true, %L, false)::text',
                                     p_evento, p_versao, p_escopo, p_oc, p_data, p_hi, p_hf, p_dia_inteiro, p_ate))
$$;
create function pg_temp.datas(p_evento uuid) returns text language sql as $$
  select string_agg(to_char(data, 'MM-DD'), ' ' order by data) from public.ocorrencias_evento where evento_id = p_evento
$$;
create function pg_temp.hora(p_oc uuid) returns text language sql as $$ select to_char(hora_inicio, 'HH24:MI') from public.ocorrencias_evento where id = p_oc $$;

select ok(pg_temp.agenda_ok(), 'a massa de teste da agenda existe');

-- datas_da_serie --------------------------------------------------------------------------------------------------------------------------------------
select is(array(select to_char(d, 'YYYY-MM-DD') from public.datas_da_serie('2026-12-20', 'semanal', '2027-01-10') d), array['2026-12-20','2026-12-27','2027-01-03','2027-01-10'], 'semanal inclui a data final');
select is(array(select to_char(d, 'YYYY-MM-DD') from public.datas_da_serie('2026-12-20', 'quinzenal', '2027-01-20') d), array['2026-12-20','2027-01-03','2027-01-17'], 'quinzenal');
select is(array(select to_char(d, 'YYYY-MM-DD') from public.datas_da_serie('2026-01-31', 'mensal', '2026-05-31') d), array['2026-01-31','2026-02-28','2026-03-31','2026-04-30','2026-05-31'], 'mensal dia 31: último dia de meses curtos, sem derivar');
select is(array(select to_char(d, 'YYYY-MM-DD') from public.datas_da_serie('2027-12-31', 'mensal', '2028-03-31') d), array['2027-12-31','2028-01-31','2028-02-29','2028-03-31'], 'mensal em ano bissexto');
select is(array(select to_char(d, 'YYYY-MM-DD') from public.datas_da_serie('2026-12-20', 'nao_repete', null) d), array['2026-12-20'], 'não repete: só a data');
select is((select count(*)::integer from public.datas_da_serie('2026-12-20', 'semanal', '2027-12-20')), 53, 'semanal por um ano: 53 datas, abaixo do limite de 60');

-- criar_evento cria todas as ocorrências ----------------------------------------------------------------------------------------------------------------
select ok(pg_temp.serie('LX', 'X', '2026-12-17', 'semanal', '2027-01-14') like 'ok:%', 'líder cria série semanal');
select is(pg_temp.datas((select id from public.eventos where titulo = 'Série de teste')), '12-17 12-24 12-31 01-07 01-14', 'as 5 ocorrências foram criadas na mesma gravação');
select is(pg_temp.serie('LX', 'X', '2026-12-17', 'semanal', '2027-12-18', 'Longa'), 'dados_invalidos', 'data final além de um ano é recusada');
select is(pg_temp.serie('LX', 'X', '2026-12-17', 'semanal', '2026-12-16', 'Antes'), 'dados_invalidos', 'data final antes da primeira data é recusada');
select is(pg_temp.serie('LX', 'X', '2026-12-17', 'semanal', null, 'Sem fim'), 'dados_invalidos', 'série sem data final é recusada');
select is((select count(*)::integer from public.eventos where titulo in ('Longa', 'Antes', 'Sem fim')), 0, 'nada foi gravado nas recusas');
select ok(pg_temp.serie('LX', 'X', '2026-12-17', 'nao_repete', null, 'Único') like 'ok:%', 'evento único cria uma ocorrência');
select is(pg_temp.datas((select id from public.eventos where titulo = 'Único')), '12-17', 'evento único: uma data');

-- A13: "Todas" mantém o passado e suas reações e presenças ----------------------------------------------------------------------------------------------
-- EV8: quintas 12-03 (passada), 12-10 (hoje), 12-17, 12-24, 12-31
create temp table ids (rotulo text primary key, id uuid);
grant all on ids to public;
insert into ids select 'o03', pg_temp.oc('EV8', '2026-12-03');
insert into ids select 'o10', pg_temp.oc('EV8', '2026-12-10');
insert into ids select 'o17', pg_temp.oc('EV8', '2026-12-17');
insert into ids select 'o24', pg_temp.oc('EV8', '2026-12-24');
insert into public.reacoes_evento (ocorrencia_id, perfil_id, emoji) values
  ((select id from ids where rotulo = 'o03'), pg_temp.ator('PX'), 'amei'), ((select id from ids where rotulo = 'o17'), pg_temp.ator('PX'), 'orar');
insert into public.presencas_evento (ocorrencia_id, perfil_id, resposta) values
  ((select id from ids where rotulo = 'o03'), pg_temp.ator('PX'), 'vou'), ((select id from ids where rotulo = 'o17'), pg_temp.ator('PX'), 'vou');

select is(pg_temp.edita('LX', pg_temp.ev('EV8'), 1, 'todas', null, null, '20:00', '21:00'), 'ok:2', 'líder edita "Todas" o horário da série');
select is((select count(*)::integer from public.ocorrencias_evento where id = (select id from ids where rotulo = 'o03')), 1, 'a ocorrência passada continua com o mesmo id');
select is((select count(*)::integer from public.reacoes_evento where ocorrencia_id = (select id from ids where rotulo = 'o03')), 1, 'a reação da ocorrência passada ficou');
select is((select count(*)::integer from public.presencas_evento where ocorrencia_id = (select id from ids where rotulo = 'o03')), 1, 'a presença da ocorrência passada ficou');
select is(pg_temp.hora((select id from ids where rotulo = 'o03')), '19:00', 'o horário da ocorrência PASSADA não mudou');
select is(pg_temp.hora((select id from ids where rotulo = 'o10')), '20:00', 'a ocorrência de HOJE recebeu o horário novo');
select is(pg_temp.hora((select id from ids where rotulo = 'o17')), '20:00', 'as futuras receberam o horário novo, no mesmo id');
select is((select count(*)::integer from public.reacoes_evento where ocorrencia_id = (select id from ids where rotulo = 'o17')), 1, 'a reação de uma ocorrência FUTURA também ficou (mesmo id)');

-- "Só esta ocorrência" -----------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.edita('LX', pg_temp.ev('EV8'), 2, 'esta', (select id from ids where rotulo = 'o17'), '2026-12-18', '18:00', '19:00'), 'ok:3', '"Só esta": move a ocorrência 12-17 para 12-18, às 18h');
select is(pg_temp.datas(pg_temp.ev('EV8')), '12-03 12-10 12-18 12-24 12-31', 'as outras datas não mudaram');
select is((select excecao from public.ocorrencias_evento where id = (select id from ids where rotulo = 'o17')), true, 'a ocorrência alterada virou exceção');
select is(pg_temp.hora((select id from ids where rotulo = 'o24')), '20:00', 'a ocorrência vizinha não foi tocada');
select is(pg_temp.edita('LX', pg_temp.ev('EV8'), 3, 'todas', null, null, '21:00', '22:00'), 'ok:4', 'depois, "Todas" muda o horário de novo');
select is(pg_temp.hora((select id from ids where rotulo = 'o17')), '18:00', 'a exceção NÃO é sobrescrita por "Todas"');
select is(pg_temp.hora((select id from ids where rotulo = 'o24')), '21:00', 'as demais seguem a série');
select is(pg_temp.edita('LX', pg_temp.ev('EV8'), 4, 'esta', (select id from ids where rotulo = 'o24'), '2026-12-18', '19:00', '20:00'), 'dados_invalidos', 'mover para um dia que já tem ocorrência é recusado');
select is(pg_temp.edita('LX', pg_temp.ev('EV8'), 4, 'esta', pg_temp.oc('EV2'), '2026-12-19', '19:00', '20:00'), 'dados_invalidos', '"Só esta" com ocorrência de OUTRO evento é recusado');

-- Encurtar e estender a data final -----------------------------------------------------------------------------------------------------------------------
select is(pg_temp.edita('LX', pg_temp.ev('EV8'), 4, 'todas', null, null, '21:00', '22:00', '2026-12-24'), 'ok:5', 'encurtar a data final para 12-24');
select is(pg_temp.datas(pg_temp.ev('EV8')), '12-03 12-10 12-18 12-24', 'some só o futuro além da nova data; o passado e as exceções ficam');
select is(pg_temp.edita('LX', pg_temp.ev('EV8'), 5, 'todas', null, null, '21:00', '22:00', '2027-01-07'), 'ok:6', 'estender a data final para 01-07');
select is(pg_temp.datas(pg_temp.ev('EV8')), '12-03 12-10 12-18 12-24 12-31 01-07', 'ganha só as datas novas; a data de onde saiu a exceção não volta');

select * from finish();
rollback;
