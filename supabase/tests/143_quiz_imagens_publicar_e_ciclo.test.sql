-- 143 (feature 016, I11, I14): publicar confere a descrição das imagens (pergunta e campo certos) e o ciclo de vida não deixa
-- imagem órfã: remover alternativa, remover pergunta, excluir o quiz e excluir o estudo apagam as imagens correspondentes.
-- Quiz sem imagem publica como antes. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

\ir fixtures/quiz_matriz.inc

create function pg_temp.jpg_i() returns bytea language sql immutable as $$ select '\xffd8ffe000104a46494600'::bytea $$;
create function pg_temp.n_imagens(p_quiz text) returns bigint language sql as $$ select count(*) from public.imagens_quiz where quiz_id = pg_temp.quiz(p_quiz) $$;
create function pg_temp.poe(p_quiz text, p_pergunta integer, p_alt integer, p_desc text) returns void language sql as $$
  insert into public.imagens_quiz (quiz_id, pergunta_id, alternativa_id, descricao, largura, altura, leitura, miniatura)
  values (pg_temp.quiz(p_quiz), pg_temp.pergunta(p_quiz, p_pergunta), case when p_alt is null then null else pg_temp.alt(p_quiz, p_pergunta, p_alt) end,
          p_desc, 800, 600, pg_temp.jpg_i(), pg_temp.jpg_i())
$$;
create function pg_temp.problema(p_quiz text) returns text language sql as $$
  select coalesce((select pergunta || ':' || campo from public.validar_quiz_para_publicar(pg_temp.quiz(p_quiz)) limit 1), 'completo')
$$;

select ok(pg_temp.massa_quiz_ok(), 'a massa de teste do quiz existe');

-- I14: a conferência da publicação ---------------------------------------------------------------------------------------------------------
select is(pg_temp.problema('QG1'), 'completo', 'controle positivo: o quiz sem imagem está completo, como antes da feature');
select pg_temp.poe('QG1', 1, null, 'Mapa fictício');
select pg_temp.poe('QG1', 1, 2, 'Quadro fictício');
select is(pg_temp.problema('QG1'), 'completo', 'com imagens descritas continua completo');

-- O banco já recusa descrição em branco ao gravar; para exercitar a SEGUNDA camada, a restrição sai só dentro desta transação.
set constraints all immediate;
alter table public.imagens_quiz drop constraint imagens_quiz_descricao_check;
set constraints all deferred;
update public.imagens_quiz set descricao = '   ' where alternativa_id = pg_temp.alt('QG1', 1, 2);
select is(pg_temp.problema('QG1'), '1:imagem:2', 'descrição em branco na imagem da alternativa 2: aponta a pergunta 1 e o campo imagem:2');
update public.imagens_quiz set descricao = '' where alternativa_id is null and quiz_id = pg_temp.quiz('QG1');
select is(pg_temp.problema('QG1'), '1:imagem', 'a imagem da pergunta vem antes das das alternativas (mesma ordem do editor)');
select pg_temp.poe('QG1', 2, null, ' ');
update public.imagens_quiz set descricao = 'ok' where quiz_id = pg_temp.quiz('QG1') and pergunta_id = pg_temp.pergunta('QG1', 1);
select is(pg_temp.problema('QG1'), '2:imagem', 'o primeiro problema é o da pergunta 2');
select is(pg_temp.tenta('ADM', format('select public.publicar_quiz(%L)', pg_temp.est('G1'))), 'quiz_invalido', 'publicar_quiz recusa com quiz_invalido');
update public.imagens_quiz set descricao = 'ok' where quiz_id = pg_temp.quiz('QG1');
select lives_ok(format($$ select pg_temp.como('ADM'); select public.publicar_quiz(%L); reset role $$, pg_temp.est('G1')), 'com tudo descrito, publica');
select is((select situacao::text from public.quizzes where id = pg_temp.quiz('QG1')), 'publicado', 'e o quiz ficou publicado');
select is(pg_temp.problema('QX1'), 'completo', 'um quiz sem nenhuma imagem (QX1) continua completo');

-- I11: ciclo de vida, sem órfãs -------------------------------------------------------------------------------------------------------------
-- Remover uma alternativa (e a pergunta) leva a imagem junto: o quiz volta a rascunho para poder salvar.
update public.quizzes set situacao = 'rascunho' where id = pg_temp.quiz('QG1');
select is(pg_temp.n_imagens('QG1'), 3::bigint, 'antes: 3 imagens no QG1');
select pg_temp.como('ADM');
select public.salvar_quiz(pg_temp.est('G1'), jsonb_build_array(jsonb_build_object('id', pg_temp.pergunta('QG1', 1), 'enunciado', 'P1', 'explicacao', null, 'correta_id', null,
  'imagem', jsonb_build_object('id', (select id from public.imagens_quiz where quiz_id = pg_temp.quiz('QG1') and alternativa_id is null and pergunta_id = pg_temp.pergunta('QG1', 1)), 'descricao', 'Mapa'),
  'alternativas', jsonb_build_array(jsonb_build_object('id', pg_temp.alt('QG1', 1, 1), 'texto', 'A'))))) is not null;
reset role;
select is(pg_temp.n_imagens('QG1'), 1::bigint, 'remover a alternativa 2 e a pergunta 2 apaga as imagens delas (resta a da pergunta 1)');
select pg_temp.como('ADM');
select public.salvar_quiz(pg_temp.est('G1'), '[]'::jsonb) is not null;
reset role;
select is(pg_temp.n_imagens('QG1'), 0::bigint, 'remover todas as perguntas apaga todas as imagens');

-- Excluir o quiz e excluir o estudo apagam por cascata.
select pg_temp.poe('QX2', 1, null, 'Mapa'); select pg_temp.poe('QX2', 1, 1, 'Quadro');
select pg_temp.poe('QG3', 1, null, 'Mapa');
select lives_ok(format($$ select pg_temp.como('ADM'); select public.excluir_quiz(%L); reset role $$, pg_temp.est('X2')), 'excluir o quiz');
select is((select count(*) from public.imagens_quiz where quiz_id not in (select id from public.quizzes)) + pg_temp.n_imagens('QX2'), 0::bigint, 'excluir o quiz não deixa imagem órfã');
delete from public.estudos where id = pg_temp.est('G3');
select is(pg_temp.n_imagens('QG3'), 0::bigint, 'excluir o estudo apaga as imagens do quiz dele');

select * from finish();
rollback;
