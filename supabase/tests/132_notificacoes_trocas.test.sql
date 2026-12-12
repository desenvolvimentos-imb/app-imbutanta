-- Feature 015, T033: notificações de PEDIDO DE TROCA criados por gatilho (contratos banco-rpc.md §3; spec, história 2, cenários 4 a 6; D5).
begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

\ir fixtures/notificacoes_massa.inc

-- Escala E5 publicada do ministério X: PX na vaga 1 e REB na vaga 2. ENT e PX são participantes que podem ser indicados.
insert into public.escalas (id, ministerio_id, evento, data, horario, situacao) values
  ('00000000-0000-0000-0000-0000000e0005', pg_temp.mi('X'), 'Culto de teste (trocas)', '2026-12-22', '19:00', 'publicada');
insert into public.vagas_escala (id, escala_id, funcao_id, rotulo, perfil_id, ordem) values
  ('00000000-0000-0000-0000-0000000f0051', '00000000-0000-0000-0000-0000000e0005', '00000000-0000-0000-0000-0000000d0001', 'Voz 1', pg_temp.ator('PX'), 0),
  ('00000000-0000-0000-0000-0000000f0052', '00000000-0000-0000-0000-0000000e0005', '00000000-0000-0000-0000-0000000d0001', 'Voz 2', pg_temp.ator('REB'), 1);
delete from public.notificacoes;
delete from public.entregas_notificacao;

-- 1. O pedido avisa a pessoa indicada ---------------------------------------------------------------------------------------------------------------
insert into public.pedidos_troca (id, vaga_id, escala_id, solicitante_id, indicada_id, situacao) values
  ('00000000-0000-0000-0000-0000000d1001', '00000000-0000-0000-0000-0000000f0051', '00000000-0000-0000-0000-0000000e0005', pg_temp.ator('PX'), pg_temp.ator('ENT'), 'aguardando_indicada');
select is(pg_temp.notificacoes_de('ENT', 'troca_pedida'), 1::bigint, 'o pedido avisa a pessoa indicada');
select is(pg_temp.notificacoes_de('PX'), 0::bigint, 'quem pediu não recebe notificacao do próprio pedido');
select is((select link from public.notificacoes where perfil_id = pg_temp.ator('ENT') and tipo = 'troca_pedida'), '/pedidos-de-troca', 'o notificacao leva aos pedidos de troca');

-- 2. A indicada aceita: avisa quem pediu e quem decide ----------------------------------------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.ator('ENT'))::text, true);
update public.pedidos_troca set situacao = 'aguardando_lider', respondido_em = now() where id = '00000000-0000-0000-0000-0000000d1001';
select set_config('request.jwt.claims', '', true);
select is(pg_temp.notificacoes_de('PX', 'troca_resultado'), 1::bigint, 'o aceite avisa quem pediu');
select is(pg_temp.notificacoes_de('LX', 'troca_para_aprovar'), 1::bigint, 'o aceite avisa o líder do ministério');
select is(pg_temp.notificacoes_de('LXY', 'troca_para_aprovar'), 1::bigint, 'o aceite avisa o outro líder do ministério');
select is(pg_temp.notificacoes_de('ADM', 'troca_para_aprovar'), 1::bigint, 'o aceite avisa o administrador');
select is(pg_temp.notificacoes_de('LY', 'troca_para_aprovar'), 0::bigint, 'líder de outro ministério não recebe');
select is(pg_temp.notificacoes_de('REC', 'troca_para_aprovar'), 0::bigint, 'líder sem acesso não recebe');
select is(pg_temp.notificacoes_de('ENT'), 1::bigint, 'quem aceitou não recebe notificacao da própria ação');
select is((select ministerio_id from public.notificacoes where perfil_id = pg_temp.ator('ADM') and tipo = 'troca_para_aprovar'), null::uuid,
          'o notificacao de quem decide não depende de participar do ministério (administrador o vê)');

