-- T015: o que as LISTAS mostram (feature 007): lista principal x "Arquivados" (situação efetiva, com a
-- validade), "Novo" (≤ 7 dias, por data em São Paulo), ordem, filtros, trecho e nome do ministério.
-- Quem pode ler cada linha é a matriz do teste 077; aqui as consultas são as que as telas fazem.
-- Relógio fixo pela massa: hoje = 2026-12-10 (São Paulo).
begin;
create extension if not exists pgtap with schema extensions;
select plan(32);

\ir fixtures/informativos_matriz.inc

-- Os códigos (G2, X1...) dos informativos que o ator enxerga na visão, com uma condição extra.
create function pg_temp.codigos(p_ator text, p_onde text) returns text language plpgsql as $$
declare
  v text;
begin
  perform pg_temp.como(p_ator);
  execute format('select coalesce(string_agg(right(titulo, 2), %L order by titulo), %L) from public.informativos_leitura where id = any (pg_temp.ids_da_massa()) and (%s)',
                 ' ', '', p_onde) into v;
  reset role;
  return v;
end $$;

select ok(pg_temp.massa_ok(), 'a massa de teste existe');

-- Lista principal e arquivados (situação EFETIVA) -------------------------------------------------
select is(pg_temp.codigos('ADM', $$situacao_efetiva = 'publicado'$$), 'G2 X2 Y2', 'ADM: a lista principal tem só os publicados não vencidos');
select is(pg_temp.codigos('ADM', $$situacao_efetiva = 'arquivado'$$), 'G3 G4 X3 X4 Z3',
          'ADM: arquivados = arquivados de fato + vencidos (G4 e X4 têm validade de ontem)');
select is(pg_temp.codigos('ADM', $$situacao_efetiva = 'rascunho'$$), 'G1 X1 Y1 Z1', 'ADM: os rascunhos existem para quem gere');
select is(pg_temp.codigos('PX', $$situacao_efetiva = 'publicado'$$), 'G2 X2', 'PX: principal = geral + o ministério dele');
select is(pg_temp.codigos('PX', $$situacao_efetiva = 'arquivado'$$), 'G3 G4 X3 X4', 'PX: arquivados = geral + o ministério dele');
select is(pg_temp.codigos('NM', $$situacao_efetiva = 'publicado'$$), 'G2', 'NM (de fora): só o geral publicado');
select is(pg_temp.codigos('NM', $$situacao_efetiva = 'arquivado'$$), 'G3 G4', 'NM (de fora): só os gerais arquivados');
select is(pg_temp.codigos('PY', $$situacao_efetiva = 'publicado'$$), 'G2 Y2', 'PY: o geral e o ministério Y');

-- Rascunho nunca aparece para quem não gere ---------------------------------------------------------
select is(pg_temp.codigos('PX', $$situacao_efetiva = 'rascunho'$$), '', 'PX não vê rascunho nenhum');
select is(pg_temp.codigos('NM', $$situacao_efetiva = 'rascunho'$$), '', 'NM não vê rascunho nenhum');
select is(pg_temp.codigos('LX', $$situacao_efetiva = 'rascunho'$$), 'X1', 'LX vê só o rascunho do ministério dele (não G1, não Y1)');
select is(pg_temp.codigos('LY', $$situacao_efetiva = 'rascunho'$$), 'Y1', 'LY vê só o rascunho do ministério dele');

-- Situação guardada x efetiva ------------------------------------------------------------------------
select is(pg_temp.codigos('NM', $$situacao = 'publicado' and situacao_efetiva = 'arquivado'$$), 'G4',
          'G4 continua "publicado" no banco, mas vale como arquivado (validade vencida, sem tarefa agendada)');

-- Filtros (geral, ministério) --------------------------------------------------------------------------
select is(pg_temp.codigos('PX', $$situacao_efetiva = 'publicado' and ministerio_id is null$$), 'G2', 'filtro "Gerais"');
select is(pg_temp.codigos('PX', format('situacao_efetiva = ''publicado'' and ministerio_id = %L', pg_temp.mi('X'))), 'X2',
          'filtro por ministério');

-- Ordem da lista principal: fixados no topo, depois o mais recente (G2 e X2 fixados; Y2 não) ------------
select pg_temp.como('ADM');
select is((select string_agg(right(titulo, 2), ' ' order by fixado desc, publicado_em desc)
             from public.informativos_leitura where id = any (pg_temp.ids_da_massa()) and situacao_efetiva = 'publicado'),
          'G2 X2 Y2', 'ordem: fixados primeiro (mais recente antes), depois o mais recente');
reset role;

