-- T012: quem LÊ cada quiz (feature 011), pela tabela `quizzes`, `perguntas_quiz` e `alternativas_quiz` (as três têm de dar o MESMO mapa
-- dos 13 atores), o gabarito FECHADO para todos (`permission denied`, não "0 linhas"), a escrita direta negada, as tentativas só do dono
-- e a varredura do catálogo (Q11: nada que o leitor lê contém a resposta certa nem a explicação). Resultado esperado = matriz §3
-- (contracts/matriz-permissoes.md), escrito antes do código. Todo "x" tem controle positivo. Relógio fixo pela massa: hoje = 2026-12-10.
begin;
create extension if not exists pgtap with schema extensions;
select plan(68);

\ir fixtures/quiz_matriz.inc

create function pg_temp.q(p_cod text, p_sup text) returns text language sql immutable as $$
  select format('select count(*) from public.%s where %s = %L',
                case p_sup when 'quizzes' then 'quizzes' when 'perguntas' then 'perguntas_quiz' else 'alternativas_quiz' end,
                case p_sup when 'quizzes' then 'id' when 'perguntas' then 'quiz_id' else 'pergunta_id' end,
                case p_sup when 'alternativas' then pg_temp.pergunta(p_cod, 1) else pg_temp.quiz(p_cod) end)
$$;

-- O mapa em que TODOS os atores recebem "negado_banco" (permission denied), com a lista de atores pedida.
create function pg_temp.todos_negados(p_atores text[] default (pg_temp.siglas())[1:13]) returns text language sql immutable as $$
  select string_agg(a || ':negado_banco', ' ' order by o) from unnest(p_atores) with ordinality as t (a, o)
$$;

-- O valor de uma consulta, como o ator (texto).
create function pg_temp.valor(p_ator text, p_consulta text) returns text language plpgsql as $$
declare
  v text;
begin
  perform pg_temp.como(p_ator);
  execute p_consulta into v;
  reset role;
  return v;
end $$;

select ok(pg_temp.massa_quiz_ok(), 'a massa de teste do quiz existe');

