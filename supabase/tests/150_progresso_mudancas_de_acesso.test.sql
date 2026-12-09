-- T029 (feature 017): o progresso acompanha as mudanças de acesso (matriz §2, regras C7 e C8). Cada cenário roda num SAVEPOINT desfeito ao final.
-- Prova: rascunho e arquivado tiram o estudo da lista e do total e MANTÊM a conclusão (que volta ao republicar); estudo excluído leva as conclusões;
-- sair do ministério tira os exclusivos e voltar restaura o progresso; conta excluída leva as conclusões. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

\ir fixtures/conclusoes_massa.inc

create function pg_temp.resumo(p_ator text) returns jsonb language sql as $$ select pg_temp.ler(p_ator, 'select public.resumo_progresso()::text')::jsonb $$;
create function pg_temp.linhas(p_cod text) returns bigint language sql as $$ select count(*) from public.conclusoes_estudo where estudo_id = pg_temp.est(p_cod) $$;

select ok(pg_temp.conc_ok(), 'a massa de teste da conclusão existe');
select is(pg_temp.resumo('PX'), '{"total": 2, "concluidos": 2}'::jsonb, 'controle positivo: PX tem 2 de 2');

-- Voltar a rascunho --------------------------------------------------------------------------------------------------------------------------
savepoint s1;
update public.estudos set situacao = 'rascunho' where id = pg_temp.est('X2');
select is(pg_temp.resumo('PX'), '{"total": 1, "concluidos": 1}'::jsonb, 'X2 em rascunho: sai da lista e do cálculo de PX');
select is(pg_temp.linhas('X2'), 3::bigint, 'as 3 conclusões de X2 continuam guardadas');
update public.estudos set situacao = 'publicado' where id = pg_temp.est('X2');
select is(pg_temp.resumo('PX'), '{"total": 2, "concluidos": 2}'::jsonb, 'X2 publicado de novo: o progresso volta como estava');
rollback to savepoint s1;

-- Arquivar ----------------------------------------------------------------------------------------------------------------------------------
savepoint s2;
update public.estudos set situacao = 'arquivado' where id = pg_temp.est('X2');
select is(pg_temp.resumo('PX'), '{"total": 1, "concluidos": 1}'::jsonb, 'X2 arquivado: sai do cálculo de PX');
select is(pg_temp.linhas('X2'), 3::bigint, 'conclusões mantidas');
update public.estudos set situacao = 'publicado' where id = pg_temp.est('X2');
select is(pg_temp.resumo('PX'), '{"total": 2, "concluidos": 2}'::jsonb, 'desarquivado: volta a contar como concluído');
rollback to savepoint s2;

-- Excluir o estudo (C8) -----------------------------------------------------------------------------------------------------------------------
savepoint s3;
delete from public.estudos where id = pg_temp.est('X2');
select is(pg_temp.linhas('X2'), 0::bigint, 'excluir o estudo exclui as conclusões dele');
select is(pg_temp.resumo('PX'), '{"total": 1, "concluidos": 1}'::jsonb, 'o total de PX caiu');
select is(pg_temp.linhas('G2'), 3::bigint, 'as conclusões de outros estudos ficaram');
rollback to savepoint s3;

-- Sair e voltar ao ministério --------------------------------------------------------------------------------------------------------------
savepoint s4;
delete from public.participacoes_ministerio where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('PX');
select is(pg_temp.resumo('PX'), '{"total": 1, "concluidos": 1}'::jsonb, 'PX saiu de X: o estudo exclusivo de X sai da lista e do total');
select is(pg_temp.ler('PX', 'select count(*) from public.estudos_com_progresso where titulo = ''Estudo X2'''), '0', 'e o título some');
select is((select count(*) from public.conclusoes_estudo where pessoa_id = pg_temp.ator('PX')), 3::bigint, 'a conclusão fica guardada (3 linhas)');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel, desde) values (pg_temp.mi('X'), pg_temp.ator('PX'), 'participante', '2026-12-10 10:00+00');
select is(pg_temp.resumo('PX'), '{"total": 2, "concluidos": 2}'::jsonb, 'PX voltou: o progresso volta como estava');
rollback to savepoint s4;

-- Pessoa que nunca esteve no ministério não conta o estudo, mesmo com a conclusão gravada (EXP) -------------------------------------------------
select is(pg_temp.resumo('EXP'), '{"total": 1, "concluidos": 0}'::jsonb, 'EXP: a conclusão de X2 está guardada mas não conta');

-- Excluir a conta (C8) -------------------------------------------------------------------------------------------------------------------------
savepoint s5;
delete from auth.users where id = pg_temp.ator('PX');
select is((select count(*) from public.conclusoes_estudo where pessoa_id = pg_temp.ator('PX')), 0::bigint, 'excluir a conta exclui as conclusões dela');
select is((select count(*) from public.conclusoes_estudo), 4::bigint, 'as das outras pessoas ficaram (7 menos as 3 de PX)');
rollback to savepoint s5;

select is((select count(*) from public.conclusoes_estudo), 7::bigint, 'depois dos cenários desfeitos, a massa está inteira');

select * from finish();
rollback;
