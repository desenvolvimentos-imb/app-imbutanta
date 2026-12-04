-- T035: `salvar_quiz` e `publicar_quiz` (feature 011): Q1 um quiz por estudo, Q2 completude ao publicar (com o DETAIL exato), Q3 limites,
-- Q12 prévia não grava, Q19 não toca em `estudos`, Q21 (parte) versão muda, atomicidade, rascunho incompleto, quiz publicado não salva.
-- Observação: "duas alternativas corretas" não existe neste modelo (o gabarito guarda UMA alternativa por pergunta, chave primária),
-- então o caso do contrato se reduz a "nenhuma correta". Relógio fixo pela massa: hoje = 2026-12-10.
begin;
create extension if not exists pgtap with schema extensions;
select plan(61);

\ir fixtures/quiz_matriz.inc

-- Roda um comando COMO o ator e devolve 'ok:<resultado>' ou '<código>|<detalhe>'. Um erro desfaz só aquele comando.
create function pg_temp.exec(p_ator text, p_sql text) returns text language plpgsql as $$
declare
  v text;
  v_msg text;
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

-- Identificadores novos, uma pergunta (k) com alternativas (k*10+m).
create function pg_temp.nu(k integer) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-f0000000' || lpad(k::text, 4, '0'))::uuid
$$;
-- Uma pergunta em JSON. `p_correta` é a posição (1 a N) da correta, ou nulo.
create function pg_temp.p(k integer, p_enunciado text, p_alts text[], p_correta integer default null, p_explicacao text default null) returns jsonb language sql immutable as $$
  select jsonb_build_object('id', pg_temp.nu(k * 10), 'enunciado', p_enunciado, 'explicacao', p_explicacao,
           'alternativas', (select jsonb_agg(jsonb_build_object('id', pg_temp.nu((k * 10 + m)::integer), 'texto', t) order by m) from unnest(p_alts) with ordinality as x (t, m)),
           'correta_id', case when p_correta is null then null else pg_temp.nu(k * 10 + p_correta) end)
$$;
create function pg_temp.salvar(p_perguntas jsonb, p_estudo text default 'Y1') returns text language sql as $$
  select pg_temp.exec('ADM', format('select public.salvar_quiz(%L, %L::jsonb)', pg_temp.est(p_estudo), p_perguntas::text))
$$;
create function pg_temp.publicar(p_estudo text default 'Y1') returns text language sql as $$
  select pg_temp.exec('ADM', format('select (public.publicar_quiz(%L)).situacao::text', pg_temp.est(p_estudo)))
$$;
create function pg_temp.estado(p_estudo text default 'Y1') returns text language sql as $$
  select situacao::text from public.quizzes where estudo_id = pg_temp.est(p_estudo)
$$;
create function pg_temp.versao_de(p_estudo text default 'Y1') returns uuid language sql as $$
  select versao from public.quizzes where estudo_id = pg_temp.est(p_estudo)
$$;

select ok(pg_temp.massa_quiz_ok(), 'a massa de teste do quiz existe');

-- Q1: um quiz por estudo --------------------------------------------------------------------------------------------------------------------------------
create temp table g (n text primary key, v text);
insert into g values ('antes_estudo', (select row(e.*)::text from public.estudos e where e.id = pg_temp.est('Y1')));
insert into g values ('id1', pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'Primeira?', array['A', 'B', 'C'], 2, 'Porque sim.'), pg_temp.p(2, 'Segunda?', array['X', 'Y'], 1))));
insert into g values ('v1', pg_temp.versao_de()::text);
select ok((pg_temp.exec('ADM', format('select count(*) from public.quizzes where estudo_id = %L', pg_temp.est('Y1')))) like 'ok:1', 'Q1: o primeiro salvar cria o quiz');
select is((select estado from (select pg_temp.estado() as estado) x), 'rascunho', 'o quiz nasce em RASCUNHO');
select is((select criado_por from public.quizzes where estudo_id = pg_temp.est('Y1')), pg_temp.ator('ADM'), 'o autor fica registrado');
insert into g values ('id2', pg_temp.salvar(jsonb_build_array(pg_temp.p(3, 'Outra?', array['M', 'N'], 1))));
select is((select v from g where n = 'id2'), (select v from g where n = 'id1'), 'Q1: o segundo salvar REAPROVEITA o quiz (mesmo id)');
select is((select count(*) from public.quizzes where estudo_id = pg_temp.est('Y1')), 1::bigint, 'Q1: continua um quiz só');
select throws_ok($$insert into public.quizzes (estudo_id) values ((select estudo_id from public.quizzes where estudo_id = '00000000-0000-0000-0000-000000000000'::uuid))$$, '23502', null, 'controle do teste: inserir sem estudo é recusado');
select throws_ok(format($f$insert into public.quizzes (estudo_id) values (%L)$f$, pg_temp.est('Y1')), '23505', null, 'Q1: o unique impede o segundo quiz por qualquer caminho');

