-- Feature 015, T070: reserva das entregas no aparelho (contratos banco-rpc.md §1 e envio-aparelho.md; RF-035 a RF-040; sabotagem 8). Quem chama é só o servidor de envio
-- (service_role). Cada entrega sai UMA vez; o silêncio de 22h às 7h adia; aparelho novo não recebe notificação antiga; só aparelhos ativos de contas aprovadas.
begin;
create extension if not exists pgtap with schema extensions;
select plan(27);

\ir fixtures/notificacoes_massa.inc

-- Relógio controlado (volta com o rollback do teste).
create function pg_temp.relogio(p_instante text) returns void language plpgsql as $$
begin
  execute format('create or replace function public.agora_sp() returns timestamptz language sql stable as $f$ select %L::timestamptz $f$', p_instante);
end $$;

select pg_temp.relogio('2026-12-10 12:00:00-03');

-- PX tem um aparelho ativo, um desativado e um que será ativado DEPOIS da notificação; LX tem um ativo.
insert into public.aparelhos_notificacao (id, perfil_id, nome, endpoint, chave_p256dh, chave_auth, estado, ativado_em) values
  ('00000000-0000-0000-0000-0000000d1001', pg_temp.ator('PX'), 'PX ativo',      'https://push.teste.local/px-ativo', 'p', 'a', 'ativo',      '2026-12-01 10:00-03'),
  ('00000000-0000-0000-0000-0000000d1002', pg_temp.ator('PX'), 'PX desativado', 'https://push.teste.local/px-off',   'p', 'a', 'desativado', '2026-12-01 10:00-03'),
  ('00000000-0000-0000-0000-0000000d1003', pg_temp.ator('PX'), 'PX novo',       'https://push.teste.local/px-novo',  'p', 'a', 'ativo',      '2026-12-10 13:00-03'),
  ('00000000-0000-0000-0000-0000000d1004', pg_temp.ator('LX'), 'LX ativo',      'https://push.teste.local/lx-ativo', 'p', 'a', 'ativo',      '2026-12-01 10:00-03');

-- Notificações criadas pelo caminho de verdade (`criar_notificacao`): PX e LX recebem um de escala; PEN (pendente) e REC (sem acesso) não geram nada; informativo não vai ao aparelho por padrão.
select public.criar_notificacao(pg_temp.ator('PX'), 'escala_incluida', '{"evento":"Culto"}', '/minhas-escalas', 'e:px');
select public.criar_notificacao(pg_temp.ator('LX'), 'troca_pedida', '{}', '/minhas-escalas', 'e:lx');
select public.criar_notificacao(pg_temp.ator('PEN'), 'escala_incluida', '{}', '/minhas-escalas', 'e:pen');
select public.criar_notificacao(pg_temp.ator('REC'), 'escala_incluida', '{}', '/minhas-escalas', 'e:rec');
select public.criar_notificacao(pg_temp.ator('PX'), 'informativo_novo', '{"titulo":"Retiro de março"}', '/informativos', 'e:inf');
select is((select count(*) from public.entregas_notificacao), 2::bigint, 'só os notificacoes de quem tem acesso e de categoria ligada no aparelho geram entrega');

-- 1. Permissões: só o servidor de envio -----------------------------------------------------------------------------------------------------------------------
select pg_temp.como('PX');
select throws_ok($$select * from public.reservar_entregas_notificacao(10)$$, '42501', null, 'pessoa logada não reserva entregas');
select throws_ok($$select public.remover_aparelhos_inalcancaveis(array[gen_random_uuid()])$$, '42501', null, 'pessoa logada não remove aparelhos');
select pg_temp.como('ANO');
select throws_ok($$select * from public.reservar_entregas_notificacao(10)$$, '42501', null, 'visitante não reserva entregas');
select throws_ok($$select public.remover_aparelhos_inalcancaveis(array[gen_random_uuid()])$$, '42501', null, 'visitante não remove aparelhos');
reset role;

-- 2. Reserva: só o necessário para enviar, uma vez ---------------------------------------------------------------------------------------------------------------
set local role service_role;
create temp table reserva1 as select * from public.reservar_entregas_notificacao(50);
grant select on reserva1 to public;
reset role;
select is((select array_agg(c order by c) from (select column_name::text c from information_schema.columns where table_name = 'reserva1' and table_schema like 'pg_temp%') x),
          array['aparelho_id', 'notificacao_id', 'chave_auth', 'chave_p256dh', 'endpoint', 'tipo'], 'devolve só o tipo, o notificacao e os dados do aparelho (sem título, dados nem mensagem)');
select is((select count(*) from reserva1 where notificacao_id = (select id from public.notificacoes where chave = 'e:px')), 1::bigint, 'o notificacao de PX vai só ao aparelho ativo antigo (o desativado e o novo não)');
select is((select aparelho_id from reserva1 where notificacao_id = (select id from public.notificacoes where chave = 'e:px')), '00000000-0000-0000-0000-0000000d1001'::uuid, 'e é o aparelho certo');
select is((select count(*) from reserva1 where notificacao_id = (select id from public.notificacoes where chave = 'e:lx')), 1::bigint, 'o notificacao de LX vai ao aparelho dele');
select is((select count(*) from reserva1), 2::bigint, 'no total, duas entregas a dois aparelhos');
select is((select tipo::text from reserva1 where notificacao_id = (select id from public.notificacoes where chave = 'e:lx')), 'troca_pedida', 'com o tipo do notificacao');
select is((select count(*) from public.entregas_notificacao where enviada_em is not null), 2::bigint, 'as entregas ficam marcadas como enviadas');
set local role service_role;
select is((select count(*) from public.reservar_entregas_notificacao(50)), 0::bigint, 'a segunda chamada seguida devolve vazio (cada entrega sai uma vez)');
reset role;

