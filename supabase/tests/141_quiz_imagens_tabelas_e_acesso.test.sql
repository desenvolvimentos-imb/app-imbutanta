-- 141 (feature 016, I1, I2, I3, I6): quem LÊ as imagens do quiz e a escrita direta fechada, pelo mesmo mapa de 13 atores dos
-- quizzes (o contrato é herdar a regra de `quizzes`: matriz-permissoes.md §1). A imagem de cada quiz da massa nasce como dono do
-- banco (só dado fictício) e cada negação tem controle positivo (a linha existe e quem pode ver a vê). `criado_em` e a área de
-- espera continuam sem permissão para todos: `permission denied`, não "0 linhas".
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

\ir fixtures/quiz_matriz.inc

-- Um JPEG mínimo fictício: só a assinatura FF D8 FF já satisfaz a restrição (o banco não decodifica a imagem).
create function pg_temp.jpg_i() returns bytea language sql immutable as $$ select '\xffd8ffe000104a46494600'::bytea $$;

-- Cada quiz da massa ganha duas imagens: uma na pergunta 1 e uma na alternativa 1 dessa pergunta.
insert into public.imagens_quiz (quiz_id, pergunta_id, alternativa_id, descricao, largura, altura, leitura, miniatura)
select pg_temp.quiz(c), pg_temp.pergunta(c, 1), null, 'Mapa fictício ' || c, 800, 600, pg_temp.jpg_i(), pg_temp.jpg_i()
  from unnest(pg_temp.codigos_quiz()) c;
insert into public.imagens_quiz (quiz_id, pergunta_id, alternativa_id, descricao, largura, altura, leitura, miniatura)
select pg_temp.quiz(c), pg_temp.pergunta(c, 1), pg_temp.alt(c, 1, 1), 'Quadro fictício ' || c, 800, 600, pg_temp.jpg_i(), pg_temp.jpg_i()
  from unnest(pg_temp.codigos_quiz()) c;

create function pg_temp.negados_i(p_atores text[] default (pg_temp.siglas() || array['PZ','LZ'])) returns text language sql immutable as $$
  select string_agg(a || ':negado_banco', ' ' order by o) from unnest(p_atores) with ordinality as t (a, o)
$$;
create function pg_temp.q_i(p_cod text) returns text language sql immutable as $$
  select format('select count(*) from public.imagens_quiz where quiz_id = %L', pg_temp.quiz(p_cod))
$$;

create function pg_temp.valor_i(p_ator text, p_consulta text) returns text language plpgsql as $$
declare v text;
begin
  perform pg_temp.como(p_ator);
  execute p_consulta into v;
  reset role;
  return v;
end $$;

select ok(pg_temp.massa_quiz_ok(), 'a massa de teste do quiz existe');
select is((select count(*) from public.imagens_quiz), 16::bigint, 'controle positivo: como dono do banco, as 16 imagens existem');

-- Quem vê a imagem = quem vê o quiz (a mesma resposta da tabela quizzes, matriz §1) ---------------------------------------------------
select is(pg_temp.mapa(pg_temp.q_i('QG1')), pg_temp.esperado('ADM'), 'QG1 (rascunho geral): só quem gerencia vê as imagens');
select is(pg_temp.mapa(pg_temp.q_i('QG2')), pg_temp.esperado('ADM LX LY LXY PX REB EXP ENT NM PY'), 'QG2 (publicado, geral): quem lê o estudo vê as imagens');
select is(pg_temp.mapa(pg_temp.q_i('QG3')), pg_temp.esperado('ADM LX LY LXY PX REB EXP ENT NM PY'), 'QG3: quem lê o estudo vê as imagens');
select is(pg_temp.mapa(pg_temp.q_i('QX1')), pg_temp.esperado('ADM LX LXY'), 'QX1 (rascunho de X): só quem gerencia X vê as imagens');
select is(pg_temp.mapa(pg_temp.q_i('QX2')), pg_temp.esperado('ADM LX LXY PX REB ENT'), 'QX2 (publicado em X): só o ministério X e a administração veem');
select is(pg_temp.mapa(pg_temp.q_i('QX3')), pg_temp.esperado('ADM LX LXY PX REB ENT'), 'QX3: só o ministério X e a administração veem');
select is(pg_temp.mapa(pg_temp.q_i('QY2')), pg_temp.esperado('ADM LY LXY'), 'QY2 (rascunho de Y): só quem gerencia Y vê as imagens');
select is(pg_temp.mapa(pg_temp.q_i('QZ3')), pg_temp.esperado('ADM'), 'QZ3 (ministério desativado): só a administração vê as imagens');

-- Colunas: os bytes, a data e a área de espera nunca saem por tabela ---------------------------------------------------------------------
select is(pg_temp.mapa('select count(leitura) from public.imagens_quiz'), pg_temp.mapa('select count(*) from public.imagens_quiz'), 'os bytes só saem das linhas que a pessoa já vê (a RLS vale também para eles)');
select is(pg_temp.mapa('select octet_length(miniatura) from public.imagens_quiz where quiz_id = ' || quote_literal(pg_temp.quiz('QG1'))), pg_temp.esperado('ADM'), 'a miniatura do rascunho só sai para quem gerencia');
select is(pg_temp.mapa_tenta('select criado_em from public.imagens_quiz limit 1', pg_temp.siglas() || array['PZ','LZ']), pg_temp.negados_i(), 'a data de criação é negada a todos (não revela a ordem de envio)');
select is(pg_temp.mapa_tenta('select count(*) from public.imagens_pendentes_quiz', pg_temp.siglas() || array['PZ','LZ']), pg_temp.negados_i(), 'a área de espera é negada a todos');
select is(pg_temp.tenta('ADM', 'select id, pergunta_id, alternativa_id, descricao, largura, altura from public.imagens_quiz'), 'ok_desfazer', 'controle positivo: os metadados saem para quem gerencia');
select is(pg_temp.valor_i('LX', format('select count(*) from public.imagens_quiz where quiz_id = %L', pg_temp.quiz('QX1'))), '2', 'controle positivo: LX vê as 2 imagens do QX1 (rascunho que ele gerencia)');

-- Escrita direta: ninguém, nem o administrador (I6) ----------------------------------------------------------------------------------------
select is(pg_temp.mapa_tenta($c$insert into public.imagens_quiz (quiz_id, pergunta_id, descricao, largura, altura, leitura, miniatura) values (pg_temp.quiz('QG1'), pg_temp.pergunta('QG1', 2), 'x', 10, 10, '\xffd8ff'::bytea, '\xffd8ff'::bytea)$c$, pg_temp.siglas() || array['PZ','LZ']), pg_temp.negados_i(), 'imagens_quiz: insert direto negado a todos');
select is(pg_temp.mapa_tenta($c$update public.imagens_quiz set descricao = 'x'$c$, pg_temp.siglas() || array['PZ','LZ']), pg_temp.negados_i(), 'imagens_quiz: update direto negado a todos');
select is(pg_temp.mapa_tenta($c$delete from public.imagens_quiz$c$, pg_temp.siglas() || array['PZ','LZ']), pg_temp.negados_i(), 'imagens_quiz: delete direto negado a todos');
select is(pg_temp.mapa_tenta($c$insert into public.imagens_pendentes_quiz (criado_por, largura, altura, leitura, miniatura) values (pg_temp.ator('ADM'), 10, 10, '\xffd8ff'::bytea, '\xffd8ff'::bytea)$c$, pg_temp.siglas() || array['PZ','LZ']), pg_temp.negados_i(), 'imagens_pendentes_quiz: insert direto negado a todos');

select * from finish();
rollback;
