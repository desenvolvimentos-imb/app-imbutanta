-- T060 (feature 011): PRIVACIDADE dos resultados, matriz §5. Cenário fixo da massa: QG2 tem tentativas de ADM (3/3), PX (2/3), LX (1/3) e NM (0/3);
-- QX2, de PX (3/3) e LX (2/3). Prova: cada ator lê SÓ as próprias tentativas (nem ADM vê as dos outros), `resumo_quiz` só para quem
-- gerencia, `{suficiente:false}` SEM número com menos de 3 pessoas (Q13), só a versão atual e só a última de cada pessoa, a prévia nunca
-- grava, nenhum papel lê tentativa alheia (Q14) e a exclusão da conta recalcula o resumo (Q16). Só dados fictícios; hoje = 2026-12-10.
begin;
create extension if not exists pgtap with schema extensions;
select plan(33);

\ir fixtures/quiz_matriz.inc

create function pg_temp.valor(p_ator text, p_consulta text) returns text language plpgsql as $$
declare v text;
begin
  perform pg_temp.como(p_ator);
  execute p_consulta into v;
  reset role;
  return v;
end $$;
create function pg_temp.resumo(p_ator text, p_cod text) returns jsonb language plpgsql as $$
declare v jsonb;
begin
  perform pg_temp.como(p_ator);
  select public.resumo_quiz(pg_temp.est(p_cod)) into v;
  reset role;
  return v;
end $$;
create function pg_temp.contar(p_quiz text) returns text language sql immutable as $$
  select format('select count(*) from public.tentativas_quiz where quiz_id = %L', pg_temp.quiz(p_quiz))
$$;
create function pg_temp.contar_visao(p_quiz text) returns text language sql immutable as $$
  select format('select count(*) from public.minhas_pontuacoes_quiz where quiz_id = %L', pg_temp.quiz(p_quiz))
$$;
create function pg_temp.chamar_resumo(p_cod text) returns text language sql immutable as $$
  select format('select public.resumo_quiz(%L)', pg_temp.est(p_cod))
$$;

select ok(pg_temp.massa_quiz_ok(), 'a massa de teste do quiz existe');

-- Matriz §5: cada ator lê SÓ as próprias tentativas e pontuações (ADM não vê as de PX, LX, NM) -----------------------------------------
select is(pg_temp.mapa(pg_temp.contar('QG2')), pg_temp.esperado('ADM LX PX NM'), 'tentativas_quiz de QG2: cada um só enxerga a PRÓPRIA (4 donos, 1 linha cada)');
select is(pg_temp.valor('ADM', pg_temp.contar('QG2')), '1', 'ADM vê UMA linha de QG2, a dele (controle: não zero, não quatro)');
select is(pg_temp.mapa(pg_temp.contar_visao('QG2')), pg_temp.esperado('ADM LX PX NM'), 'minhas_pontuacoes_quiz de QG2: só as próprias');
select is(pg_temp.mapa(pg_temp.contar('QX2')), pg_temp.esperado('LX PX'), 'tentativas_quiz de QX2: só LX e PX, cada um a sua');
select is(pg_temp.valor('ADM', 'select count(*) from public.tentativas_quiz'), '1', 'ADM não vê nenhuma tentativa de outra pessoa em NENHUM quiz (só a dele)');
select is(pg_temp.tenta('ANO', pg_temp.contar('QG2')), 'negado_banco', 'anon: permission denied em tentativas_quiz');

-- resumo_quiz por ator (matriz §5, última coluna) ---------------------------------------------------------------------------------------
select is(pg_temp.resumo('ADM', 'G2'), '{"suficiente": true, "pessoas": 4, "media_percentual": 50}'::jsonb, 'ADM, G2: 4 pessoas, média round(100*6/12) = 50');
select is(pg_temp.resumo('LX', 'X2'), '{"suficiente": false}'::jsonb, 'LX, X2 (2 pessoas): SÓ suficiente=false, sem quantidade nem média');
select is(pg_temp.resumo('ADM', 'X2'), '{"suficiente": false}'::jsonb, 'ADM, X2: o mesmo (2 pessoas)');
select is(pg_temp.mapa_tenta(pg_temp.chamar_resumo('X2')), pg_temp.esperado_tenta('ADM LX LXY'), 'resumo_quiz de X2: só ADM, LX e LXY; os demais, sem_permissao');
select is(pg_temp.mapa_tenta(pg_temp.chamar_resumo('G2')), pg_temp.esperado_tenta('ADM'), 'resumo_quiz de G2 (geral): só ADM');
select is(pg_temp.tenta('PX', pg_temp.chamar_resumo('G2')), 'sem_permissao', 'PX (participante) não vê o resumo');
select is(pg_temp.tenta('ANO', pg_temp.chamar_resumo('G2')), 'negado_banco', 'anon: sem execute');
select ok(not has_function_privilege('anon', 'public.resumo_quiz(uuid)', 'execute') and has_function_privilege('authenticated', 'public.resumo_quiz(uuid)', 'execute'),
          'execute: authenticated sim, anon não (controle positivo)');

