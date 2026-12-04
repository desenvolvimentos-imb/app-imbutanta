-- T066 (feature 011): o acesso ao quiz muda no tempo (matriz §7, T1 a T10) e o que isso causa em Q6, Q15, Q17, Q18 e Q19. Cada cenário roda
-- num SAVEPOINT desfeito ao final; todo "recusado" tem o controle positivo (o mesmo envio ANTES da mudança passa). Os testes provam que
-- a regra é HERDADA de `pode_ler_estudo` e das travas já criadas (nenhuma migração nova): a sabotagem da T072 mostra que eles falham de verdade.
-- Relógio fixo pela massa: hoje = 2026-12-10.
begin;
create extension if not exists pgtap with schema extensions;
select plan(36);

\ir fixtures/quiz_matriz.inc

create function pg_temp.exec(p_ator text, p_sql text) returns text language plpgsql as $$
declare
  v text;
begin
  perform pg_temp.como(p_ator);
  begin
    execute p_sql into v;
    v := 'ok:' || coalesce(v, '');
  exception when others then
    v := sqlerrm;
  end;
  reset role;
  return v;
end $$;

-- Envia (as respostas certas, com a versão informada) como o ator; devolve 'ok:<json>' ou o código do erro.
create function pg_temp.enviar(p_ator text, p_cod text, p_versao uuid, p_tent uuid default gen_random_uuid()) returns text language sql as $$
  select pg_temp.exec(p_ator, format('select public.enviar_tentativa_quiz(%L, %L, %L, %L::jsonb)', p_tent, pg_temp.quiz(p_cod), p_versao, pg_temp.respostas_certas(p_cod)::text))
$$;
create function pg_temp.codigo(p_resultado text) returns text language sql immutable as $$
  select case when p_resultado like 'ok:%' then 'ok' else p_resultado end
$$;
create function pg_temp.linhas() returns bigint language sql as $$ select count(*) from public.tentativas_quiz $$;
create function pg_temp.versao_atual(p_cod text) returns uuid language sql as $$ select versao from public.quizzes where id = pg_temp.quiz(p_cod) $$;
create function pg_temp.vejo(p_ator text, p_cod text) returns text language plpgsql as $$
declare v text;
begin
  perform pg_temp.como(p_ator);
  select count(*)::text into v from public.quizzes where id = pg_temp.quiz(p_cod);
  reset role;
  return v;
end $$;

create function pg_temp.valor_pont(p_ator text, p_cod text) returns text language plpgsql as $$
declare v text;
begin
  perform pg_temp.como(p_ator);
  select ultima_acertos || '/' || ultima_total into v from public.minhas_pontuacoes_quiz where quiz_id = pg_temp.quiz(p_cod);
  reset role;
  return v;
end $$;

select ok(pg_temp.massa_quiz_ok(), 'a massa de teste do quiz existe');
create temp table base as select pg_temp.linhas() as n;

-- T1 / Q6: PX sai de X enquanto responde QX2 e envia -------------------------------------------------------------------------------------
savepoint t1;
select is(pg_temp.codigo(pg_temp.enviar('PX', 'QX2', pg_temp.versao('QX2'))), 'ok', 'T1 controle positivo: PX, ainda no ministério, envia');
rollback to savepoint t1;
savepoint t1b;
delete from public.participacoes_ministerio where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('PX');
create temp table t1_antes on commit drop as select pg_temp.linhas() as n;
select is(pg_temp.enviar('PX', 'QX2', pg_temp.versao('QX2')), 'sem_permissao', 'T1: PX saiu de X e envia: sem_permissao');
select is(pg_temp.linhas(), (select n from t1_antes), 'T1: nada foi gravado');
select is(pg_temp.vejo('PX', 'QX2'), '0', 'T1: PX também deixou de ver o quiz');
rollback to savepoint t1b;

-- T2 / Q5: LX despublica QX2 enquanto PX responde; PX envia a versão antiga ---------------------------------------------------------------
savepoint t2;
create temp table t2_antes on commit drop as select pg_temp.linhas() as n;
select is(pg_temp.exec('LX', format('select (public.despublicar_quiz(%L)).situacao::text', pg_temp.est('X2'))), 'ok:rascunho', 'T2: o líder despublica o quiz');
select is(pg_temp.enviar('PX', 'QX2', pg_temp.versao('QX2')), 'quiz_mudou', 'T2: PX envia a versão antiga: quiz_mudou');
select is(pg_temp.linhas(), (select n from t2_antes), 'T2: nada foi gravado');
rollback to savepoint t2;

