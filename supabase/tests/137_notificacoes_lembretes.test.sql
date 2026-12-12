-- Feature 015, T054: `gerar_lembretes(p_agora)` (contratos banco-rpc.md §1; spec, história 4). Só age entre 8h e 9h59 de São Paulo; uma vez por pessoa e evento
-- (a chave leva a data e a hora); respeita a escolha da pessoa e as respostas; nunca mexe em escalas nem respostas.
begin;
create extension if not exists pgtap with schema extensions;
select plan(30);

\ir fixtures/notificacoes_massa.inc

-- Escala E2 (ministério X), PUBLICADA, em 11/03/2027 às 19h: PX (confirmou), LX (não respondeu), REB (não respondeu), ENT (recusou) e PEN (conta pendente).
insert into public.escalas (id, ministerio_id, evento, data, horario, situacao) values
  ('00000000-0000-0000-0000-0000000e0002', pg_temp.mi('X'), 'Culto de março (teste)', '2027-03-11', '19:00', 'publicada');
insert into public.vagas_escala (id, escala_id, funcao_id, rotulo, perfil_id, ordem) values
  ('00000000-0000-0000-0000-0000000f0021', '00000000-0000-0000-0000-0000000e0002', '00000000-0000-0000-0000-0000000d0001', 'Voz 1', pg_temp.ator('PX'), 0),
  ('00000000-0000-0000-0000-0000000f0022', '00000000-0000-0000-0000-0000000e0002', '00000000-0000-0000-0000-0000000d0001', 'Voz 2', pg_temp.ator('LX'), 1),
  ('00000000-0000-0000-0000-0000000f0023', '00000000-0000-0000-0000-0000000e0002', '00000000-0000-0000-0000-0000000d0001', 'Voz 3', pg_temp.ator('REB'), 2),
  ('00000000-0000-0000-0000-0000000f0024', '00000000-0000-0000-0000-0000000e0002', '00000000-0000-0000-0000-0000000d0001', 'Voz 4', pg_temp.ator('ENT'), 3),
  ('00000000-0000-0000-0000-0000000f0025', '00000000-0000-0000-0000-0000000e0002', '00000000-0000-0000-0000-0000000d0001', 'Voz 5', pg_temp.ator('PEN'), 4);
insert into public.respostas_escala (escala_id, perfil_id, resposta) values
  ('00000000-0000-0000-0000-0000000e0002', pg_temp.ator('PX'), 'confirmado'),
  ('00000000-0000-0000-0000-0000000e0002', pg_temp.ator('ENT'), 'recusado');
-- Escolhas de lembrete: LX só "três dias antes", REB só "véspera"; os demais ficam no padrão (os dois).
insert into public.configuracoes_notificacao (perfil_id, lembrete_escala) values (pg_temp.ator('LX'), 'tres_dias'), (pg_temp.ator('REB'), 'vespera');
-- O gatilho de escala publicada já criou notificações; só interessam os lembretes.
delete from public.notificacoes;

create function pg_temp.lembretes(p_tipo text) returns bigint language sql as $$
  select count(*) from public.notificacoes a where a.tipo::text = p_tipo and a.escala_id = '00000000-0000-0000-0000-0000000e0002'
$$;
create function pg_temp.lembrete_de(p_ator text, p_tipo text) returns bigint language sql as $$
  select count(*) from public.notificacoes a where a.perfil_id = pg_temp.ator(p_ator) and a.tipo::text = p_tipo and a.escala_id = '00000000-0000-0000-0000-0000000e0002'
$$;
create function pg_temp.respostas_total() returns bigint language sql as $$ select count(*) from public.respostas_escala $$;
select set_config('teste.respostas', pg_temp.respostas_total()::text, true);

-- 1. Fora da janela de 8h às 9h59 (São Paulo) nada é gerado ------------------------------------------------------------------------------------
select is(public.gerar_lembretes('2027-03-08 07:59:00-03'), 0, '7h59: fora da janela, nada é gerado');
select is(public.gerar_lembretes('2027-03-08 10:00:00-03'), 0, '10h00: fora da janela, nada é gerado');
select is(public.gerar_lembretes('2027-03-08 20:00:00-03'), 0, '20h00: fora da janela, nada é gerado');
-- 11h30 em UTC é 8h30 em São Paulo: a janela é a de São Paulo, não a do servidor.
select is(public.gerar_lembretes('2027-03-08 11:30:00+00'), 1, '11h30 UTC (8h30 em São Paulo) está na janela');

-- 2. Três dias antes: só quem ainda não respondeu e escolheu esse lembrete ---------------------------------------------------------------------
select is(pg_temp.lembrete_de('LX', 'lembrete_escala_resposta'), 1::bigint, 'LX (não respondeu, escolheu "três dias antes") recebe "falta responder"');
select is(pg_temp.lembretes('lembrete_escala_resposta'), 1::bigint, 'só LX: PX confirmou, ENT recusou, REB escolheu só a véspera e PEN é conta pendente');
select is(public.gerar_lembretes('2027-03-08 09:59:00-03'), 0, '9h59 ainda é janela, mas repetir a rotina não duplica o lembrete');
select is(pg_temp.lembretes('lembrete_escala_resposta'), 1::bigint, 'continua um só');