-- Quem VÊ cada quiz (matriz §3) ---------------------------------------------------------------------------------------------------
select is(pg_temp.mapa(pg_temp.q('QG1', 'quizzes')), pg_temp.esperado('ADM'), 'QG1: quem vê, pelo mapa de 13 atores (a tabela quizzes)');
select is(pg_temp.mapa(pg_temp.q('QG1', 'perguntas')), pg_temp.esperado('ADM'), 'QG1: quem vê, pelo mapa de 13 atores (as perguntas)');
select is(pg_temp.mapa(pg_temp.q('QG1', 'alternativas')), pg_temp.esperado('ADM'), 'QG1: quem vê, pelo mapa de 13 atores (as alternativas)');
select is(pg_temp.mapa(pg_temp.q('QG2', 'quizzes')), pg_temp.esperado('ADM LX LY LXY PX REB EXP ENT NM PY'), 'QG2: quem vê, pelo mapa de 13 atores (a tabela quizzes)');
select is(pg_temp.mapa(pg_temp.q('QG2', 'perguntas')), pg_temp.esperado('ADM LX LY LXY PX REB EXP ENT NM PY'), 'QG2: quem vê, pelo mapa de 13 atores (as perguntas)');
select is(pg_temp.mapa(pg_temp.q('QG2', 'alternativas')), pg_temp.esperado('ADM LX LY LXY PX REB EXP ENT NM PY'), 'QG2: quem vê, pelo mapa de 13 atores (as alternativas)');
select is(pg_temp.mapa(pg_temp.q('QG3', 'quizzes')), pg_temp.esperado('ADM LX LY LXY PX REB EXP ENT NM PY'), 'QG3: quem vê, pelo mapa de 13 atores (a tabela quizzes)');
select is(pg_temp.mapa(pg_temp.q('QG3', 'perguntas')), pg_temp.esperado('ADM LX LY LXY PX REB EXP ENT NM PY'), 'QG3: quem vê, pelo mapa de 13 atores (as perguntas)');
select is(pg_temp.mapa(pg_temp.q('QG3', 'alternativas')), pg_temp.esperado('ADM LX LY LXY PX REB EXP ENT NM PY'), 'QG3: quem vê, pelo mapa de 13 atores (as alternativas)');
select is(pg_temp.mapa(pg_temp.q('QX1', 'quizzes')), pg_temp.esperado('ADM LX LXY'), 'QX1: quem vê, pelo mapa de 13 atores (a tabela quizzes)');
select is(pg_temp.mapa(pg_temp.q('QX1', 'perguntas')), pg_temp.esperado('ADM LX LXY'), 'QX1: quem vê, pelo mapa de 13 atores (as perguntas)');
select is(pg_temp.mapa(pg_temp.q('QX1', 'alternativas')), pg_temp.esperado('ADM LX LXY'), 'QX1: quem vê, pelo mapa de 13 atores (as alternativas)');
select is(pg_temp.mapa(pg_temp.q('QX2', 'quizzes')), pg_temp.esperado('ADM LX LXY PX REB ENT'), 'QX2: quem vê, pelo mapa de 13 atores (a tabela quizzes)');
select is(pg_temp.mapa(pg_temp.q('QX2', 'perguntas')), pg_temp.esperado('ADM LX LXY PX REB ENT'), 'QX2: quem vê, pelo mapa de 13 atores (as perguntas)');
select is(pg_temp.mapa(pg_temp.q('QX2', 'alternativas')), pg_temp.esperado('ADM LX LXY PX REB ENT'), 'QX2: quem vê, pelo mapa de 13 atores (as alternativas)');
select is(pg_temp.mapa(pg_temp.q('QX3', 'quizzes')), pg_temp.esperado('ADM LX LXY PX REB ENT'), 'QX3: quem vê, pelo mapa de 13 atores (a tabela quizzes)');
select is(pg_temp.mapa(pg_temp.q('QX3', 'perguntas')), pg_temp.esperado('ADM LX LXY PX REB ENT'), 'QX3: quem vê, pelo mapa de 13 atores (as perguntas)');
select is(pg_temp.mapa(pg_temp.q('QX3', 'alternativas')), pg_temp.esperado('ADM LX LXY PX REB ENT'), 'QX3: quem vê, pelo mapa de 13 atores (as alternativas)');
select is(pg_temp.mapa(pg_temp.q('QY2', 'quizzes')), pg_temp.esperado('ADM LY LXY'), 'QY2: quem vê, pelo mapa de 13 atores (a tabela quizzes)');
select is(pg_temp.mapa(pg_temp.q('QY2', 'perguntas')), pg_temp.esperado('ADM LY LXY'), 'QY2: quem vê, pelo mapa de 13 atores (as perguntas)');
select is(pg_temp.mapa(pg_temp.q('QY2', 'alternativas')), pg_temp.esperado('ADM LY LXY'), 'QY2: quem vê, pelo mapa de 13 atores (as alternativas)');
select is(pg_temp.mapa(pg_temp.q('QZ3', 'quizzes')), pg_temp.esperado('ADM'), 'QZ3: quem vê, pelo mapa de 13 atores (a tabela quizzes)');
select is(pg_temp.mapa(pg_temp.q('QZ3', 'perguntas')), pg_temp.esperado('ADM'), 'QZ3: quem vê, pelo mapa de 13 atores (as perguntas)');
select is(pg_temp.mapa(pg_temp.q('QZ3', 'alternativas')), pg_temp.esperado('ADM'), 'QZ3: quem vê, pelo mapa de 13 atores (as alternativas)');
-- Ministério Z (desativado): PZ e LZ só enxergam o quiz arquivado do próprio ministério.
select is(pg_temp.mapa(pg_temp.q('QZ3', 'quizzes'), array['PZ','LZ']), 'PZ:v LZ:v', 'QZ3: PZ e LZ');
select is(pg_temp.mapa(pg_temp.q('QG2', 'quizzes'), array['PZ','LZ']), 'PZ:v LZ:v', 'QG2: PZ e LZ');
select is(pg_temp.mapa(pg_temp.q('QX2', 'quizzes'), array['PZ','LZ']), 'PZ:x LZ:x', 'QX2: PZ e LZ');
select is(pg_temp.mapa(pg_temp.q('QY2', 'quizzes'), array['PZ','LZ']), 'PZ:x LZ:x', 'QY2: PZ e LZ');
select is(pg_temp.mapa(pg_temp.q('QG1', 'quizzes'), array['PZ','LZ']), 'PZ:x LZ:x', 'QG1: PZ e LZ');

