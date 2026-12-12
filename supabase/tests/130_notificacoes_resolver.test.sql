-- Feature 015, T019: quando a pessoa age, as notificações que pedem ação ficam "resolvidos" (contratos banco-rpc.md §3, linhas "resolve"). Só os da própria pessoa,
-- só do mesmo conteúdo e só de tipos que pedem ação.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

\ir fixtures/notificacoes_massa.inc

create function pg_temp.resolvido(p_id text) returns boolean language sql as $$
  select resolvido_em is not null from public.notificacoes where id = ('00000000-0000-0000-0000-0000000' || p_id)::uuid
$$;

-- Notificações de escala (E1) de PX e de LX; um de tipo que não pede ação.
insert into public.notificacoes (id, perfil_id, categoria, tipo, dados, link, escala_id, chave) values
  ('00000000-0000-0000-0000-0000000ab001', pg_temp.ator('PX'), 'escalas_trocas', 'escala_incluida', '{}', '/minhas-escalas', '00000000-0000-0000-0000-0000000e0001', 'r:1'),
  ('00000000-0000-0000-0000-0000000ab002', pg_temp.ator('PX'), 'escalas_trocas', 'escala_alterada', '{}', '/minhas-escalas', '00000000-0000-0000-0000-0000000e0001', 'r:2'),
  ('00000000-0000-0000-0000-0000000ab003', pg_temp.ator('PX'), 'escalas_trocas', 'lembrete_escala_resposta', '{}', '/minhas-escalas', '00000000-0000-0000-0000-0000000e0001', 'r:3'),
  ('00000000-0000-0000-0000-0000000ab004', pg_temp.ator('PX'), 'escalas_trocas', 'escala_cancelada', '{}', '/minhas-escalas', '00000000-0000-0000-0000-0000000e0001', 'r:4'),
  ('00000000-0000-0000-0000-0000000ab005', pg_temp.ator('LX'), 'escalas_trocas', 'escala_incluida', '{}', '/minhas-escalas', '00000000-0000-0000-0000-0000000e0001', 'r:5');

-- 1. Responder a escala ---------------------------------------------------------------------------------------------------------------------------
update public.respostas_escala set resposta = 'recusado', motivo = 'Viagem' where escala_id = '00000000-0000-0000-0000-0000000e0001' and perfil_id = pg_temp.ator('PX');
select ok(pg_temp.resolvido('ab001'), 'responder resolve "escala incluída"');
select ok(pg_temp.resolvido('ab002'), 'responder resolve "escala alterada"');
select ok(pg_temp.resolvido('ab003'), 'responder resolve o lembrete de falta de resposta');
select ok(not pg_temp.resolvido('ab004'), 'notificacao que não pede ação nunca fica resolvido');
select ok(not pg_temp.resolvido('ab005'), 'o notificacao de outra pessoa na mesma escala não é resolvido');

-- 2. Pedido de troca ------------------------------------------------------------------------------------------------------------------------------
-- O pedido da massa: PX pediu a LX (aguardando_indicada). ADM aparece como quem decide.
insert into public.notificacoes (id, perfil_id, categoria, tipo, dados, link, pedido_troca_id, chave)
select '00000000-0000-0000-0000-0000000ab006', pg_temp.ator('LX'), 'escalas_trocas', 'troca_pedida', '{}', '/minhas-escalas', t.id, 'r:6' from public.pedidos_troca t;
insert into public.notificacoes (id, perfil_id, categoria, tipo, dados, link, pedido_troca_id, chave)
select '00000000-0000-0000-0000-0000000ab007', pg_temp.ator('ADM'), 'escalas_trocas', 'troca_para_aprovar', '{}', '/minhas-escalas', t.id, 'r:7' from public.pedidos_troca t;
update public.pedidos_troca set situacao = 'aguardando_lider', respondido_em = now();
select ok(pg_temp.resolvido('ab006'), 'a indicada aceitar resolve "troca pedida"');
select ok(not pg_temp.resolvido('ab007'), 'ainda falta o líder: "troca para aprovar" continua aberto');
update public.pedidos_troca set situacao = 'aprovado', decidido_em = now();
select ok(pg_temp.resolvido('ab007'), 'o líder decidir resolve "troca para aprovar"');

-- 3. Consulta de disponibilidade ----------------------------------------------------------------------------------------------------------------
insert into public.notificacoes (id, perfil_id, categoria, tipo, dados, link, consulta_id, chave) values
  ('00000000-0000-0000-0000-0000000ab008', pg_temp.ator('LX'), 'disponibilidade', 'consulta_aberta', '{}', '/disponibilidade', '00000000-0000-0000-0000-0000000a0001', 'r:8'),
  ('00000000-0000-0000-0000-0000000ab009', pg_temp.ator('LX'), 'disponibilidade', 'lembrete_consulta_prazo', '{}', '/disponibilidade', '00000000-0000-0000-0000-0000000a0001', 'r:9'),
  ('00000000-0000-0000-0000-0000000ab010', pg_temp.ator('PX'), 'disponibilidade', 'consulta_aberta', '{}', '/disponibilidade', '00000000-0000-0000-0000-0000000a0001', 'r:10');
-- O líder preenche pela pessoa (preenchida_por): vale do mesmo jeito para a dona da resposta.
insert into public.respostas_disponibilidade (data_id, perfil_id, resposta, preenchida_por)
values ('00000000-0000-0000-0000-0000000a1001', pg_temp.ator('LX'), 'indisponivel', pg_temp.ator('ADM'));
select ok(pg_temp.resolvido('ab008'), 'responder resolve "consulta aberta"');
select ok(pg_temp.resolvido('ab009'), 'responder resolve o lembrete de prazo');
select ok(not pg_temp.resolvido('ab010'), 'o notificacao de outra pessoa na mesma consulta não é resolvido');

-- 4. Resolver é idempotente e não apaga a leitura -------------------------------------------------------------------------------------------------
update public.notificacoes set lido_em = '2026-12-01 10:00+00' where id = '00000000-0000-0000-0000-0000000ab001';
update public.respostas_escala set resposta = 'confirmado' where escala_id = '00000000-0000-0000-0000-0000000e0001' and perfil_id = pg_temp.ator('PX');
select is((select lido_em from public.notificacoes where id = '00000000-0000-0000-0000-0000000ab001'), '2026-12-01 10:00+00'::timestamptz, 'resolver não mexe em lido_em');
select is((select count(*) from public.notificacoes where resolvido_em is not null and tipo::text in ('escala_cancelada', 'informativo_novo', 'estudo_novo')), 0::bigint,
          'nenhum notificacao de tipo que não pede ação fica resolvido');

select * from finish();
rollback;
