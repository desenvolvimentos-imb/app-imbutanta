-- T006: restrições, cascatas e esquema das tabelas do quiz (feature 011). Roda como dono do banco: aqui o que se prova é
-- o DESENHO das tabelas (limites, únicos, chaves estrangeiras, cascatas e "o que NÃO existe"), não quem pode ler. Quem
-- pode ler e escrever é provado nos testes 107 e seguintes, como cada ator.
-- Contrato: specs/011-quiz-estudos/data-model.md.
begin;
create extension if not exists pgtap with schema extensions;
select plan(44);

\ir fixtures/quiz_matriz.inc

select ok(pg_temp.massa_quiz_ok(), 'a massa de teste do quiz existe');

-- Q1: um quiz por estudo -----------------------------------------------------------------------------------
select throws_ok(
  format('insert into public.quizzes (estudo_id) values (%L)', pg_temp.est('G2')),
  '23505', null, 'Q1: um segundo quiz para o mesmo estudo é recusado');
select throws_ok(
  format('insert into public.quizzes (estudo_id, versao) values (%L, null)', pg_temp.est('G1')),
  '23502', null, 'a versão do quiz nunca é nula');

-- Únicos de posição --------------------------------------------------------------------------------------
select throws_ok(
  format('insert into public.perguntas_quiz (quiz_id, posicao, enunciado) values (%L, 1, %L)', pg_temp.quiz('QG1'), 'repetida'),
  '23505', null, 'duas perguntas na mesma posição do quiz são recusadas');
select throws_ok(
  format('insert into public.alternativas_quiz (pergunta_id, posicao, texto) values (%L, 1, %L)', pg_temp.pergunta('QG1', 1), 'repetida'),
  '23505', null, 'duas alternativas na mesma posição da pergunta são recusadas');

-- Limites: 20 perguntas, 5 alternativas, 300 / 150 / 500 caracteres ----------------------------------------------
select throws_ok(
  format('insert into public.perguntas_quiz (quiz_id, posicao, enunciado) values (%L, 21, %L)', pg_temp.quiz('QG1'), 'a'),
  '23514', null, 'a 21ª pergunta é recusada');
select throws_ok(
  format('insert into public.alternativas_quiz (pergunta_id, posicao, texto) values (%L, 6, %L)', pg_temp.pergunta('QG1', 1), 'a'),
  '23514', null, 'a 6ª alternativa é recusada');
select throws_ok(
  format('insert into public.perguntas_quiz (quiz_id, posicao, enunciado) values (%L, 4, %L)', pg_temp.quiz('QG1'), repeat('a', 301)),
  '23514', null, 'enunciado de 301 caracteres é recusado');
select lives_ok(
  format('insert into public.perguntas_quiz (quiz_id, posicao, enunciado) values (%L, 4, %L)', pg_temp.quiz('QG1'), repeat('a', 300)),
  'enunciado de 300 caracteres é aceito');
select throws_ok(
  format('insert into public.alternativas_quiz (pergunta_id, posicao, texto) values (%L, 4, %L)', pg_temp.pergunta('QG1', 1), repeat('a', 151)),
  '23514', null, 'alternativa de 151 caracteres é recusada');
select lives_ok(
  format('insert into public.alternativas_quiz (pergunta_id, posicao, texto) values (%L, 4, %L)', pg_temp.pergunta('QG1', 1), repeat('a', 150)),
  'alternativa de 150 caracteres é aceita');
select throws_ok(
  format('update public.gabaritos_quiz set explicacao = %L where pergunta_id = %L', repeat('a', 501), pg_temp.pergunta('QG1', 1)),
  '23514', null, 'explicação de 501 caracteres é recusada');
select lives_ok(
  format('update public.gabaritos_quiz set explicacao = %L where pergunta_id = %L', repeat('a', 500), pg_temp.pergunta('QG1', 1)),
  'explicação de 500 caracteres é aceita');

-- O rascunho pode estar incompleto: texto vazio é aceito (a completude é exigida ao publicar) ----------------------
select lives_ok(
  format('insert into public.perguntas_quiz (quiz_id, posicao, enunciado) values (%L, 5, %L)', pg_temp.quiz('QG1'), ''),
  'enunciado vazio é aceito no esquema (rascunho)');
select lives_ok(
  format('insert into public.alternativas_quiz (pergunta_id, posicao, texto) values (%L, 5, %L)', pg_temp.pergunta('QG1', 1), ''),
  'alternativa vazia é aceita no esquema (rascunho)');

