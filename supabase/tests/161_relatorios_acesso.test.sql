-- T005 (feature 020): QUEM pode abrir os relatórios (matriz R-T1 a R-T5 e R-T9, RF-002, RF-003). Prova no banco, COMO cada pessoa: participante, líder de X,
-- líder de X e Y, ex-líder, administrador e visitante. Controle positivo em cada negação. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(29);

\ir fixtures/relatorios_massa.inc

create function pg_temp.res(p_ator text, p_min text) returns text language sql as
  $$ select pg_temp.exec(p_ator, format('select (public.relatorio_resumo(%L, %L, %L) -> %L ->> %L)', pg_temp.mi(p_min), '2026-12-01', '2026-12-31', 'escalas', 'publicadas')) $$;

select ok(pg_temp.relatorios_ok(), 'a massa de teste dos relatórios existe');

-- R-T1: participante comum ---------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.res('PX', 'X'), 'sem_permissao', 'participante: resumo de X recusado');
select is(pg_temp.exec('PX', format('select count(*) from public.relatorio_pendencias(%L)', pg_temp.mi('X'))), 'sem_permissao', 'participante: pendências recusadas');
select is(pg_temp.exec('PX', format('select count(*) from public.relatorio_equilibrio(%L, %L, %L)', pg_temp.mi('X'), '2026-12-01', '2026-12-31')), 'sem_permissao', 'participante: equilíbrio recusado');
select is(pg_temp.exec('PX', format('select count(*) from public.relatorio_disponibilidade(%L, %L, %L)', pg_temp.mi('X'), '2026-12-01', '2026-12-31')), 'sem_permissao', 'participante: disponibilidade recusada');
select is(pg_temp.exec('PX', format('select public.relatorio_estudos(%L)::text', pg_temp.mi('X'))), 'sem_permissao', 'participante: estudos recusados');
select is(pg_temp.exec('PX', 'select count(*) from public.relatorio_visao_geral(''2026-12-01'', ''2026-12-31'')'), 'sem_permissao', 'participante: visão geral recusada');
select is(pg_temp.res('PX', 'Z'), 'sem_permissao', 'participante: ministério desativado, o mesmo erro');
select is(pg_temp.exec('PX', format('select (public.relatorio_resumo(%L, %L, %L))::text', gen_random_uuid(), '2026-12-01', '2026-12-31')), 'sem_permissao', 'participante: ministério que não existe, o MESMO erro');
select is(pg_temp.res('PEN', 'X'), 'sem_permissao', 'conta pendente: recusada');
select is(pg_temp.res('REC', 'X'), 'sem_permissao', 'conta sem acesso (liderança gravada): recusada');

-- R-T2: líder só do que lidera ---------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.res('LX', 'X'), 'ok:5', 'controle positivo: líder de X lê X (5 escalas publicadas em dezembro)');
select is(pg_temp.res('LX', 'Y'), 'sem_permissao', 'líder de X é recusado em Y');
select is(pg_temp.res('LY', 'X'), 'sem_permissao', 'líder de Y é recusado em X');
select is(pg_temp.exec('LX', 'select count(*) from public.relatorio_visao_geral(''2026-12-01'', ''2026-12-31'')'), 'sem_permissao', 'líder: visão geral recusada');
select is(pg_temp.exec('LX', format('select (public.relatorio_resumo(%L, %L, %L))::text', gen_random_uuid(), '2026-12-01', '2026-12-31')), 'sem_permissao', 'líder: ministério inexistente, o mesmo erro do alheio');
select is(pg_temp.res('LXY', 'X'), 'ok:5', 'líder de X e Y lê X');
select is(pg_temp.res('LXY', 'Y'), 'ok:0', 'líder de X e Y lê Y (nada publicado: 0, sem erro)');
select is(pg_temp.res('LXY', 'Z'), 'sem_permissao', 'líder de X e Y é recusado em Z');

-- R-T3: administrador -------------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.res('ADM', 'X'), 'ok:5', 'administrador lê X');
select is(pg_temp.res('ADM', 'Y'), 'ok:0', 'administrador lê Y');
select is(pg_temp.exec('ADM', 'select count(*) > 1 from public.relatorio_visao_geral(''2026-12-01'', ''2026-12-31'')'), 'ok:true', 'administrador abre a visão geral');
select is(pg_temp.res('ADM', 'Z'), 'nao_encontrado', 'administrador é avisado de que o ministério desativado não está disponível');

-- R-T4: perder a liderança ou desativar o ministério tira o acesso NA HORA ---------------------------------------------------------------------------------------
reset role;
update public.participacoes_ministerio set papel = 'participante' where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('LX');
select is(pg_temp.res('LX', 'X'), 'sem_permissao', 'ex-líder: sem acesso logo depois de perder a liderança');
reset role;
update public.participacoes_ministerio set papel = 'lider' where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('LX');
select is(pg_temp.res('LX', 'X'), 'ok:5', 'controle positivo: liderança devolvida, acesso devolvido');
reset role;
update public.ministerios set ativo = false, desativado_em = now() where id = pg_temp.mi('Y');
select is(pg_temp.res('LY', 'Y'), 'sem_permissao', 'ministério desativado: o líder perde o acesso');

-- R-T5: visitante -----------------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.res('ANO', 'X'), 'negado_banco', 'visitante (anon): sem permissão de executar');

-- R-T9: a tabela de saídas não tem pessoa e ninguém a lê direto --------------------------------------------------------------------------------------------------
select is((select string_agg(column_name, ',' order by column_name) from information_schema.columns where table_schema = 'public' and table_name = 'saidas_ministerio'),
          'id,ministerio_id,saiu_em', 'saidas_ministerio guarda só ministério e dia: nenhuma coluna de pessoa');
select is(pg_temp.exec('ADM', 'select count(*) from public.saidas_ministerio'), 'negado_banco', 'nem o administrador lê saidas_ministerio direto pela API');

select * from finish();
rollback;
