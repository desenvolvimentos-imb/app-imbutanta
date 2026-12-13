-- Feature 015, T032: notificações de ESCALA criados por gatilho (contratos banco-rpc.md §3; spec, história 2, cenários 1 a 3, 12 e 13; sabotagem 5).
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

\ir fixtures/notificacoes_massa.inc

-- Escala E2 do ministério X, ainda RASCUNHO, com PX, REB e PEN (conta pendente) nas vagas. A função `Voz` (d0001) já existe na massa.
insert into public.escalas (id, ministerio_id, evento, data, horario, situacao) values
  ('00000000-0000-0000-0000-0000000e0002', pg_temp.mi('X'), 'Culto de Natal (teste)', '2026-12-24', '19:00', 'rascunho');
insert into public.vagas_escala (id, escala_id, funcao_id, rotulo, perfil_id, ordem) values
  ('00000000-0000-0000-0000-0000000f0011', '00000000-0000-0000-0000-0000000e0002', '00000000-0000-0000-0000-0000000d0001', 'Voz 1', pg_temp.ator('PX'), 0),
  ('00000000-0000-0000-0000-0000000f0012', '00000000-0000-0000-0000-0000000e0002', '00000000-0000-0000-0000-0000000d0001', 'Voz 2', pg_temp.ator('REB'), 1),
  ('00000000-0000-0000-0000-0000000f0013', '00000000-0000-0000-0000-0000000e0002', '00000000-0000-0000-0000-0000000d0001', 'Voz 3', pg_temp.ator('PEN'), 2);

-- 1. Rascunho nunca avisa -----------------------------------------------------------------------------------------------------------------------
update public.escalas set observacao = 'ajuste' where id = '00000000-0000-0000-0000-0000000e0002';
select is(pg_temp.notificacoes_tipo('escala_incluida'), 0::bigint, 'escala em rascunho não gera notificacao (nem ao escalar nem ao editar)');

-- 2. Publicar avisa quem está nas vagas ------------------------------------------------------------------------------------------------------------
update public.escalas set situacao = 'publicada' where id = '00000000-0000-0000-0000-0000000e0002';
select is(pg_temp.notificacoes_de('PX', 'escala_incluida'), 1::bigint, 'publicar avisa PX');
select is(pg_temp.notificacoes_de('REB', 'escala_incluida'), 1::bigint, 'publicar avisa REB');
select is(pg_temp.notificacoes_de('PEN', 'escala_incluida'), 0::bigint, 'conta pendente nas vagas não recebe');
select is(pg_temp.notificacoes_de('LX', 'escala_incluida'), 0::bigint, 'quem não está nas vagas não recebe');
select is((select dados from public.notificacoes where perfil_id = pg_temp.ator('PX') and tipo = 'escala_incluida'),
          '{"evento":"Culto de Natal (teste)","data":"2026-12-24","horario":"19:00"}'::jsonb, 'o notificacao guarda só evento, data e horário');
select is((select link from public.notificacoes where perfil_id = pg_temp.ator('PX') and tipo = 'escala_incluida'), '/minhas-escalas', 'o notificacao leva às escalas da pessoa');
select is((select ministerio_id from public.notificacoes where perfil_id = pg_temp.ator('PX') and tipo = 'escala_incluida'), pg_temp.mi('X'), 'o notificacao é do ministério da escala (some se a pessoa sair dele)');

-- 3. Salvar sem mudar data ou horário não avisa; mudar avisa ---------------------------------------------------------------------------------
update public.escalas set observacao = 'outro ajuste', atualizada_em = now() where id = '00000000-0000-0000-0000-0000000e0002';
select is(pg_temp.notificacoes_tipo('escala_alterada'), 0::bigint, 'salvar sem mudar data ou horário não avisa');
update public.escalas set data = '2026-12-25' where id = '00000000-0000-0000-0000-0000000e0002';
select is(pg_temp.notificacoes_de('PX', 'escala_alterada'), 1::bigint, 'mudar a data avisa PX');
select is(pg_temp.notificacoes_de('REB', 'escala_alterada'), 1::bigint, 'mudar a data avisa REB');
update public.escalas set horario = '20:00' where id = '00000000-0000-0000-0000-0000000e0002';
select is(pg_temp.notificacoes_de('PX', 'escala_alterada'), 2::bigint, 'mudar o horário avisa de novo (outro acontecimento)');
update public.escalas set data = '2026-12-25', horario = '20:00' where id = '00000000-0000-0000-0000-0000000e0002';
select is(pg_temp.notificacoes_de('PX', 'escala_alterada'), 2::bigint, 'regravar a mesma data e hora não avisa');

-- 4. Incluir e retirar pessoas depois de publicada ----------------------------------------------------------------------------------------------
insert into public.vagas_escala (id, escala_id, funcao_id, rotulo, perfil_id, ordem) values
  ('00000000-0000-0000-0000-0000000f0014', '00000000-0000-0000-0000-0000000e0002', '00000000-0000-0000-0000-0000000d0001', 'Voz 4', pg_temp.ator('ENT'), 3);
