-- T050: a LISTA DA GESTÃO (feature 007): `listar_informativos_gestao` devolve só o que a pessoa gere, com
-- filtros por escopo e por situação EFETIVA, a ordem certa e o limite. Relógio fixo: hoje = 2026-12-10.
begin;
create extension if not exists pgtap with schema extensions;
select plan(25);

\ir fixtures/informativos_matriz.inc

select ok(pg_temp.massa_ok(), 'a massa de teste existe');

-- A ordem usa `criado_em` dos rascunhos (que não têm data de publicação): fixa um valor para não depender
-- do dia em que o teste roda (o relógio da massa é 2026-12-10).
update public.informativos set criado_em = '2026-12-10 11:00+00' where id = any (pg_temp.ids_da_massa()) and publicado_em is null;

-- Os códigos (G1, X2...) da massa que a pessoa recebe da função, na ordem da lista
create function pg_temp.lista(p_ator text, p_escopo text default 'todos', p_ministerio uuid default null,
                              p_situacao text default null, p_limite integer default 100) returns text language plpgsql as $$
declare v text;
begin
  perform pg_temp.como(p_ator);
  select coalesce(string_agg(right(titulo, 2), ' ' order by ordem), '') into v
    from (select titulo, row_number() over () as ordem
            from public.listar_informativos_gestao(p_escopo, p_ministerio, p_situacao, p_limite)
           where id = any (pg_temp.ids_da_massa())) s;
  reset role;
  return v;
end $$;

-- Quem recebe o quê ---------------------------------------------------------------------------------------------------------------
select is(pg_temp.lista('ADM'), 'G1 X1 Y1 Z1 G2 Y2 X2 X4 G4 G3 X3 Z3', 'ADM: todos, rascunhos primeiro (criados agora), depois pela data de publicação');
select is(pg_temp.lista('LXY'), 'X1 Y1 Y2 X2 X4 X3', 'LXY: só X e Y (sem o geral, sem Z)');
select is(pg_temp.lista('LX'), 'X1 X2 X4 X3', 'LX: só X');
select is(pg_temp.lista('LY'), 'Y1 Y2', 'LY: só Y');
select is(pg_temp.lista('LZ'), '', 'LZ: líder de ministério desativado não gere');
select is(pg_temp.lista('PX'), '', 'PX recebe vazio');
select is(pg_temp.lista('REB'), '', 'REB recebe vazio');
select is(pg_temp.lista('EXP'), '', 'EXP recebe vazio');
select is(pg_temp.lista('ENT'), '', 'ENT recebe vazio');
select is(pg_temp.lista('NM'), '', 'NM recebe vazio');
select is(pg_temp.lista('PY'), '', 'PY recebe vazio');
select is(pg_temp.lista('PEN'), '', 'PEN (pendente) recebe vazio');
select is(pg_temp.lista('REC'), '', 'REC (acesso removido) recebe vazio');
select is(pg_temp.tenta('ANO', 'select * from public.listar_informativos_gestao()'), 'negado_banco', 'o visitante não tem execute');

-- Filtros ---------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.lista('ADM', 'geral'), 'G1 G2 G4 G3', 'escopo: só os gerais');
select is(pg_temp.lista('ADM', 'ministerio', pg_temp.mi('X')), 'X1 X2 X4 X3', 'escopo: só o ministério X');
select is(pg_temp.lista('ADM', 'todos', null, 'rascunho'), 'G1 X1 Y1 Z1', 'situação: rascunhos');
select is(pg_temp.lista('ADM', 'todos', null, 'publicado'), 'G2 Y2 X2', 'situação: publicados (os vencidos não entram)');
select is(pg_temp.lista('ADM', 'todos', null, 'arquivado'), 'X4 G4 G3 X3 Z3', 'situação: arquivados, inclusive os de validade vencida (G4, X4)');
select is(pg_temp.lista('ADM', 'ministerio', pg_temp.mi('X'), 'arquivado'), 'X4 X3', 'escopo e situação combinados');
select is(pg_temp.lista('LXY', 'geral'), '', 'líder pedindo "geral" não recebe nada');

-- Limite e colunas ---------------------------------------------------------------------------------------------------------------------
select is((select count(*) from (select pg_temp.como('ADM')) _c, public.listar_informativos_gestao('todos', null, null, 3)), 3::bigint, 'p_limite = 3 devolve 3');
select is((select count(*) from public.listar_informativos_gestao('todos', null, null, 0)), 1::bigint, 'p_limite = 0 vale 1 (mínimo)');
reset role;

select pg_temp.como('ADM');
select is((select fixado::text || ' ' || publico::text || ' ' || tem_imagem::text || ' ' || situacao_efetiva::text
             from public.listar_informativos_gestao() where id = pg_temp.inf('G2')),
          'true false true publicado', 'devolve fixado, público e tem_imagem');
reset role;

select * from finish();
rollback;
