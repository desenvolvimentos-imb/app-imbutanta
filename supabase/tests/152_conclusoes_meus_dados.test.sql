-- T037 (feature 017): "Meus dados" traz as conclusões da própria pessoa (regra C11, sabotagem S5). Prova: só as da dona, da mais recente à mais antiga, com a
-- data; o título só do estudo que ela ainda pode ler (senão o texto genérico); nada de outra pessoa; o formato anterior continua. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

\ir fixtures/conclusoes_massa.inc

create function pg_temp.dados(p_ator text) returns jsonb language sql as $$ select pg_temp.ler(p_ator, 'select public.meus_dados()::text')::jsonb $$;
create function pg_temp.titulos(p_ator text) returns text language sql as $$
  select coalesce(string_agg(c ->> 'estudo', ' | ' order by o), '') from jsonb_array_elements(pg_temp.dados(p_ator) -> 'progresso' -> 'conclusoes') with ordinality t (c, o)
$$;

select ok(pg_temp.conc_ok(), 'a massa de teste da conclusão existe');
select is(pg_temp.titulos('PX'), 'Estudo X3 | Estudo G2 | Estudo X2', 'PX: as 3 dela, da mais recente (X3 16h) à mais antiga (X2 11h), com título (ela ainda pode ler)');
select is(pg_temp.dados('PX') -> 'progresso' -> 'conclusoes' -> 1 ->> 'concluido_em', '2026-12-09T12:00:00+00:00', 'cada linha traz a data da conclusão (G2 às 12h)');
select is(pg_temp.titulos('LX'), 'Estudo X2', 'LX: só a dela');
select is(pg_temp.titulos('ADM'), 'Estudo G2', 'ADM: só a dele (administrador não recebe as de outras pessoas)');
select is(pg_temp.titulos('LXY'), '', 'quem não concluiu nada recebe lista vazia');
select is(pg_temp.dados('LXY') -> 'progresso' -> 'conclusoes', '[]'::jsonb, 'e a chave existe, com []');

-- S5: título só do que ainda pode ler --------------------------------------------------------------------------------------------------------
select is(pg_temp.titulos('EXP'), 'Estudo de um ministério do qual você não participa mais', 'EXP saiu de X: a linha existe, com texto genérico em vez do título');
select ok(position('Estudo X2' in pg_temp.dados('EXP')::text) = 0, 'o título de X2 não aparece em lugar nenhum da cópia de EXP');
select is(pg_temp.dados('EXP') -> 'progresso' -> 'conclusoes' -> 0 ->> 'concluido_em', '2026-12-09T15:00:00+00:00', 'a data de EXP continua aparecendo');

-- Nada de outra pessoa; formato anterior preservado -------------------------------------------------------------------------------------------
select ok(position(pg_temp.ator('LX')::text in pg_temp.dados('PX')::text) = 0 and position(pg_temp.ator('NM')::text in pg_temp.dados('PX')::text) = 0,
          'a cópia de PX não contém o id de outra pessoa');
select ok(pg_temp.dados('PX') ?& array['conta', 'ministerios', 'escalas', 'disponibilidade', 'quiz', 'conteudos', 'notificacoes', 'preferencias_notificacoes', 'aparelhos_notificacoes', 'progresso'],
          'todas as chaves anteriores continuam, mais progresso');
select is(pg_temp.exec('ANO', 'select public.meus_dados()'), 'negado_banco', 'visitante não executa');

select * from finish();
rollback;
