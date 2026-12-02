-- T029: o CICLO do informativo (feature 007): criar rascunho, editar, publicar, "editado em", validade
-- e ministério desativado. Relógio fixo pela massa: hoje = 2026-12-10 (São Paulo), 12:00 UTC.
begin;
create extension if not exists pgtap with schema extensions;
select plan(34);

\ir fixtures/informativos_matriz.inc

select ok(pg_temp.massa_ok(), 'a massa de teste existe');

-- Roda um comando que devolve UM jsonb como o ator e volta ao dono do banco.
create function pg_temp.exec(p_ator text, p_sql text) returns jsonb language plpgsql as $$
declare v jsonb;
begin
  perform pg_temp.como(p_ator);
  execute p_sql into v;
  reset role;
  return v;
end $$;

-- Roda um comando como o ator SEM desfazer o que deu certo; devolve 'ok' ou o texto do erro. Se der erro,
-- o sub-bloco desfaz tudo o que o comando fez (usado para provar "tudo ou nada").
create function pg_temp.tenta_valendo(p_ator text, p_sql text) returns text language plpgsql as $$
declare v_msg text;
begin
  perform pg_temp.como(p_ator);
  begin
    execute p_sql;
    v_msg := 'ok';
  exception when others then
    v_msg := sqlerrm;
  end;
  reset role;
  return v_msg;
end $$;

-- Criar: nasce RASCUNHO, com autor, sem data de publicação ----------------------------------------------------------
create temp table criados (k text primary key, linha jsonb);
grant all on criados to public;
insert into criados values
  ('LX_X', pg_temp.exec('LX', format('select to_jsonb(public.criar_informativo(%L, ''Aviso do X'', ''Texto do X.'', false, false, null))', pg_temp.mi('X')))),
  ('ADM_G', pg_temp.exec('ADM', 'select to_jsonb(public.criar_informativo(null::uuid, ''Aviso geral'', ''Texto geral.'', false, false, null))'));

select is((select linha->>'situacao' from criados where k = 'LX_X'), 'rascunho', 'criar: nasce como rascunho');
select is((select linha->>'ministerio_id' from criados where k = 'LX_X'), pg_temp.mi('X')::text, 'criar: o escopo vem de p_ministerio');
select is((select linha->>'ministerio_id' from criados where k = 'ADM_G'), null, 'criar com ministério nulo: informativo geral');
select is((select linha->>'criado_por' from criados where k = 'LX_X'), pg_temp.ator('LX')::text, 'criar: grava quem criou');
select is((select linha->>'publicado_em' from criados where k = 'LX_X'), null, 'criar: sem publicado_em');
select is((select linha->>'editado_em' from criados where k = 'LX_X'), null, 'criar: sem editado_em');

-- Título e texto são obrigatórios ----------------------------------------------------------------------------------
select is(pg_temp.tenta_valendo('LX', format('select public.criar_informativo(%L, ''   '', ''Texto'', false, false, null)', pg_temp.mi('X'))),
          'titulo_invalido', 'título só com espaços: titulo_invalido');
