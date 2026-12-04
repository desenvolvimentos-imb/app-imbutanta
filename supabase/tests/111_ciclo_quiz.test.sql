-- T047: ciclo do quiz (feature 011): `despublicar_quiz` e `excluir_quiz`. Despublicar muda a versão e é recusado se já é rascunho;
-- excluir apaga perguntas, gabaritos e TODAS as tentativas (Q15, parte do quiz) e recriar começa sem resultados; `quiz_publicado`
-- em `salvar_quiz` vale para todos, inclusive o ADM; republicar sem mudar nada gera OUTRA versão (Q21, D3); a matriz §4 dessas duas
-- operações para os 13 atores nos 4 escopos; ministério desativado NÃO impede despublicar nem excluir; Q19: `estudos` não muda.
-- Relógio fixo pela massa: hoje = 2026-12-10.
begin;
create extension if not exists pgtap with schema extensions;
select plan(40);

\ir fixtures/quiz_matriz.inc

create function pg_temp.exec(p_ator text, p_sql text) returns text language plpgsql as $$
declare
  v text;
  v_det text;
begin
  perform pg_temp.como(p_ator);
  begin
    execute p_sql into v;
    v := 'ok:' || coalesce(v, '');
  exception when others then
    get stacked diagnostics v_det = pg_exception_detail;
    v := sqlerrm || '|' || coalesce(v_det, '');
  end;
  reset role;
  return v;
end $$;

create function pg_temp.despublicar(p_cod text) returns text language sql immutable as $$
  select format('select public.despublicar_quiz(%L)', pg_temp.est(p_cod))
$$;
create function pg_temp.excluir(p_cod text) returns text language sql immutable as $$
  select format('select public.excluir_quiz(%L)', pg_temp.est(p_cod))
$$;
create function pg_temp.salvar_um(p_estudo text) returns text language sql as $$
  select pg_temp.exec('ADM', format($f$select public.salvar_quiz(%L, jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'enunciado', 'Nova?', 'explicacao', null,
      'alternativas', jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'texto', 'A'), jsonb_build_object('id', gen_random_uuid(), 'texto', 'B')), 'correta_id', null)))$f$, pg_temp.est(p_estudo)))
$$;
create function pg_temp.estado(p_cod text) returns text language sql as $$
  select situacao::text from public.quizzes where id = pg_temp.quiz(p_cod)
$$;

select ok(pg_temp.massa_quiz_ok(), 'a massa de teste do quiz existe');

-- Matriz §4: despublicar. Os quizzes de G2, X2 e Z3 estão publicados; o de Y2 está em rascunho e vira publicado só para este teste.
update public.quizzes set situacao = 'publicado' where id = pg_temp.quiz('QY2');
create temp table antes as select (select count(*) from public.quizzes) as q, (select count(*) from public.tentativas_quiz) as t;
select is(pg_temp.mapa_tenta(pg_temp.despublicar('G2')), pg_temp.esperado_tenta('ADM'), 'despublicar no GERAL: só o ADM');
select is(pg_temp.mapa_tenta(pg_temp.despublicar('X2')), pg_temp.esperado_tenta('ADM LX LXY'), 'despublicar em X: ADM, LX e LXY');
select is(pg_temp.mapa_tenta(pg_temp.despublicar('Y2')), pg_temp.esperado_tenta('ADM LY LXY'), 'despublicar em Y: ADM, LY e LXY');
select is(pg_temp.mapa_tenta(pg_temp.despublicar('Z3'), array['ADM','LZ','PZ']), 'ADM:ok_desfazer LZ:sem_permissao PZ:sem_permissao', 'despublicar em Z (desativado): só o ADM (ministério desativado NÃO impede)');
-- Matriz §4: excluir
select is(pg_temp.mapa_tenta(pg_temp.excluir('G2')), pg_temp.esperado_tenta('ADM'), 'excluir no GERAL: só o ADM');
select is(pg_temp.mapa_tenta(pg_temp.excluir('X2')), pg_temp.esperado_tenta('ADM LX LXY'), 'excluir em X: ADM, LX e LXY');
select is(pg_temp.mapa_tenta(pg_temp.excluir('Y2')), pg_temp.esperado_tenta('ADM LY LXY'), 'excluir em Y: ADM, LY e LXY');
select is(pg_temp.mapa_tenta(pg_temp.excluir('Z3'), array['ADM','LZ','PZ']), 'ADM:ok_desfazer LZ:sem_permissao PZ:sem_permissao', 'excluir em Z (desativado): só o ADM');
select is(pg_temp.mapa_tenta($c$select public.despublicar_quiz('00000000-0000-4000-8000-000000000000')$c$), replace(pg_temp.esperado_tenta(''), 'ADM:sem_permissao', 'ADM:nao_encontrado'), 'despublicar em estudo inexistente: nao_encontrado só para o ADM');
select is(pg_temp.mapa_tenta($c$select public.excluir_quiz('00000000-0000-4000-8000-000000000000')$c$), replace(pg_temp.esperado_tenta(''), 'ADM:sem_permissao', 'ADM:nao_encontrado'), 'excluir em estudo inexistente: nao_encontrado só para o ADM');
select is(pg_temp.tenta('ANO', pg_temp.despublicar('G2')), 'negado_banco', 'o visitante não executa despublicar_quiz');
select is(pg_temp.tenta('ANO', pg_temp.excluir('G2')), 'negado_banco', 'o visitante não executa excluir_quiz');
select is((select q from antes), (select count(*) from public.quizzes), 'nada mudou pelos testes de permissão (quizzes)');
select is((select t from antes), (select count(*) from public.tentativas_quiz), 'nada mudou pelos testes de permissão (tentativas)');