-- T3: LX despublica e publica de novo SEM mudar nada; PX envia a versão antiga ------------------------------------------------------------
savepoint t3;
select is(pg_temp.exec('LX', format('select public.despublicar_quiz(%L)', pg_temp.est('X2'))) like 'ok:%', true, 'T3: despublica');
select is(pg_temp.exec('LX', format('select (public.publicar_quiz(%L)).situacao::text', pg_temp.est('X2'))), 'ok:publicado', 'T3: publica de novo sem mudar nada');
select is(pg_temp.enviar('PX', 'QX2', pg_temp.versao('QX2')), 'quiz_mudou', 'T3: a versão antiga já não vale: quiz_mudou');
select is(pg_temp.codigo(pg_temp.enviar('PX', 'QX2', pg_temp.versao_atual('QX2'))), 'ok', 'T3 controle positivo: com a versão nova o envio passa');
rollback to savepoint t3;

-- T4 / Q18: o ESTUDO X2 volta a rascunho; PX envia ---------------------------------------------------------------------------------------
savepoint t4;
update public.estudos set situacao = 'rascunho' where id = pg_temp.est('X2');
select is(pg_temp.enviar('PX', 'QX2', pg_temp.versao('QX2')), 'sem_permissao', 'T4: estudo em rascunho, PX envia: sem_permissao');
select is(pg_temp.vejo('PX', 'QX2'), '0', 'Q18: com o estudo em rascunho o quiz publicado some para o leitor');
select is(pg_temp.vejo('LX', 'QX2'), '1', 'Q18 controle positivo: quem gerencia continua vendo');
update public.estudos set situacao = 'publicado' where id = pg_temp.est('X2');
select is(pg_temp.vejo('PX', 'QX2'), '1', 'Q18: publicar o estudo de novo devolve o quiz');
select is(pg_temp.codigo(pg_temp.enviar('PX', 'QX2', pg_temp.versao('QX2'))), 'ok', 'Q18: e o envio volta a passar');
rollback to savepoint t4;

-- T5 / Q17: o estudo é ARQUIVADO e o quiz segue legível e respondível --------------------------------------------------------------------
savepoint t5;
update public.estudos set situacao = 'arquivado' where id = pg_temp.est('X2');
select is(pg_temp.codigo(pg_temp.enviar('PX', 'QX2', pg_temp.versao('QX2'))), 'ok', 'T5: estudo arquivado, PX envia a versão atual: aceito');
select is(pg_temp.vejo('PX', 'QX2'), '1', 'T5: o leitor continua vendo o quiz do estudo arquivado');
rollback to savepoint t5;

-- T6 / Q17: ministério DESATIVADO ---------------------------------------------------------------------------------------------------------
select is(pg_temp.codigo(pg_temp.enviar('PZ', 'QZ3', pg_temp.versao('QZ3'))), 'ok', 'T6: PZ (participante do ministério desativado) ainda responde o quiz arquivado de Z');
savepoint t6;
update public.quizzes set situacao = 'rascunho' where id = pg_temp.quiz('QZ3');
select is(pg_temp.exec('ADM', format('select public.publicar_quiz(%L)', pg_temp.est('Z3'))), 'ministerio_inativo', 'Q17: publicar quiz de ministério desativado: ministerio_inativo');
rollback to savepoint t6;
select is(pg_temp.exec('ADM', format('select (public.despublicar_quiz(%L)).situacao::text', pg_temp.est('Z3'))), 'ok:rascunho', 'Q17: despublicar segue permitido em Z');
select is(pg_temp.exec('ADM', format('select public.excluir_quiz(%L)', pg_temp.est('Z3'))) like 'ok:%', true, 'Q17: excluir segue permitido em Z');

-- T7: reenvio com o MESMO identificador conta uma vez ---------------------------------------------------------------------------------------
savepoint t7;
create temp table t7_antes on commit drop as select pg_temp.linhas() as n;
select pg_temp.enviar('PX', 'QG2', pg_temp.versao('QG2'), '00000000-0000-0000-0000-0000000007e7') is not null as _;
select pg_temp.enviar('PX', 'QG2', pg_temp.versao('QG2'), '00000000-0000-0000-0000-0000000007e7') is not null as _;
select is(pg_temp.linhas(), (select n + 1 from t7_antes), 'T7: dois envios do mesmo identificador deixam UMA linha a mais');
rollback to savepoint t7;

