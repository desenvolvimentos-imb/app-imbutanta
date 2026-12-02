-- T048: quem pode MUDAR A SITUAÇÃO (feature 007, matriz §4): arquivar, voltar a publicar e excluir,
-- 3 escopos (geral, X, Y) x 13 atores, o mapa inteiro por asserção (`tenta` desfaz tudo) e o administrador
-- como controle positivo. O líder de X também gere o informativo de X criado por administrador ou por outro
-- líder (cenário 12 da História 3). Negado = `sem_permissao`; o visitante leva `negado_banco`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

\ir fixtures/informativos_matriz.inc

select ok(pg_temp.massa_ok(), 'a massa de teste existe');

-- Y não tem arquivado na massa: um a mais, como dono do banco, para o "voltar a publicar" em Y
insert into public.informativos (id, ministerio_id, titulo, texto, situacao, publicado_em)
values ('00000000-0000-0000-0000-00000000d101', pg_temp.mi('Y'), 'Y3 arquivado', 'Texto fictício.', 'arquivado', '2026-11-12 12:00+00');

create function pg_temp.exec(p_ator text, p_sql text) returns jsonb language plpgsql as $$
declare v jsonb;
begin
  perform pg_temp.como(p_ator);
  execute p_sql into v;
  reset role;
  return v;
end $$;

-- 1. arquivar_informativo (publicados G2, X2, Y2) -----------------------------------------------------------------
select is(pg_temp.mapa_tenta(format('select public.arquivar_informativo(%L)', pg_temp.inf('G2'))),
          pg_temp.esperado_tenta('ADM'), 'arquivar no GERAL (G2): só o administrador');
select is(pg_temp.mapa_tenta(format('select public.arquivar_informativo(%L)', pg_temp.inf('X2'))),
          pg_temp.esperado_tenta('ADM LX LXY'), 'arquivar em X (X2): administrador e líderes de X');
select is(pg_temp.mapa_tenta(format('select public.arquivar_informativo(%L)', pg_temp.inf('Y2'))),
          pg_temp.esperado_tenta('ADM LY LXY'), 'arquivar em Y (Y2): administrador e líderes de Y');

-- 2. voltar a publicar (arquivados G3, X3, Y3) -----------------------------------------------------------------------
select is(pg_temp.mapa_tenta(format('select public.publicar_informativo(%L)', pg_temp.inf('G3'))),
          pg_temp.esperado_tenta('ADM'), 'voltar a publicar no GERAL (G3): só o administrador');
select is(pg_temp.mapa_tenta(format('select public.publicar_informativo(%L)', pg_temp.inf('X3'))),
          pg_temp.esperado_tenta('ADM LX LXY'), 'voltar a publicar em X (X3): administrador e líderes de X');
select is(pg_temp.mapa_tenta('select public.publicar_informativo(''00000000-0000-0000-0000-00000000d101'')'),
          pg_temp.esperado_tenta('ADM LY LXY'), 'voltar a publicar em Y (Y3): administrador e líderes de Y');

-- 3. excluir_informativo (rascunhos G1, X1, Y1) -------------------------------------------------------------------------
select is(pg_temp.mapa_tenta(format('select public.excluir_informativo(%L)', pg_temp.inf('G1'))),
          pg_temp.esperado_tenta('ADM'), 'excluir no GERAL (G1): só o administrador');
select is(pg_temp.mapa_tenta(format('select public.excluir_informativo(%L)', pg_temp.inf('X1'))),
          pg_temp.esperado_tenta('ADM LX LXY'), 'excluir em X (X1): administrador e líderes de X');
select is(pg_temp.mapa_tenta(format('select public.excluir_informativo(%L)', pg_temp.inf('Y1'))),
          pg_temp.esperado_tenta('ADM LY LXY'), 'excluir em Y (Y1): administrador e líderes de Y');

-- Inexistente: o administrador é avisado; os demais recebem o mesmo erro do existente ----------------------------------------
create function pg_temp.esperado_inexistente() returns text language sql immutable as
  $$ select replace(pg_temp.esperado_tenta('', 'sem_permissao'), 'ADM:sem_permissao', 'ADM:nao_encontrado') $$;
select is(pg_temp.mapa_tenta('select public.arquivar_informativo(''00000000-0000-0000-0000-0000000000ff'')'),
          pg_temp.esperado_inexistente(), 'arquivar id inexistente: administrador nao_encontrado, os demais sem_permissao');
select is(pg_temp.mapa_tenta('select public.excluir_informativo(''00000000-0000-0000-0000-0000000000ff'')'),
          pg_temp.esperado_inexistente(), 'excluir id inexistente: administrador nao_encontrado, os demais sem_permissao');

-- Cenário 12: o líder de X gere o que o administrador criou (X2 e X3 são do ADM) e o que OUTRO líder criou -----------------------
select is(pg_temp.tenta('LX', format('select public.arquivar_informativo(%L)', pg_temp.inf('X2'))), 'ok_desfazer',
          'LX arquiva o informativo de X criado pelo administrador');
create temp table do_outro_lider (linha jsonb);
grant all on do_outro_lider to public;
insert into do_outro_lider values (pg_temp.exec('LXY', format('select to_jsonb(public.criar_informativo(%L, ''Do outro líder'', ''Texto.'', false, false, null))', pg_temp.mi('X'))));
select is(pg_temp.tenta('LX', format('select public.excluir_informativo(%L)', (select linha->>'id' from do_outro_lider))), 'ok_desfazer',
          'LX exclui o informativo de X criado por outro líder do mesmo ministério');

select * from finish();
rollback;
