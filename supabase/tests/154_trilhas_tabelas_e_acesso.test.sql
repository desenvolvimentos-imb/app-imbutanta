-- T006 (feature 019): as TABELAS de trilhas e quem as lê (matriz §1, regras T1 e T2). Prova: cada ator enxerga só as trilhas que pode ler (com controle
-- positivo em cada negação), rascunho e arquivada só para quem gerencia, nenhuma escrita direta para ninguém, RLS ligada. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(28);

\ir fixtures/trilhas_massa.inc

select ok(pg_temp.trilhas_ok(), 'a massa de teste das trilhas existe');

-- T2: o que cada um lê da tabela de trilhas (publicadas que pode ler + o que gerencia) ------------------------------------------------------------
select is(pg_temp.ler('ADM', 'select count(*) from public.trilhas'), '6', 'ADM lê as 6 (gerencia tudo)');
select is(pg_temp.ler('LX', 'select string_agg(nome, '','' order by nome) from public.trilhas'), 'Trilha TG1,Trilha TX1,Trilha TX2', 'LX: a da igreja, a publicada de X e o rascunho de X (que ela gerencia)');
select is(pg_temp.ler('LY', 'select string_agg(nome, '','' order by nome) from public.trilhas'), 'Trilha TG1,Trilha TY1', 'LY: a da igreja e a de Y');
select is(pg_temp.ler('LXY', 'select count(*) from public.trilhas'), '4', 'LXY (líder de X e Y): TG1, TX1, TX2 e TY1');
select is(pg_temp.ler('PX', 'select string_agg(nome, '','' order by nome) from public.trilhas'), 'Trilha TG1,Trilha TX1', 'PX (participante de X): só publicadas, da igreja e de X; nada de rascunho');
select is(pg_temp.ler('PY', 'select string_agg(nome, '','' order by nome) from public.trilhas'), 'Trilha TG1,Trilha TY1', 'PY: a da igreja e a de Y');
select is(pg_temp.ler('NM', 'select string_agg(nome, '','' order by nome) from public.trilhas'), 'Trilha TG1', 'NM (sem ministério): só a da igreja');
select is(pg_temp.ler('EXP', 'select string_agg(nome, '','' order by nome) from public.trilhas'), 'Trilha TG1', 'EXP (saiu de X): só a da igreja');
select is(pg_temp.ler('PEN', 'select count(*) from public.trilhas'), '0', 'conta pendente: nada');
select is(pg_temp.ler('REC', 'select count(*) from public.trilhas'), '0', 'acesso removido: nada');
select is(pg_temp.exec('ANO', 'select count(*) from public.trilhas'), 'negado_banco', 'visitante: permission denied');

-- Rascunho e arquivada: só quem gerencia o escopo (controle positivo acima: ADM e LX leem; negativo aqui) --------------------------------------------
select is(pg_temp.ler('PX', format('select count(*) from public.trilhas where id = %L', pg_temp.tri('TX2'))), '0', 'PX não lê o rascunho de X');
select is(pg_temp.ler('LX', format('select count(*) from public.trilhas where id = %L', pg_temp.tri('TG3'))), '0', 'LX não lê a trilha arquivada da igreja (só o administrador gerencia a igreja)');
select is(pg_temp.ler('LY', format('select count(*) from public.trilhas where id = %L', pg_temp.tri('TX1'))), '0', 'LY não lê a trilha de X (não participa)');

-- Passos herdam a visibilidade da trilha ---------------------------------------------------------------------------------------------------------------
select is(pg_temp.ler('PX', 'select count(*) from public.passos_trilha'), '5', 'PX lê os 5 passos das trilhas que vê (TG1: 1, TX1: 4)');
select is(pg_temp.ler('NM', 'select count(*) from public.passos_trilha'), '1', 'NM lê só o passo de TG1');
select is(pg_temp.ler('ADM', 'select count(*) from public.passos_trilha'), '9', 'ADM lê os 9');

-- T1: nenhuma escrita direta, nem para o administrador -------------------------------------------------------------------------------------------------
select is(pg_temp.tenta('ADM', format('insert into public.trilhas (nome) values (%L)', 'Trilha direta')), 'negado_banco', 'ADM não insere trilha direto');
select is(pg_temp.tenta('LX', format('update public.trilhas set nome = %L where id = %L', 'x', pg_temp.tri('TX2'))), 'negado_banco', 'LX não altera trilha direto');
select is(pg_temp.tenta('ADM', 'delete from public.trilhas'), 'negado_banco', 'ADM não apaga trilha direto');
select is(pg_temp.tenta('ADM', format('insert into public.passos_trilha (trilha_id, estudo_id, posicao) values (%L, %L, 9)', pg_temp.tri('TG2'), pg_temp.est('G1'))), 'negado_banco', 'ADM não insere passo direto');
select is(pg_temp.tenta('LX', 'delete from public.passos_trilha'), 'negado_banco', 'LX não apaga passo direto');

-- Estrutura -----------------------------------------------------------------------------------------------------------------------------------------------
select is((select relrowsecurity from pg_class where oid = 'public.trilhas'::regclass), true, 'RLS ligada em trilhas');
select is((select relrowsecurity from pg_class where oid = 'public.passos_trilha'::regclass), true, 'RLS ligada em passos_trilha');
select ok(not has_table_privilege('authenticated', 'public.trilhas', 'insert,update,delete')
          and not has_table_privilege('authenticated', 'public.passos_trilha', 'insert,update,delete'), 'authenticated sem permissão de escrita nas duas tabelas');
select throws_ok(format('insert into public.passos_trilha (trilha_id, estudo_id, posicao) values (%L, %L, 2)', pg_temp.tri('TG1'), pg_temp.est('G2')),
                 '23505', null, 'um estudo não se repete na mesma trilha (chave primária)');
select ok(exists (select 1 from pg_constraint where conrelid = 'public.passos_trilha'::regclass and contype = 'u' and condeferrable and condeferred),
          'posição única por trilha, adiada ao fim da transação (reordenar troca posições sem tropeçar)');

select * from finish();
rollback;