-- T8 / Q6: excluir a conta apaga os resultados da pessoa ---------------------------------------------------------------------------------
savepoint t8;
delete from public.perfis where id = pg_temp.ator('PX');
select is((select count(*) from public.tentativas_quiz where pessoa_id = pg_temp.ator('PX')), 0::bigint, 'T8: excluir a conta apaga as tentativas dela');
select ok(exists (select 1 from public.tentativas_quiz where pessoa_id = pg_temp.ator('LX')), 'T8: as dos outros ficam');
rollback to savepoint t8;

-- T9 / Q15: quiz excluído e recriado começa sem resultados ---------------------------------------------------------------------------------
savepoint t9;
select is(pg_temp.exec('LX', format('select public.excluir_quiz(%L)', pg_temp.est('X2'))) like 'ok:%', true, 'T9: o líder exclui o quiz de X2');
select is(pg_temp.exec('LX', format($f$select public.salvar_quiz(%L, jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'enunciado', 'Nova?', 'explicacao', null,
    'alternativas', jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'texto', 'A'), jsonb_build_object('id', gen_random_uuid(), 'texto', 'B')), 'correta_id', null)))$f$, pg_temp.est('X2'))) like 'ok:%',
          true, 'T9: e recria');
select is((select count(*) from public.tentativas_quiz t join public.quizzes q on q.id = t.quiz_id where q.estudo_id = pg_temp.est('X2')), 0::bigint, 'T9: o quiz recriado não tem resultados antigos');
rollback to savepoint t9;

-- T10 / Q15: excluir o ESTUDO apaga tudo ----------------------------------------------------------------------------------------------------
savepoint t10;
delete from public.estudos where id = pg_temp.est('X2');
select is((select count(*) from public.quizzes where id = pg_temp.quiz('QX2')) + (select count(*) from public.perguntas_quiz where quiz_id = pg_temp.quiz('QX2'))
        + (select count(*) from public.gabaritos_quiz where pergunta_id = pg_temp.pergunta('QX2', 1)) + (select count(*) from public.tentativas_quiz where quiz_id = pg_temp.quiz('QX2')),
          0::bigint, 'T10: excluir o estudo apaga o quiz, as perguntas, os gabaritos e as tentativas');
rollback to savepoint t10;

-- Q19: salvar o quiz nunca altera o estudo ----------------------------------------------------------------------------------------------
create temp table estudo_antes as select row(e.*)::text as linha from public.estudos e where e.id = pg_temp.est('Y1');
select is(pg_temp.exec('ADM', format($f$select public.salvar_quiz(%L, jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'enunciado', 'Q?', 'explicacao', null,
    'alternativas', jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'texto', 'A'), jsonb_build_object('id', gen_random_uuid(), 'texto', 'B')), 'correta_id', null)))$f$, pg_temp.est('Y1'))) like 'ok:%',
          true, 'Q19: salvar o quiz de X1 funciona');
select is((select row(e.*)::text from public.estudos e where e.id = pg_temp.est('Y1')), (select linha from estudo_antes), 'Q19: o estudo não mudou (nem editado_em)');

-- Sai e VOLTA ao ministério: vê o quiz de novo e as pontuações antigas voltam a aparecer ------------------------------------------------
savepoint volta;
delete from public.participacoes_ministerio where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('PX');
select is(pg_temp.vejo('PX', 'QX2'), '0', 'sai do ministério: não vê o quiz');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel, desde) values (pg_temp.mi('X'), pg_temp.ator('PX'), 'participante', '2026-12-10 10:00+00');
select is(pg_temp.vejo('PX', 'QX2'), '1', 'volta ao ministério: vê o quiz de novo');
select is(pg_temp.valor_pont('PX', 'QX2'), '3/3', 'e a pontuação antiga (3 de 3) continua dele');
rollback to savepoint volta;

select is(pg_temp.linhas(), (select n from base), 'ao fim, nada ficou gravado pelos cenários (tudo desfeito)');

select * from finish();
rollback;