-- Q13: com 0, 1 e 2 pessoas SÓ suficiente=false (as chaves de número NÃO existem); com 3, número ---------------------------------------------
select is((select array_agg(k order by k) from jsonb_object_keys(pg_temp.resumo('ADM', 'X2')) k), array['suficiente'], 'com 2 pessoas o json tem SÓ a chave suficiente');
select ok(not (pg_temp.resumo('LX', 'X2') ? 'pessoas') and not (pg_temp.resumo('LX', 'X2') ? 'media_percentual'), 'a chave pessoas e a media_percentual NÃO existem com 2 pessoas');
delete from public.tentativas_quiz where id = pg_temp.tent(6);
select is(pg_temp.resumo('LX', 'X2'), '{"suficiente": false}'::jsonb, 'com 1 pessoa: suficiente=false');
delete from public.tentativas_quiz where id = pg_temp.tent(5);
select is(pg_temp.resumo('LX', 'X2'), '{"suficiente": false}'::jsonb, 'com 0 pessoas: suficiente=false');
delete from public.tentativas_quiz where id = pg_temp.tent(4);
select is(pg_temp.resumo('ADM', 'G2'), '{"suficiente": true, "pessoas": 3, "media_percentual": 67}'::jsonb, 'com 3 pessoas: número (ADM 3, PX 2, LX 1 de 3 = 6/9 = 67)');
delete from public.tentativas_quiz where id = pg_temp.tent(3);
select is(pg_temp.resumo('ADM', 'G2'), '{"suficiente": false}'::jsonb, 'cai para 2 pessoas: some o número de novo');

-- Só a ÚLTIMA tentativa de cada pessoa e uma pessoa conta uma vez ----------------------------------------------------------------------------
insert into public.tentativas_quiz (id, quiz_id, pessoa_id, versao, acertos, total, criado_em) values
  (gen_random_uuid(), pg_temp.quiz('QG2'), pg_temp.ator('NM'), pg_temp.versao('QG2'), 1, 3, '2026-12-09 18:00+00'),
  (gen_random_uuid(), pg_temp.quiz('QG2'), pg_temp.ator('LX'), pg_temp.versao('QG2'), 3, 3, '2026-12-09 19:00+00'),
  (gen_random_uuid(), pg_temp.quiz('QG2'), pg_temp.ator('NM'), pg_temp.versao('QG2'), 2, 3, '2026-12-09 20:00+00'),
  (gen_random_uuid(), pg_temp.quiz('QG2'), pg_temp.ator('NM'), pg_temp.versao('QG2'), 3, 3, '2026-12-01 20:00+00');
-- Últimas: ADM 3 (09/12 12h), PX 2 (09/12 13h), LX 3 (09/12 19h), NM 2 (09/12 20h; a de 01/12 é antiga e a de 18h é anterior): 10/12 = 83.
select is(pg_temp.resumo('ADM', 'G2'), '{"suficiente": true, "pessoas": 4, "media_percentual": 83}'::jsonb, 'conta a ÚLTIMA de cada pessoa (NM tem 4 tentativas e conta uma vez): 10/12 = 83');

-- Só a VERSÃO ATUAL: tentativas de versão antiga não entram -------------------------------------------------------------------------------------
update public.tentativas_quiz set versao = gen_random_uuid() where quiz_id = pg_temp.quiz('QG2') and pessoa_id in (pg_temp.ator('LX'), pg_temp.ator('NM'));
select is(pg_temp.resumo('ADM', 'G2'), '{"suficiente": false}'::jsonb, 'LX e NM são de versão antiga: só 2 pessoas na versão atual, suficiente=false');
update public.tentativas_quiz set versao = pg_temp.versao('QG2') where quiz_id = pg_temp.quiz('QG2');

-- A prévia NUNCA grava ---------------------------------------------------------------------------------------------------------------------------
create temp table antes_previa as select count(*) as n from public.tentativas_quiz;
select ok(pg_temp.tenta('ADM', format('select public.corrigir_previa_quiz(%L, %L::jsonb)', pg_temp.est('G2'), pg_temp.respostas_certas('QG2')::text)) = 'ok_desfazer',
          'a prévia funciona para quem gerencia (controle positivo)');
select is((select count(*) from public.tentativas_quiz), (select n from antes_previa), 'a prévia não grava nenhuma tentativa');

-- Q14: nenhum papel lê tentativa de outra pessoa por tabela, visão ou função; o resumo não devolve datas, ids nem listas ------------------
select ok(not (select bool_or(pg_temp.resumo('ADM', 'G2')::text ~* '(20[0-9]{2}-|[0-9a-f]{8}-[0-9a-f]{4}|\[)')), 'o resumo não traz datas, ids nem listas');
select is(pg_temp.valor('LX', 'select count(*) from public.tentativas_quiz where pessoa_id <> auth.uid()'), '0', 'LX não lê a tentativa de ninguém além da própria');
select is(pg_temp.valor('ADM', 'select count(*) from public.tentativas_quiz where pessoa_id <> auth.uid()'), '0', 'nem ADM lê tentativa de outra pessoa');

-- Q16: excluir a conta apaga os resultados dela e o resumo recalcula; quiz e tentativas dos outros ficam ---------------------------------
create temp table antes_conta as select count(*) filter (where pessoa_id <> pg_temp.ator('NM')) as dos_outros from public.tentativas_quiz;
delete from public.perfis where id = pg_temp.ator('NM');
select is((select count(*) from public.tentativas_quiz where pessoa_id = pg_temp.ator('NM')), 0::bigint, 'as tentativas de quem excluiu a conta somem');
select is((select count(*) from public.tentativas_quiz), (select dos_outros from antes_conta), 'as tentativas dos outros ficam');
select ok(exists (select 1 from public.quizzes where id = pg_temp.quiz('QG2')), 'o quiz continua existindo');
select is(pg_temp.resumo('ADM', 'G2'), '{"suficiente": true, "pessoas": 3, "media_percentual": 89}'::jsonb, 'recalcula sem a pessoa excluída: ADM 3, PX 2, LX 3 = 8/9 = 89');
delete from public.perfis where id = pg_temp.ator('PX');
select is(pg_temp.resumo('ADM', 'G2'), '{"suficiente": false}'::jsonb, 'cai abaixo de 3 pessoas: volta a suficiente=false');

select * from finish();
rollback;
