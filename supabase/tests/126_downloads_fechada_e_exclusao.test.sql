-- Feature 014, T007: a tabela de downloads e a função de catálogo estão FECHADAS; excluir a conta apaga as datas (contrato banco-rpc.md §4, cenários 8 e 9).
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

\ir fixtures/meus_dados_massa.inc

insert into public.downloads_meus_dados (perfil_id, formato) values (pg_temp.ator('PX'), 'leitura'), (pg_temp.ator('LX'), 'estruturado');

-- Tabela fechada para todos, até para a própria pessoa e para o administrador ----------------------------------------------------------------
select pg_temp.como('PX');
select throws_ok('select * from public.downloads_meus_dados', '42501', null, 'PX não lê a tabela de downloads');
select throws_ok($q$insert into public.downloads_meus_dados (perfil_id, formato) values (pg_temp.ator('PX'), 'leitura')$q$, '42501', null, 'PX não grava direto');
select pg_temp.como('ADM');
select throws_ok('select * from public.downloads_meus_dados', '42501', null, 'o administrador não lê a tabela de downloads');
select pg_temp.como('ANO');
select throws_ok('select * from public.downloads_meus_dados', '42501', null, 'visitante não lê a tabela de downloads');

-- Função de catálogo: só service_role -------------------------------------------------------------------------------------------------------
select pg_temp.como('PX');
select throws_ok('select public.locais_de_dados_pessoais()', '42501', null, 'PX não executa a função de catálogo');
select pg_temp.como('ANO');
select throws_ok('select public.locais_de_dados_pessoais()', '42501', null, 'visitante não executa a função de catálogo');
reset role;
set local role service_role;
select ok(jsonb_array_length(public.locais_de_dados_pessoais() -> 'tabelas') > 20, 'service_role recebe a lista de tabelas');
select ok(exists (select 1 from jsonb_array_elements(public.locais_de_dados_pessoais() -> 'tabelas') t
                   where t ->> 'nome' = 'downloads_meus_dados'), 'a lista inclui a tabela de downloads');
reset role;

-- Excluir a conta apaga as datas de download ------------------------------------------------------------------------------------------------
select is((select count(*) from public.downloads_meus_dados where perfil_id = pg_temp.ator('PX')), 1::bigint, 'antes: PX tem 1 download registrado');
delete from auth.users where id = pg_temp.ator('PX');
select is((select count(*) from public.downloads_meus_dados where perfil_id = pg_temp.ator('PX')), 0::bigint, 'depois de excluir a conta, as datas somem');

select * from finish();
rollback;
