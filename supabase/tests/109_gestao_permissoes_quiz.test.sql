-- T034: QUEM gerencia o quiz (feature 011), pela matriz §4 (contracts/matriz-permissoes.md): `salvar_quiz`, `ler_quiz_para_edicao`,
-- `publicar_quiz` e `corrigir_previa_quiz` em estudos gerais, de X, de Y e de Z (desativado), para os 13 atores (e PZ e LZ em Z).
-- Quem não gerencia o escopo recebe `sem_permissao` e NADA muda. `nao_encontrado` só para o ADM. Cada comando roda como o ator num
-- sub-bloco que SEMPRE desfaz (pg_temp.tenta): "ok_desfazer" = teria dado certo. Relógio fixo pela massa: hoje = 2026-12-10.
-- Observação (corrige a matriz §4, que dava LZ como gestor de Z): líder de ministério DESATIVADO não é líder válido (`eh_lider_de` exige
-- ministério ativo, regra da 010, provada no teste 098), então LZ não gerencia nada em Z.
begin;
create extension if not exists pgtap with schema extensions;
select plan(35);

\ir fixtures/quiz_matriz.inc

-- Para testar a permissão sem esbarrar em "quiz publicado", os quizzes de G2, X2 e Z3 voltam a rascunho (Y2 já está).
update public.quizzes set situacao = 'rascunho' where id in (pg_temp.quiz('QG2'), pg_temp.quiz('QX2'), pg_temp.quiz('QZ3'));

create function pg_temp.salvar(p_cod text) returns text language sql immutable as $$
  select format($f$select public.salvar_quiz(%L, jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'enunciado', 'P?', 'explicacao', null,
                   'alternativas', jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'texto', 'A'), jsonb_build_object('id', gen_random_uuid(), 'texto', 'B')),
                   'correta_id', null)))$f$, pg_temp.est(p_cod))
$$;
create function pg_temp.ler(p_cod text) returns text language sql immutable as $$
  select format('select public.ler_quiz_para_edicao(%L)', pg_temp.est(p_cod))
$$;
create function pg_temp.publicar(p_cod text) returns text language sql immutable as $$
  select format('select public.publicar_quiz(%L)', pg_temp.est(p_cod))
$$;
create function pg_temp.previa(p_cod text, p_quiz text) returns text language sql immutable as $$
  select format('select public.corrigir_previa_quiz(%L, %L::jsonb)', pg_temp.est(p_cod), pg_temp.respostas_certas(p_quiz)::text)
$$;
create function pg_temp.contagens() returns text language sql as $$
  select (select count(*) from public.quizzes)::text || '/' || (select count(*) from public.perguntas_quiz)::text || '/'
      || (select count(*) from public.alternativas_quiz)::text || '/' || (select count(*) from public.gabaritos_quiz)::text || '/'
      || (select count(*) from public.tentativas_quiz)::text || '/' || (select string_agg(versao::text, ',' order by id) from public.quizzes)
$$;
create function pg_temp.valor(p_ator text, p_consulta text) returns text language plpgsql as $$
declare v text;
begin
  perform pg_temp.como(p_ator);
  execute p_consulta into v;
  reset role;
  return v;
end $$;

select ok(pg_temp.massa_quiz_ok(), 'a massa de teste do quiz existe');
create temp table antes as select pg_temp.contagens() as c;

-- salvar_quiz ---------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.mapa_tenta(pg_temp.salvar('G2')), pg_temp.esperado_tenta('ADM'), 'salvar_quiz em estudo GERAL: só o ADM');
select is(pg_temp.mapa_tenta(pg_temp.salvar('X2')), pg_temp.esperado_tenta('ADM LX LXY'), 'salvar_quiz em X: ADM, LX e LXY');
select is(pg_temp.mapa_tenta(pg_temp.salvar('Y2')), pg_temp.esperado_tenta('ADM LY LXY'), 'salvar_quiz em Y: ADM, LY e LXY');
select is(pg_temp.mapa_tenta(pg_temp.salvar('Z3'), array['ADM','LZ','PZ']), 'ADM:ok_desfazer LZ:sem_permissao PZ:sem_permissao', 'salvar_quiz em Z (desativado): só o ADM; LZ e PZ, não');
select is(pg_temp.mapa_tenta(pg_temp.salvar('Y1')), pg_temp.esperado_tenta('ADM LY LXY'), 'salvar_quiz CRIANDO o quiz (Y1 não tem): ADM, LY e LXY');