-- Chave estrangeira composta do gabarito -------------------------------------------------------------------------
select throws_ok(
  format('update public.gabaritos_quiz set alternativa_id = %L where pergunta_id = %L', pg_temp.alt('QG1', 2, 1), pg_temp.pergunta('QG1', 1)),
  '23503', null, 'a alternativa correta de OUTRA pergunta é recusada');
select lives_ok(
  format('update public.gabaritos_quiz set alternativa_id = null where pergunta_id = %L', pg_temp.pergunta('QG1', 3)),
  'gabarito sem alternativa marcada (ainda não escolheu a correta) é aceito');

delete from public.alternativas_quiz where id = pg_temp.alt('QY2', 1, 2);
select is((select alternativa_id from public.gabaritos_quiz where pergunta_id = pg_temp.pergunta('QY2', 1)), null::uuid,
  'apagar a alternativa correta deixa a pergunta sem correta (alternativa_id nulo)');
select is((select count(*) from public.gabaritos_quiz where pergunta_id = pg_temp.pergunta('QY2', 1)), 1::bigint,
  'e o gabarito da pergunta continua existindo (com a explicação)');

-- Tentativas: acertos e total -----------------------------------------------------------------------------------
select throws_ok(
  format('insert into public.tentativas_quiz (id, quiz_id, pessoa_id, versao, acertos, total) values (%L, %L, %L, %L, 4, 3)',
         pg_temp.tent(90), pg_temp.quiz('QG3'), pg_temp.ator('PX'), pg_temp.versao('QG3')),
  '23514', null, 'mais acertos do que perguntas é recusado');
select throws_ok(
  format('insert into public.tentativas_quiz (id, quiz_id, pessoa_id, versao, acertos, total) values (%L, %L, %L, %L, 0, 0)',
         pg_temp.tent(91), pg_temp.quiz('QG3'), pg_temp.ator('PX'), pg_temp.versao('QG3')),
  '23514', null, 'total zero é recusado');
select throws_ok(
  format('insert into public.tentativas_quiz (id, quiz_id, pessoa_id, versao, acertos, total) values (%L, %L, %L, %L, 0, 21)',
         pg_temp.tent(92), pg_temp.quiz('QG3'), pg_temp.ator('PX'), pg_temp.versao('QG3')),
  '23514', null, 'total de 21 é recusado');
select throws_ok(
  format('insert into public.tentativas_quiz (id, quiz_id, pessoa_id, versao, acertos, total) values (%L, %L, %L, %L, -1, 3)',
         pg_temp.tent(93), pg_temp.quiz('QG3'), pg_temp.ator('PX'), pg_temp.versao('QG3')),
  '23514', null, 'acertos negativos são recusados');
select lives_ok(
  format('insert into public.tentativas_quiz (id, quiz_id, pessoa_id, versao, acertos, total) values (%L, %L, %L, %L, 3, 3)',
         pg_temp.tent(94), pg_temp.quiz('QG3'), pg_temp.ator('PX'), pg_temp.versao('QG3')),
  'controle positivo: uma tentativa válida é aceita');
select throws_ok(
  format('insert into public.tentativas_quiz (id, quiz_id, pessoa_id, versao, acertos, total) values (%L, %L, %L, %L, 3, 3)',
         pg_temp.tent(94), pg_temp.quiz('QG3'), pg_temp.ator('LX'), pg_temp.versao('QG3')),
  '23505', null, 'o identificador da tentativa é único (chave de idempotência)');

-- RF-033: o esquema NÃO guarda alternativa marcada --------------------------------------------------------------
select is(
  (select string_agg(column_name::text, ',' order by column_name::text) from information_schema.columns
    where table_schema = 'public' and table_name = 'tentativas_quiz'),
  'acertos,criado_em,id,pessoa_id,quiz_id,total,versao',
  'RF-033: tentativas_quiz guarda só pontuação, data, dona, quiz e versão (nenhuma alternativa marcada)');
select is(
  (select count(*) from information_schema.columns
    where table_schema = 'public'
      and table_name in ('quizzes', 'perguntas_quiz', 'alternativas_quiz', 'gabaritos_quiz', 'tentativas_quiz')
      and (column_name ilike '%marcad%' or column_name ilike '%resposta%' or column_name ilike '%escolh%')),
  0::bigint, 'RF-033: nenhuma coluna do quiz se chama marcada, resposta ou escolhida');
select is(
  (select string_agg(column_name::text, ',' order by column_name::text) from information_schema.columns
    where table_schema = 'public' and table_name = 'alternativas_quiz'),
  'id,pergunta_id,posicao,texto',
  'D1: alternativas_quiz NÃO tem coluna "correta" (o gabarito mora em gabaritos_quiz)');

