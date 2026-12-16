-- 029 / US7 (RF-021, RF-022): o histórico só se lê. Sabotagens: tentar alterar, apagar, truncar e criar registros COMO cada papel (inclusive administrador e
-- service_role) e como o próprio dono do banco; só a limpeza de 24 meses e a anonimização passam. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(23);

\ir fixtures/trilhas_massa.inc

select ok(pg_temp.trilhas_ok(), 'a massa de teste existe');

-- A tabela existe e NINGUÉM (nem as funções públicas do Supabase) tem permissão direta ---------------------------------------------------------------
select ok(to_regclass('public.historico_atividades') is not null, 'a tabela do histórico existe');
select is((select count(*) from pg_policies where tablename = 'historico_atividades' and roles <> array['historico_manutencao']::name[]), 0::bigint, 'nenhuma política para os papéis comuns (só a manutenção tem)');
select is((select relrowsecurity from pg_class where oid = 'public.historico_atividades'::regclass), true, 'RLS ligada na tabela do histórico');
select is((select bool_or(has_table_privilege(r, 'public.historico_atividades', p))
             from unnest(array['anon', 'authenticated', 'service_role']) r, unnest(array['select', 'insert', 'update', 'delete', 'truncate']) p),
          false, 'anon, authenticated e service_role não têm nenhum privilégio na tabela');

-- Existem registros (as ações da própria massa deixaram rastro) -----------------------------------------------------------------------------------------
select ok((select count(*) from public.historico_atividades) > 0, 'a massa de teste gerou registros pelos gatilhos');

-- Ninguém lê ou escreve direto, nem o administrador ----------------------------------------------------------------------------------------------------
select is(pg_temp.exec('ADM', 'select count(*) from public.historico_atividades'), 'negado_banco', 'administrador: leitura direta negada');
select is(pg_temp.exec('ADM', 'update public.historico_atividades set acao = ''criou'''), 'negado_banco', 'administrador: alterar negado');
select is(pg_temp.exec('ADM', 'delete from public.historico_atividades'), 'negado_banco', 'administrador: apagar negado');
select is(pg_temp.exec('ADM', 'insert into public.historico_atividades (autor_tipo, area, acao, tipo_item) values (''sistema'', ''estudos'', ''criou'', ''x'')'),
          'negado_banco', 'administrador: criar registro falso negado');
select is(pg_temp.exec('LX', 'delete from public.historico_atividades'), 'negado_banco', 'líder: apagar negado');
select is(pg_temp.exec('PX', 'select count(*) from public.historico_atividades'), 'negado_banco', 'participante: leitura direta negada');

-- service_role (ignora RLS, mas não tem privilégio) ------------------------------------------------------------------------------------------------------
reset role;
set local role service_role;
select throws_ok($$ delete from public.historico_atividades $$, '42501', null, 'service_role: apagar negado');
select throws_ok($$ insert into public.historico_atividades (autor_tipo, area, acao, tipo_item) values ('sistema', 'estudos', 'criou', 'x') $$, '42501', null, 'service_role: criar negado');
reset role;

-- Nem o dono do banco: o gatilho de bloqueio barra ------------------------------------------------------------------------------------------------------
select throws_ok($$ update public.historico_atividades set acao = 'criou' $$, 'P0001', 'historico_imutavel', 'dono do banco: alterar barrado pelo gatilho');
select throws_ok($$ delete from public.historico_atividades $$, 'P0001', 'historico_imutavel', 'dono do banco: apagar barrado pelo gatilho');
select throws_ok($$ truncate public.historico_atividades $$, 'P0001', 'historico_imutavel', 'dono do banco: truncar barrado pelo gatilho');

-- Funções internas: ninguém as chama pela API ---------------------------------------------------------------------------------------------------------
select is(pg_temp.exec('ADM', 'select public.historico_limpar()'), 'negado_banco', 'administrador não chama a limpeza');
select is(pg_temp.exec('ADM', 'select public.historico_anonimizar(gen_random_uuid())'), 'negado_banco', 'administrador não chama a anonimização');
select is(pg_temp.exec('ADM', 'select public.historico_gravar(''estudos'', ''criou'', ''x'', null, null, null, null, ''[]''::jsonb, null)'), 'negado_banco',
          'administrador não grava registro direto');

-- A limpeza apaga SÓ o que passou de 24 meses e deixa o seu próprio registro ------------------------------------------------------------------------------
insert into public.historico_atividades (criado_em, autor_tipo, area, acao, tipo_item) values (now() - interval '25 months', 'sistema', 'estudos', 'criou', 'antigo');
insert into public.historico_atividades (criado_em, autor_tipo, area, acao, tipo_item) values (now() - interval '23 months', 'sistema', 'estudos', 'criou', 'recente');
select set_config('request.jwt.claims', '', true);  -- a rotina do agendador não tem pessoa logada
select is(public.historico_limpar(), 1::bigint, 'a limpeza apagou exatamente 1 registro (o de 25 meses)');
select is((select count(*) from public.historico_atividades where tipo_item in ('antigo', 'recente')), 1::bigint, 'o de 23 meses continua');
select is((select count(*) from public.historico_atividades where acao = 'limpou' and autor_tipo = 'sistema'), 1::bigint, 'a limpeza deixou um registro do Sistema');

select * from finish();
rollback;
