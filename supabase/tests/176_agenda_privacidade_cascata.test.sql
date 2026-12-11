-- T064 (feature 024): PRIVACIDADE e cascatas (matriz A15 e A16). "Meus dados" traz só os dados da própria pessoa (reações, presenças, eventos criados); excluir o evento leva embora
-- ocorrências, reações, presenças e avisos; excluir a conta leva as reações e presenças dela e mantém o evento (sem autor).
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

\ir fixtures/agenda_massa.inc

select ok(pg_temp.agenda_ok(), 'a massa de teste da agenda existe');
insert into public.reacoes_evento (ocorrencia_id, perfil_id, emoji) values (pg_temp.oc('EV1'), pg_temp.ator('NM'), 'amei'), (pg_temp.oc('EV1'), pg_temp.ator('PX'), 'orar');
insert into public.presencas_evento (ocorrencia_id, perfil_id, resposta) values (pg_temp.oc('EV8'), pg_temp.ator('NM'), 'vou');

-- Meus dados: só o que é da própria pessoa ------------------------------------------------------------------------------------------------------------------
select is(pg_temp.ler('NM', 'select jsonb_array_length(public.meus_dados() -> ''agenda'' -> ''reacoes'')::text'), '1', 'Meus dados traz só a reação da própria pessoa');
select is(pg_temp.ler('NM', 'select (public.meus_dados() -> ''agenda'' -> ''reacoes'' -> 0 ->> ''emoji'')'), 'amei', 'com o emoji dela');
select ok(pg_temp.ler('NM', 'select (public.meus_dados() -> ''agenda'' -> ''reacoes'' -> 0 ->> ''evento'') is not null and (public.meus_dados() -> ''agenda'' -> ''reacoes'' -> 0 ->> ''data'') is not null') = 'true', 'e o título e a data do evento');
select is(pg_temp.ler('NM', 'select jsonb_array_length(public.meus_dados() -> ''agenda'' -> ''presencas'')::text'), '1', 'e a presença confirmada');
select is(pg_temp.ler('LY', 'select jsonb_array_length(public.meus_dados() -> ''agenda'' -> ''reacoes'')::text'), '0', 'outra pessoa não vê as reações alheias');

-- Cascata: excluir o evento ----------------------------------------------------------------------------------------------------------------------------------
reset role;
select is((select count(*)::integer from public.reacoes_evento where ocorrencia_id in (select id from public.ocorrencias_evento where evento_id = pg_temp.ev('EV1'))), 2, 'antes: duas reações no evento');
delete from public.eventos where id = pg_temp.ev('EV1');
select is((select count(*)::integer from public.reacoes_evento where perfil_id in (pg_temp.ator('NM'), pg_temp.ator('PX')) and emoji in ('amei','orar')), 0, 'excluir o evento leva as reações junto');

-- Cascata: excluir a conta -----------------------------------------------------------------------------------------------------------------------------------
delete from public.perfis where id = pg_temp.ator('NM');
select is((select count(*)::integer from public.presencas_evento where perfil_id = pg_temp.ator('NM')), 0, 'excluir a conta leva a presença');
select is((select count(*)::integer from public.eventos where id = pg_temp.ev('EV8')), 1, 'o evento continua existindo');

select * from finish();
rollback;
