-- Feature 015, T055: `limpar_notificacoes_antigos(p_agora)` apaga notificações com mais de 90 dias (e as entregas deles) e entregas enviadas há mais de 7 dias.
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

\ir fixtures/notificacoes_massa.inc

insert into public.notificacoes (id, perfil_id, categoria, tipo, dados, link, chave, criado_em) values
  ('00000000-0000-0000-0000-0000000cc001', pg_temp.ator('PX'), 'informativos', 'informativo_novo', '{}', '/informativos', 'lp:velho',   '2026-09-01 10:00-03'),
  ('00000000-0000-0000-0000-0000000cc002', pg_temp.ator('PX'), 'informativos', 'informativo_novo', '{}', '/informativos', 'lp:limite',  '2026-09-09 12:00-03'),
  ('00000000-0000-0000-0000-0000000cc003', pg_temp.ator('PX'), 'informativos', 'informativo_novo', '{}', '/informativos', 'lp:novo',    '2026-12-01 10:00-03'),
  ('00000000-0000-0000-0000-0000000cc004', pg_temp.ator('LX'), 'informativos', 'informativo_novo', '{}', '/informativos', 'lp:velho-lx', '2026-08-01 10:00-03');
insert into public.entregas_notificacao (notificacao_id, canal, enviar_apos, enviada_em) values
  ('00000000-0000-0000-0000-0000000cc001', 'aparelho', '2026-09-01 10:00-03', null),
  ('00000000-0000-0000-0000-0000000cc003', 'aparelho', '2026-12-05 10:00-03', '2026-12-05 10:02-03');

-- Hoje (para o teste) é 09/12/2026 12:00 em São Paulo: 90 dias antes é 10/09/2026 12:00.
select is(public.limpar_notificacoes_antigos('2026-12-09 12:00:00-03'), 3, 'apaga 3 notificacoes: os com mais de 90 dias');
select is((select count(*) from public.notificacoes where id in ('00000000-0000-0000-0000-0000000cc001', '00000000-0000-0000-0000-0000000cc004')), 0::bigint, 'os notificacoes velhos sumiram');
select is((select count(*) from public.notificacoes where id = '00000000-0000-0000-0000-0000000cc002'), 0::bigint, 'o de 9 de setembro (91 dias) também');
select is((select count(*) from public.notificacoes where id = '00000000-0000-0000-0000-0000000cc003'), 1::bigint, 'o notificacao recente continua');
select is((select count(*) from public.entregas_notificacao where notificacao_id = '00000000-0000-0000-0000-0000000cc001'), 0::bigint, 'a entrega do notificacao apagado foi junto');

-- Entrega enviada há mais de 7 dias sai; a recente fica ----------------------------------------------------------------------------------------
select is((select count(*) from public.entregas_notificacao where notificacao_id = '00000000-0000-0000-0000-0000000cc003'), 1::bigint, 'entrega enviada há 4 dias continua');
select is(public.limpar_notificacoes_antigos('2026-12-09 12:00:00-03'), 0, 'rodar de novo não apaga mais nada');
select public.limpar_notificacoes_antigos('2026-12-20 12:00:00-03');
select is((select count(*) from public.entregas_notificacao where notificacao_id = '00000000-0000-0000-0000-0000000cc003'), 0::bigint, 'entrega enviada há mais de 7 dias é apagada (o notificacao continua)');
select pg_temp.como('PX');
select throws_ok($q$select public.limpar_notificacoes_antigos()$q$, '42501', null, 'pessoa logada não executa a limpeza');

select * from finish();
rollback;
