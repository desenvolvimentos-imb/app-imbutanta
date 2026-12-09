-- 146 (feature 016, CS-007, RF-028): quizzes que já existem seguem iguais. Sem nenhuma imagem: abrem para edição, salvam no formato
-- antigo, a prévia corrige, publicam, e nenhuma pergunta antiga exige imagem nem descrição. Os limites de perguntas e de
-- alternativas continuam os mesmos. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

\ir fixtures/quiz_matriz.inc

create function pg_temp.valor_i(p_ator text, p_consulta text) returns text language plpgsql as $$
declare v text;
begin
  perform pg_temp.como(p_ator);
  execute p_consulta into v;
  reset role;
  return v;
end $$;

select ok(pg_temp.massa_quiz_ok(), 'a massa de teste do quiz existe');
select is((select count(*) from public.imagens_quiz), 0::bigint, 'os quizzes da massa não têm nenhuma imagem');
select is(pg_temp.valor_i('LY', format($q$select (public.ler_quiz_para_edicao(%L) -> 'perguntas' -> 0 -> 'imagem')::text$q$, pg_temp.est('Y2'))), 'null', 'abrir para edição: pergunta sem imagem');
select is(pg_temp.valor_i('LY', format($q$select jsonb_array_length(public.ler_quiz_para_edicao(%L) -> 'perguntas')::text$q$, pg_temp.est('Y2'))), '3', 'abrir para edição traz as 3 perguntas de sempre');
select is(pg_temp.tenta('LY', format($c$select public.corrigir_previa_quiz(%L, %L::jsonb)$c$, pg_temp.est('Y2'), pg_temp.respostas_certas('QY2')::text)), 'ok_desfazer', 'a prévia continua corrigindo');
select is(pg_temp.tenta('LY', format($c$select public.salvar_quiz(%L, jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'enunciado', 'Antiga', 'explicacao', null, 'correta_id', null,
   'alternativas', jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'texto', 'A'), jsonb_build_object('id', gen_random_uuid(), 'texto', 'B')))))$c$, pg_temp.est('Y2'))), 'ok_desfazer', 'salvar no formato antigo (sem a chave imagem)');
select is(pg_temp.tenta('LY', format($c$select public.publicar_quiz(%L)$c$, pg_temp.est('Y2'))), 'ok_desfazer', 'o quiz completo sem imagem publica como antes');
select is(pg_temp.tenta('LY', format($c$select public.salvar_quiz(%L, (select jsonb_agg(jsonb_build_object('id', gen_random_uuid(), 'enunciado', 'P', 'explicacao', null, 'correta_id', null,
   'alternativas', '[]'::jsonb)) from generate_series(1, 21)))$c$, pg_temp.est('Y2'))), 'limite_perguntas', 'o limite de 20 perguntas continua');
select is(pg_temp.tenta('LY', format($c$select public.salvar_quiz(%L, jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'enunciado', 'P', 'explicacao', null, 'correta_id', null,
   'alternativas', (select jsonb_agg(jsonb_build_object('id', gen_random_uuid(), 'texto', 'x' || n)) from generate_series(1, 6) n))))$c$, pg_temp.est('Y2'))), 'limite_alternativas', 'o limite de 5 alternativas continua');

select * from finish();
rollback;