-- 3. Véspera: quem não recusou e escolheu esse lembrete ---------------------------------------------------------------------------------------
select is(public.gerar_lembretes('2027-03-10 08:30:00-03'), 2, 'véspera gera 2 lembretes');
select is(pg_temp.lembrete_de('PX', 'lembrete_escala_vespera'), 1::bigint, 'PX (confirmou, padrão "os dois") recebe a véspera');
select is(pg_temp.lembrete_de('REB', 'lembrete_escala_vespera'), 1::bigint, 'REB (não respondeu, escolheu "véspera") recebe');
select is(pg_temp.lembrete_de('LX', 'lembrete_escala_vespera'), 0::bigint, 'LX escolheu só "três dias antes": sem véspera');
select is(pg_temp.lembrete_de('ENT', 'lembrete_escala_vespera'), 0::bigint, 'ENT recusou a escala: sem véspera');
select is(pg_temp.lembrete_de('PEN', 'lembrete_escala_vespera'), 0::bigint, 'conta pendente não recebe');
select is(public.gerar_lembretes('2027-03-10 08:45:00-03'), 0, 'repetir a rotina no mesmo dia não duplica');
select is((select dados from public.notificacoes where perfil_id = pg_temp.ator('PX') and tipo = 'lembrete_escala_vespera'),
          '{"evento":"Culto de março (teste)","data":"2027-03-11","horario":"19:00"}'::jsonb, 'o lembrete guarda só evento, data e horário');

-- 4. Editar sem mudar a data não gera lembrete novo; mudar a data gera para a nova data ------------------------------------------------------------
update public.escalas set observacao = 'ajuste', atualizada_em = now() where id = '00000000-0000-0000-0000-0000000e0002';
select is(public.gerar_lembretes('2027-03-10 09:00:00-03'), 0, 'salvar a escala sem mudar a data não gera lembrete novo');
update public.escalas set data = '2027-03-12' where id = '00000000-0000-0000-0000-0000000e0002';
select is(public.gerar_lembretes('2027-03-11 08:30:00-03'), 2, 'com a data nova, a véspera nova (11/03) gera de novo para PX e REB');
select is(public.gerar_lembretes('2027-03-09 08:30:00-03'), 1, 'e o "três dias antes" da data nova (09/03) gera de novo para LX');
select is(pg_temp.lembrete_de('PX', 'lembrete_escala_vespera'), 2::bigint, 'PX tem um lembrete para cada data');

-- 5. Escala cancelada, em rascunho ou já passada não gera lembrete ------------------------------------------------------------------------------
update public.escalas set situacao = 'cancelada' where id = '00000000-0000-0000-0000-0000000e0002';
update public.escalas set data = '2027-03-13' where id = '00000000-0000-0000-0000-0000000e0002';
select is(public.gerar_lembretes('2027-03-12 08:30:00-03'), 0, 'escala cancelada não gera lembrete');
update public.escalas set situacao = 'rascunho' where id = '00000000-0000-0000-0000-0000000e0002';
select is(public.gerar_lembretes('2027-03-12 08:30:00-03'), 0, 'escala em rascunho não gera lembrete');
update public.escalas set situacao = 'publicada', data = '2027-03-01' where id = '00000000-0000-0000-0000-0000000e0002';
select is(public.gerar_lembretes('2027-03-12 08:30:00-03'), 0, 'escala que já passou não gera lembrete');

-- 6. Consulta de disponibilidade: dois dias antes do prazo, só quem não respondeu -------------------------------------------------------------
insert into public.consultas_disponibilidade (id, ministerio_id, titulo, prazo, criada_por) values
  ('00000000-0000-0000-0000-0000000a0002', pg_temp.mi('X'), 'Consulta de abril (teste)', '2027-03-15', pg_temp.ator('LX')),
  ('00000000-0000-0000-0000-0000000a0003', pg_temp.mi('X'), 'Consulta sem prazo (teste)', null, pg_temp.ator('LX'));
insert into public.datas_consulta (id, consulta_id, ministerio_id, data) values
  ('00000000-0000-0000-0000-0000000a1002', '00000000-0000-0000-0000-0000000a0002', pg_temp.mi('X'), '2027-04-02');
insert into public.respostas_disponibilidade (data_id, perfil_id, resposta) values ('00000000-0000-0000-0000-0000000a1002', pg_temp.ator('PX'), 'disponivel');
delete from public.notificacoes;
select is(public.gerar_lembretes('2027-03-12 08:30:00-03'), 0, 'três dias antes do prazo ainda não gera lembrete da consulta');
select is(public.gerar_lembretes('2027-03-13 08:30:00-03'), 4, 'dois dias antes do prazo gera para quem não respondeu (LX, LXY, REB e ENT)');
select is((select count(*) from public.notificacoes where tipo = 'lembrete_consulta_prazo' and perfil_id in (pg_temp.ator('PX'), pg_temp.ator('PEN'), pg_temp.ator('REC'))),
          0::bigint, 'quem respondeu, conta pendente e conta sem acesso não recebem');
select is(public.gerar_lembretes('2027-03-13 09:15:00-03'), 0, 'repetir a rotina não duplica o lembrete da consulta');
select is((select count(*) from public.notificacoes where consulta_id = '00000000-0000-0000-0000-0000000a0003'), 0::bigint, 'consulta sem prazo não gera lembrete');

-- 7. Lembretes nunca alteram escalas nem respostas; só o dono do banco executa ----------------------------------------------------------------------
select is(pg_temp.respostas_total()::text, current_setting('teste.respostas'), 'nenhuma resposta foi criada, mudada ou apagada');
select pg_temp.como('PX');
select throws_ok($q$select public.gerar_lembretes()$q$, '42501', null, 'pessoa logada não executa a rotina de lembretes');

select * from finish();
rollback;