-- ler_quiz_para_edicao ---------------------------------------------------------------------------------------------------------------------
select is(pg_temp.mapa_tenta(pg_temp.ler('G2')), pg_temp.esperado_tenta('ADM'), 'ler_quiz_para_edicao no GERAL: só o ADM');
select is(pg_temp.mapa_tenta(pg_temp.ler('X2')), pg_temp.esperado_tenta('ADM LX LXY'), 'ler_quiz_para_edicao em X: ADM, LX e LXY');
select is(pg_temp.mapa_tenta(pg_temp.ler('Y2')), pg_temp.esperado_tenta('ADM LY LXY'), 'ler_quiz_para_edicao em Y: ADM, LY e LXY');
select is(pg_temp.mapa_tenta(pg_temp.ler('Z3'), array['ADM','LZ','PZ']), 'ADM:ok_desfazer LZ:sem_permissao PZ:sem_permissao', 'ler_quiz_para_edicao em Z: só o ADM');

-- publicar_quiz -------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.mapa_tenta(pg_temp.publicar('G2')), pg_temp.esperado_tenta('ADM'), 'publicar_quiz no GERAL: só o ADM');
select is(pg_temp.mapa_tenta(pg_temp.publicar('X2')), pg_temp.esperado_tenta('ADM LX LXY'), 'publicar_quiz em X: ADM, LX e LXY');
select is(pg_temp.mapa_tenta(pg_temp.publicar('Y2')), pg_temp.esperado_tenta('ADM LY LXY'), 'publicar_quiz em Y: ADM, LY e LXY');
select is(pg_temp.mapa_tenta(pg_temp.publicar('Z3'), array['ADM','LZ','PZ']), 'ADM:ministerio_inativo LZ:sem_permissao PZ:sem_permissao',
          'publicar_quiz em Z (desativado): o ADM recebe ministerio_inativo; LZ e PZ, sem_permissao');

-- corrigir_previa_quiz ----------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.mapa_tenta(pg_temp.previa('G2', 'QG2')), pg_temp.esperado_tenta('ADM'), 'corrigir_previa_quiz no GERAL: só o ADM');
select is(pg_temp.mapa_tenta(pg_temp.previa('X2', 'QX2')), pg_temp.esperado_tenta('ADM LX LXY'), 'corrigir_previa_quiz em X: ADM, LX e LXY');
select is(pg_temp.mapa_tenta(pg_temp.previa('Y2', 'QY2')), pg_temp.esperado_tenta('ADM LY LXY'), 'corrigir_previa_quiz em Y: ADM, LY e LXY');
select is(pg_temp.mapa_tenta(pg_temp.previa('Z3', 'QZ3'), array['ADM','LZ','PZ']), 'ADM:ok_desfazer LZ:sem_permissao PZ:sem_permissao', 'corrigir_previa_quiz em Z: só o ADM');
select is(pg_temp.mapa_tenta(pg_temp.previa('X1', 'QX1')), pg_temp.esperado_tenta('ADM LX LXY'), 'corrigir_previa_quiz com o quiz PUBLICADO (X1): quem gerencia testa em qualquer estado');

-- Id de estudo inexistente: nao_encontrado só para o ADM ---------------------------------------------------------------------------------------
create function pg_temp.inexistente_tudo() returns text language sql immutable as $$
  select 'select public.salvar_quiz(' || quote_literal('00000000-0000-4000-8000-000000000000') || ', ' || quote_literal('[]') || '::jsonb)'