select is(pg_temp.notificacoes_de('ENT', 'escala_incluida'), 1::bigint, 'incluir uma pessoa depois de publicada avisa só ela');
select is(pg_temp.notificacoes_tipo('escala_incluida'), 3::bigint, 'ninguém mais foi avisado da inclusão (PX, REB e ENT)');
update public.vagas_escala set perfil_id = null where id = '00000000-0000-0000-0000-0000000f0012';
select is(pg_temp.notificacoes_de('REB', 'escala_retirada'), 1::bigint, 'tirar a pessoa da vaga avisa a retirada');
delete from public.vagas_escala where id = '00000000-0000-0000-0000-0000000f0014';
select is(pg_temp.notificacoes_de('ENT', 'escala_retirada'), 1::bigint, 'excluir a vaga da pessoa também avisa a retirada');
-- Quem continua em outra vaga da mesma escala não saiu dela.
insert into public.vagas_escala (id, escala_id, funcao_id, rotulo, perfil_id, ordem) values
  ('00000000-0000-0000-0000-0000000f0015', '00000000-0000-0000-0000-0000000e0002', '00000000-0000-0000-0000-0000000d0001', 'Voz 5', pg_temp.ator('PX'), 4);
delete from public.vagas_escala where id = '00000000-0000-0000-0000-0000000f0015';
select is(pg_temp.notificacoes_de('PX', 'escala_retirada'), 0::bigint, 'quem continua em outra vaga da escala não recebe notificacao de retirada');
-- Quem saiu do ministério e teve a vaga liberada não recebe notificação de retirada.
delete from public.participacoes_ministerio where perfil_id = pg_temp.ator('PX') and ministerio_id = pg_temp.mi('X');
select is(pg_temp.notificacoes_de('PX', 'escala_retirada'), 0::bigint, 'quem saiu do ministério não recebe notificacao de retirada da vaga liberada');

-- 5. Cancelar avisa quem está nas vagas -------------------------------------------------------------------------------------------------------------
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values (pg_temp.mi('X'), pg_temp.ator('PX'), 'participante');
insert into public.vagas_escala (id, escala_id, funcao_id, rotulo, perfil_id, ordem) values
  ('00000000-0000-0000-0000-0000000f0016', '00000000-0000-0000-0000-0000000e0002', '00000000-0000-0000-0000-0000000d0001', 'Voz 6', pg_temp.ator('PX'), 5);
update public.escalas set situacao = 'cancelada', cancelada_em = now() where id = '00000000-0000-0000-0000-0000000e0002';
select is(pg_temp.notificacoes_de('PX', 'escala_cancelada'), 1::bigint, 'cancelar avisa quem está nas vagas');
select is(pg_temp.notificacoes_de('REB', 'escala_cancelada'), 0::bigint, 'quem já tinha saído da escala não recebe o cancelamento');

-- 6. Quem agiu nunca recebe notificação dele mesmo -------------------------------------------------------------------------------------------------------
insert into public.escalas (id, ministerio_id, evento, data, horario, situacao) values
  ('00000000-0000-0000-0000-0000000e0003', pg_temp.mi('X'), 'Culto da família (teste)', '2026-12-27', '10:00', 'rascunho');
insert into public.vagas_escala (id, escala_id, funcao_id, rotulo, perfil_id, ordem) values
  ('00000000-0000-0000-0000-0000000f0021', '00000000-0000-0000-0000-0000000e0003', '00000000-0000-0000-0000-0000000d0001', 'Voz 1', pg_temp.ator('LX'), 0),
  ('00000000-0000-0000-0000-0000000f0022', '00000000-0000-0000-0000-0000000e0003', '00000000-0000-0000-0000-0000000d0001', 'Voz 2', pg_temp.ator('ENT'), 1);
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.ator('LX'))::text, true);
update public.escalas set situacao = 'publicada' where id = '00000000-0000-0000-0000-0000000e0003';
select set_config('request.jwt.claims', '', true);
select is(pg_temp.notificacoes_de('LX', 'escala_incluida'), 0::bigint, 'o líder que publicou não recebe notificacao da própria ação');
select is((select count(*) from public.notificacoes where perfil_id = pg_temp.ator('ENT') and tipo = 'escala_incluida' and escala_id = '00000000-0000-0000-0000-0000000e0003'), 1::bigint, 'a outra pessoa da escala recebe');

-- 7. Publicar duas vezes (ou voltar a publicada) não repete a notificação ---------------------------------------------------------------------------
update public.escalas set situacao = 'rascunho' where id = '00000000-0000-0000-0000-0000000e0003';
update public.escalas set situacao = 'publicada' where id = '00000000-0000-0000-0000-0000000e0003';
select is((select count(*) from public.notificacoes where perfil_id = pg_temp.ator('ENT') and tipo = 'escala_incluida' and escala_id = '00000000-0000-0000-0000-0000000e0003'), 1::bigint, 'publicar de novo não repete o notificacao da mesma escala');

select * from finish();
rollback;
