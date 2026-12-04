-- T019: o que as LISTAS de estudos mostram (feature 010): ordem, "Novo" (7 dias, pelo dia de São Paulo), nome do
-- ministério (inclusive desativado), `gerenciavel`, `criado_por` fora do alcance dos leitores (E16), visão
-- `security_invoker` (E17) e a busca por título sem acento nem maiúscula (E18, os mesmos pares de
-- tests/unit/busca-estudos.test.ts). Quem pode LER cada linha é a matriz do teste 097.
-- Relógio fixo pela massa: hoje = 2026-12-10 (São Paulo).
begin;
create extension if not exists pgtap with schema extensions;
select plan(45);

\ir fixtures/estudos_matriz.inc

-- Os códigos (G2, X1...) dos estudos que o ator enxerga na visão, com uma condição extra, NA ORDEM da lista
-- (mais recente primeiro, empate por id).
create function pg_temp.lista(p_ator text, p_onde text) returns text language plpgsql as $$
declare
  v text;
begin
  perform pg_temp.como(p_ator);
  execute format($f$select coalesce(string_agg(c, ' ' order by v.publicado_em desc, v.id), '')
                      from public.estudos_leitura v
                      join unnest(pg_temp.codigos()) c on pg_temp.est(c) = v.id
                     where %s$f$, p_onde) into v;
  reset role;
  return v;
end $$;

-- Um valor de uma coluna da visão, como o ator.
create function pg_temp.coluna(p_ator text, p_coluna text, p_codigo text) returns text language plpgsql as $$
declare
  v text;
begin
  perform pg_temp.como(p_ator);
  execute format('select %I::text from public.estudos_leitura where id = %L', p_coluna, pg_temp.est(p_codigo)) into v;
  reset role;
  return v;
end $$;

select ok(pg_temp.massa_ok(), 'a massa de teste existe');

-- Lista principal e arquivados ----------------------------------------------------------------------------
select is(pg_temp.lista('ADM', $$v.situacao = 'publicado'$$), 'G2 Y2 X2', 'ADM: a lista principal é do mais recente ao mais antigo');
select is(pg_temp.lista('ADM', $$v.situacao = 'arquivado'$$), 'G3 X3 Z3', 'ADM: os arquivados (do mais recente ao mais antigo)');
select is(pg_temp.lista('PX', $$v.situacao = 'publicado'$$), 'G2 X2', 'PX: principal = geral + o ministério dele');
select is(pg_temp.lista('PY', $$v.situacao = 'publicado'$$), 'G2 Y2', 'PY: o geral e o ministério Y');
select is(pg_temp.lista('NM', $$v.situacao = 'publicado'$$), 'G2', 'NM (de fora): só o geral publicado');
select is(pg_temp.lista('NM', $$v.situacao = 'arquivado'$$), 'G3', 'NM: só o geral arquivado');
select is(pg_temp.lista('PX', $$v.situacao = 'rascunho'$$), '', 'PX não vê rascunho nenhum');
select is(pg_temp.lista('LX', $$v.situacao = 'rascunho'$$), 'X1', 'LX vê só o rascunho do ministério dele');
select is(pg_temp.lista('ENT', $$v.situacao = 'publicado'$$), 'G2 X2', 'ENT, que entrou depois da publicação, lê o estudo de X');

-- Desempate por id quando a data é igual -------------------------------------------------------------------------
update public.estudos set publicado_em = '2026-12-06 12:00+00' where id = pg_temp.est('G2');
select is(pg_temp.lista('ADM', $$v.situacao = 'publicado'$$),
          case when pg_temp.est('G2') < pg_temp.est('Y2') then 'G2 Y2 X2' else 'Y2 G2 X2' end,
          'datas iguais: o desempate é pelo id, sempre o mesmo');
update public.estudos set publicado_em = '2026-12-08 15:00+00' where id = pg_temp.est('G2');

-- "Novo": publicado há 7 dias ou menos, contando pelo dia de São Paulo -------------------------------------------
select is(public.estudo_novo('2026-12-10 12:00+00'), true, 'publicado hoje: novo');
select is(public.estudo_novo('2026-12-03 15:00+00'), true, 'publicado há 7 dias: novo');
select is(public.estudo_novo('2026-12-02 15:00+00'), false, 'publicado há 8 dias: não é novo');
select is(public.estudo_novo('2026-12-03 02:00+00'), false,
          'às 23h de 02/12 em São Paulo (já 03/12 em UTC): há 8 dias pelo dia de SP, não é novo');
select is(public.estudo_novo('2026-12-04 02:00+00'), true, 'às 23h de 03/12 em São Paulo: há 7 dias, é novo');
select is(public.estudo_novo(null), false, 'rascunho nunca publicado (sem data) não é novo');
select is(pg_temp.coluna('PX', 'novo', 'G2'), 'true', 'a visão marca G2 (publicado há 2 dias) como novo');
select is(pg_temp.coluna('PX', 'novo', 'X2'), 'false', 'a visão não marca X2 (publicado há 9 dias) como novo');

