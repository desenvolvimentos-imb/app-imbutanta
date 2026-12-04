-- T013: `enviar_tentativa_quiz` (feature 011): Q10 pontuação, Q4 quem envia (matriz §3), Q5 quiz mudou, Q7 idempotência, Q8 tentativa de
-- outra pessoa, Q9 respostas inválidas, Q23 resposta uniforme, Q24 (parte) execução, RF-033 nada de alternativa marcada. A correção
-- (acertos, itens com a resposta certa e a explicação) só existe na RESPOSTA, depois de gravar. Relógio fixo pela massa: hoje = 2026-12-10.
begin;
create extension if not exists pgtap with schema extensions;
select plan(57);

\ir fixtures/quiz_matriz.inc

-- Envia COMO o ator e devolve o jsonb da resposta, ou {"erro": "<código>"} quando a função recusa. Um erro desfaz só aquela chamada.
create function pg_temp.enviar_j(p_ator text, p_tent uuid, p_quiz uuid, p_versao uuid, p_resp jsonb) returns jsonb language plpgsql as $$
declare
  v jsonb;
begin
  perform pg_temp.como(p_ator);
  begin
    v := public.enviar_tentativa_quiz(p_tent, p_quiz, p_versao, p_resp);
  exception when others then
    v := jsonb_build_object('erro', sqlerrm);
  end;
  reset role;
  return v;
end $$;

-- O código do erro (ou 'ok' quando enviou).
create function pg_temp.enviar(p_ator text, p_tent uuid, p_quiz uuid, p_versao uuid, p_resp jsonb) returns text language sql as $$
  select coalesce(pg_temp.enviar_j(p_ator, p_tent, p_quiz, p_versao, p_resp) ->> 'erro', 'ok')
$$;

-- O comando (para mapa_tenta) de enviar as respostas certas ao quiz de código p_cod.
create function pg_temp.cmd_enviar(p_cod text) returns text language sql immutable as $$
  select format('select public.enviar_tentativa_quiz(gen_random_uuid(), %L, %L, %L::jsonb)', pg_temp.quiz(p_cod), pg_temp.versao(p_cod), pg_temp.respostas_certas(p_cod)::text)
$$;

create function pg_temp.linhas() returns bigint language sql as $$ select count(*) from public.tentativas_quiz $$;
create function pg_temp.valor(p_ator text, p_consulta text) returns text language plpgsql as $$
declare v text;
begin
  perform pg_temp.como(p_ator);
  execute p_consulta into v;
  reset role;
  return v;
end $$;

select ok(pg_temp.massa_quiz_ok(), 'a massa de teste do quiz existe');
create temp table antes as select pg_temp.linhas() as n;

-- Q4: quem consegue enviar (matriz §3) -----------------------------------------------------------------------------------------------
select is(pg_temp.mapa_tenta(pg_temp.cmd_enviar('QG2')), pg_temp.esperado_tenta('ADM LX LY LXY PX REB EXP ENT NM PY'), 'Q4 QG2: quem envia (geral publicado)');
select is(pg_temp.mapa_tenta(pg_temp.cmd_enviar('QG3')), pg_temp.esperado_tenta('ADM LX LY LXY PX REB EXP ENT NM PY'), 'Q4 QG3: quem envia (estudo arquivado)');
select is(pg_temp.mapa_tenta(pg_temp.cmd_enviar('QX2')), pg_temp.esperado_tenta('ADM LX LXY PX REB ENT'), 'Q4 QX2: quem envia (ministério X)');
select is(pg_temp.mapa_tenta(pg_temp.cmd_enviar('QX3')), pg_temp.esperado_tenta('ADM LX LXY PX REB ENT'), 'Q4 QX3: quem envia (X arquivado)');
select is(pg_temp.mapa_tenta(pg_temp.cmd_enviar('QX1')), pg_temp.esperado_tenta(''), 'Q4 QX1: NINGUÉM envia, nem quem gerencia (estudo em rascunho: usa a prévia)');
select is(pg_temp.mapa_tenta(pg_temp.cmd_enviar('QG1')), pg_temp.esperado_tenta(''), 'Q4 QG1: ninguém envia (estudo e quiz em rascunho)');
select is(pg_temp.mapa_tenta(pg_temp.cmd_enviar('QY2')), replace(pg_temp.esperado_tenta('ADM LY LXY PY'), 'ok_desfazer', 'quiz_mudou'),
          'Q4 QY2: quiz em rascunho não aceita envio (quem lê o estudo recebe quiz_mudou; os demais, sem_permissao)');