-- 3. Silêncio de 22h às 7h ----------------------------------------------------------------------------------------------------------------------------------------
select pg_temp.relogio('2026-12-10 23:00:00-03');
select public.criar_notificacao(pg_temp.ator('LX'), 'escala_alterada', '{}', '/minhas-escalas', 'e:noite');
select is((select enviar_apos from public.entregas_notificacao e join public.notificacoes a on a.id = e.notificacao_id where a.chave = 'e:noite'), '2026-12-11 07:00:00-03'::timestamptz, 'criado às 23h, a entrega só vale a partir das 7h do dia seguinte');
set local role service_role;
select is((select count(*) from public.reservar_entregas_notificacao(50)), 0::bigint, 'às 23h30 nada sai');
reset role;
select pg_temp.relogio('2026-12-11 06:59:00-03');
set local role service_role;
select is((select count(*) from public.reservar_entregas_notificacao(50)), 0::bigint, 'às 6h59 ainda nada sai');
reset role;
select pg_temp.relogio('2026-12-11 07:00:00-03');
set local role service_role;
select is((select count(*) from public.reservar_entregas_notificacao(50)), 1::bigint, 'às 7h00 sai');
reset role;

-- 4. Quem deixou de poder receber ---------------------------------------------------------------------------------------------------------------------------------
select pg_temp.relogio('2026-12-11 12:00:00-03');
select public.criar_notificacao(pg_temp.ator('LX'), 'escala_cancelada', '{}', '/minhas-escalas', 'e:perdeu-acesso');
update public.perfis set situacao = 'acesso_removido' where id = pg_temp.ator('LX');
set local role service_role;
select is((select count(*) from public.reservar_entregas_notificacao(50)), 0::bigint, 'conta que perdeu o acesso depois de o notificacao nascer não recebe no aparelho');
reset role;
update public.perfis set situacao = 'aprovado' where id = pg_temp.ator('LX');
select public.criar_notificacao(pg_temp.ator('PX'), 'escala_cancelada', '{}', '/minhas-escalas', 'e:pref');
insert into public.preferencias_notificacao (perfil_id, categoria, canal, ligado) values (pg_temp.ator('PX'), 'escalas_trocas', 'aparelho', false);
set local role service_role;
select is((select count(*) from public.reservar_entregas_notificacao(50)), 0::bigint, 'desligar "No aparelho" antes do envio também vale');
reset role;
delete from public.preferencias_notificacao where perfil_id = pg_temp.ator('PX');

-- 5. Aparelho removido (saiu da conta) ou conta excluída não recebe ------------------------------------------------------------------------------------------
select public.criar_notificacao(pg_temp.ator('PX'), 'escala_retirada', '{}', '/minhas-escalas', 'e:saiu');
delete from public.aparelhos_notificacao where perfil_id = pg_temp.ator('PX');
set local role service_role;
select is((select count(*) from public.reservar_entregas_notificacao(50)), 0::bigint, 'sem aparelho (saiu da conta), nada é enviado');
reset role;
select is((select count(*) from public.entregas_notificacao where notificacao_id = (select id from public.notificacoes where chave = 'e:saiu') and enviada_em is not null), 1::bigint, 'e a entrega fica encerrada, sem tentar de novo depois');

-- 6. Limite do lote ----------------------------------------------------------------------------------------------------------------------------------------------------
select public.criar_notificacao(pg_temp.ator('LX'), 'troca_resultado', '{}', '/minhas-escalas', 'l:1');
select public.criar_notificacao(pg_temp.ator('LX'), 'troca_resultado', '{}', '/minhas-escalas', 'l:2');
select public.criar_notificacao(pg_temp.ator('LX'), 'troca_resultado', '{}', '/minhas-escalas', 'l:3');
set local role service_role;
select is((select count(*) from public.reservar_entregas_notificacao(2)), 2::bigint, 'o limite do lote é respeitado');
select is((select count(*) from public.reservar_entregas_notificacao(2)), 1::bigint, 'e o restante sai na rodada seguinte');
reset role;

-- 7. Remover aparelhos inalcançáveis: só os ids dados -----------------------------------------------------------------------------------------------------------
set local role service_role;
select is(public.remover_aparelhos_inalcancaveis(array['00000000-0000-0000-0000-0000000d1004'::uuid, gen_random_uuid()]), 1, 'devolve quantos removeu');
reset role;
select is((select count(*) from public.aparelhos_notificacao where id = '00000000-0000-0000-0000-0000000d1004'), 0::bigint, 'o aparelho dado foi removido');

-- 8. Excluir a conta apaga notificação e entrega (nada fica para enviar) -------------------------------------------------------------------------------------------
select is((select count(*) from public.entregas_notificacao e join public.notificacoes a on a.id = e.notificacao_id where a.perfil_id = pg_temp.ator('LX')) > 0, true, 'LX tem entregas antes');
delete from auth.users where id = pg_temp.ator('LX');
select is((select count(*) from public.entregas_notificacao e join public.notificacoes a on a.id = e.notificacao_id where a.perfil_id = pg_temp.ator('LX')), 0::bigint, 'depois de excluir a conta, nada resta');

select * from finish();
rollback;
