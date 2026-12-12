-- Feature 015, T018: `abrir_notificacao` e `marcar_todos_notificacoes_lidos` (contratos banco-rpc.md §2). Cada pessoa abre e marca só os PRÓPRIOS notificações; notificação
-- de ministério de que a pessoa saiu não abre; a contagem do sino ignora notificações resolvidas; sem login → 28000; visitante não executa.
begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

\ir fixtures/notificacoes_massa.inc

-- PX: A1 (ministério X), A3 (geral), A4 (ministério X). LX: A2 (geral). Todos não lidos.
insert into public.notificacoes (id, perfil_id, categoria, tipo, dados, link, ministerio_id, chave) values
  ('00000000-0000-0000-0000-0000000aa001', pg_temp.ator('PX'), 'escalas_trocas', 'escala_incluida', '{}', '/minhas-escalas', pg_temp.mi('X'), 'l:a1'),
  ('00000000-0000-0000-0000-0000000aa004', pg_temp.ator('PX'), 'disponibilidade', 'consulta_aberta', '{}', '/disponibilidade', pg_temp.mi('X'), 'l:a4');
insert into public.notificacoes (id, perfil_id, categoria, tipo, dados, link, chave) values
  ('00000000-0000-0000-0000-0000000aa003', pg_temp.ator('PX'), 'informativos', 'informativo_novo', '{}', '/informativos', 'l:a3'),
  ('00000000-0000-0000-0000-0000000aa002', pg_temp.ator('LX'), 'informativos', 'informativo_novo', '{}', '/informativos', 'l:a2');

-- 1. Abrir o próprio notificação ----------------------------------------------------------------------------------------------------------------------
select pg_temp.como('PX');
select is(public.abrir_notificacao('00000000-0000-0000-0000-0000000aa003'), '/informativos', 'abrir devolve o link do notificacao');
select isnt((select lido_em from public.notificacoes where id = '00000000-0000-0000-0000-0000000aa003'), null, 'abrir marca como lido');
select set_config('teste.lido', (select lido_em::text from public.notificacoes where id = '00000000-0000-0000-0000-0000000aa003'), true);
select is(public.abrir_notificacao('00000000-0000-0000-0000-0000000aa003'), '/informativos', 'abrir de novo continua devolvendo o link');
select is((select lido_em::text from public.notificacoes where id = '00000000-0000-0000-0000-0000000aa003'), current_setting('teste.lido'), 'a data da primeira leitura não muda');

-- 2. Notificação de outra pessoa e notificação inexistente --------------------------------------------------------------------------------------------------
select is(public.abrir_notificacao('00000000-0000-0000-0000-0000000aa002'), null, 'notificacao de outra pessoa: nulo');
select is(public.abrir_notificacao('00000000-0000-0000-0000-0000000aa0ff'), null, 'notificacao inexistente: nulo');
reset role;
select is((select lido_em from public.notificacoes where id = '00000000-0000-0000-0000-0000000aa002'), null, 'o notificacao da outra pessoa continua não lido');

-- 3. Quem saiu do ministério não abre a notificação dele ---------------------------------------------------------------------------------------------
delete from public.participacoes_ministerio where perfil_id = pg_temp.ator('PX') and ministerio_id = pg_temp.mi('X');
select pg_temp.como('PX');
select is(public.abrir_notificacao('00000000-0000-0000-0000-0000000aa001'), null, 'notificacao de ministério de que saiu: nulo');
reset role;
select is((select lido_em from public.notificacoes where id = '00000000-0000-0000-0000-0000000aa001'), null, 'e ele não é marcado como lido');
select pg_temp.como('PX');
select is(public.marcar_todos_notificacoes_lidos(), 0, 'marcar todos não toca nos notificacoes que a pessoa não vê mais');
reset role;
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values (pg_temp.mi('X'), pg_temp.ator('PX'), 'participante');

-- 4. Marcar todos como lidos -----------------------------------------------------------------------------------------------------------------------
-- A5 de LX está resolvido (a pessoa já agiu): não conta como não lido e não é marcado.
insert into public.notificacoes (id, perfil_id, categoria, tipo, dados, link, chave, resolvido_em) values
  ('00000000-0000-0000-0000-0000000aa005', pg_temp.ator('LX'), 'escalas_trocas', 'escala_incluida', '{}', '/minhas-escalas', 'l:a5', now());
select pg_temp.como('LX');
select is((select count(*) from public.notificacoes where lido_em is null and resolvido_em is null), 1::bigint, 'a contagem do sino ignora notificacoes resolvidos');
select pg_temp.como('PX');
select is(public.marcar_todos_notificacoes_lidos(), 2, 'PX tinha 2 notificacoes não lidos (A1 e A4)');
select is((select count(*) from public.notificacoes where lido_em is null), 0::bigint, 'PX não tem mais notificacoes não lidos');
select is(public.marcar_todos_notificacoes_lidos(), 0, 'marcar de novo não marca nada');
reset role;
select is((select lido_em from public.notificacoes where id = '00000000-0000-0000-0000-0000000aa002'), null, 'o notificacao de LX não foi marcado por PX');
select pg_temp.como('LX');
select is(public.marcar_todos_notificacoes_lidos(), 1, 'LX marca só o A2; o resolvido não conta');

-- 5. Sem login e visitante ---------------------------------------------------------------------------------------------------------------------
reset role;
select set_config('request.jwt.claims', '{"role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.abrir_notificacao('00000000-0000-0000-0000-0000000aa002')$$, '28000', null, 'abrir sem login: erro');
select pg_temp.como('ANO');
select throws_ok($$select public.marcar_todos_notificacoes_lidos()$$, '42501', null, 'visitante não executa');

select * from finish();
rollback;