$$;
select is(pg_temp.mapa_tenta(pg_temp.inexistente_tudo()), replace(pg_temp.esperado_tenta(''), 'ADM:sem_permissao', 'ADM:nao_encontrado'), 'salvar_quiz em estudo inexistente: nao_encontrado só para o ADM');
select is(pg_temp.mapa_tenta($c$select public.ler_quiz_para_edicao('00000000-0000-4000-8000-000000000000')$c$), replace(pg_temp.esperado_tenta(''), 'ADM:sem_permissao', 'ADM:nao_encontrado'), 'ler_quiz_para_edicao em estudo inexistente: nao_encontrado só para o ADM');
select is(pg_temp.mapa_tenta($c$select public.publicar_quiz('00000000-0000-4000-8000-000000000000')$c$), replace(pg_temp.esperado_tenta(''), 'ADM:sem_permissao', 'ADM:nao_encontrado'), 'publicar_quiz em estudo inexistente: nao_encontrado só para o ADM');
select is(pg_temp.mapa_tenta($c$select public.corrigir_previa_quiz('00000000-0000-4000-8000-000000000000', '[]')$c$), replace(pg_temp.esperado_tenta(''), 'ADM:sem_permissao', 'ADM:nao_encontrado'), 'corrigir_previa_quiz em estudo inexistente: nao_encontrado só para o ADM');

-- O gabarito só sai por ler_quiz_para_edicao e só para quem gerencia ---------------------------------------------------------------------------------------
select is(pg_temp.valor('ADM', format($c$select (public.ler_quiz_para_edicao(%L) -> 'perguntas' -> 0 ->> 'correta_id')$c$, pg_temp.est('G2'))), pg_temp.alt('QG2', 1, 2)::text,
          'ler_quiz_para_edicao devolve a alternativa correta ao ADM');
select is(pg_temp.valor('ADM', format($c$select (public.ler_quiz_para_edicao(%L) -> 'perguntas' -> 0 ->> 'explicacao')$c$, pg_temp.est('G2'))), 'Explicação fictícia da pergunta 1 (QG2).',
          'ler_quiz_para_edicao devolve a explicação ao ADM');
select is(pg_temp.valor('ADM', format($c$select (public.ler_quiz_para_edicao(%L) ->> 'ministerio_ativo')$c$, pg_temp.est('X2'))), 'true', 'ler_quiz_para_edicao: ministério ativo');
select is(pg_temp.valor('ADM', format($c$select (public.ler_quiz_para_edicao(%L) ->> 'ministerio_ativo')$c$, pg_temp.est('Z3'))), 'false', 'ler_quiz_para_edicao: ministério desativado');
select is(pg_temp.valor('ADM', format($c$select public.ler_quiz_para_edicao(%L)::text$c$, pg_temp.est('Y1'))), null, 'ler_quiz_para_edicao devolve nulo quando o estudo não tem quiz');

-- Execução ----------------------------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.tenta('ANO', pg_temp.salvar('G2')), 'negado_banco', 'o visitante não executa salvar_quiz');
select is(pg_temp.tenta('ANO', pg_temp.ler('G2')), 'negado_banco', 'o visitante não executa ler_quiz_para_edicao');
select is(pg_temp.tenta('ANO', pg_temp.publicar('G2')), 'negado_banco', 'o visitante não executa publicar_quiz');
select is(pg_temp.tenta('ANO', pg_temp.previa('G2', 'QG2')), 'negado_banco', 'o visitante não executa corrigir_previa_quiz');
select is(has_function_privilege('authenticated', 'public.validar_quiz_para_publicar(uuid)', 'execute'), false, 'ninguém executa validar_quiz_para_publicar direto');
select is(has_function_privilege('authenticated', 'public.salvar_quiz(uuid, jsonb)', 'execute'), true, 'controle positivo: authenticated executa salvar_quiz');

-- Nada mudou com os atos desfeitos ---------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.contagens(), (select c from antes), 'nada ficou gravado nem mudou de versão pelos testes de permissão');

select * from finish();
rollback;
