-- Bíblia (030, PR 2, T029): anotações das referências bíblicas do texto do aviso ("Manter como texto").
-- Quem grava (a mesma regra de editar), formas inválidas recusadas, o que a leitura devolve e que decidir uma anotação
-- não conta como edição do aviso. Dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

\ir fixtures/avisos_matriz.inc

select ok(pg_temp.massa_ok(), 'a massa de teste existe');

create function pg_temp.ok_json() returns text language sql immutable as
  $$ select '''[{"id":"00000000-0000-4000-8000-000000000001","tipo":"ignorar","inicio":0,"fim":4,"texto_esperado":"Jo 3"}]''::jsonb' $$;

-- 1. Quem pode gravar: a mesma matriz de editar (geral só administrador; ministério, administrador e líderes dele) -----
select is(pg_temp.mapa_tenta(format('select public.salvar_referencias_aviso(%L, %s)', pg_temp.inf('G2'), pg_temp.ok_json())),
          pg_temp.esperado_tenta('ADM'), 'gravar no GERAL (G2): só o administrador');
select is(pg_temp.mapa_tenta(format('select public.salvar_referencias_aviso(%L, %s)', pg_temp.inf('X2'), pg_temp.ok_json())),
          pg_temp.esperado_tenta('ADM LX LXY'), 'gravar em X (X2): administrador e líderes de X');
select is(pg_temp.mapa_tenta(format('select public.salvar_referencias_aviso(%L, %s)', pg_temp.inf('Y2'), pg_temp.ok_json())),
          pg_temp.esperado_tenta('ADM LY LXY'), 'gravar em Y (Y2): administrador e líderes de Y');

-- 2. Formas inválidas (o administrador é o controle positivo: com a forma certa, passa) --------------------------------
select is(pg_temp.tenta('ADM', format('select public.salvar_referencias_aviso(%L, %s)', pg_temp.inf('X2'), pg_temp.ok_json())),
          'ok_desfazer', 'controle positivo: a forma certa é aceita');
select is(pg_temp.tenta('ADM', format('select public.salvar_referencias_aviso(%L, ''{"tipo":"ignorar"}''::jsonb)', pg_temp.inf('X2'))),
          'referencias_invalidas', 'objeto no lugar de lista é recusado');
select is(pg_temp.tenta('ADM', format($q$select public.salvar_referencias_aviso(%L, '[{"id":"00000000-0000-4000-8000-000000000001","tipo":"html","inicio":0,"fim":4,"texto_esperado":"Jo 3"}]'::jsonb)$q$, pg_temp.inf('X2'))),
          'referencias_invalidas', 'tipo desconhecido é recusado');
select is(pg_temp.tenta('ADM', format($q$select public.salvar_referencias_aviso(%L, '[{"id":"00000000-0000-4000-8000-000000000001","tipo":"ignorar","inicio":5,"fim":5,"texto_esperado":"x"}]'::jsonb)$q$, pg_temp.inf('X2'))),
          'referencias_invalidas', 'intervalo vazio é recusado');
select is(pg_temp.tenta('ADM', format($q$select public.salvar_referencias_aviso(%L, '[{"id":"00000000-0000-4000-8000-000000000001","tipo":"ignorar","inicio":0,"fim":4,"texto_esperado":"Jo 3","referencia":{}}]'::jsonb)$q$, pg_temp.inf('X2'))),
          'referencias_invalidas', '"ignorar" com alvo de referência é recusado');
select is(pg_temp.tenta('ADM', format('select public.salvar_referencias_aviso(%L, (select jsonb_agg(jsonb_build_object(''id'',''00000000-0000-4000-8000-000000000001'',''tipo'',''ignorar'',''inicio'',n,''fim'',n+1,''texto_esperado'',''x'')) from generate_series(0,50) n))', pg_temp.inf('X2'))),
          'referencias_invalidas', 'mais de 50 anotações é recusado');

-- 3. Gravou, não mexe em "editado em" e quem lê o aviso recebe as anotações ----------------------------------------------
reset role;
create temp table antes as select editado_em from public.avisos where id = pg_temp.inf('X2');
select pg_temp.como('ADM');
select public.salvar_referencias_aviso(pg_temp.inf('X2'),
  '[{"id":"00000000-0000-4000-8000-000000000001","tipo":"ignorar","inicio":0,"fim":4,"texto_esperado":"Jo 3"}]'::jsonb);
reset role;
select is((select jsonb_array_length(referencias_biblicas) from public.avisos where id = pg_temp.inf('X2')), 1, 'as anotações ficaram gravadas');
select is((select editado_em from public.avisos where id = pg_temp.inf('X2')), (select editado_em from antes),
          'decidir uma anotação não conta como edição do aviso ("Editado em" não muda)');

-- Quem participa do ministério lê as anotações pela visão de leitura; quem não participa não vê o aviso
select pg_temp.como('LX');
select is((select jsonb_array_length(referencias_biblicas) from public.avisos_leitura where id = pg_temp.inf('X2')), 1, 'quem lê o aviso recebe as anotações');
select pg_temp.como('LY');
select is((select count(*)::int from public.avisos_leitura where id = pg_temp.inf('X2')), 0, 'quem não pode ler o aviso não recebe nem as anotações');
reset role;

select * from finish();
rollback;