-- 3. O líder aprova: a vaga muda ANTES de o pedido virar "aprovado" (como na função de aprovação) -----------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.ator('LX'))::text, true);
update public.vagas_escala set perfil_id = pg_temp.ator('ENT') where id = '00000000-0000-0000-0000-0000000f0051';
update public.pedidos_troca set situacao = 'aprovado', decidido_por = pg_temp.ator('LX'), decidido_em = now() where id = '00000000-0000-0000-0000-0000000d1001';
select set_config('request.jwt.claims', '', true);
select is(pg_temp.notificacoes_de('PX', 'escala_retirada'), 0::bigint, 'troca aprovada NÃO gera notificacao de retirada para quem pediu');
select is(pg_temp.notificacoes_de('PX', 'troca_resultado'), 2::bigint, 'quem pediu recebe o resultado (aceite e aprovação)');
select is(pg_temp.notificacoes_de('ENT', 'escala_incluida'), 1::bigint, 'a indicada recebe "você foi escalada"');
select is(pg_temp.notificacoes_de('LX', 'troca_resultado'), 0::bigint, 'o líder que decidiu não recebe notificacao da própria decisão');

-- 4. Recusa pela indicada -----------------------------------------------------------------------------------------------------------------------------
insert into public.pedidos_troca (id, vaga_id, escala_id, solicitante_id, indicada_id, situacao) values
  ('00000000-0000-0000-0000-0000000d1002', '00000000-0000-0000-0000-0000000f0052', '00000000-0000-0000-0000-0000000e0005', pg_temp.ator('REB'), pg_temp.ator('PX'), 'aguardando_indicada');
update public.pedidos_troca set situacao = 'recusado_indicada', respondido_em = now(), decidido_em = now() where id = '00000000-0000-0000-0000-0000000d1002';
select is(pg_temp.notificacoes_de('REB', 'troca_resultado'), 1::bigint, 'a recusa da indicada avisa quem pediu');
select is(pg_temp.notificacoes_de('LX', 'troca_para_aprovar'), 1::bigint, 'recusa da indicada não chama o líder');

-- 5. Recusa pelo líder ----------------------------------------------------------------------------------------------------------------------------------
insert into public.pedidos_troca (id, vaga_id, escala_id, solicitante_id, indicada_id, situacao) values
  ('00000000-0000-0000-0000-0000000d1003', '00000000-0000-0000-0000-0000000f0052', '00000000-0000-0000-0000-0000000e0005', pg_temp.ator('REB'), pg_temp.ator('PX'), 'aguardando_indicada');
update public.pedidos_troca set situacao = 'aguardando_lider', respondido_em = now() where id = '00000000-0000-0000-0000-0000000d1003';
update public.pedidos_troca set situacao = 'recusado_lider', decidido_em = now() where id = '00000000-0000-0000-0000-0000000d1003';
select is(pg_temp.notificacoes_de('REB', 'troca_resultado'), 3::bigint, 'a recusa do líder avisa quem pediu (recusa da indicada, aceite e recusa do líder)');

-- 6. Cancelado e sem efeito não avisam ------------------------------------------------------------------------------------------------------------------
insert into public.pedidos_troca (id, vaga_id, escala_id, solicitante_id, indicada_id, situacao) values
  ('00000000-0000-0000-0000-0000000d1004', '00000000-0000-0000-0000-0000000f0052', '00000000-0000-0000-0000-0000000e0005', pg_temp.ator('REB'), pg_temp.ator('PX'), 'aguardando_indicada');
select count(*) as antes from public.notificacoes \gset
update public.pedidos_troca set situacao = 'cancelado', decidido_em = now() where id = '00000000-0000-0000-0000-0000000d1004';
select is((select count(*) from public.notificacoes), :antes::bigint, 'pedido cancelado não gera notificacao');
insert into public.pedidos_troca (id, vaga_id, escala_id, solicitante_id, indicada_id, situacao) values
  ('00000000-0000-0000-0000-0000000d1005', '00000000-0000-0000-0000-0000000f0052', '00000000-0000-0000-0000-0000000e0005', pg_temp.ator('REB'), pg_temp.ator('PX'), 'aguardando_indicada');
select count(*) as antes2 from public.notificacoes \gset
update public.pedidos_troca set situacao = 'sem_efeito', decidido_em = now() where id = '00000000-0000-0000-0000-0000000d1005';
select is((select count(*) from public.notificacoes), :antes2::bigint, 'pedido sem efeito não gera notificacao');

-- 7. Sem a exceção, tirar a pessoa da vaga é retirada comum ------------------------------------------------------------------------------------------
update public.vagas_escala set perfil_id = null where id = '00000000-0000-0000-0000-0000000f0052';
select is(pg_temp.notificacoes_de('REB', 'escala_retirada'), 1::bigint, 'sem pedido de troca pendente, tirar a pessoa da vaga é retirada');

select * from finish();
rollback;
