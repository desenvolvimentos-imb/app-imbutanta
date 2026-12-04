-- T051: o CICLO do estudo (feature 010): E10 (`publicado_em` na primeira publicação e mantido), E9 (`editado_em` não muda nas
-- mudanças de estado), E11 (publicar sem blocos), E12 (transições fora da tabela), ministério desativado, excluir em
-- cascata e a linha devolvida sem `criado_por`. Quem pode cada operação está no teste 105.
-- Relógio fixo pela massa: hoje = 2026-12-10 (São Paulo), agora = 2026-12-10 12:00 UTC.
begin;
create extension if not exists pgtap with schema extensions;
select plan(41);

\ir fixtures/estudos_matriz.inc
\ir fixtures/estudos_salvar.inc

-- Roda uma função de estado COMO o ator e devolve a situação resultante (ou o texto do erro). Excluir devolve 'excluido'.
create function pg_temp.estado(p_ator text, p_funcao text, p_id uuid) returns text language plpgsql as $$
declare
  v text;
begin
  perform pg_temp.como(p_ator);
  begin
    if p_funcao = 'excluir_estudo' then
      perform public.excluir_estudo(p_id);
      v := 'excluido';
    else
      execute format('select (public.%I(%L)).situacao::text', p_funcao, p_id) into v;
    end if;
  exception when others then
    v := sqlerrm;
  end;
  reset role;
  return v;
end $$;
create function pg_temp.adm(p_funcao text, p_id uuid) returns text language sql as $$ select pg_temp.estado('ADM', p_funcao, p_id) $$;
create function pg_temp.sit(p_id uuid) returns text language sql as $$
  select situacao::text || '|' || coalesce(publicado_em::text, '-') || '|' || coalesce(editado_em::text, '-') from public.estudos where id = p_id
$$;

select ok(pg_temp.massa_ok(), 'a massa de teste existe');
create temp table g (id uuid);
insert into g select pg_temp.salvar_adm(null, 'Ciclo', jsonb_build_array(pg_temp.bt(1, 'Texto do ciclo.')))::uuid;
select is(pg_temp.sit((select id from g)), 'rascunho|-|-', 'o estudo novo é rascunho, sem publicado_em nem editado_em');

-- E10: publicado_em é gravado na primeira publicação ------------------------------------------------------------------------------------
select is(pg_temp.adm('publicar_estudo', (select id from g)), 'publicado', 'publicar o rascunho');
select is(pg_temp.sit((select id from g)), 'publicado|2026-12-10 12:00:00+00|-', 'E10: publicado_em = agora na primeira publicação; E9: editado_em continua vazio');
-- ... e mantido nas mudanças seguintes (muda a data na mão para provar que ela não é regravada)
update public.estudos set publicado_em = '2026-11-05 10:00+00' where id = (select id from g);
select is(pg_temp.adm('despublicar_estudo', (select id from g)), 'rascunho', 'despublicar volta a rascunho');
select is(pg_temp.sit((select id from g)), 'rascunho|2026-11-05 10:00:00+00|-', 'E10: despublicar mantém publicado_em; E9: não grava editado_em');
select is(pg_temp.adm('publicar_estudo', (select id from g)), 'publicado', 'publicar de novo');
select is(pg_temp.sit((select id from g)), 'publicado|2026-11-05 10:00:00+00|-', 'E10: publicar de novo MANTÉM a data da primeira publicação; E9: sem editado_em');
select is(pg_temp.adm('arquivar_estudo', (select id from g)), 'arquivado', 'arquivar');
select is(pg_temp.sit((select id from g)), 'arquivado|2026-11-05 10:00:00+00|-', 'E10 e E9: arquivar mantém publicado_em e não grava editado_em');
select is(pg_temp.adm('desarquivar_estudo', (select id from g)), 'publicado', 'desarquivar');
select is(pg_temp.sit((select id from g)), 'publicado|2026-11-05 10:00:00+00|-', 'E10 e E9: desarquivar mantém publicado_em e não grava editado_em');

