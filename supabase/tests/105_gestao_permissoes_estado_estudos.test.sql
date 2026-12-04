-- T050: QUEM pode mudar o estado de um estudo (feature 010), pela matriz §4 (contracts/matriz-permissoes.md): 5 operações
-- (publicar, despublicar, arquivar, desarquivar, excluir) x escopos G, X e Y x os 13 atores, cada uma no estado de partida
-- certo. Quem não gerencia o escopo recebe `sem_permissao` e NADA muda; o controle positivo (quem gerencia chega ao fim)
-- vem no mesmo mapa. Cada comando roda como o ator num sub-bloco que SEMPRE desfaz (pg_temp.tenta).
-- Relógio fixo pela massa: hoje = 2026-12-10 (São Paulo).
begin;
create extension if not exists pgtap with schema extensions;
select plan(23);

\ir fixtures/estudos_matriz.inc

-- A massa não tem arquivado de Y (matriz §2): este teste cria o Y3 só para o `desarquivar`.
insert into public.estudos (id, ministerio_id, titulo, resumo, situacao, publicado_em)
values ('00000000-0000-0000-0000-00000000f0ff', pg_temp.mi('Y'), 'Estudo Y3', 'Resumo.', 'arquivado', '2026-11-12 12:00+00');
insert into public.blocos_estudo (id, estudo_id, posicao, tipo, texto)
values ('00000000-0000-0000-0000-f10000ff0001', '00000000-0000-0000-0000-00000000f0ff', 1, 'texto', 'Texto do Y3.');

create function pg_temp.y3() returns uuid language sql immutable as $$ select '00000000-0000-0000-0000-00000000f0ff'::uuid $$;
create function pg_temp.op(p_funcao text, p_id uuid) returns text language sql immutable as $$
  select format('select public.%I(%L)', p_funcao, p_id)
$$;
create function pg_temp.situacoes() returns text language sql as $$
  select string_agg(id::text || '=' || situacao::text, ',' order by id) from public.estudos where id = any (pg_temp.ids_da_massa() || pg_temp.y3())
$$;

select ok(pg_temp.massa_ok(), 'a massa de teste existe');
create temp table antes as select pg_temp.situacoes() as s, (select count(*) from public.estudos) as n;

-- publicar (de rascunho): G1, X1, Y1 ---------------------------------------------------------------------------------------------
select is(pg_temp.mapa_tenta(pg_temp.op('publicar_estudo', pg_temp.est('G1'))), pg_temp.esperado_tenta('ADM'), 'publicar o rascunho geral G1: só o ADM');
select is(pg_temp.mapa_tenta(pg_temp.op('publicar_estudo', pg_temp.est('X1'))), pg_temp.esperado_tenta('ADM LX LXY'), 'publicar o rascunho X1: ADM, LX e LXY');
select is(pg_temp.mapa_tenta(pg_temp.op('publicar_estudo', pg_temp.est('Y1'))), pg_temp.esperado_tenta('ADM LY LXY'), 'publicar o rascunho Y1: ADM, LY e LXY');

-- despublicar (de publicado): G2, X2, Y2 ---------------------------------------------------------------------------------------------
select is(pg_temp.mapa_tenta(pg_temp.op('despublicar_estudo', pg_temp.est('G2'))), pg_temp.esperado_tenta('ADM'), 'despublicar o geral G2: só o ADM');
select is(pg_temp.mapa_tenta(pg_temp.op('despublicar_estudo', pg_temp.est('X2'))), pg_temp.esperado_tenta('ADM LX LXY'), 'despublicar X2: ADM, LX e LXY');
select is(pg_temp.mapa_tenta(pg_temp.op('despublicar_estudo', pg_temp.est('Y2'))), pg_temp.esperado_tenta('ADM LY LXY'), 'despublicar Y2: ADM, LY e LXY');