select is(pg_temp.mapa_tenta(pg_temp.cmd_enviar('QZ3'), array['ADM','LZ','PZ','PX']), 'ADM:ok_desfazer LZ:ok_desfazer PZ:ok_desfazer PX:sem_permissao', 'Q4 QZ3: ministério desativado, estudo arquivado: ADM, LZ e PZ enviam');
select is(pg_temp.linhas(), (select n from antes), 'nada ficou gravado pelo mapa (cada tentativa desfaz)');

-- Q10: pontuação certa, calculada só pelo banco -------------------------------------------------------------------------------------
create temp table guard (nome text primary key, r jsonb);
insert into guard select 'tres', pg_temp.enviar_j('PX', pg_temp.tent(101), pg_temp.quiz('QX2'), pg_temp.versao('QX2'), pg_temp.respostas_certas('QX2'));
insert into guard select 'um', pg_temp.enviar_j('PX', pg_temp.tent(102), pg_temp.quiz('QX2'), pg_temp.versao('QX2'), pg_temp.respostas_com_erros('QX2', 2));
insert into guard select 'zero', pg_temp.enviar_j('PX', pg_temp.tent(103), pg_temp.quiz('QX2'), pg_temp.versao('QX2'), pg_temp.respostas_com_erros('QX2', 3));
select is((select (r ->> 'acertos') || '/' || (r ->> 'total') from guard where nome = 'tres'), '3/3', 'Q10: tudo certo = 3 de 3');
select is((select (r ->> 'acertos') || '/' || (r ->> 'total') from guard where nome = 'um'), '1/3', 'Q10: duas erradas = 1 de 3');
select is((select (r ->> 'acertos') || '/' || (r ->> 'total') from guard where nome = 'zero'), '0/3', 'Q10: tudo errado = 0 de 3');
select is((select r ->> 'repetida' from guard where nome = 'tres'), 'false', 'a primeira vez não é repetida');
select is((select r ->> 'tentativa_id' from guard where nome = 'tres'), pg_temp.tent(101)::text, 'devolve o id da tentativa');
select is((select jsonb_array_length(r -> 'itens') from guard where nome = 'um'), 3, 'Q10: um item por pergunta');
select is((select string_agg(i ->> 'pergunta_id', ',' order by o) from guard, jsonb_array_elements(r -> 'itens') with ordinality as t (i, o) where nome = 'um'),
          pg_temp.pergunta('QX2', 1)::text || ',' || pg_temp.pergunta('QX2', 2) || ',' || pg_temp.pergunta('QX2', 3), 'Q10: os itens vêm na ordem das perguntas');
select is((select string_agg((i ->> 'acertou'), ',' order by o) from guard, jsonb_array_elements(r -> 'itens') with ordinality as t (i, o) where nome = 'um'),
          'false,false,true', 'Q10: acertou por item');
select is((select (r -> 'itens' -> 0) ->> 'marcada_id' from guard where nome = 'um'), pg_temp.alt('QX2', 1, 1)::text, 'Q10: o item traz a alternativa marcada');
select is((select (r -> 'itens' -> 0) ->> 'correta_id' from guard where nome = 'um'), pg_temp.alt('QX2', 1, 2)::text, 'Q10: o item traz a alternativa correta');
select is((select (r -> 'itens' -> 0) ->> 'explicacao' from guard where nome = 'um'), 'Explicação fictícia da pergunta 1 (QX2).', 'Q10: o item traz a explicação');
select is((select count(*) from public.tentativas_quiz where id in (pg_temp.tent(101), pg_temp.tent(102), pg_temp.tent(103))), 3::bigint, 'as três tentativas ficaram gravadas');
select is((select acertos || '/' || total || '/' || pessoa_id::text || '/' || versao::text from public.tentativas_quiz where id = pg_temp.tent(102)),
          '1/3/' || pg_temp.ator('PX') || '/' || pg_temp.versao('QX2'), 'a linha guarda pontuação, pessoa e versão');

-- RF-033: nada de alternativa marcada em linha nenhuma ------------------------------------------------------------------------------
select is((select count(*) from public.tentativas_quiz t where t::text ~* ('(' || pg_temp.alt('QX2', 1, 1)::text || '|' || pg_temp.alt('QX2', 1, 2)::text || ')')), 0::bigint,
          'RF-033: nenhuma linha de tentativa contém o id de uma alternativa marcada');

-- Q7: idempotência -------------------------------------------------------------------------------------------------------------------------
create temp table rep as
  select pg_temp.enviar_j('PX', pg_temp.tent(101), pg_temp.quiz('QX2'), pg_temp.versao('QX2'), pg_temp.respostas_certas('QX2')) as r;
