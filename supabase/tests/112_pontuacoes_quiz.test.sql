-- T053 (feature 011): a visão `minhas_pontuacoes_quiz` (Q22): última e melhor de CADA pessoa, por quiz. Última = a mais recente;
-- melhor = maior proporção acertos/total (empate: a mais recente). É `security_invoker`: cada ator só enxerga as próprias linhas (ADM não
-- vê as de PX). `anon` é negado. Só dados fictícios; relógio da massa: hoje = 2026-12-10.
begin;
create extension if not exists pgtap with schema extensions;
select plan(18);

\ir fixtures/quiz_matriz.inc

select ok(pg_temp.massa_quiz_ok(), 'a massa de teste do quiz existe');

-- Cenário: EXP em QX3 (10 perguntas fictícias não cabem na massa de 3; as pontuações são gravadas direto, como o dono do banco).
-- Tentativas de EXP em QX3: 5/8 (1º dia), 8/10 (2º dia), 6/10 (3º dia); em QY2 (outro quiz) uma de 1/3.
insert into public.tentativas_quiz (id, quiz_id, pessoa_id, versao, acertos, total, criado_em)
select gen_random_uuid(), pg_temp.quiz(v.q), pg_temp.ator('EXP'), pg_temp.versao(v.q), v.a, v.t, v.em::timestamptz
  from (values
    ('QX3', 5, 8, '2026-12-01 12:00+00'), ('QX3', 8, 10, '2026-12-02 12:00+00'), ('QX3', 6, 10, '2026-12-03 12:00+00'),
    ('QY2', 1, 3, '2026-12-04 12:00+00')) as v (q, a, t, em);

create function pg_temp.linha(p_ator text, p_quiz text) returns text language plpgsql as $$
declare v text;
begin
  perform pg_temp.como(p_ator);
  select format('%s/%s|%s/%s|%s', ultima_acertos, ultima_total, melhor_acertos, melhor_total, tentativas)
    into v from public.minhas_pontuacoes_quiz where quiz_id = pg_temp.quiz(p_quiz);
  reset role;
  return coalesce(v, 'nenhuma');
end $$;

create function pg_temp.valor(p_ator text, p_consulta text) returns text language plpgsql as $$
declare v text;
begin
  perform pg_temp.como(p_ator);
  execute p_consulta into v;
  reset role;
  return v;
end $$;

select is(pg_temp.linha('EXP', 'QX3'), '6/10|8/10|3', 'tentativas 5/8, 8/10 e 6/10: última 6/10, melhor 8/10, 3 tentativas');
select is(pg_temp.linha('EXP', 'QY2'), '1/3|1/3|1', 'outro quiz não se mistura (1 tentativa)');
select is(pg_temp.linha('EXP', 'QG2'), 'nenhuma', 'sem tentativa nesse quiz: nenhuma linha');

-- Quem tem tentativa em QG2 (massa): ADM 3/3, PX 2/3, LX 1/3, NM 0/3; cada um só vê a sua.
select is(pg_temp.linha('ADM', 'QG2'), '3/3|3/3|1', 'ADM vê a própria pontuação');
select is(pg_temp.linha('PX', 'QG2'), '2/3|2/3|1', 'PX vê a própria pontuação');
select is(pg_temp.linha('NM', 'QG2'), '0/3|0/3|1', 'NM (0 de 3) tem pontuação; zero também é resultado');
select is(pg_temp.valor('ADM', 'select count(*) from public.minhas_pontuacoes_quiz where quiz_id = ' || quote_literal(pg_temp.quiz('QG2'))), '1',
          'ADM vê UMA linha em QG2: a dele (não as de PX, LX, NM)');
select is(pg_temp.valor('ADM', 'select count(*) from public.minhas_pontuacoes_quiz'), '1', 'ADM vê só as próprias linhas no total (QG2)');
select is(pg_temp.valor('EXP', 'select count(*) from public.minhas_pontuacoes_quiz'), '2', 'EXP vê só as dele: QX3 e QY2');
select is(pg_temp.valor('PEN', 'select count(*) from public.minhas_pontuacoes_quiz'), '0', 'quem não tentou nada vê zero linhas');

-- Empate no melhor: vence a mais recente. LX em QX2 tem 2/3 (massa); acrescenta 2/3 mais cedo e mais tarde.
insert into public.tentativas_quiz (id, quiz_id, pessoa_id, versao, acertos, total, criado_em) values
  (gen_random_uuid(), pg_temp.quiz('QX2'), pg_temp.ator('LX'), pg_temp.versao('QX2'), 3, 3, '2026-12-05 10:00+00'),
  (gen_random_uuid(), pg_temp.quiz('QX2'), pg_temp.ator('LX'), pg_temp.versao('QX2'), 3, 3, '2026-12-06 10:00+00'),
  (gen_random_uuid(), pg_temp.quiz('QX2'), pg_temp.ator('LX'), pg_temp.versao('QX2'), 1, 3, '2026-12-07 10:00+00');
select is(pg_temp.valor('LX', 'select to_char(melhor_em at time zone ''UTC'', ''YYYY-MM-DD'') from public.minhas_pontuacoes_quiz where quiz_id = '
                         || quote_literal(pg_temp.quiz('QX2'))), '2026-12-06', 'empate no melhor (3/3 em 05 e 06): vale a mais recente');
select is(pg_temp.linha('LX', 'QX2'), '2/3|3/3|4', 'última 2/3 (a da massa, em 09/12, é a mais recente), melhor 3/3, 4 tentativas');

-- Proporção, não número de acertos: 5/8 (62,5%) perde para 7/10 (70%) mesmo com menos acertos absolutos? 7 > 5 então use 4/8 vs 3/4.
insert into public.tentativas_quiz (id, quiz_id, pessoa_id, versao, acertos, total, criado_em) values
  (gen_random_uuid(), pg_temp.quiz('QY2'), pg_temp.ator('REB'), pg_temp.versao('QY2'), 5, 8, '2026-12-01 10:00+00'),
  (gen_random_uuid(), pg_temp.quiz('QY2'), pg_temp.ator('REB'), pg_temp.versao('QY2'), 3, 4, '2026-12-02 10:00+00');
select is(pg_temp.linha('REB', 'QY2'), '3/4|3/4|2', 'melhor por PROPORÇÃO: 3/4 (75%) vence 5/8 (62,5%) apesar de menos acertos');

-- Segurança: é security_invoker, anon negado e nada de escrita.
select is((select (reloptions)::text from pg_class where oid = 'public.minhas_pontuacoes_quiz'::regclass), '{security_invoker=true}', 'a visão é security_invoker');
select is(pg_temp.tenta('ANO', 'select * from public.minhas_pontuacoes_quiz'), 'negado_banco', 'anon: permission denied');
select ok(not has_table_privilege('authenticated', 'public.minhas_pontuacoes_quiz', 'delete')
          and not has_table_privilege('authenticated', 'public.minhas_pontuacoes_quiz', 'update'), 'a visão não aceita update nem delete');
select ok(has_table_privilege('authenticated', 'public.minhas_pontuacoes_quiz', 'select') and not has_table_privilege('authenticated', 'public.minhas_pontuacoes_quiz', 'insert'),
          'authenticated: só select (controle positivo)');

select * from finish();
rollback;
