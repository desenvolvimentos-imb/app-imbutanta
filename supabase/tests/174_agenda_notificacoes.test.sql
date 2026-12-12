-- T059 (feature 024): NOTIFICAÇÕES da agenda (matriz A14). Sem "Avisar a igreja" ninguém recebe nada; com ele só quem pode ver o evento (só liderança: administradores e líderes),
-- nunca quem agiu; mudar só o título não avisa; mudar data, horário ou local avisa; cancelar avisa; excluir remove as notificações; padrão da categoria "Agenda".
begin;
create extension if not exists pgtap with schema extensions;
select plan(25);

\ir fixtures/agenda_massa.inc

create function pg_temp.criar(p_ator text, p_titulo text, p_lideranca boolean, p_avisar boolean) returns text language sql as $$
  select pg_temp.exec(p_ator, format('select evento_id::text from public.criar_evento(null, %L, ''reuniao'', ''2026-12-22'', ''19:00'', ''20:00'', false, null, null, null, %L, true, false, ''nao_repete'', null, %L)',
                                     p_titulo, p_lideranca, p_avisar))
$$;
-- Quantas notificações de agenda (do tipo dado, ou todos) a pessoa tem.
create function pg_temp.notificacoes(p_ator text, p_tipo text default null) returns integer language sql as $$
  select count(*)::integer from public.notificacoes where perfil_id = pg_temp.ator(p_ator) and categoria = 'agenda' and (p_tipo is null or tipo::text = p_tipo)
$$;
create function pg_temp.edita(p_ator text, p_evento uuid, p_versao integer, p_titulo text, p_hora time, p_local text, p_avisar boolean, p_fim time default '22:00') returns text language sql as $$
  select pg_temp.exec(p_ator, format('select public.editar_evento(%L, %L, ''todas'', null, %L, ''reuniao'', ''2026-12-22'', %L, %L, false, %L, null, null, false, true, false, null, %L)::text',
                                     p_evento, p_versao, p_titulo, p_hora, p_fim, p_local, p_avisar))
$$;

select ok(pg_temp.agenda_ok(), 'a massa de teste da agenda existe');

-- Padrão da categoria: "No app" ligado, "No aparelho" desligado ---------------------------------------------------------------------------------------------
select is(public.preferencia_efetiva(pg_temp.ator('NM'), 'agenda', 'app'), true, 'padrão: "No app" ligado para a categoria Agenda');
select is(public.preferencia_efetiva(pg_temp.ator('NM'), 'agenda', 'aparelho'), false, 'padrão: "No aparelho" desligado');

-- Sem p_avisar: ninguém -------------------------------------------------------------------------------------------------------------------------------------
select ok(pg_temp.criar('ADM', 'Evento sem notificacao', false, false) like 'ok:%', 'administrador cria sem marcar "Avisar a igreja"');
select is(pg_temp.notificacoes('NM'), 0, 'ninguém recebeu notificacao');

-- Com p_avisar: quem pode ver, nunca quem agiu ----------------------------------------------------------------------------------------------------------------
select ok(pg_temp.criar('ADM', 'Evento com notificacao', false, true) like 'ok:%', 'administrador cria marcando "Avisar a igreja"');
select is(pg_temp.notificacoes('NM', 'evento_novo'), 1, 'membro recebeu o notificacao de evento novo');
select is(pg_temp.notificacoes('PX', 'evento_novo'), 1, 'participante também');
select is(pg_temp.notificacoes('LX', 'evento_novo'), 1, 'líder também');
select is(pg_temp.notificacoes('ADM'), 0, 'quem criou NÃO recebe notificacao do que fez');
select is(pg_temp.notificacoes('PEN'), 0, 'conta pendente não recebe');

-- Só liderança: só administradores e líderes -------------------------------------------------------------------------------------------------------------------
select ok(pg_temp.criar('ADM', 'Evento da liderança', true, true) like 'ok:%', 'evento só da liderança com notificacao');
select is(pg_temp.notificacoes('NM', 'evento_novo'), 1, 'membro NÃO recebeu o notificacao do evento só da liderança (continua com o 1 de antes)');
select is(pg_temp.notificacoes('LY', 'evento_novo'), 2, 'líder recebeu os dois');

-- Editar: só data, horário ou local avisa --------------------------------------------------------------------------------------------------------------------
reset role;
create temp table t_ev as select id, versao from public.eventos where titulo = 'Evento com notificacao';
grant select on t_ev to public;
select is(pg_temp.edita('ADM', (select id from t_ev), (select versao from t_ev), 'Só o título mudou', '19:00', null, true, '20:00'), 'ok:2', 'editar só o título');
select is(pg_temp.notificacoes('NM', 'evento_alterado'), 0, 'mudar só o título NÃO avisa');
select is(pg_temp.edita('ADM', (select id from t_ev), 2, 'Só o título mudou', '20:00', null, true), 'ok:3', 'mudar o horário');
select is(pg_temp.notificacoes('NM', 'evento_alterado'), 1, 'mudar o horário avisa');
select is(pg_temp.edita('ADM', (select id from t_ev), 3, 'Só o título mudou', '20:00', 'Sala nova', false), 'ok:4', 'mudar o local sem marcar "Avisar a igreja"');
select is(pg_temp.notificacoes('NM', 'evento_alterado'), 1, 'sem marcar, não avisa mais');

-- Cancelar avisa; excluir remove as notificações ----------------------------------------------------------------------------------------------------------------------
select is(pg_temp.exec('ADM', format('select public.cancelar_ocorrencias(%L, 4, ''todas'', null, true, true)::text', (select id from t_ev))), 'ok:1', 'cancelar marcando "Avisar a igreja"');
select is(pg_temp.notificacoes('NM', 'evento_cancelado'), 1, 'cancelar avisa');
reset role;
select ok((select count(*) from public.notificacoes where evento_id = (select id from t_ev)) > 0, 'os notificacoes ficam ligados ao evento');
select is(pg_temp.exec('ADM', format('select public.excluir_evento(%L)', (select id from t_ev))), 'ok:', 'excluir o evento');
reset role;
select is((select count(*)::integer from public.notificacoes where evento_id = (select id from t_ev)), 0, 'os notificacoes do evento saem junto com ele');

select * from finish();
rollback;