-- arquivar (de publicado): G2, X2, Y2 ------------------------------------------------------------------------------------------------
select is(pg_temp.mapa_tenta(pg_temp.op('arquivar_estudo', pg_temp.est('G2'))), pg_temp.esperado_tenta('ADM'), 'arquivar o geral G2: só o ADM');
select is(pg_temp.mapa_tenta(pg_temp.op('arquivar_estudo', pg_temp.est('X2'))), pg_temp.esperado_tenta('ADM LX LXY'), 'arquivar X2: ADM, LX e LXY');
select is(pg_temp.mapa_tenta(pg_temp.op('arquivar_estudo', pg_temp.est('Y2'))), pg_temp.esperado_tenta('ADM LY LXY'), 'arquivar Y2: ADM, LY e LXY');

-- desarquivar (de arquivado): G3, X3, Y3 ---------------------------------------------------------------------------------------------
select is(pg_temp.mapa_tenta(pg_temp.op('desarquivar_estudo', pg_temp.est('G3'))), pg_temp.esperado_tenta('ADM'), 'desarquivar o geral G3: só o ADM');
select is(pg_temp.mapa_tenta(pg_temp.op('desarquivar_estudo', pg_temp.est('X3'))), pg_temp.esperado_tenta('ADM LX LXY'), 'desarquivar X3: ADM, LX e LXY');
select is(pg_temp.mapa_tenta(pg_temp.op('desarquivar_estudo', pg_temp.y3())), pg_temp.esperado_tenta('ADM LY LXY'), 'desarquivar Y3: ADM, LY e LXY');

-- excluir (de qualquer estado): G2, X2, Y2 -------------------------------------------------------------------------------------------
select is(pg_temp.mapa_tenta(pg_temp.op('excluir_estudo', pg_temp.est('G2'))), pg_temp.esperado_tenta('ADM'), 'excluir o geral G2: só o ADM');
select is(pg_temp.mapa_tenta(pg_temp.op('excluir_estudo', pg_temp.est('X2'))), pg_temp.esperado_tenta('ADM LX LXY'), 'excluir X2: ADM, LX e LXY');
select is(pg_temp.mapa_tenta(pg_temp.op('excluir_estudo', pg_temp.est('Y2'))), pg_temp.esperado_tenta('ADM LY LXY'), 'excluir Y2: ADM, LY e LXY');
select is(pg_temp.mapa_tenta(pg_temp.op('excluir_estudo', pg_temp.est('X1'))), pg_temp.esperado_tenta('ADM LX LXY'), 'excluir o rascunho X1: ADM, LX e LXY');

-- Id inexistente: nao_encontrado só para o ADM; os demais, sem_permissao -------------------------------------------------------------
select is(pg_temp.mapa_tenta(pg_temp.op('publicar_estudo', '00000000-0000-4000-8000-000000000000')),
          replace(pg_temp.esperado_tenta(''), 'ADM:sem_permissao', 'ADM:nao_encontrado'), 'publicar inexistente: nao_encontrado só para o ADM');
select is(pg_temp.mapa_tenta(pg_temp.op('excluir_estudo', '00000000-0000-4000-8000-000000000000')),
          replace(pg_temp.esperado_tenta(''), 'ADM:sem_permissao', 'ADM:nao_encontrado'), 'excluir inexistente: nao_encontrado só para o ADM');
select is(pg_temp.mapa_tenta(pg_temp.op('arquivar_estudo', '00000000-0000-4000-8000-000000000000')),
          replace(pg_temp.esperado_tenta(''), 'ADM:sem_permissao', 'ADM:nao_encontrado'), 'arquivar inexistente: nao_encontrado só para o ADM');

-- Ministério desativado: LZ não gerencia mais; PZ nunca gerenciou ---------------------------------------------------------------------
select is(pg_temp.mapa_tenta(pg_temp.op('excluir_estudo', pg_temp.est('Z3')), array['LZ','PZ']), 'LZ:sem_permissao PZ:sem_permissao', 'excluir Z3: LZ e PZ recebem sem_permissao');

-- Nada mudou (as recusas não alteraram situação nem contagem) --------------------------------------------------------------------------
select is(pg_temp.situacoes(), (select s from antes), 'as situações de todos os estudos são as mesmas de antes');
select is((select count(*) from public.estudos), (select n from antes), 'a contagem de estudos é a mesma de antes');

select * from finish();
rollback;
