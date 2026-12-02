-- T049: arquivar, voltar a publicar e excluir PELAS FUNÇÕES (feature 007), com relógio fixo:
-- hoje = 2026-12-10 (São Paulo). Também repete os casos de vaga de fixado (E13) agora pelas funções.
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

\ir fixtures/informativos_matriz.inc

select ok(pg_temp.massa_ok(), 'a massa de teste existe');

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

-- Arquivar: o publicado sai da lista principal --------------------------------------------------------------------------
select is(pg_temp.tenta_valendo('LX', format('select public.arquivar_informativo(%L)', pg_temp.inf('X2'))), 'ok', 'arquivar o publicado');
select is((select situacao::text from public.informativos where id = pg_temp.inf('X2')), 'arquivado', 'X2 ficou arquivado');
select pg_temp.como('PX');
select is((select string_agg(right(titulo, 2), ' ' order by titulo) from public.informativos_leitura
            where id = any (pg_temp.ids_da_massa()) and situacao_efetiva = 'publicado'), 'G2', 'PX: X2 saiu da lista principal');
select is((select count(*) from public.informativos_leitura where id = pg_temp.inf('X2') and situacao_efetiva = 'arquivado'), 1::bigint,
          'PX: X2 está em Arquivados e continua legível');
reset role;

-- E10: transições fechadas ------------------------------------------------------------------------------------------------
select is(pg_temp.tenta_valendo('LX', format('select public.arquivar_informativo(%L)', pg_temp.inf('X1'))), 'transicao_invalida', 'E10: arquivar rascunho');
select is(pg_temp.tenta_valendo('LX', format('select public.arquivar_informativo(%L)', pg_temp.inf('X3'))), 'transicao_invalida', 'E10: arquivar o já arquivado');
select is(pg_temp.tenta_valendo('LX', format('select public.arquivar_informativo(%L)', pg_temp.inf('X4'))), 'transicao_invalida', 'E10: arquivar o publicado já vencido (já vale como arquivado)');
select is(pg_temp.tenta_valendo('ADM', format('select public.publicar_informativo(%L)', pg_temp.inf('G2'))), 'transicao_invalida', 'E10: publicar o já publicado');

-- Voltar a publicar -------------------------------------------------------------------------------------------------------------
select is(pg_temp.tenta_valendo('LX', format('select public.publicar_informativo(%L)', pg_temp.inf('X3'))), 'ok', 'voltar a publicar o arquivado');
select is((select publicado_em from public.informativos where id = pg_temp.inf('X3')), '2026-11-15 12:00:00+00'::timestamptz,
          'voltar a publicar mantém o publicado_em da primeira vez');
update public.informativos set situacao = 'arquivado' where id = pg_temp.inf('X3');
update public.informativos set validade = '2026-12-09' where id = pg_temp.inf('X3');
select is(pg_temp.tenta('LX', format('select public.publicar_informativo(%L)', pg_temp.inf('X3'))), 'validade_vencida', 'validade vencida e sem nova: validade_vencida');
select is(pg_temp.tenta('LX', format('select public.publicar_informativo(%L, ''2026-12-31'', true)', pg_temp.inf('X3'))), 'ok_desfazer', 'com nova validade: volta a publicar');
select is(pg_temp.tenta('LX', format('select public.publicar_informativo(%L, null, true)', pg_temp.inf('X3'))), 'ok_desfazer', 'removendo a validade: volta a publicar');

-- Excluir apaga o informativo e a imagem, em qualquer situação ------------------------------------------------------------------
select is(pg_temp.tenta_valendo('ADM', format('select public.excluir_informativo(%L)', pg_temp.inf('X1'))), 'ok', 'excluir rascunho (X1, com imagem)');
select is(pg_temp.tenta_valendo('ADM', format('select public.excluir_informativo(%L)', pg_temp.inf('G2'))), 'ok', 'excluir publicado (G2, com imagem)');
select is((select count(*) from public.informativos where id = any (array[pg_temp.inf('X1'), pg_temp.inf('G2')])), 0::bigint, 'os informativos foram apagados');
select is((select count(*) from public.imagens_informativo where informativo_id = any (array[pg_temp.inf('X1'), pg_temp.inf('G2')])), 0::bigint, 'e as imagens também');

-- O administrador arquiva mesmo com o ministério desativado ----------------------------------------------------------------------------
insert into public.informativos (id, ministerio_id, titulo, texto, situacao, publicado_em)
values ('00000000-0000-0000-0000-00000000d102', pg_temp.mi('Z'), 'Z2 publicado', 'Texto fictício.', 'publicado', '2026-12-05 12:00+00');
select is(pg_temp.tenta('ADM', 'select public.arquivar_informativo(''00000000-0000-0000-0000-00000000d102'')'), 'ok_desfazer', 'ADM arquiva informativo de ministério desativado');

select * from finish();
rollback;