-- O conjunto de tabelas do quiz é exatamente este --------------------------------------------------------------
select is(
  (select string_agg(table_name::text, ',' order by table_name::text) from information_schema.tables
    where table_schema = 'public' and table_type = 'BASE TABLE'
      and (table_name = 'quizzes' or table_name like '%\_quiz')),
  -- As duas de imagens entraram na feature 016 (testes 141 a 146); as 5 do quiz seguem as mesmas.
  'alternativas_quiz,gabaritos_quiz,imagens_pendentes_quiz,imagens_quiz,perguntas_quiz,quizzes,tentativas_quiz',
  'o quiz tem exatamente as 5 tabelas esperadas (mais as 2 das imagens, da 016)');

-- Tudo nasce fechado: RLS ligada, sem escrita direta e gabarito sem nenhuma leitura ------------------------------
select is(
  (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname in ('quizzes', 'perguntas_quiz', 'alternativas_quiz', 'gabaritos_quiz', 'tentativas_quiz')
      and c.relrowsecurity),
  5::bigint, 'a RLS está ligada nas 5 tabelas');
select is(
  (select count(*) from unnest(array['quizzes', 'perguntas_quiz', 'alternativas_quiz', 'gabaritos_quiz', 'tentativas_quiz']) as t,
          unnest(array['insert', 'update', 'delete']) as p
    where has_table_privilege('authenticated', 'public.' || t, p) or has_table_privilege('anon', 'public.' || t, p)),
  0::bigint, 'ninguém escreve direto em nenhuma tabela do quiz (anon e authenticated sem insert, update e delete)');
select ok(not has_table_privilege('authenticated', 'public.gabaritos_quiz', 'select'),
  'D1: authenticated NÃO tem permissão de leitura em gabaritos_quiz');
select ok(not has_table_privilege('anon', 'public.gabaritos_quiz', 'select'),
  'D1: anon NÃO tem permissão de leitura em gabaritos_quiz');

-- Cascatas ------------------------------------------------------------------------------------------------------
-- Apagar o quiz apaga perguntas, alternativas, gabaritos e tentativas (QG2 tem as 4 tentativas da massa).
delete from public.quizzes where id = pg_temp.quiz('QG2');
select is((select count(*) from public.perguntas_quiz where quiz_id = pg_temp.quiz('QG2')), 0::bigint, 'apagar o quiz apaga as perguntas');
select is((select count(*) from public.alternativas_quiz where pergunta_id in (select pg_temp.pergunta('QG2', n) from generate_series(1, 3) n)),
  0::bigint, 'apagar o quiz apaga as alternativas');
select is((select count(*) from public.gabaritos_quiz where pergunta_id in (select pg_temp.pergunta('QG2', n) from generate_series(1, 3) n)),
  0::bigint, 'apagar o quiz apaga os gabaritos');
select is((select count(*) from public.tentativas_quiz where quiz_id = pg_temp.quiz('QG2')), 0::bigint, 'apagar o quiz apaga TODAS as tentativas');

-- Apagar o estudo apaga o quiz e tudo dele (RF-008).
delete from public.estudos where id = pg_temp.est('X3');
select is((select count(*) from public.quizzes where id = pg_temp.quiz('QX3')), 0::bigint, 'apagar o estudo apaga o quiz');
select is((select count(*) from public.perguntas_quiz where quiz_id = pg_temp.quiz('QX3')), 0::bigint, 'apagar o estudo apaga as perguntas do quiz');

-- Excluir a conta: apaga as tentativas DELA (RF-034) e mantém o quiz e as tentativas dos outros.
delete from auth.users where id = pg_temp.ator('PX');
select is((select count(*) from public.tentativas_quiz where pessoa_id = pg_temp.ator('PX')), 0::bigint, 'excluir a conta apaga as tentativas da pessoa');
select is((select count(*) from public.quizzes where id = pg_temp.quiz('QX2')), 1::bigint, 'o quiz continua existindo');
select is((select count(*) from public.tentativas_quiz where quiz_id = pg_temp.quiz('QX2')), 1::bigint,
  'e a tentativa da outra pessoa (LX) continua');

-- `criado_por` vira nulo ao excluir a conta de quem criou, e o quiz permanece.
update public.quizzes set criado_por = pg_temp.ator('PY') where id = pg_temp.quiz('QY2');
delete from auth.users where id = pg_temp.ator('PY');
select is((select criado_por from public.quizzes where id = pg_temp.quiz('QY2')), null::uuid, 'excluir a conta de quem criou deixa criado_por nulo');
select is((select count(*) from public.quizzes where id = pg_temp.quiz('QY2')), 1::bigint, 'e o quiz permanece');

select * from finish();
rollback;