-- O GABARITO está fechado para todos: permission denied (não "0 linhas") ----------------------------------------------------------------
select is(pg_temp.mapa_tenta('select count(*) from public.gabaritos_quiz', pg_temp.siglas() || array['PZ','LZ']) ,
          pg_temp.todos_negados(pg_temp.siglas() || array['PZ','LZ']),
          'gabaritos_quiz: select direto negado a TODOS os atores (13 + PZ + LZ)');
select is(pg_temp.tenta('ADM', 'select count(*) from public.quizzes'), 'ok_desfazer',
          'controle positivo: o mesmo select em quizzes é permitido ao ADM (a negação acima não é erro de digitação)');
select is((select count(*) from public.gabaritos_quiz where pergunta_id = any (array(select id from public.perguntas_quiz where quiz_id = any (pg_temp.ids_dos_quizzes())))), 24::bigint,
          'controle positivo: como dono do banco, os 24 gabaritos existem');
select is(pg_temp.tenta('ADM', 'select pergunta_id from public.gabaritos_quiz limit 1'), 'negado_banco', 'gabaritos_quiz: nem uma coluna isolada, nem para o ADM');
select is(pg_temp.tenta('ADM', 'select count(alternativa_id) from public.gabaritos_quiz'), 'negado_banco', 'gabaritos_quiz: nem agregando a alternativa correta');