-- "Novo": publicado há 7 dias ou menos, pela DATA em São Paulo -----------------------------------------
select pg_temp.como('ADM');
select is((select string_agg(right(titulo, 2) || ':' || novo::text, ' ' order by titulo)
             from public.informativos_leitura where id = any (pg_temp.ids_da_massa()) and situacao_efetiva = 'publicado'),
          'G2:true X2:false Y2:true', 'novo: G2 (2 dias) e Y2 (4 dias) sim; X2 (9 dias) não');
reset role;

update public.informativos set publicado_em = '2026-12-03 15:00+00' where id = pg_temp.inf('X2');
select pg_temp.como('ADM');
select is((select novo from public.informativos_leitura where id = pg_temp.inf('X2')), true, 'novo: exatamente 7 dias ainda é novo');
reset role;

update public.informativos set publicado_em = '2026-12-02 15:00+00' where id = pg_temp.inf('X2');
select pg_temp.como('ADM');
select is((select novo from public.informativos_leitura where id = pg_temp.inf('X2')), false, 'novo: 8 dias deixa de ser novo');
reset role;

-- 2026-12-03 02:30 UTC = 2026-12-02 23:30 em São Paulo: para a igreja é do dia 2, ou seja, 8 dias.
update public.informativos set publicado_em = '2026-12-03 02:30+00' where id = pg_temp.inf('X2');
select pg_temp.como('ADM');
select is((select novo from public.informativos_leitura where id = pg_temp.inf('X2')), false,
          'novo: perto da meia-noite vale o dia de São Paulo, não o de UTC');
reset role;

-- 2026-12-10 02:59 UTC = 2026-12-09 23:59 em São Paulo: 1 dia.
update public.informativos set publicado_em = '2026-12-10 02:59+00' where id = pg_temp.inf('X2');
select pg_temp.como('ADM');
select is((select novo from public.informativos_leitura where id = pg_temp.inf('X2')), true, 'novo: publicado ontem à noite (SP) é novo');
reset role;

-- Validade: HOJE ainda está na principal; no dia seguinte sai dela e vai para "Arquivados" (T9, RF-016) --
update public.informativos set validade = '2026-12-10' where id = pg_temp.inf('X2');
select is(pg_temp.codigos('PX', $$situacao_efetiva = 'publicado'$$), 'G2 X2', 'validade hoje: X2 ainda está na lista principal');
select is(pg_temp.codigos('PX', $$situacao_efetiva = 'arquivado'$$), 'G3 G4 X3 X4', 'validade hoje: X2 ainda não está em Arquivados');

create or replace function public.agora_sp() returns timestamptz language sql stable as
  $$ select '2026-12-11 12:00:00+00'::timestamptz $$;
select is(pg_temp.codigos('PX', $$situacao_efetiva = 'publicado'$$), 'G2', 'no dia seguinte: X2 sai da lista principal');
select is(pg_temp.codigos('PX', $$situacao_efetiva = 'arquivado'$$), 'G3 G4 X2 X3 X4', 'no dia seguinte: X2 aparece em Arquivados');
select is(pg_temp.codigos('PX', $$situacao = 'publicado' and situacao_efetiva = 'arquivado' and fixado$$), 'X2',
          'o fixado vencido continua fixado no banco, mas já não ocupa a lista principal');

-- Trecho: no máximo 400 caracteres; o texto completo continua inteiro ------------------------------------
update public.informativos set texto = repeat('Frase de teste. ', 100) where id = pg_temp.inf('G2');
select pg_temp.como('PX');
select is((select length(trecho) from public.informativos_leitura where id = pg_temp.inf('G2')), 400, 'trecho tem no máximo 400 caracteres');
select is((select length(texto) from public.informativos_leitura where id = pg_temp.inf('G2')), 1600, 'o texto completo vem inteiro na leitura do informativo');
reset role;

-- Nome do ministério: aparece também para ministério desativado; nulo no geral ----------------------------
select pg_temp.como('PZ');
select is((select ministerio_nome from public.informativos_leitura where id = pg_temp.inf('Z3')), 'Ministério Z (teste)',
          'ministério desativado: o nome aparece para quem participa (para o "Arquivados")');
select is((select ministerio_nome is null from public.informativos_leitura where id = pg_temp.inf('G2')), true, 'informativo geral: sem nome de ministério');
reset role;
select pg_temp.como('ADM');
select is((select ministerio_nome from public.informativos_leitura where id = pg_temp.inf('Z3')), 'Ministério Z (teste)',
          'o administrador vê o nome do ministério desativado');
reset role;

select * from finish();
rollback;
