-- T033: a LEITURA PARA A GESTÃO (feature 007): `ler_informativo_gestao` e `ministerios_para_informativo`.
-- Quem gere recebe o informativo completo (inclusive texto, público e descrição da imagem); quem não gere
-- recebe NULO, nunca erro (não revela a existência). O visitante não tem execute.
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

\ir fixtures/informativos_matriz.inc

select ok(pg_temp.massa_ok(), 'a massa de teste existe');

-- 1 se a função devolveu o informativo, 0 se devolveu nulo
create function pg_temp.le(p_codigo text) returns text language sql immutable as $$
  select format('select count(*) from (select public.ler_informativo_gestao(%L) as j) s where j is not null', pg_temp.inf(p_codigo))
$$;

select is(pg_temp.mapa(pg_temp.le('G1')), pg_temp.esperado('ADM'), 'rascunho geral (G1): só o administrador');
select is(pg_temp.mapa(pg_temp.le('G2')), pg_temp.esperado('ADM'), 'publicado geral (G2): só o administrador');
select is(pg_temp.mapa(pg_temp.le('G3')), pg_temp.esperado('ADM'), 'arquivado geral (G3): só o administrador');
select is(pg_temp.mapa(pg_temp.le('X1')), pg_temp.esperado('ADM LX LXY'), 'rascunho de X (X1): administrador e líderes de X');
select is(pg_temp.mapa(pg_temp.le('X2')), pg_temp.esperado('ADM LX LXY'), 'publicado de X (X2): administrador e líderes de X');
select is(pg_temp.mapa(pg_temp.le('X3')), pg_temp.esperado('ADM LX LXY'), 'arquivado de X (X3): administrador e líderes de X');
select is(pg_temp.mapa(pg_temp.le('Y1')), pg_temp.esperado('ADM LY LXY'), 'rascunho de Y (Y1): administrador e líderes de Y');
select is(pg_temp.mapa(pg_temp.le('Y2')), pg_temp.esperado('ADM LY LXY'), 'publicado de Y (Y2): administrador e líderes de Y');
select is(pg_temp.mapa(pg_temp.le('Z3')), pg_temp.esperado('ADM'), 'ministério desativado (Z3): só o administrador (o líder de Z não gere mais)');

-- O que vem: o informativo COMPLETO ----------------------------------------------------------------------------------
select pg_temp.como('LX');
select is((select public.ler_informativo_gestao(pg_temp.inf('X2'))->>'texto'), 'Texto fictício do informativo X2.', 'devolve o texto completo');
select is((select public.ler_informativo_gestao(pg_temp.inf('X2'))->>'imagem_alt'), 'Descrição fictícia da imagem de X2', 'devolve a descrição da imagem');
select is((select (public.ler_informativo_gestao(pg_temp.inf('X2'))->>'tem_imagem')::boolean), true, 'diz se tem imagem');
select is((select public.ler_informativo_gestao(pg_temp.inf('X2'))->>'ministerio_nome'), 'Ministério X (teste)', 'devolve o nome do ministério');
select is((select public.ler_informativo_gestao(pg_temp.inf('X2')) ? 'criado_por'), false, 'não devolve criado_por');
reset role;
select pg_temp.como('ADM');
select is((select public.ler_informativo_gestao(pg_temp.inf('G2'))->>'publico'), 'false', 'o administrador recebe a marcação "público"');
reset role;

-- ministerios_para_informativo ---------------------------------------------------------------------------------------
select is(pg_temp.mapa('select count(*) from public.ministerios_para_informativo() where id in (select pg_temp.mi(''X''))'),
          pg_temp.esperado('ADM LX LXY'), 'X aparece para o administrador e os líderes de X');
select is(pg_temp.mapa('select count(*) from public.ministerios_para_informativo() where id in (select pg_temp.mi(''Z''))'),
          pg_temp.esperado(''), 'Z (desativado) não aparece para ninguém, nem para o administrador');
select pg_temp.como('LXY');
select is((select string_agg(id::text, ',' order by nome) from public.ministerios_para_informativo() where id = any (array[pg_temp.mi('X'), pg_temp.mi('Y'), pg_temp.mi('Z')])),
          pg_temp.mi('X')::text || ',' || pg_temp.mi('Y')::text, 'LXY (líder de X e de Y) escolhe entre X e Y');
reset role;

select * from finish();
rollback;
