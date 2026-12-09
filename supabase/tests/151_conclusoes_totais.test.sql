-- T033 (feature 017): totais para a liderança (matriz §3, regra C6). Prova: só administrador e líder do ministério do estudo veem; com menos de 5 pessoas com
-- acesso a resposta é SÓ {"suficiente": false} (nenhum número); com 5 ou mais, concluíram <= com_acesso; quem saiu do ministério não entra em
-- "concluíram"; sem nomes, ids ou datas; o resultado é o mesmo para quem pode vê-lo. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

\ir fixtures/conclusoes_massa.inc

create function pg_temp.totais(p_ator text, p_cod text) returns jsonb language sql as
  $$ select pg_temp.ler(p_ator, format('select public.totais_conclusao_estudo(%L)::text', pg_temp.est(p_cod)))::jsonb $$;
create function pg_temp.chamar(p_cod text) returns text language sql immutable as $$ select format('select public.totais_conclusao_estudo(%L)', pg_temp.est(p_cod)) $$;

select ok(pg_temp.conc_ok(), 'a massa de teste da conclusão existe');
select is(public.limiar_totais_conclusao(), 5, 'o limiar é 5 pessoas com acesso');

-- Quem vê -------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.mapa_tenta(pg_temp.chamar('X2')), pg_temp.esperado_tenta('ADM LX LXY'), 'X2: só ADM e as líderes de X (LX, LXY); os demais sem_permissao; visitante negado');
select is(pg_temp.mapa_tenta(pg_temp.chamar('Y2')), pg_temp.esperado_tenta('ADM LY LXY'), 'Y2: só ADM e as líderes de Y (LY, LXY); LX não vê os totais de Y');
select is(pg_temp.mapa_tenta(pg_temp.chamar('G2')), pg_temp.esperado_tenta('ADM'), 'G2 (geral): só o administrador');
select is(pg_temp.tenta('ADM', format('select public.totais_conclusao_estudo(%L)', gen_random_uuid())), 'nao_encontrado', 'estudo inexistente: nao_encontrado para o administrador');
select is(pg_temp.tenta('LX', format('select public.totais_conclusao_estudo(%L)', gen_random_uuid())), 'sem_permissao', 'estudo inexistente: sem_permissao para quem não é administrador (não revela)');

-- O número: X2 tem 6 com acesso (ADM, LX, LXY, PX, REB, ENT) e 2 concluíram entre eles (PX e LX; a de EXP, que saiu, não conta) -------------------
select is(pg_temp.totais('ADM', 'X2'), '{"suficiente": true, "concluiram": 2, "com_acesso": 6}'::jsonb, 'X2: 2 de 6 (pendente, conta removida e ex-participante ficam de fora)');
select is(pg_temp.totais('LX', 'X2'), pg_temp.totais('ADM', 'X2'), 'o resultado é o MESMO para quem pode vê-lo (ADM e LX)');
select is(pg_temp.totais('LXY', 'X2'), pg_temp.totais('ADM', 'X2'), 'e para LXY');
select is(pg_temp.totais('ADM', 'G2'), '{"suficiente": true, "concluiram": 3, "com_acesso": 12}'::jsonb, 'G2 (geral): 3 de 12 contas aprovadas');
select is((select array_agg(k order by k) from jsonb_object_keys(pg_temp.totais('ADM', 'X2')) k), array['com_acesso','concluiram','suficiente'],
          'só três chaves: sem nomes, ids, datas nem listas');

-- C6: abaixo do limiar, SÓ suficiente=false; no limiar, o número ---------------------------------------------------------------------------
select is(pg_temp.totais('ADM', 'Y2'), '{"suficiente": false}'::jsonb, 'Y2 tem 4 pessoas com acesso (ADM, LY, LXY, PY): suficiente=false');
select is((select array_agg(k) from jsonb_object_keys(pg_temp.totais('LY', 'Y2')) k), array['suficiente'], 'abaixo do limiar o json tem SÓ a chave suficiente (nenhum número)');
savepoint s1;
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel, desde) values (pg_temp.mi('Y'), pg_temp.ator('PZ'), 'participante', '2026-12-10 10:00+00');
insert into public.conclusoes_estudo (estudo_id, pessoa_id, concluido_em) values (pg_temp.est('Y2'), pg_temp.ator('PY'), '2026-12-10 09:00+00');
select is(pg_temp.totais('LY', 'Y2'), '{"suficiente": true, "concluiram": 1, "com_acesso": 5}'::jsonb, 'com 5 pessoas com acesso o total aparece (1 de 5)');
rollback to savepoint s1;
select is(pg_temp.totais('LY', 'Y2'), '{"suficiente": false}'::jsonb, 'ao voltar a 4, o total some de novo');

-- Permissões de execução ------------------------------------------------------------------------------------------------------------------------
select ok(not has_function_privilege('anon', 'public.totais_conclusao_estudo(uuid)', 'execute') and has_function_privilege('authenticated', 'public.totais_conclusao_estudo(uuid)', 'execute'),
          'execute: authenticated sim, anon não (controle positivo)');
select is(pg_temp.totais('ADM', 'X2') ? 'nome', false, 'nenhuma chave de nome');

select * from finish();
rollback;