-- Q21 e Q19 ------------------------------------------------------------------------------------------------------------------------------------------------
select isnt(pg_temp.versao_de()::text, (select v from g where n = 'v1'), 'Q21: salvar muda a versão');
select is((select row(e.*)::text from public.estudos e where e.id = pg_temp.est('Y1')), (select v from g where n = 'antes_estudo'), 'Q19: salvar_quiz não toca em estudos (a linha é idêntica)');
select is((select string_agg(enunciado, '|') from public.perguntas_quiz where quiz_id = (select id from public.quizzes where estudo_id = pg_temp.est('Y1'))), 'Outra?', 'salvar SUBSTITUI tudo (só a pergunta nova ficou)');

-- Posições e gabarito -------------------------------------------------------------------------------------------------------------------------------------
select pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'P um', array['a1', 'a2', 'a3'], 3, 'Expl um'), pg_temp.p(2, 'P dois', array['b1', 'b2'], 1), pg_temp.p(3, 'P três', array['c1', 'c2'], 2))) is not null as _;
select is((select string_agg(posicao::text || ':' || enunciado, ' ' order by posicao) from public.perguntas_quiz where quiz_id = (select id from public.quizzes where estudo_id = pg_temp.est('Y1'))),
          '1:P um 2:P dois 3:P três', 'a ordem do array vira posição 1, 2, 3');
select is((select string_agg(posicao::text || ':' || texto, ' ' order by posicao) from public.alternativas_quiz where pergunta_id = pg_temp.nu(10)), '1:a1 2:a2 3:a3', 'alternativas ganham posição 1, 2, 3');
select is((select alternativa_id from public.gabaritos_quiz where pergunta_id = pg_temp.nu(10)), pg_temp.nu(13), 'o gabarito guarda a alternativa correta');
select is((select explicacao from public.gabaritos_quiz where pergunta_id = pg_temp.nu(10)), 'Expl um', 'e a explicação');
-- reordenar uma alternativa mantém a marca de correta com ela
select pg_temp.salvar(jsonb_build_array(jsonb_set(pg_temp.p(1, 'P um', array['a3', 'a1', 'a2'], 1), '{alternativas}',
   jsonb_build_array(jsonb_build_object('id', pg_temp.nu(13), 'texto', 'a3'), jsonb_build_object('id', pg_temp.nu(11), 'texto', 'a1'), jsonb_build_object('id', pg_temp.nu(12), 'texto', 'a2')))
   || jsonb_build_object('correta_id', pg_temp.nu(13)))) is not null as _;
select is((select a.posicao::text from public.gabaritos_quiz g join public.alternativas_quiz a on a.id = g.alternativa_id where g.pergunta_id = pg_temp.nu(10)), '1', 'reordenar: a correta foi com a alternativa (agora na posição 1)');
-- remover a alternativa correta deixa a pergunta sem correta; a publicação recusa
select pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'P um', array['a1', 'a2'], null))) is not null as _;
select is((select alternativa_id from public.gabaritos_quiz where pergunta_id = pg_temp.nu(10)), null, 'sem correta marcada: o gabarito fica com alternativa nula');

-- Rascunho incompleto é salvo -----------------------------------------------------------------------------------------------------------------------------
select ok((pg_temp.salvar(jsonb_build_array(pg_temp.p(1, '', array['', ''], null), pg_temp.p(2, '   ', array['solta'], null)))) like 'ok:%', 'rascunho incompleto (enunciado vazio, alternativas vazias, sem correta) é SALVO');
select is((select count(*) from public.perguntas_quiz where quiz_id = (select id from public.quizzes where estudo_id = pg_temp.est('Y1'))), 2::bigint, 'as duas perguntas incompletas ficaram');

