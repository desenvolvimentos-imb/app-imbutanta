-- T005 (feature 017): a TABELA de conclusões e quem a lê (matriz §1, regras C1 e C9). Prova: cada ator lê SÓ as próprias conclusões (nem
-- administrador, nem líder veem as de outra pessoa), com controle positivo (a dona vê a linha); nenhuma escrita direta; o visitante é barrado;
-- a chave primária impede duas conclusões. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

\ir fixtures/conclusoes_massa.inc

select ok(pg_temp.conc_ok(), 'a massa de teste da conclusão existe');

-- C1: cada um lê só as próprias (controle positivo: a dona vê a linha; negativo: ninguém vê a de outra pessoa) --------------------------------
select is(pg_temp.ler('ADM', 'select count(*) from public.conclusoes_estudo'), '1', 'ADM vê 1 conclusão (a dele), não 7 (administrador não lê as dos outros)');
select is(pg_temp.ler('PX', 'select count(*) from public.conclusoes_estudo'), '3', 'PX vê as 3 dele (G2, X2, X3)');
select is(pg_temp.ler('LX', 'select count(*) from public.conclusoes_estudo'), '1', 'LX (líder de X) vê 1, a dela, não as dos participantes');
select is(pg_temp.ler('LXY', 'select count(*) from public.conclusoes_estudo'), '0', 'LXY (líder de X e Y) não vê nenhuma (não concluiu nenhum)');
select is(pg_temp.ler('NM', 'select count(*) from public.conclusoes_estudo'), '1', 'NM vê só a dele');
select is(pg_temp.ler('LX', format('select count(*) from public.conclusoes_estudo where pessoa_id = %L', pg_temp.ator('PX'))), '0', 'LX pedindo as de PX pelo id: 0 linhas');
select is(pg_temp.ler('ADM', format('select count(*) from public.conclusoes_estudo where pessoa_id = %L', pg_temp.ator('PX'))), '0', 'ADM pedindo as de PX pelo id: 0 linhas');
select is(pg_temp.ler('PEN', 'select count(*) from public.conclusoes_estudo'), '0', 'pendente: nada');
select is(pg_temp.exec('ANO', 'select count(*) from public.conclusoes_estudo'), 'negado_banco', 'visitante: permission denied');

-- C9: nenhuma escrita direta, nem para a dona nem para o administrador -----------------------------------------------------------------------
select is(pg_temp.tenta('PX', format('insert into public.conclusoes_estudo (estudo_id, pessoa_id) values (%L, %L)', pg_temp.est('Y2'), pg_temp.ator('PX'))), 'negado_banco', 'PX não insere direto');
select is(pg_temp.tenta('PX', format('update public.conclusoes_estudo set concluido_em = now() where pessoa_id = %L', pg_temp.ator('PX'))), 'negado_banco', 'PX não altera a data direto');
select is(pg_temp.tenta('PX', format('delete from public.conclusoes_estudo where pessoa_id = %L', pg_temp.ator('PX'))), 'negado_banco', 'PX não apaga direto');
select is(pg_temp.tenta('ADM', format('insert into public.conclusoes_estudo (estudo_id, pessoa_id) values (%L, %L)', pg_temp.est('Y2'), pg_temp.ator('PX'))), 'negado_banco', 'ADM não insere direto em nome de outra pessoa');
select is(pg_temp.tenta('ADM', 'delete from public.conclusoes_estudo'), 'negado_banco', 'ADM não apaga direto');

-- Estrutura: chave primária (uma por pessoa e estudo), cascatas e RLS ligada ---------------------------------------------------------------
select throws_ok(format('insert into public.conclusoes_estudo (estudo_id, pessoa_id) values (%L, %L)', pg_temp.est('X2'), pg_temp.ator('PX')),
                 '23505', null, 'a chave primária impede duas conclusões da mesma pessoa no mesmo estudo');
select is((select relrowsecurity from pg_class where oid = 'public.conclusoes_estudo'::regclass), true, 'RLS ligada em conclusoes_estudo');
select is((select count(*)::int from pg_constraint where conrelid = 'public.conclusoes_estudo'::regclass and contype = 'f' and confdeltype = 'c'), 2,
          'as duas chaves estrangeiras apagam em cascata (estudo e pessoa)');
select ok(not has_table_privilege('authenticated', 'public.conclusoes_estudo', 'insert,update,delete'), 'authenticated sem permissão de escrita na tabela');

select * from finish();
rollback;
