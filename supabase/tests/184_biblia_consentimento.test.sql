-- 030 / T065 (B-02): decisão de consentimento da Bíblia. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

\ir fixtures/relatorios_massa.inc

select is(pg_temp.exec('PX', 'select public.biblia_ler_consentimento()::text'), 'ok:', 'sem decisão: nada registrado');
select is(pg_temp.exec('PX', 'select public.biblia_aceite_ativo(1)::text'), 'ok:false', 'sem decisão não há aceite ativo');
select ok(pg_temp.exec('PX', 'select public.biblia_decidir_consentimento(''aceito'', 1)::text') like 'ok:%aceito%', 'aceite gravado');
select is(pg_temp.exec('PX', 'select public.biblia_aceite_ativo(1)::text'), 'ok:true', 'aceite ativo na versão do aviso');
select is(pg_temp.exec('PX', 'select public.biblia_aceite_ativo(2)::text'), 'ok:false', 'aviso novo invalida o aceite anterior');
select is(pg_temp.exec('LX', 'select public.biblia_ler_consentimento()::text'), 'ok:', 'outra pessoa (líder) não vê a decisão de PX');
select is(pg_temp.exec('ADM', 'select count(*)::text from public.biblia_consentimentos'), 'negado_banco', 'administrador não lê a tabela');
select ok(pg_temp.exec('PX', 'select public.biblia_decidir_consentimento(''retirado'', 1)::text') like 'ok:%retirado%', 'retirada gravada');
select is(pg_temp.exec('PX', 'select public.biblia_aceite_ativo(1)::text'), 'ok:false', 'após retirar não há aceite ativo');

select * from finish();
rollback;