-- Q3: limites -----------------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.salvar((select jsonb_agg(pg_temp.p(k, 'P' || k, array['a', 'b'], 1)) from generate_series(1, 21) k)), 'limite_perguntas|', 'Q3: 21 perguntas = limite_perguntas');
select ok((pg_temp.salvar((select jsonb_agg(pg_temp.p(k, 'P' || k, array['a', 'b'], 1)) from generate_series(1, 20) k))) like 'ok:%', 'Q3: 20 perguntas passam');
select is(pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'P', array['a', 'b', 'c', 'd', 'e', 'f'], 1))), 'limite_alternativas|', 'Q3: 6 alternativas = limite_alternativas');
select ok((pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'P', array['a', 'b', 'c', 'd', 'e'], 1)))) like 'ok:%', 'Q3: 5 alternativas passam');
select is(pg_temp.salvar(jsonb_build_array(pg_temp.p(1, repeat('e', 301), array['a', 'b'], 1))), 'texto_muito_longo|pergunta=1;campo=enunciado', 'Q3: enunciado de 301 caracteres');
select ok((pg_temp.salvar(jsonb_build_array(pg_temp.p(1, repeat('e', 300), array['a', 'b'], 1)))) like 'ok:%', 'Q3: enunciado de 300 passa');
select is(pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'P', array['a', repeat('x', 151)], 1))), 'texto_muito_longo|pergunta=1;campo=alternativa:2', 'Q3: alternativa de 151 caracteres');
select ok((pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'P', array['a', repeat('x', 150)], 1)))) like 'ok:%', 'Q3: alternativa de 150 passa');
select is(pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'P', array['a', 'b'], 1, repeat('x', 501)))), 'texto_muito_longo|pergunta=1;campo=explicacao', 'Q3: explicação de 501 caracteres');
select ok((pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'P', array['a', 'b'], 1, repeat('x', 500))))) like 'ok:%', 'Q3: explicação de 500 passa');

-- Ids repetidos, correta fora das alternativas, id de outro quiz --------------------------------------------------------------------------------------
select is(pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'P', array['a', 'b'], 1), pg_temp.p(1, 'Q', array['a', 'b'], 1))), 'quiz_invalido|pergunta=2;campo=enunciado', 'ids de pergunta repetidos = quiz_invalido');
select is(pg_temp.salvar(jsonb_build_array(jsonb_set(pg_temp.p(1, 'P', array['a', 'b'], 1), '{correta_id}', to_jsonb(pg_temp.nu(999))))), 'quiz_invalido|pergunta=1;campo=correta', 'correta que não é das alternativas da pergunta = quiz_invalido');
select is(pg_temp.salvar(jsonb_build_array(jsonb_set(pg_temp.p(1, 'P', array['a', 'b'], 1), '{id}', to_jsonb(pg_temp.pergunta('QG2', 1))))), 'quiz_invalido|pergunta=0;campo=quiz', 'id de pergunta que já é de OUTRO quiz = quiz_invalido');

-- Atomicidade: um erro no meio deixa o quiz antigo intacto --------------------------------------------------------------------------------------
select pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'Antiga um', array['a', 'b'], 1), pg_temp.p(2, 'Antiga dois', array['a', 'b'], 2))) is not null as _;
create temp table antes_atomico as select string_agg(enunciado, '|' order by posicao) as e, (select versao::text from public.quizzes where estudo_id = pg_temp.est('Y1')) as v
  from public.perguntas_quiz where quiz_id = (select id from public.quizzes where estudo_id = pg_temp.est('Y1'));
select is(pg_temp.salvar(jsonb_build_array(pg_temp.p(5, 'Nova boa', array['a', 'b'], 1), pg_temp.p(6, repeat('z', 301), array['a', 'b'], 1))), 'texto_muito_longo|pergunta=2;campo=enunciado', 'erro na segunda pergunta nova');
select is((select string_agg(enunciado, '|' order by posicao) from public.perguntas_quiz where quiz_id = (select id from public.quizzes where estudo_id = pg_temp.est('Y1'))), (select e from antes_atomico), 'atomicidade: o quiz antigo ficou intacto');
select is(pg_temp.versao_de()::text, (select v from antes_atomico), 'atomicidade: a versão não mudou');

-- Q2: publicar exige quiz completo, com o DETAIL exato -------------------------------------------------------------------------------------------
select pg_temp.salvar('[]'::jsonb) is not null as _;
select is(pg_temp.publicar(), 'quiz_invalido|pergunta=0;campo=quiz', 'Q2: sem nenhuma pergunta (campo quiz)');
select pg_temp.salvar(jsonb_build_array(pg_temp.p(1, '', array['a', 'b'], 1))) is not null as _;
select is(pg_temp.publicar(), 'quiz_invalido|pergunta=1;campo=enunciado', 'Q2: enunciado vazio');
select pg_temp.salvar(jsonb_build_array(pg_temp.p(1, '    ', array['a', 'b'], 1))) is not null as _;
select is(pg_temp.publicar(), 'quiz_invalido|pergunta=1;campo=enunciado', 'Q2: enunciado só com espaços');
select pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'P', array['a', ''], 1))) is not null as _;
select is(pg_temp.publicar(), 'quiz_invalido|pergunta=1;campo=alternativa:2', 'Q2: alternativa vazia (a segunda)');
select pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'P', array['a', '   '], 1))) is not null as _;
select is(pg_temp.publicar(), 'quiz_invalido|pergunta=1;campo=alternativa:2', 'Q2: alternativa só com espaços');
select pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'P', array['única'], 1))) is not null as _;
select is(pg_temp.publicar(), 'quiz_invalido|pergunta=1;campo=alternativas', 'Q2: menos de duas alternativas');
select pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'P', array['Sim', 'Talvez', '  SÍM  '], 1))) is not null as _;
select is(pg_temp.publicar(), 'quiz_invalido|pergunta=1;campo=repetida:3', 'Q2: alternativas iguais (sem diferenciar maiúsculas, acento e espaços das pontas)');
select pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'P', array['a', 'b'], null))) is not null as _;
select is(pg_temp.publicar(), 'quiz_invalido|pergunta=1;campo=correta', 'Q2: nenhuma correta marcada');
select pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'Boa', array['a', 'b'], 1), pg_temp.p(2, '', array['a'], null))) is not null as _;
select is(pg_temp.publicar(), 'quiz_invalido|pergunta=2;campo=enunciado', 'Q2: o PRIMEIRO problema da pergunta 2 (o enunciado), na ordem');
select is(pg_temp.estado(), 'rascunho', 'nada foi publicado nas recusas');