-- Escrita direta negada a todos, em todas as tabelas -------------------------------------------------------------------------------------
select is(pg_temp.mapa_tenta($cmd$insert into public.quizzes (estudo_id) values (pg_temp.est('G1'))$cmd$, pg_temp.siglas() || array['PZ','LZ']), pg_temp.todos_negados(pg_temp.siglas() || array['PZ','LZ']), 'quizzes: insert direto negado a todos');
select is(pg_temp.mapa_tenta($cmd$update public.quizzes set situacao = 'publicado'$cmd$, pg_temp.siglas() || array['PZ','LZ']), pg_temp.todos_negados(pg_temp.siglas() || array['PZ','LZ']), 'quizzes: update direto negado a todos');
select is(pg_temp.mapa_tenta($cmd$delete from public.quizzes$cmd$, pg_temp.siglas() || array['PZ','LZ']), pg_temp.todos_negados(pg_temp.siglas() || array['PZ','LZ']), 'quizzes: delete direto negado a todos');
select is(pg_temp.mapa_tenta($cmd$insert into public.perguntas_quiz (quiz_id, posicao, enunciado) values (pg_temp.quiz('QG2'), 9, 'x')$cmd$, pg_temp.siglas() || array['PZ','LZ']), pg_temp.todos_negados(pg_temp.siglas() || array['PZ','LZ']), 'perguntas_quiz: insert direto negado a todos');
select is(pg_temp.mapa_tenta($cmd$update public.perguntas_quiz set enunciado = 'x'$cmd$, pg_temp.siglas() || array['PZ','LZ']), pg_temp.todos_negados(pg_temp.siglas() || array['PZ','LZ']), 'perguntas_quiz: update direto negado a todos');
select is(pg_temp.mapa_tenta($cmd$delete from public.perguntas_quiz$cmd$, pg_temp.siglas() || array['PZ','LZ']), pg_temp.todos_negados(pg_temp.siglas() || array['PZ','LZ']), 'perguntas_quiz: delete direto negado a todos');
select is(pg_temp.mapa_tenta($cmd$insert into public.alternativas_quiz (pergunta_id, posicao, texto) values (pg_temp.pergunta('QG2', 1), 5, 'x')$cmd$, pg_temp.siglas() || array['PZ','LZ']), pg_temp.todos_negados(pg_temp.siglas() || array['PZ','LZ']), 'alternativas_quiz: insert direto negado a todos');
select is(pg_temp.mapa_tenta($cmd$update public.alternativas_quiz set texto = 'x'$cmd$, pg_temp.siglas() || array['PZ','LZ']), pg_temp.todos_negados(pg_temp.siglas() || array['PZ','LZ']), 'alternativas_quiz: update direto negado a todos');
select is(pg_temp.mapa_tenta($cmd$delete from public.alternativas_quiz$cmd$, pg_temp.siglas() || array['PZ','LZ']), pg_temp.todos_negados(pg_temp.siglas() || array['PZ','LZ']), 'alternativas_quiz: delete direto negado a todos');
select is(pg_temp.mapa_tenta($cmd$insert into public.gabaritos_quiz (pergunta_id) values (pg_temp.pergunta('QG2', 1))$cmd$, pg_temp.siglas() || array['PZ','LZ']), pg_temp.todos_negados(pg_temp.siglas() || array['PZ','LZ']), 'gabaritos_quiz: insert direto negado a todos');
select is(pg_temp.mapa_tenta($cmd$update public.gabaritos_quiz set explicacao = 'x'$cmd$, pg_temp.siglas() || array['PZ','LZ']), pg_temp.todos_negados(pg_temp.siglas() || array['PZ','LZ']), 'gabaritos_quiz: update direto negado a todos');
select is(pg_temp.mapa_tenta($cmd$delete from public.gabaritos_quiz$cmd$, pg_temp.siglas() || array['PZ','LZ']), pg_temp.todos_negados(pg_temp.siglas() || array['PZ','LZ']), 'gabaritos_quiz: delete direto negado a todos');
select is(pg_temp.mapa_tenta($cmd$insert into public.tentativas_quiz (id, quiz_id, pessoa_id, versao, acertos, total) values (gen_random_uuid(), pg_temp.quiz('QG2'), pg_temp.ator('PX'), pg_temp.versao('QG2'), 3, 3)$cmd$, pg_temp.siglas() || array['PZ','LZ']), pg_temp.todos_negados(pg_temp.siglas() || array['PZ','LZ']), 'tentativas_quiz: insert direto negado a todos');
select is(pg_temp.mapa_tenta($cmd$update public.tentativas_quiz set acertos = 3$cmd$, pg_temp.siglas() || array['PZ','LZ']), pg_temp.todos_negados(pg_temp.siglas() || array['PZ','LZ']), 'tentativas_quiz: update direto negado a todos');
select is(pg_temp.mapa_tenta($cmd$delete from public.tentativas_quiz$cmd$, pg_temp.siglas() || array['PZ','LZ']), pg_temp.todos_negados(pg_temp.siglas() || array['PZ','LZ']), 'tentativas_quiz: delete direto negado a todos');

-- anon (visitante) não recebe permissão em nada -----------------------------------------------------------------------------------------
select is(pg_temp.tenta('ANO', 'select count(*) from public.quizzes'), 'negado_banco', 'quizzes: o visitante recebe permissão negada');
select is(pg_temp.tenta('ANO', 'select count(*) from public.perguntas_quiz'), 'negado_banco', 'perguntas_quiz: o visitante recebe permissão negada');
select is(pg_temp.tenta('ANO', 'select count(*) from public.alternativas_quiz'), 'negado_banco', 'alternativas_quiz: o visitante recebe permissão negada');
select is(pg_temp.tenta('ANO', 'select count(*) from public.gabaritos_quiz'), 'negado_banco', 'gabaritos_quiz: o visitante recebe permissão negada');
select is(pg_temp.tenta('ANO', 'select count(*) from public.tentativas_quiz'), 'negado_banco', 'tentativas_quiz: o visitante recebe permissão negada');

-- Tentativas: cada pessoa vê SÓ as suas -----------------------------------------------------------------------------------------------------
select is(pg_temp.mapa(format('select count(*) from public.tentativas_quiz where quiz_id = %L', pg_temp.quiz('QG2'))),
          pg_temp.esperado('ADM PX LX NM'), 'tentativas de QG2: só ADM, PX, LX e NM veem uma linha (a delas)');