-- E12: transições fora da tabela --------------------------------------------------------------------------------------------------------
-- o estudo está publicado
select is(pg_temp.adm('publicar_estudo', (select id from g)), 'transicao_invalida', 'E12: publicar um publicado');
select is(pg_temp.adm('desarquivar_estudo', (select id from g)), 'transicao_invalida', 'E12: desarquivar um publicado');
select is(pg_temp.sit((select id from g)), 'publicado|2026-11-05 10:00:00+00|-', 'E12: nada mudou depois das recusas');
select is(pg_temp.adm('arquivar_estudo', pg_temp.est('G1')), 'transicao_invalida', 'E12: arquivar um rascunho');
select is(pg_temp.adm('despublicar_estudo', pg_temp.est('G1')), 'transicao_invalida', 'E12: despublicar um rascunho');
select is(pg_temp.adm('desarquivar_estudo', pg_temp.est('G1')), 'transicao_invalida', 'E12: desarquivar um rascunho');
select is(pg_temp.adm('publicar_estudo', pg_temp.est('G3')), 'transicao_invalida', 'E12: publicar um arquivado');
select is(pg_temp.adm('despublicar_estudo', pg_temp.est('G3')), 'transicao_invalida', 'E12: despublicar um arquivado');
select is(pg_temp.adm('arquivar_estudo', pg_temp.est('G3')), 'transicao_invalida', 'E12: arquivar um arquivado');
select is(pg_temp.sit(pg_temp.est('G1')) || ' ' || pg_temp.sit(pg_temp.est('G3')), 'rascunho|-|- arquivado|2026-11-20 12:00:00+00|-', 'E12: G1 e G3 seguem como estavam');

-- E11: publicar sem blocos ------------------------------------------------------------------------------------------------------------
create temp table vazio as select pg_temp.salvar_adm(null, 'Sem blocos', '[]'::jsonb)::uuid as id;
select is(pg_temp.adm('publicar_estudo', (select id from vazio)), 'estudo_sem_blocos', 'E11: publicar sem nenhum bloco');
select is(pg_temp.sit((select id from vazio)), 'rascunho|-|-', 'E11: continua rascunho');

-- Ministério desativado: não publica nem desarquiva (nem o administrador) ---------------------------------------------------------------
select is(pg_temp.adm('publicar_estudo', pg_temp.est('Z1')), 'ministerio_inativo', 'publicar rascunho de ministério desativado');
select is(pg_temp.adm('desarquivar_estudo', pg_temp.est('Z3')), 'ministerio_inativo', 'desarquivar arquivado de ministério desativado');
select is(pg_temp.sit(pg_temp.est('Z1')) || ' ' || pg_temp.sit(pg_temp.est('Z3')), 'rascunho|-|- arquivado|2026-11-10 12:00:00+00|-', 'continuam como estavam');

-- A linha devolvida não traz a autoria ---------------------------------------------------------------------------------------------------
create function pg_temp.autor_devolvido(p_id uuid) returns text language plpgsql as $$
declare
  v text;
begin
  perform pg_temp.como('ADM');
  select coalesce(r.criado_por::text, 'nulo') into v from public.publicar_estudo(p_id) r;
  reset role;
  return v;
end $$;
select ok((select criado_por is not null from public.estudos where id = pg_temp.est('G1')), 'a linha de G1 tem criado_por no banco');
select is(pg_temp.autor_devolvido(pg_temp.est('G1')), 'nulo', 'publicar_estudo devolve a linha SEM criado_por');
select is((select situacao::text from public.estudos where id = pg_temp.est('G1')), 'publicado', 'e G1 foi mesmo publicado');

-- Excluir: o estudo e, em cascata, blocos, capa, fotos e pré-visualização ------------------------------------------------------------------
select ok((select count(*) from public.blocos_estudo where estudo_id = pg_temp.est('X2')) = 3
          and (select count(*) from public.imagens_estudo where estudo_id = pg_temp.est('X2')) = 2, 'X2 tem 3 blocos e 2 imagens (foto e pré-visualização) antes de excluir');
select is(pg_temp.adm('excluir_estudo', pg_temp.est('X2')), 'excluido', 'excluir X2');
select is((select count(*) from public.estudos where id = pg_temp.est('X2')), 0::bigint, 'o estudo saiu');
select is((select count(*) from public.blocos_estudo where estudo_id = pg_temp.est('X2')), 0::bigint, 'os blocos saíram em cascata');
select is((select count(*) from public.imagens_estudo where estudo_id = pg_temp.est('X2')), 0::bigint, 'a foto e a pré-visualização saíram em cascata');
select is(pg_temp.adm('excluir_estudo', pg_temp.est('G2')), 'excluido', 'excluir G2 (com capa e duas fotos)');
select is((select count(*) from public.imagens_estudo where estudo_id = pg_temp.est('G2')), 0::bigint, 'a capa e as fotos de G2 saíram em cascata');
select is(pg_temp.adm('excluir_estudo', pg_temp.est('G2')), 'nao_encontrado', 'excluir de novo: nao_encontrado para o ADM');
select is(pg_temp.estado('LX', 'excluir_estudo', pg_temp.est('G2')), 'sem_permissao', 'excluir inexistente: sem_permissao para quem não é ADM');
select is(pg_temp.estado('LX', 'excluir_estudo', pg_temp.est('Y1')), 'sem_permissao', 'excluir de outro escopo: sem_permissao');
select is((select count(*) from public.estudos where id = pg_temp.est('Y1')), 1::bigint, 'o estudo do outro escopo continua lá');

select * from finish();
rollback;