-- Quiz completo publica ---------------------------------------------------------------------------------------------------------------------------------
select pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'Boa um', array['a', 'b'], 1, 'Expl.'), pg_temp.p(2, 'Boa dois', array['c', 'd', 'e'], 3))) is not null as _;
create temp table pre_pub as select pg_temp.versao_de()::text as v, (select row(e.*)::text from public.estudos e where e.id = pg_temp.est('Y1')) as estudo;
select is(pg_temp.publicar(), 'ok:publicado', 'Q2: quiz completo publica');
select is(pg_temp.estado(), 'publicado', 'o estado virou publicado');
select isnt(pg_temp.versao_de()::text, (select v from pre_pub), 'Q21: publicar muda a versão');
select is((select row(e.*)::text from public.estudos e where e.id = pg_temp.est('Y1')), (select estudo from pre_pub), 'Q19: publicar_quiz não toca em estudos');
select is(pg_temp.publicar(), 'transicao_invalida|', 'publicar um quiz já publicado = transicao_invalida');
select is(pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'Mudança', array['a', 'b'], 1))), 'quiz_publicado|', 'salvar com o quiz PUBLICADO = quiz_publicado (até para o ADM)');
update public.quizzes set situacao = 'rascunho' where estudo_id = pg_temp.est('Y1');
select ok((pg_temp.salvar(jsonb_build_array(pg_temp.p(1, 'Mudança', array['a', 'b'], 1)))) like 'ok:%', 'controle positivo: voltando a rascunho, o mesmo salvar passa');

-- Q12: a prévia não grava --------------------------------------------------------------------------------------------------------------------------------
create temp table antes_previa as select (select count(*) from public.tentativas_quiz) as t, (select string_agg(versao::text, ',' order by id) from public.quizzes) as v;
create function pg_temp.previa(p_estudo text, p_resp jsonb) returns text language sql as $$
  select pg_temp.exec('ADM', format('select public.corrigir_previa_quiz(%L, %L::jsonb)::text', pg_temp.est(p_estudo), p_resp::text))
$$;
select is((pg_temp.previa('G1', pg_temp.respostas_certas('QG1')) like 'ok:%'), true, 'Q12: a prévia funciona com o quiz em RASCUNHO');
select is((pg_temp.previa('G2', pg_temp.respostas_certas('QG2')) like 'ok:%'), true, 'Q12: a prévia funciona com o quiz PUBLICADO');
select is((substr(pg_temp.previa('G2', pg_temp.respostas_com_erros('QG2', 2)), 4)::jsonb ->> 'acertos'), '1', 'Q12: a prévia corrige (2 erradas = 1 acerto)');
select is((substr(pg_temp.previa('G2', pg_temp.respostas_certas('QG2')), 4)::jsonb -> 'itens' -> 0 ->> 'explicacao'), 'Explicação fictícia da pergunta 1 (QG2).', 'Q12: a prévia traz a explicação, como o envio');
select is((substr(pg_temp.previa('G2', pg_temp.respostas_certas('QG2')), 4)::jsonb ->> 'repetida'), 'false', 'Q12: mesma forma do envio (repetida = false)');
select is(pg_temp.previa('G2', '[]'::jsonb), 'respostas_incompletas|', 'Q12: a prévia valida as respostas como o envio');
select is((select t from antes_previa), (select count(*) from public.tentativas_quiz), 'Q12: nenhuma tentativa foi gravada pela prévia');
select is((select v from antes_previa), (select string_agg(versao::text, ',' order by id) from public.quizzes), 'Q12: nenhuma versão mudou pela prévia');
select pg_temp.salvar('[]'::jsonb, 'Y1') is not null as _;
select is(pg_temp.previa('Y1', '[]'::jsonb), 'quiz_invalido|pergunta=0;campo=quiz', 'Q12: prévia de quiz sem perguntas = quiz_invalido');

select * from finish();
rollback;