select is(pg_temp.mapa(format('select count(*) from public.tentativas_quiz where quiz_id = %L', pg_temp.quiz('QX2'))),
          pg_temp.esperado('PX LX'), 'tentativas de QX2: só PX e LX veem uma linha (a delas)');
select is(pg_temp.valor('ADM', 'select count(*) from public.tentativas_quiz'), '1', 'o ADM vê UMA tentativa no total (a dele), embora existam 6 no banco');
select is(pg_temp.valor('ADM', format('select count(*) from public.tentativas_quiz where pessoa_id in (%L, %L, %L)', pg_temp.ator('PX'), pg_temp.ator('LX'), pg_temp.ator('NM'))),
          '0', 'o ADM não vê as tentativas de PX, LX e NM');
select is(pg_temp.valor('PX', 'select count(*) from public.tentativas_quiz'), '2', 'controle positivo: PX vê as duas dele (QG2 e QX2)');
select is(pg_temp.valor('LX', format('select count(*) from public.tentativas_quiz where pessoa_id = %L', pg_temp.ator('PX'))), '0', 'LX (líder) não vê a tentativa de PX');
select is((select count(*) from public.tentativas_quiz where quiz_id = any (pg_temp.ids_dos_quizzes())), 6::bigint, 'controle positivo: como dono do banco existem as 6 tentativas');

-- como(ator) confere a identidade (current_user e auth.uid()) ------------------------------------------------------------------------------
select is(pg_temp.valor('PX', 'select current_user::text || ' || quote_literal(':') || ' || (auth.uid() = ' || quote_literal(pg_temp.ator('PX')) || '::uuid)::text'),
          'authenticated:true', 'como(PX) vira o papel authenticated com o auth.uid() de PX');

-- Q11: varredura do catálogo -----------------------------------------------------------------------------------------------------------
-- Todas as colunas das tabelas e visões do quiz que `authenticated` consegue ler. Nenhuma pode ser a resposta certa, a explicação ou
-- uma alternativa marcada, e nenhum valor delas pode conter o texto de explicação da massa.
create temp table legiveis as
select c.table_name::text as relacao, c.column_name::text as coluna
  from information_schema.columns c
 where c.table_schema = 'public'
   and (c.table_name in ('quizzes', 'perguntas_quiz', 'alternativas_quiz', 'gabaritos_quiz', 'tentativas_quiz')
        or c.table_name like '%quiz%')
   and has_column_privilege('authenticated', format('public.%I', c.table_name), c.column_name, 'select');
grant select on legiveis to public;

select ok((select count(*) from legiveis where relacao = 'quizzes') > 0, 'Q11 (controle positivo): authenticated lê colunas de quizzes');
select is((select count(*) from legiveis where relacao = 'gabaritos_quiz'), 0::bigint, 'Q11: authenticated não lê NENHUMA coluna de gabaritos_quiz');
select is((select count(*) from legiveis where coluna ~* '(correta|gabarito|explica|marcad)'), 0::bigint,
          'Q11: nenhuma coluna legível se chama correta, gabarito, explicação ou marcada');
select is((select string_agg(coluna, ',' order by coluna) from legiveis where relacao = 'quizzes'),
          'atualizado_em,estudo_id,id,situacao,versao', 'Q11: quizzes expõe só id, estudo_id, situacao, versao e atualizado_em (sem criado_por)');

create function pg_temp.achados_de_texto() returns bigint language plpgsql as $$
declare
  r record;
  n bigint;
  v_total bigint := 0;
begin
  perform pg_temp.como('ADM');
  for r in select relacao, coluna from legiveis loop
    execute format($f$select count(*) from public.%I where %I::text ilike '%%Explicação fictícia%%'$f$, r.relacao, r.coluna) into n;
    v_total := v_total + n;
  end loop;
  reset role;
  return v_total;
end $$;
select is(pg_temp.achados_de_texto(), 0::bigint, 'Q11: nenhum valor legível pelo ADM contém o texto das explicações');

select * from finish();
rollback;