-- Nome do ministério, inclusive desativado -----------------------------------------------------------------------
select is(pg_temp.coluna('ADM', 'ministerio_nome', 'X2'), 'Ministério X (teste)', 'estudo de ministério traz o nome dele');
select is(pg_temp.coluna('PZ', 'ministerio_nome', 'Z3'), 'Ministério Z (teste)', 'o nome vem mesmo com o ministério desativado (PZ)');
select is(pg_temp.coluna('ADM', 'ministerio_nome', 'G2'), null, 'estudo geral não tem nome de ministério');

-- gerenciavel ---------------------------------------------------------------------------------------------------
select is(pg_temp.coluna('ADM', 'gerenciavel', 'G2'), 'true', 'ADM gerencia o geral');
select is(pg_temp.coluna('LX', 'gerenciavel', 'G2'), 'false', 'LX não gerencia o geral');
select is(pg_temp.coluna('LX', 'gerenciavel', 'X2'), 'true', 'LX gerencia X');
select is(pg_temp.coluna('PX', 'gerenciavel', 'X2'), 'false', 'PX (participante) lê mas não gerencia X');
select is(pg_temp.coluna('REB', 'gerenciavel', 'X2'), 'false', 'REB (rebaixado) lê mas não gerencia X');
select is(pg_temp.coluna('LXY', 'gerenciavel', 'Y2'), 'true', 'LXY gerencia Y');
select is(pg_temp.coluna('LY', 'gerenciavel', 'X2'), null, 'LY não vê X2 (nenhuma linha)');

-- E16: criado_por está fora do alcance dos leitores -----------------------------------------------------------------
select is(pg_temp.tenta('PX', 'select criado_por from public.estudos'), 'negado_banco', 'E16: PX não lê criado_por');
select is(pg_temp.tenta('ADM', 'select criado_por from public.estudos'), 'negado_banco', 'E16: nem o ADM lê criado_por direto na tabela');
select is(pg_temp.tenta('PX', 'select * from public.estudos'), 'negado_banco', 'E16: select * na tabela também é negado (inclui criado_por)');
select is((select count(*) from information_schema.columns
            where table_schema = 'public' and table_name = 'estudos_leitura' and column_name = 'criado_por'),
          0::bigint, 'E16: criado_por não está na visão');

-- E17: a visão respeita a RLS de quem consulta (security_invoker) --------------------------------------------------------
select ok((select coalesce(c.reloptions @> array['security_invoker=true'], false)
             from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relname = 'estudos_leitura'), 'E17: a visão é security_invoker');
select is(pg_temp.mapa(format($$select count(*) from public.estudos_leitura where id = %L$$, pg_temp.est('X2'))),
          pg_temp.esperado('ADM LX LXY PX REB ENT'), 'E17: pela visão, quem não pode ler X2 recebe 0 linhas (controle: quem pode, 1)');

-- E18: a busca por título --------------------------------------------------------------------------------------------
-- Mesmos pares de tests/unit/busca-estudos.test.ts: o título e o `titulo_busca` esperado.
create function pg_temp.busca_de(p_titulo text) returns text language plpgsql as $$
declare
  v text;
begin
  insert into public.estudos (titulo, resumo) values (p_titulo, 'Resumo') returning titulo_busca into v;
  return v;
end $$;

select is(pg_temp.busca_de('Ação'), 'acao', 'E18: Ação → acao');
select is(pg_temp.busca_de('AÇÃO'), 'acao', 'E18: AÇÃO → acao');
select is(pg_temp.busca_de('Coração'), 'coracao', 'E18: Coração → coracao');
select is(pg_temp.busca_de('Pregação sobre João'), 'pregacao sobre joao', 'E18: Pregação sobre João');
select is(pg_temp.busca_de('100% fiel_'), '100% fiel_', 'E18: 100% fiel_ continua igual');
select is(pg_temp.busca_de('a\b'), 'a\b', 'E18: a\b continua igual');

-- `ilike` com `%`, `_` e `\` escapados trata os três como letras comuns (o app escapa antes de buscar).
select is((select count(*) from public.estudos where titulo_busca ilike '%100\%%'), 1::bigint, 'E18: "100\%" acha só o título com o sinal de porcentagem');
select is((select count(*) from public.estudos where titulo_busca ilike '%fiel\_%'), 1::bigint, 'E18: "fiel\_" acha só o título com o sublinhado');
select is((select count(*) from public.estudos where titulo_busca ilike '%a\\b%'), 1::bigint, 'E18: "a\\b" acha só o título com a barra invertida');
select is((select count(*) from public.estudos where titulo_busca ilike 'acao%'), 2::bigint, 'E18: "acao" acha Ação e AÇÃO, sem diferenciar acento nem maiúscula');

select * from finish();
rollback;
