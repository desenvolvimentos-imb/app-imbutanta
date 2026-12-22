-- Feature 031: escalas ligadas ao culto, mudanças no culto e alertas de conflito (FR-014 a FR-018, FR-025, FR-026).
begin;
create extension if not exists pgtap with schema extensions;
select plan(31);
\ir fixtures/culto_massa.inc

create function pg_temp.campo(p_nome text, p_expr text) returns text language plpgsql as $$
declare
  v text;
begin
  reset role;
  execute format('select (%s)::text from public.escalas where id = %L', p_expr, pg_temp.es(p_nome)) into v;
  return v;
end $$;

select is(pg_temp.nova('PX', 'no', 'X', pg_temp.oc('EV1')), 'sem_permissao', 'participante não cria');
select is(pg_temp.nova('LX', 'x1', 'X', pg_temp.oc('EV1')), 'ok', 'líder cria escala do culto');
select is(pg_temp.campo('x1', 'data || '' '' || horario'), '2026-12-20 19:00:00', 'data e horário vêm do culto');
select is(pg_temp.campo('x1', 'evento'), 'Evento EV1', 'nome padrão é o do culto');
select is(pg_temp.nova('LX', 'x2', 'X', pg_temp.oc('EV1')), 'culto_ja_tem_escala', 'uma por ministério e culto');
select is(pg_temp.nova('LX', 'xc', 'X', pg_temp.oc('EV6')), 'culto_invalido', 'culto cancelado não recebe escala');
select is(pg_temp.nova('LX', 'xp', 'X', pg_temp.oc('EV8', '2026-12-03')), 'culto_invalido', 'culto passado não recebe escala');
select is(pg_temp.nova('LY', 'y1', 'Y', pg_temp.oc('EV1')), 'ok', 'outro ministério no mesmo culto');

-- Editar não muda data nem horário de escala ligada
select is(pg_temp.ler('LX', format('select horario::text from public.editar_escala(%L, ''Culto'', ''2027-01-01'', ''08:00'', '''')', pg_temp.es('x1'))), '19:00:00', 'edição mantém o horário do culto');

-- Alertas: outra equipe no mesmo culto; recusa tira o alerta; outro culto no mesmo dia só informa
select is(pg_temp.vaga('LX', 'x1', 'LXY', pg_temp.fx()), 'true:', 'LXY em X');
select is(pg_temp.publica('LX', 'x1'), 'publicada', 'publica X');
select is(pg_temp.vaga('LY', 'y1', 'LXY', pg_temp.fy(), false), 'false:outra_equipe_no_culto', 'avisa e não grava sem ciência');
select is(pg_temp.vaga('LY', 'y1', 'LXY', pg_temp.fy(), true), 'true:outra_equipe_no_culto', 'com ciência grava (não bloqueia)');
reset role;
insert into public.ocorrencias_evento (id, evento_id, data, hora_inicio) values ('00000000-0000-0000-0000-00000031c002', pg_temp.ev('EV2'), '2026-12-20', '09:00');
select is(pg_temp.nova('LY', 'y2', 'Y', '00000000-0000-0000-0000-00000031c002'), 'ok', 'segundo culto no mesmo dia');
select is(pg_temp.vaga('LY', 'y2', 'LXY', pg_temp.fy(), false), 'true:outro_culto_no_dia', 'outro culto no dia: só informa e grava');

-- Mudou o horário do culto: a escala acompanha, as respostas zeram e há notificação
select is(pg_temp.vaga('LX', 'x1', 'PX', pg_temp.fx()), 'true:', 'PX em X (publicada)');
select is(pg_temp.ler('PX', format('select (public.responder_escala(%L, ''confirmado'', ''''))::text is not null', pg_temp.es('x1'))), 'true', 'PX confirma');
reset role;
select set_config('request.jwt.claims', '', true);
update public.ocorrencias_evento set hora_inicio = '18:00' where id = pg_temp.oc('EV1');
select is(pg_temp.campo('x1', 'horario'), '18:00:00', 'escala acompanha o horário');
select is((select count(*)::integer from public.respostas_escala where escala_id = pg_temp.es('x1')), 0, 'respostas voltam a pendente');
select is((select count(*)::integer from public.notificacoes where escala_id = pg_temp.es('x1') and tipo = 'escala_alterada' and perfil_id = pg_temp.ator('PX')), 1, 'PX é notificado da mudança');

-- Cancelar o culto: nada é apagado, há notificação e sai das pendências
update public.ocorrencias_evento set cancelada = true, cancelada_em = now() where id = pg_temp.oc('EV1');
select is((select count(*)::integer from public.notificacoes where escala_id = pg_temp.es('x1') and tipo = 'culto_cancelado' and perfil_id = pg_temp.ator('PX')), 1, 'PX é notificado do cancelamento');
select is(pg_temp.campo('x1', 'situacao'), 'publicada', 'a escala não é alterada');
select is(pg_temp.ler('LX', format('select cancelado::text from public.cultos_das_escalas(array[%L]::uuid[])', pg_temp.es('x1'))), 'true', 'a escala mostra culto cancelado');
select is(pg_temp.ler('PX', 'select public.contar_pendencias_escala() ->> ''sem_resposta'''), '0', 'culto cancelado não conta como pendência');

-- Excluir o evento: a escala fica, sem culto
select is(pg_temp.ler('ADM', format('select public.contar_escalas_do_evento(%L)::text', pg_temp.ev('EV1'))), '2', 'o app sabe quantas escalas ficariam sem culto');
select is(pg_temp.ler('NM', format('select public.contar_escalas_do_evento(%L)::text', pg_temp.ev('EV1'))), '0', 'quem não gere o evento não descobre');
select is(pg_temp.ler('ADM', format('select public.excluir_evento(%L)::text', pg_temp.ev('EV1'))), '', 'exclui o evento');
select is(pg_temp.campo('x1', 'coalesce(ocorrencia_id::text, ''sem'') || '' '' || data'), 'sem 2026-12-20', 'escala preservada, sem culto');

-- Ligar e desligar; evento que deixa de ser culto desliga
select is(pg_temp.ler('LX', format('select horario::text from public.ligar_escala_ao_culto(%L, %L)', pg_temp.es('x1'), pg_temp.oc('EV2', '2026-12-15'))), '19:00:00', 'liga a um culto');
select is(pg_temp.ler('LY', format('select public.ligar_escala_ao_culto(%L, null)::text', pg_temp.es('x1'))), 'sem_permissao', 'outro líder não mexe');
reset role;
update public.eventos set tipo = 'reuniao' where id = pg_temp.ev('EV2');
select is(pg_temp.campo('x1', 'coalesce(ocorrencia_id::text, ''sem'')'), 'sem', 'evento que deixa de ser culto solta a escala');

select * from finish();
rollback;
