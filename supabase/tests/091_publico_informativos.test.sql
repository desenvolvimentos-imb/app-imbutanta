-- T035: a marcação "PÚBLICO" (feature 007): só o administrador, só no geral, na criação ou depois.
-- Casos E1 a E4 da matriz. A marcação não muda quem LÊ dentro do app (isso é do teste 077).
-- Relógio fixo pela massa: hoje = 2026-12-10 (São Paulo).
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

\ir fixtures/informativos_matriz.inc

select ok(pg_temp.massa_ok(), 'a massa de teste existe');

create function pg_temp.exec(p_ator text, p_sql text) returns jsonb language plpgsql as $$
declare v jsonb;
begin
  perform pg_temp.como(p_ator);
  execute p_sql into v;
  reset role;
  return v;
end $$;

-- E1: o administrador marca o geral como público; "editado em" não muda ------------------------------------------------------
select pg_temp.exec('ADM', format('select to_jsonb(public.editar_informativo(%L, ''Informativo G2'', %L, true, true, null))',
                                  pg_temp.inf('G2'), (select texto from public.informativos where id = pg_temp.inf('G2'))));
select is((select publico from public.informativos where id = pg_temp.inf('G2')), true, 'E1: o administrador marcou o geral como público');
select is((select editado_em from public.informativos where id = pg_temp.inf('G2')), null, 'E1: marcar público não preenche editado_em');

-- Na criação do geral ------------------------------------------------------------------------------------------------------------
select is((pg_temp.exec('ADM', 'select to_jsonb(public.criar_informativo(null::uuid, ''Geral público'', ''Texto.'', false, true, null))'))->>'publico',
          'true', 'o administrador cria o geral já marcado como público');

-- Desmarcar é permitido ao administrador --------------------------------------------------------------------------------------------
update public.informativos set publico = true where id = pg_temp.inf('G3');
select pg_temp.exec('ADM', format('select to_jsonb(public.editar_informativo(%L, ''Informativo G3'', %L, false, false, null))',
                                  pg_temp.inf('G3'), (select texto from public.informativos where id = pg_temp.inf('G3'))));
select is((select publico from public.informativos where id = pg_temp.inf('G3')), false, 'o administrador desmarcou o público');

-- E2: informativo de ministério nunca é público ----------------------------------------------------------------------------------------
select is(pg_temp.tenta('ADM', format('select public.editar_informativo(%L, ''Informativo X2'', ''Texto'', true, true, null)', pg_temp.inf('X2'))),
          'publico_so_geral', 'E2: marcar público em informativo de ministério: publico_so_geral');
select is(pg_temp.tenta('ADM', format('select public.criar_informativo(%L, ''T'', ''T'', false, true, null)', pg_temp.mi('X'))),
          'publico_so_geral', 'E2: criar de ministério já público: publico_so_geral');

-- E3: o líder não marca público (nem na criação) ---------------------------------------------------------------------------------------------
select is(pg_temp.tenta('LX', format('select public.editar_informativo(%L, ''Informativo X2'', ''Texto'', true, true, null)', pg_temp.inf('X2'))),
          'sem_permissao', 'E3: líder marcar público em X2: sem_permissao');
select is(pg_temp.tenta('LXY', format('select public.criar_informativo(%L, ''T'', ''T'', false, true, null)', pg_temp.mi('X'))),
          'sem_permissao', 'E3: líder criar de ministério já público: sem_permissao');

-- E4: o líder não altera o público do geral (e nem edita o geral) ------------------------------------------------------------------------------
select is(pg_temp.tenta('LX', format('select public.editar_informativo(%L, ''Informativo G2'', ''Texto'', true, false, null)', pg_temp.inf('G2'))),
          'sem_permissao', 'E4: líder tentar desmarcar o público do geral: sem_permissao');

-- Líder criando com público falso (o normal) continua funcionando --------------------------------------------------------------------------------
select is(pg_temp.tenta('LX', format('select public.criar_informativo(%L, ''T'', ''T'', false, false, null)', pg_temp.mi('X'))),
          'ok_desfazer', 'líder cria o informativo do ministério sem marcar público');

-- Só o administrador LÊ a marcação (pela função de gestão); leitor comum nem a coluna tem -------------------------------------------------------
select is(pg_temp.mapa('select count(*) from (select publico from public.informativos where id = ' || quote_literal(pg_temp.inf('G2')) || ') s'),
          pg_temp.esperado(''), 'a coluna publico não é lida por ninguém direto na tabela (permission denied)');
select is((pg_temp.exec('ADM', format('select public.ler_informativo_gestao(%L)', pg_temp.inf('G2'))))->>'publico', 'true', 'a função de gestão devolve a marcação ao administrador');

select * from finish();
rollback;