-- Despublicar --------------------------------------------------------------------------------------------------------------------------------
create temp table g (n text primary key, v text);
insert into g values ('versao', (select versao::text from public.quizzes where id = pg_temp.quiz('QG2')));
insert into g values ('estudo', (select row(e.*)::text from public.estudos e where e.id = pg_temp.est('G2')));
select is(pg_temp.exec('ADM', pg_temp.despublicar('G2') || ' ') like 'ok:%', true, 'despublicar com o quiz publicado passa');
-- o `exec` roda no papel do ator e a chamada acima já gravou: confere o efeito
select is(pg_temp.estado('QG2'), 'rascunho', 'despublicar: o quiz virou rascunho');
select isnt((select versao::text from public.quizzes where id = pg_temp.quiz('QG2')), (select v from g where n = 'versao'), 'Q21: despublicar muda a versão');
select is((select row(e.*)::text from public.estudos e where e.id = pg_temp.est('G2')), (select v from g where n = 'estudo'), 'Q19: despublicar_quiz não toca em estudos');
select is(pg_temp.exec('ADM', pg_temp.despublicar('G2')), 'transicao_invalida|', 'despublicar um quiz que já é rascunho = transicao_invalida');
select is((select count(*) from public.tentativas_quiz where quiz_id = pg_temp.quiz('QG2')), 4::bigint, 'despublicar NÃO apaga as tentativas (as pontuações continuam registradas)');
-- quiz_publicado e o controle positivo
update public.quizzes set situacao = 'publicado' where id = pg_temp.quiz('QG2');
select is(pg_temp.salvar_um('G2'), 'quiz_publicado|', 'salvar com o quiz publicado = quiz_publicado, até para o ADM');
select is(pg_temp.exec('ADM', pg_temp.despublicar('G2')) like 'ok:%', true, 'controle positivo: despublica');
select is(pg_temp.salvar_um('G2') like 'ok:%', true, 'controle positivo: depois de despublicar, o mesmo salvar passa');
-- republicar sem mudar nada gera OUTRA versão
update public.quizzes set situacao = 'rascunho' where id = pg_temp.quiz('QX3');
create temp table pub as select versao::text as v from public.quizzes where id = pg_temp.quiz('QX3');
select is(pg_temp.exec('ADM', format('select (public.publicar_quiz(%L)).situacao::text', pg_temp.est('X3'))), 'ok:publicado', 'republicar um quiz completo sem mudar nada passa');
select isnt((select versao::text from public.quizzes where id = pg_temp.quiz('QX3')), (select v from pub), 'Q21 (D3): republicar sem mudar nada gera OUTRA versão');
select is(pg_temp.exec('ADM', pg_temp.despublicar('X3')) like 'ok:%', true, 'despublicar de novo passa');
select isnt((select versao::text from public.quizzes where id = pg_temp.quiz('QX3')), (select v from pub), 'a versão depois de despublicar também difere da original');

-- Excluir --------------------------------------------------------------------------------------------------------------------------------------
create temp table antes_exc as select (select row(e.*)::text from public.estudos e where e.id = pg_temp.est('X2')) as estudo;
select is((select count(*) from public.tentativas_quiz where quiz_id = pg_temp.quiz('QX2')), 2::bigint, 'antes de excluir QX2 há 2 tentativas');
select is(pg_temp.exec('LX', pg_temp.excluir('X2')) like 'ok:%', true, 'o líder exclui o quiz de X2');
select is((select count(*) from public.quizzes where id = pg_temp.quiz('QX2')), 0::bigint, 'excluir apaga o quiz');
select is((select count(*) from public.perguntas_quiz where quiz_id = pg_temp.quiz('QX2')), 0::bigint, 'excluir apaga as perguntas');
select is((select count(*) from public.alternativas_quiz where pergunta_id = pg_temp.pergunta('QX2', 1)), 0::bigint, 'excluir apaga as alternativas');
select is((select count(*) from public.gabaritos_quiz where pergunta_id = pg_temp.pergunta('QX2', 1)), 0::bigint, 'excluir apaga os gabaritos');
select is((select count(*) from public.tentativas_quiz where id in (pg_temp.tent(5), pg_temp.tent(6))), 0::bigint, 'excluir apaga TODAS as tentativas');
select is((select row(e.*)::text from public.estudos e where e.id = pg_temp.est('X2')), (select estudo from antes_exc), 'Q19: excluir_quiz não toca em estudos');
select is((select count(*) from public.tentativas_quiz where quiz_id = pg_temp.quiz('QG2')), 4::bigint, 'as tentativas de OUTRO quiz continuam');
select is(pg_temp.exec('LX', pg_temp.excluir('X2')), 'nao_encontrado|', 'excluir quem não tem quiz (líder, estudo existente) = nao_encontrado');
-- recriar começa sem resultados
select is(pg_temp.exec('LX', format($f$select public.salvar_quiz(%L, '[]'::jsonb)$f$, pg_temp.est('X2'))) like 'ok:%', true, 'recriar o quiz do estudo passa');
select is((select count(*) from public.tentativas_quiz where quiz_id = (select id from public.quizzes where estudo_id = pg_temp.est('X2'))), 0::bigint, 'recriar começa SEM resultados');

select * from finish();
rollback;
