-- 030 / ADR 0042: `biblia_versiculos` (corpus NVI/NTLH no banco) nasce FECHADA e VAZIA. Dados fictícios; nenhum texto bíblico.
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

\ir fixtures/relatorios_massa.inc

select is((select count(*) from public.biblia_versiculos), 0::bigint, 'a migração não carrega texto algum');
select ok((select relrowsecurity from pg_class where oid = 'public.biblia_versiculos'::regclass), 'RLS ligada');
select is((select count(*) from pg_policies where schemaname = 'public' and tablename = 'biblia_versiculos'), 0::bigint, 'nenhuma política: ninguém lê pela API');
select ok(not has_table_privilege('anon', 'public.biblia_versiculos', 'select') and not has_table_privilege('authenticated', 'public.biblia_versiculos', 'select'), 'anon e authenticated não leem');
select ok(not has_table_privilege('anon', 'public.biblia_versiculos', 'insert') and not has_table_privilege('authenticated', 'public.biblia_versiculos', 'insert'), 'anon e authenticated não escrevem');
select ok(has_table_privilege('service_role', 'public.biblia_versiculos', 'insert') and not has_table_privilege('service_role', 'public.biblia_versiculos', 'update'), 'service_role só insere/apaga/lê (rotina de importação)');
select is((select count(*) from pg_trigger where tgrelid = 'public.biblia_versiculos'::regclass and not tgisinternal), 0::bigint, 'sem gatilhos');

insert into public.biblia_versiculos (versao, revisao, livro, capitulo, numero, texto) values ('teste-a', 'r1', 'livro-a', 1, 1, 'texto ficticio');
select is(pg_temp.exec('ADM', 'select count(*)::text from public.biblia_versiculos'), 'negado_banco', 'administrador do app também não lê');
select throws_ok($$insert into public.biblia_versiculos (versao, revisao, livro, capitulo, numero, texto) values ('teste-a', 'r1', 'livro-a', 1, 2, '   ')$$, '23514', null, 'texto em branco é recusado');

select * from finish();
rollback;