select is((select r ->> 'repetida' from rep), 'true', 'Q7: o mesmo envio de novo volta com repetida = true');
select is((select (r ->> 'acertos') || '/' || (r ->> 'total') from rep), '3/3', 'Q7: a mesma pontuação');
select is((select count(*) from public.tentativas_quiz where id = pg_temp.tent(101)), 1::bigint, 'Q7: uma linha só');
-- mesmo id, mas agora com a versão trocada: devolve só a pontuação (sem correção)
update public.quizzes set versao = pg_temp.versao('QG3') where id = pg_temp.quiz('QX2');
create temp table rep2 as
  select pg_temp.enviar_j('PX', pg_temp.tent(101), pg_temp.quiz('QX2'), pg_temp.versao('QX2'), pg_temp.respostas_certas('QX2')) as r;
select is((select (r ->> 'acertos') || '/' || (r ->> 'repetida') from rep2), '3/true', 'Q7: com a versão trocada depois, ainda devolve a pontuação guardada');
select ok((select (r -> 'itens') is null or jsonb_typeof(r -> 'itens') = 'null' from rep2), 'Q7: com a versão trocada, NÃO devolve a correção (itens)');
select is(pg_temp.enviar('PX', pg_temp.tent(104), pg_temp.quiz('QX2'), pg_temp.versao('QX2'), pg_temp.respostas_certas('QX2')), 'quiz_mudou',
          'Q5: p_versao diferente da atual = quiz_mudou (um id novo não é aceito)');
select is((select count(*) from public.tentativas_quiz where id = pg_temp.tent(104)), 0::bigint, 'Q5: nada gravado');
update public.quizzes set versao = pg_temp.versao('QX2') where id = pg_temp.quiz('QX2');
select is(pg_temp.enviar('PX', pg_temp.tent(104), pg_temp.quiz('QX2'), pg_temp.versao('QX2'), pg_temp.respostas_certas('QX2')), 'ok', 'controle positivo: com a versão certa o mesmo envio passa');

-- Q5: quiz despublicado ------------------------------------------------------------------------------------------------------------------
update public.quizzes set situacao = 'rascunho' where id = pg_temp.quiz('QX3');
select is(pg_temp.enviar('PX', pg_temp.tent(105), pg_temp.quiz('QX3'), pg_temp.versao('QX3'), pg_temp.respostas_certas('QX3')), 'quiz_mudou', 'Q5: quiz voltou a rascunho = quiz_mudou');
select is((select count(*) from public.tentativas_quiz where id = pg_temp.tent(105)), 0::bigint, 'Q5: nada gravado (quiz em rascunho)');
update public.quizzes set situacao = 'publicado' where id = pg_temp.quiz('QX3');
select is(pg_temp.enviar('PX', pg_temp.tent(105), pg_temp.quiz('QX3'), pg_temp.versao('QX3'), pg_temp.respostas_certas('QX3')), 'ok', 'controle positivo: publicado de novo, o envio passa');

-- Q8: o id de outra pessoa ------------------------------------------------------------------------------------------------------------------
select is(pg_temp.enviar_j('LX', pg_temp.tent(101), pg_temp.quiz('QX2'), pg_temp.versao('QX2'), pg_temp.respostas_certas('QX2')), jsonb_build_object('erro', 'tentativa_invalida'),
          'Q8: usar o id da tentativa de PX recebe tentativa_invalida, sem pontuação nenhuma');
select is((select pessoa_id from public.tentativas_quiz where id = pg_temp.tent(101)), pg_temp.ator('PX'), 'Q8: a tentativa continua sendo de PX');
select is(pg_temp.enviar('LX', pg_temp.tent(106), pg_temp.quiz('QX2'), pg_temp.versao('QX2'), pg_temp.respostas_certas('QX2')), 'ok', 'controle positivo: LX com id próprio envia');

-- Q9: respostas inválidas -------------------------------------------------------------------------------------------------------------------
create function pg_temp.r(p_cod text, p_n integer, p_m integer) returns jsonb language sql immutable as $$
  select jsonb_build_object('pergunta_id', pg_temp.pergunta(p_cod, p_n), 'alternativa_id', pg_temp.alt(p_cod, p_n, p_m))
$$;
select is(pg_temp.enviar('PX', pg_temp.tent(110), pg_temp.quiz('QX2'), pg_temp.versao('QX2'), jsonb_build_array(pg_temp.r('QX2', 1, 2), pg_temp.r('QX2', 2, 3))),
          'respostas_incompletas', 'Q9: faltando uma pergunta');
select is(pg_temp.enviar('PX', pg_temp.tent(110), pg_temp.quiz('QX2'), pg_temp.versao('QX2'), jsonb_build_array(pg_temp.r('QX2', 1, 2), pg_temp.r('QX2', 1, 2), pg_temp.r('QX2', 2, 3))),
          'respostas_incompletas', 'Q9: pergunta repetida (e outra faltando)');