select is(pg_temp.tenta_valendo('LX', format('select public.criar_informativo(%L, ''Título'', '''', false, false, null)', pg_temp.mi('X'))),
          'texto_invalido', 'texto vazio: texto_invalido');
select is(pg_temp.tenta_valendo('LX', format('select public.criar_informativo(%L, %L, ''Texto'', false, false, null)', pg_temp.mi('X'), repeat('a', 121))),
          'titulo_invalido', 'título com 121 caracteres: titulo_invalido');
select is(pg_temp.tenta_valendo('LX', format('select public.criar_informativo(%L, %L, ''Texto'', false, false, null)', pg_temp.mi('X'), repeat('a', 120))),
          'ok', 'título com 120 caracteres: aceito');

-- Permissão de escopo ao criar ---------------------------------------------------------------------------------------
select is(pg_temp.tenta_valendo('LX', format('select public.criar_informativo(%L, ''T'', ''T'', false, false, null)', pg_temp.mi('Y'))),
          'sem_permissao', 'líder de X criar em Y: sem_permissao');

-- O escopo não muda por edição ---------------------------------------------------------------------------------------
select pg_temp.exec('LX', format('select to_jsonb(public.editar_informativo(%L, ''Aviso do X (editado)'', ''Texto do X.'', false, false, null))', (select linha->>'id' from criados where k = 'LX_X')));
select is((select ministerio_id::text from public.informativos where id = (select (linha->>'id')::uuid from criados where k = 'LX_X')),
          pg_temp.mi('X')::text, 'editar: o escopo continua o mesmo');
select is((select titulo from public.informativos where id = (select (linha->>'id')::uuid from criados where k = 'LX_X')),
          'Aviso do X (editado)', 'editar: o rascunho foi alterado');
select is((select editado_em from public.informativos where id = (select (linha->>'id')::uuid from criados where k = 'LX_X')), null,
          'editar rascunho: NÃO preenche editado_em');

-- Publicar: grava publicado_em com o relógio ---------------------------------------------------------------------------
select is((pg_temp.exec('LX', format('select to_jsonb(public.publicar_informativo(%L))', (select linha->>'id' from criados where k = 'LX_X'))))->>'situacao',
          'publicado', 'publicar: rascunho vira publicado');
select is((select publicado_em from public.informativos where id = (select (linha->>'id')::uuid from criados where k = 'LX_X')),
          '2026-12-10 12:00:00+00'::timestamptz, 'publicar: publicado_em vem de agora_sp()');
select is((select editado_em from public.informativos where id = (select (linha->>'id')::uuid from criados where k = 'LX_X')), null,
          'publicar: não conta como edição');
select is(pg_temp.tenta_valendo('LX', format('select public.publicar_informativo(%L)', (select linha->>'id' from criados where k = 'LX_X'))),
          'transicao_invalida', 'publicar quem já está publicado: transicao_invalida');

-- "Editado em": só título ou texto de um PUBLICADO ----------------------------------------------------------------------
create or replace function public.agora_sp() returns timestamptz language sql stable as
  $$ select '2026-12-11 09:00:00+00'::timestamptz $$;

-- X2 (publicado, fixado, editado_em nulo): mudar o TÍTULO preenche
select pg_temp.exec('LX', format('select to_jsonb(public.editar_informativo(%L, ''Novo título de X2'', %L, true, false, null))', pg_temp.inf('X2'), (select texto from public.informativos where id = pg_temp.inf('X2'))));
select is((select editado_em from public.informativos where id = pg_temp.inf('X2')), '2026-12-11 09:00:00+00'::timestamptz,
          'publicado: mudar o título preenche editado_em');

-- só o TEXTO
update public.informativos set editado_em = null where id = pg_temp.inf('X2');
select pg_temp.exec('LX', format('select to_jsonb(public.editar_informativo(%L, ''Novo título de X2'', ''Texto novo de X2.'', true, false, null))', pg_temp.inf('X2')));
select is((select editado_em from public.informativos where id = pg_temp.inf('X2')), '2026-12-11 09:00:00+00'::timestamptz,
          'publicado: mudar só o texto preenche editado_em');

-- só fixado, só validade: NÃO
update public.informativos set editado_em = null where id = pg_temp.inf('X2');
select pg_temp.exec('LX', format('select to_jsonb(public.editar_informativo(%L, ''Novo título de X2'', ''Texto novo de X2.'', false, false, null))', pg_temp.inf('X2')));
select is((select editado_em from public.informativos where id = pg_temp.inf('X2')), null, 'publicado: mudar só o fixado NÃO preenche editado_em');
select pg_temp.exec('LX', format('select to_jsonb(public.editar_informativo(%L, ''Novo título de X2'', ''Texto novo de X2.'', false, false, ''2026-12-31''))', pg_temp.inf('X2')));
select is((select editado_em from public.informativos where id = pg_temp.inf('X2')), null, 'publicado: mudar só a validade NÃO preenche editado_em');

-- só público (administrador, no geral): NÃO
select pg_temp.exec('ADM', format('select to_jsonb(public.editar_informativo(%L, ''Informativo G2'', %L, true, true, null))', pg_temp.inf('G2'), (select texto from public.informativos where id = pg_temp.inf('G2'))));
select is((select editado_em from public.informativos where id = pg_temp.inf('G2')), null, 'publicado: mudar só o público NÃO preenche editado_em');
select is((select publico from public.informativos where id = pg_temp.inf('G2')), true, 'o administrador marcou o geral como público');

-- salvar igual ao que já está: NÃO
select pg_temp.exec('LX', format('select to_jsonb(public.editar_informativo(%L, ''Novo título de X2'', ''Texto novo de X2.'', false, false, ''2026-12-31''))', pg_temp.inf('X2')));
select is((select editado_em from public.informativos where id = pg_temp.inf('X2')), null, 'salvar igual ao que já está NÃO preenche editado_em');

-- Validade -----------------------------------------------------------------------------------------------------------------
select is(pg_temp.tenta_valendo('LX', format('select public.criar_informativo(%L, ''T'', ''T'', false, false, ''2026-12-09'')', pg_temp.mi('X'))),
          'validade_passada', 'criar com validade de ontem: validade_passada');
select is(pg_temp.tenta_valendo('LX', format('select public.criar_informativo(%L, ''T'', ''T'', false, false, ''2026-12-11'')', pg_temp.mi('X'))),
          'ok', 'criar com validade de hoje (no relógio fixo de 12-11): aceito');
select is(pg_temp.tenta_valendo('LX', format('select public.editar_informativo(%L, ''T'', ''T'', false, false, ''2026-12-10'')', pg_temp.inf('X2'))),
          'validade_passada', 'editar para uma validade anterior a hoje: validade_passada');
-- G4 tem validade de ontem (2026-12-09), já vencida: manter a MESMA validade ao editar é aceito
select is(pg_temp.tenta_valendo('ADM', format('select public.editar_informativo(%L, ''Outro título'', ''Texto.'', false, false, ''2026-12-09'')', pg_temp.inf('G4'))),
          'ok', 'editar mantendo a validade que já está (mesmo vencida): aceito');

-- Ministério desativado ----------------------------------------------------------------------------------------------------
select is(pg_temp.tenta_valendo('ADM', format('select public.criar_informativo(%L, ''T'', ''T'', false, false, null)', pg_temp.mi('Z'))),
          'ministerio_inativo', 'criar em ministério desativado: ministerio_inativo (nem o administrador)');
select is(pg_temp.tenta_valendo('ADM', format('select public.publicar_informativo(%L)', pg_temp.inf('Z1'))),
          'ministerio_inativo', 'publicar rascunho de ministério desativado: ministerio_inativo');

-- Tudo ou nada: edição com título válido e texto inválido não grava nem o título -----------------------------------------------
select is(pg_temp.tenta_valendo('ADM', format('select public.editar_informativo(%L, ''Título que não pode ficar'', ''<script>alert(1)</script>'', true, true, null)', pg_temp.inf('G2'))),
          'texto_invalido', 'texto com <script>: texto_invalido');
select is((select titulo from public.informativos where id = pg_temp.inf('G2')), 'Informativo G2', 'tudo ou nada: o título não foi gravado');

select * from finish();
rollback;
