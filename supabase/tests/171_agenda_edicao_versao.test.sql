-- T018 (feature 024): edição simultânea (A17), cancelar e desfazer, cancelar "todas" só de hoje em diante, `editado_em` e exclusão. Hoje = 2026-12-10.
begin;
create extension if not exists pgtap with schema extensions;
select plan(26);

\ir fixtures/agenda_massa.inc

create function pg_temp.edita(p_ator text, p_evento uuid, p_versao integer, p_titulo text default 'Título novo') returns text language sql as $$
  select pg_temp.exec(p_ator, format('select public.editar_evento(%L, %L, ''todas'', null, %L, ''culto'', ''2026-12-22'', ''19:00'', ''20:00'', false, null, null, null, false, true, false, null, false)::text',
                                     p_evento, p_versao, p_titulo))
$$;
create function pg_temp.cancela(p_ator text, p_evento uuid, p_versao integer, p_escopo text, p_oc uuid default null, p_cancelar boolean default true) returns text language sql as $$
  select pg_temp.exec(p_ator, format('select public.cancelar_ocorrencias(%L, %L, %L, %L, %L, false)::text', p_evento, p_versao, p_escopo, p_oc, p_cancelar))
$$;
create function pg_temp.canceladas(p_evento uuid) returns text language sql as $$
  select coalesce(string_agg(to_char(data, 'MM-DD'), ' ' order by data), '-') from public.ocorrencias_evento where evento_id = p_evento and cancelada
$$;

select ok(pg_temp.agenda_ok(), 'a massa de teste da agenda existe');

-- A17: versão antiga -------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.edita('LX', pg_temp.ev('EV2'), 7), 'conflito_versao', 'editar com versão antiga: conflito');
select is((select titulo from public.eventos where id = pg_temp.ev('EV2')), 'Evento EV2', 'o conflito não gravou nada');
select is(pg_temp.edita('LX', pg_temp.ev('EV2'), 1, 'Primeiro'), 'ok:2', 'a primeira edição passa (versão 1 → 2)');
select is(pg_temp.edita('LX', pg_temp.ev('EV2'), 1, 'Segundo'), 'conflito_versao', 'a segunda, com a mesma versão, recebe o conflito');
select is((select titulo from public.eventos where id = pg_temp.ev('EV2')), 'Primeiro', 'o texto da primeira pessoa foi mantido');
select is(pg_temp.cancela('LX', pg_temp.ev('EV2'), 1, 'todas'), 'conflito_versao', 'cancelar com versão antiga: conflito');
select is(pg_temp.canceladas(pg_temp.ev('EV2')), '-', 'o conflito não cancelou nada');
select is(pg_temp.edita('ADM', pg_temp.ev('EV2'), 2, 'Terceiro'), 'ok:3', 'com a versão certa, outra pessoa edita');

-- editado_em ---------------------------------------------------------------------------------------------------------------------------------------------
select is((select editado_em is null from public.eventos where id = pg_temp.ev('EV3')), true, 'evento recém-criado não tem "editado em"');
select is(pg_temp.edita('LX', pg_temp.ev('EV3'), 1), 'ok:2', 'editar...');
select is((select editado_em is not null from public.eventos where id = pg_temp.ev('EV3')), true, '...preenche "editado em"');
select is(pg_temp.cancela('LX', pg_temp.ev('EV7'), 1, 'todas'), 'ok:1', 'cancelar...');
select is((select editado_em is null from public.eventos where id = pg_temp.ev('EV7')), true, '...não preenche "editado em" (não é edição de conteúdo)');

-- cancelar e desfazer ------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.canceladas(pg_temp.ev('EV7')), '12-21', 'a ocorrência ficou cancelada (e continua visível)');
select is(pg_temp.ve('NM', 'EV7'), 'ok:1', 'cancelado continua visível para os leitores');
select is(pg_temp.cancela('LX', pg_temp.ev('EV7'), 2, 'todas', null, false), 'ok:1', 'desfazer o cancelamento');
select is(pg_temp.canceladas(pg_temp.ev('EV7')), '-', 'não está mais cancelada');
select is(pg_temp.cancela('LX', pg_temp.ev('EV7'), 3, 'todas', null, false), 'ok:0', 'desfazer de novo não muda nada');

-- cancelar "todas" só de hoje em diante; "só esta" só uma -----------------------------------------------------------------------------------------------
select is(pg_temp.cancela('LX', pg_temp.ev('EV8'), 1, 'todas'), 'ok:4', 'cancelar todas: as 4 de hoje em diante');
select is(pg_temp.canceladas(pg_temp.ev('EV8')), '12-10 12-17 12-24 12-31', 'a ocorrência PASSADA (12-03) não é cancelada');
select is(pg_temp.cancela('LX', pg_temp.ev('EV8'), 2, 'todas', null, false), 'ok:4', 'desfaz todas');
select is(pg_temp.cancela('LX', pg_temp.ev('EV8'), 3, 'esta', pg_temp.oc('EV8', '2026-12-17')), 'ok:1', 'só esta: cancela uma');
select is(pg_temp.canceladas(pg_temp.ev('EV8')), '12-17', 'só a 12-17 está cancelada');

-- excluir ------------------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.exec('LX', format('select public.excluir_evento(%L)', pg_temp.ev('EV8'))), 'ok:', 'excluir o evento semanal');
select is((select count(*)::integer from public.ocorrencias_evento where evento_id = pg_temp.ev('EV8')), 0, 'as ocorrências saíram junto');

select * from finish();
rollback;