select is(pg_temp.enviar('PX', pg_temp.tent(110), pg_temp.quiz('QX2'), pg_temp.versao('QX2'), jsonb_build_array(pg_temp.r('QX2', 1, 2), pg_temp.r('QX2', 2, 3), pg_temp.r('QX2', 3, 1), pg_temp.r('QG2', 1, 2))),
          'respostas_incompletas', 'Q9: pergunta de fora do quiz');
select is(pg_temp.enviar('PX', pg_temp.tent(110), pg_temp.quiz('QX2'), pg_temp.versao('QX2'),
          jsonb_build_array(jsonb_build_object('pergunta_id', pg_temp.pergunta('QX2', 1), 'alternativa_id', pg_temp.alt('QX2', 2, 1)), pg_temp.r('QX2', 2, 3), pg_temp.r('QX2', 3, 1))),
          'resposta_invalida', 'Q9: alternativa de OUTRA pergunta');
select is(pg_temp.enviar('PX', pg_temp.tent(110), pg_temp.quiz('QX2'), pg_temp.versao('QX2'), '{}'::jsonb), 'respostas_incompletas', 'Q9: respostas que não são uma lista');
select is(pg_temp.enviar('PX', pg_temp.tent(110), pg_temp.quiz('QX2'), pg_temp.versao('QX2'), '[]'::jsonb), 'respostas_incompletas', 'Q9: lista vazia');
select is((select count(*) from public.tentativas_quiz where id = pg_temp.tent(110)), 0::bigint, 'Q9: nenhuma das recusas gravou');
select is(pg_temp.enviar('PX', pg_temp.tent(110), pg_temp.quiz('QX2'), pg_temp.versao('QX2'), pg_temp.respostas_com_erros('QX2', 1)), 'ok', 'controle positivo: respostas certas na forma passam');

-- Q23: resposta uniforme ----------------------------------------------------------------------------------------------------------------------
select is(pg_temp.enviar('PY', gen_random_uuid(), '00000000-0000-4000-8000-000000000000', pg_temp.versao('QX2'), pg_temp.respostas_certas('QX2')), 'sem_permissao', 'Q23: quiz que não existe = sem_permissao para quem não é ADM');
select is(pg_temp.enviar('ADM', gen_random_uuid(), '00000000-0000-4000-8000-000000000000', pg_temp.versao('QX2'), pg_temp.respostas_certas('QX2')), 'nao_encontrado', 'Q23: quiz que não existe = nao_encontrado só para o ADM');
select is(pg_temp.enviar('PY', gen_random_uuid(), pg_temp.quiz('QX2'), pg_temp.versao('QX2'), pg_temp.respostas_certas('QX2')), 'sem_permissao', 'Q23: quiz de outro ministério = a MESMA resposta');
select is(pg_temp.enviar('PX', gen_random_uuid(), pg_temp.quiz('QY2'), pg_temp.versao('QY2'), pg_temp.respostas_certas('QY2')), 'sem_permissao', 'Q23: quiz em rascunho de outro ministério = a MESMA resposta');
select is(pg_temp.enviar('PEN', gen_random_uuid(), pg_temp.quiz('QG2'), pg_temp.versao('QG2'), pg_temp.respostas_certas('QG2')), 'sem_permissao', 'Q23: conta pendente = sem_permissao');
select is(pg_temp.enviar('REC', gen_random_uuid(), pg_temp.quiz('QG2'), pg_temp.versao('QG2'), pg_temp.respostas_certas('QG2')), 'sem_permissao', 'Q23: acesso removido = sem_permissao');

-- Q24 (parte): execução ---------------------------------------------------------------------------------------------------------------------
select is(pg_temp.tenta('ANO', pg_temp.cmd_enviar('QG2')), 'negado_banco', 'Q24: o visitante não executa enviar_tentativa_quiz');
select is(has_function_privilege('authenticated', 'public.enviar_tentativa_quiz(uuid, uuid, uuid, jsonb)', 'execute'), true, 'Q24: authenticated executa enviar_tentativa_quiz');
select is(has_function_privilege('anon', 'public.enviar_tentativa_quiz(uuid, uuid, uuid, jsonb)', 'execute'), false, 'Q24: anon não executa enviar_tentativa_quiz');
select is(has_function_privilege('authenticated', 'public.corrigir_quiz_interna(uuid, jsonb)', 'execute'), false, 'Q24: ninguém executa corrigir_quiz_interna direto');
select is(has_function_privilege('anon', 'public.corrigir_quiz_interna(uuid, jsonb)', 'execute'), false, 'Q24: anon não executa corrigir_quiz_interna');

select * from finish();
rollback;
