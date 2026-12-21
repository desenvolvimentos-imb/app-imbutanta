-- Bíblia (030, PR 3, T029): anotações das referências bíblicas de um bloco de TEXTO de estudo ("Manter como texto").
-- Quem grava (a mesma regra de editar o estudo), só bloco de texto do próprio estudo, formas inválidas recusadas, o que a leitura
-- devolve e que decidir uma anotação não conta como edição do estudo. Dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

\ir fixtures/estudos_matriz.inc

select ok(pg_temp.massa_ok(), 'a massa de teste existe');

-- Um item de anotação válido e um lote para um bloco.
create function pg_temp.item() returns text language sql immutable as
  $$ select '{"id":"00000000-0000-4000-8000-000000000001","tipo":"ignorar","inicio":0,"fim":4,"texto_esperado":"Jo 3"}' $$;
create function pg_temp.chamar(p_estudo uuid, p_bloco uuid, p_refs text) returns text language sql immutable as
  $$ select format($f$select public.salvar_referencias_estudo(%L, '[{"bloco_id":"%s","referencias":%s}]'::jsonb)$f$, p_estudo, p_bloco, p_refs) $$;

-- 1. Quem pode gravar: a mesma matriz de editar (geral só administrador; ministério, administrador e líderes dele) -----
select is(pg_temp.mapa_tenta(pg_temp.chamar(pg_temp.est('G2'), pg_temp.bloco('G2', 1), '[' || pg_temp.item() || ']')),
          pg_temp.esperado_tenta('ADM'), 'gravar no GERAL (G2): só o administrador');
select is(pg_temp.mapa_tenta(pg_temp.chamar(pg_temp.est('X2'), pg_temp.bloco('X2', 1), '[' || pg_temp.item() || ']')),
          pg_temp.esperado_tenta('ADM LX LXY'), 'gravar em X (X2): administrador e líderes de X');
select is(pg_temp.mapa_tenta(pg_temp.chamar(pg_temp.est('Y1'), pg_temp.bloco('Y1', 1), '[' || pg_temp.item() || ']')),
          pg_temp.esperado_tenta('ADM LY LXY'), 'gravar no rascunho de Y (Y1): administrador e líderes de Y');

-- 2. Formas inválidas (o administrador é o controle positivo: com a forma certa, passa) --------------------------------
select is(pg_temp.tenta('ADM', pg_temp.chamar(pg_temp.est('X2'), pg_temp.bloco('X2', 1), '[' || pg_temp.item() || ']')),
          'ok_desfazer', 'controle positivo: a forma certa é aceita');
select is(pg_temp.tenta('ADM', pg_temp.chamar(pg_temp.est('X2'), pg_temp.bloco('X2', 2), '[' || pg_temp.item() || ']')),
          'referencias_invalidas', 'bloco de vídeo não leva anotação');
select is(pg_temp.tenta('ADM', pg_temp.chamar(pg_temp.est('X2'), pg_temp.bloco('X1', 1), '[' || pg_temp.item() || ']')),
          'referencias_invalidas', 'bloco de OUTRO estudo é recusado');
select is(pg_temp.tenta('ADM', pg_temp.chamar(pg_temp.est('X2'), pg_temp.bloco('X2', 1), '{"tipo":"ignorar"}')),
          'referencias_invalidas', 'objeto no lugar de lista é recusado');
select is(pg_temp.tenta('ADM', pg_temp.chamar(pg_temp.est('X2'), pg_temp.bloco('X2', 1),
          '[{"id":"00000000-0000-4000-8000-000000000001","tipo":"html","inicio":0,"fim":4,"texto_esperado":"Jo 3"}]')),
          'referencias_invalidas', 'tipo desconhecido é recusado');
select is(pg_temp.tenta('ADM', pg_temp.chamar(pg_temp.est('X2'), pg_temp.bloco('X2', 1),
          '[{"id":"00000000-0000-4000-8000-000000000001","tipo":"ignorar","inicio":5,"fim":5,"texto_esperado":"x"}]')),
          'referencias_invalidas', 'intervalo vazio é recusado');
select is(pg_temp.tenta('ADM', format('select public.salvar_referencias_estudo(%L, ''[{"bloco_id":"%s","referencias":[]},{"bloco_id":"%s","referencias":[]}]''::jsonb)',
          pg_temp.est('X2'), pg_temp.bloco('X2', 1), pg_temp.bloco('X2', 1))),
          'referencias_invalidas', 'o mesmo bloco duas vezes no lote é recusado');

-- 3. Gravou, não mexe em "editado em" e quem lê o estudo recebe as anotações ----------------------------------------------
reset role;
create temp table antes as select editado_em from public.estudos where id = pg_temp.est('X2');
select pg_temp.como('ADM');
select public.salvar_referencias_estudo(pg_temp.est('X2'),
  jsonb_build_array(jsonb_build_object('bloco_id', pg_temp.bloco('X2', 1), 'referencias', jsonb_build_array(pg_temp.item()::jsonb))));
reset role;
select is((select jsonb_array_length(referencias_biblicas) from public.blocos_estudo where id = pg_temp.bloco('X2', 1)), 1, 'as anotações ficaram gravadas no bloco');
select is((select editado_em from public.estudos where id = pg_temp.est('X2')), (select editado_em from antes),
          'decidir uma anotação não conta como edição do estudo ("Editado em" não muda)');

-- Quem participa do ministério lê as anotações; quem não participa não vê o bloco
select pg_temp.como('LX');
select is((select jsonb_array_length(referencias_biblicas) from public.blocos_estudo where id = pg_temp.bloco('X2', 1)), 1, 'quem lê o estudo recebe as anotações');
select pg_temp.como('LY');
select is((select count(*)::int from public.blocos_estudo where id = pg_temp.bloco('X2', 1)), 0, 'quem não pode ler o estudo não recebe nem as anotações');
reset role;

select * from finish();
rollback;
