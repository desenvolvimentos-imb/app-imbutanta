-- T060 (feature 024): LEMBRETE NA VÉSPERA (matriz A18), com datas fixas. Só quem respondeu "Vou" numa ocorrência de amanhã, só entre 8h e 9h59 (São Paulo), uma vez,
-- sem evento cancelado, respeitando "No app" desligado e sem avisar quem deixou de poder ver o evento.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

\ir fixtures/agenda_massa.inc

select ok(pg_temp.agenda_ok(), 'a massa de teste da agenda existe');

-- Respostas "Vou" na ocorrência de 17/12 do EV8 (semanal, pede presença); "Não vou" não conta; EV4 (só liderança, 17/12) com um "Vou" de quem NÃO a vê.
insert into public.presencas_evento (ocorrencia_id, perfil_id, resposta) values
  (pg_temp.oc('EV8', '2026-12-17'), pg_temp.ator('NM'), 'vou'),
  (pg_temp.oc('EV8', '2026-12-17'), pg_temp.ator('LX'), 'vou'),
  (pg_temp.oc('EV8', '2026-12-17'), pg_temp.ator('PX'), 'nao_vou'),
  (pg_temp.oc('EV4'), pg_temp.ator('NM'), 'vou'),
  (pg_temp.oc('EV4'), pg_temp.ator('LY'), 'vou');

create function pg_temp.lembretes(p_ator text) returns integer language sql as $$
  select count(*)::integer from public.notificacoes where perfil_id = pg_temp.ator(p_ator) and tipo = 'lembrete_evento_vespera'
$$;

-- Janela de 8h às 9h59 de São Paulo (UTC-3): 07:59 e 10:00 ficam de fora.
select is(public.gerar_lembretes_agenda('2026-12-16 10:59:00+00'), 0, 'às 7h59 não gera');
select is(public.gerar_lembretes_agenda('2026-12-16 13:00:00+00'), 0, 'às 10h não gera');
-- Às 8h: NM e LX (Vou, evento que podem ver) e LY (Vou, evento só da liderança que ele lidera) = 3; NM no EV4 não pode ver.
select is(public.gerar_lembretes_agenda('2026-12-16 11:00:00+00'), 3, 'às 8h gera 3 lembretes (quem disse Vou e pode ver)');
select is(pg_temp.lembretes('NM'), 1, 'NM recebeu só o do evento que pode ver (não o só da liderança)');
select is(pg_temp.lembretes('PX'), 0, '"Não vou" não recebe');
select is(public.gerar_lembretes_agenda('2026-12-16 12:00:00+00'), 0, 'rodar de novo na janela não repete (uma vez por ocorrência)');

-- Cancelada não gera; "No app" desligado não gera -------------------------------------------------------------------------------------------------------------
insert into public.presencas_evento (ocorrencia_id, perfil_id, resposta) values (pg_temp.oc('EV5'), pg_temp.ator('NM'), 'vou'), (pg_temp.oc('EV5'), pg_temp.ator('PX'), 'vou');
update public.ocorrencias_evento set cancelada = true where id = pg_temp.oc('EV5');
select is(public.gerar_lembretes_agenda('2026-12-17 11:00:00+00'), 0, 'ocorrência cancelada não gera lembrete');
update public.ocorrencias_evento set cancelada = false where id = pg_temp.oc('EV5');
insert into public.preferencias_notificacao (perfil_id, categoria, canal, ligado) values (pg_temp.ator('NM'), 'agenda', 'app', false);
select is(public.gerar_lembretes_agenda('2026-12-17 11:00:00+00'), 1, 'com "No app" desligado, NM não recebe; PX recebe');
select is(pg_temp.lembretes('NM'), 1, 'NM continua com o lembrete antigo, sem novo');

select * from finish();
rollback;
