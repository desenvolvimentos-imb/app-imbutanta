-- T036: `salvar_estudo` (feature 010): criar (rascunho), atualizar, atomicidade (E1), ordem e identificador dos blocos (E2),
-- `editado_em` (E9), rascunho sem blocos (E11), escopo imutável (E13), texto hostil (E14), vídeo inválido (E15), limites e
-- blocos inválidos. As permissões estão no teste 098; as imagens, no 100. Relógio fixo pela massa: hoje = 2026-12-10.
begin;
create extension if not exists pgtap with schema extensions;
select plan(63);

\ir fixtures/estudos_matriz.inc

-- Roda `salvar_estudo` COMO o ator e devolve o id (texto) ou o texto do erro. Um erro desfaz só aquela chamada.
create function pg_temp.salvar(p_ator text, p_id uuid, p_min uuid, p_titulo text, p_resumo text, p_capa jsonb, p_blocos jsonb)
returns text language plpgsql as $$
declare
  v text;
begin
  perform pg_temp.como(p_ator);
  begin
    v := public.salvar_estudo(p_id, p_min, p_titulo, p_resumo, p_capa, p_blocos)::text;
  exception when others then
    v := sqlerrm;
  end;
  reset role;
  return v;
end $$;

-- Identificadores fixos de blocos novos e os três tipos de bloco, em JSON.
create function pg_temp.u(n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-b0000000' || lpad(n::text, 4, '0'))::uuid
$$;
create function pg_temp.bt(n integer, p_texto text) returns jsonb language sql immutable as $$
  select jsonb_build_object('id', pg_temp.u(n), 'tipo', 'texto', 'texto', p_texto)
$$;
create function pg_temp.bv(n integer, p_video text, p_titulo text) returns jsonb language sql immutable as $$
  select jsonb_build_object('id', pg_temp.u(n), 'tipo', 'video', 'video_id', p_video, 'titulo', p_titulo)
$$;
create function pg_temp.blocos(p_ids integer[]) returns text language sql stable as $$
  select coalesce(string_agg(posicao::text || ':' || id::text, ' ' order by posicao), '') from (
    select posicao, right(id::text, 4)::integer as id from public.blocos_estudo where id = any (array(select pg_temp.u(i) from unnest(p_ids) i))) t
$$;
create function pg_temp.salvar_adm(p_id uuid, p_titulo text, p_blocos jsonb) returns text language sql as $$
  select pg_temp.salvar('ADM', p_id, null, p_titulo, 'Resumo', null, p_blocos)
$$;
create temp table guardado (nome text primary key, id uuid);

select ok(pg_temp.massa_ok(), 'a massa de teste existe');

-- Criar ---------------------------------------------------------------------------------------------------------------------------
insert into guardado select 'geral', pg_temp.salvar('ADM', null, null, '  Estudo novo geral  ', ' Resumo do estudo ', null, jsonb_build_array(pg_temp.bt(1, 'Primeiro texto.')))::uuid;
select is((select situacao::text from public.estudos where id = (select id from guardado where nome = 'geral')), 'rascunho', 'criar gera RASCUNHO');
select is((select titulo || '|' || resumo from public.estudos where id = (select id from guardado where nome = 'geral')), 'Estudo novo geral|Resumo do estudo', 'título e resumo são aparados');
select is((select criado_por from public.estudos where id = (select id from guardado where nome = 'geral')), pg_temp.ator('ADM'), 'criado_por é quem criou');
select ok((select publicado_em is null and editado_em is null and ministerio_id is null
             from public.estudos where id = (select id from guardado where nome = 'geral')), 'criar não grava publicado_em nem editado_em; escopo geral');
select is(pg_temp.blocos(array[1]), '1:1', 'o bloco foi gravado na posição 1');

insert into guardado select 'x', pg_temp.salvar('LX', null, pg_temp.mi('X'), 'Estudo de X', 'Resumo', null, jsonb_build_array(pg_temp.bt(2, 'Texto de X.')))::uuid;
select is((select ministerio_id from public.estudos where id = (select id from guardado where nome = 'x')), pg_temp.mi('X'), 'o líder cria no ministério dele');

-- E11: rascunho sem blocos é permitido ---------------------------------------------------------------------------------------------
insert into guardado select 'vazio', pg_temp.salvar_adm(null, 'Sem blocos', '[]'::jsonb)::uuid;
select is((select count(*) from public.blocos_estudo where estudo_id = (select id from guardado where nome = 'vazio')), 0::bigint, 'E11: salvar rascunho sem blocos é permitido');
select ok(pg_temp.salvar_adm(null, 'Sem lista de blocos', null)::uuid is not null, 'E11: p_blocos nulo vale como lista vazia');

-- E2: a ordem do array é a ordem do estudo; reordenar e remover mantém posições sem buracos e o id dos blocos ---------------------------
insert into guardado select 'ordem', pg_temp.salvar_adm(null, 'Ordem', jsonb_build_array(pg_temp.bt(11, 'A'), pg_temp.bt(12, 'B'), pg_temp.bt(13, 'C')))::uuid;
select is(pg_temp.blocos(array[11, 12, 13]), '1:11 2:12 3:13', 'E2: a ordem do array é a ordem do estudo');
select is(pg_temp.salvar_adm((select id from guardado where nome = 'ordem'), 'Ordem', jsonb_build_array(pg_temp.bt(13, 'C'), pg_temp.bt(11, 'A'), pg_temp.bt(12, 'B'))),
          (select id::text from guardado where nome = 'ordem'), 'atualizar devolve o mesmo id');
select is(pg_temp.blocos(array[11, 12, 13]), '1:13 2:11 3:12', 'E2: reordenar troca as posições (sem erro de posição repetida) e mantém os ids');
select ok(pg_temp.salvar_adm((select id from guardado where nome = 'ordem'), 'Ordem', jsonb_build_array(pg_temp.bt(13, 'C'), pg_temp.bt(12, 'B')))::uuid is not null, 'remover um bloco');
select is(pg_temp.blocos(array[11, 12, 13]), '1:13 2:12', 'E2: remover um bloco deixa as posições 1 e 2, sem buracos');
select is((select count(*) from public.blocos_estudo where estudo_id = (select id from guardado where nome = 'ordem')), 2::bigint, 'E2: o bloco removido saiu do banco');
select is((select texto from public.blocos_estudo where id = pg_temp.u(13)), 'C', 'o texto do bloco mantido continua');
select ok(pg_temp.salvar_adm((select id from guardado where nome = 'ordem'), 'Ordem', jsonb_build_array(pg_temp.bt(13, 'C novo'), pg_temp.bt(12, 'B')))::uuid is not null, 'editar o texto de um bloco');
select is((select texto from public.blocos_estudo where id = pg_temp.u(13)), 'C novo', 'o texto foi atualizado no mesmo bloco');

-- E9: `editado_em` só muda na ATUALIZAÇÃO de estudo que já foi publicado (qualquer estado) ----------------------------------------------
select ok((select editado_em is null from public.estudos where id = (select id from guardado where nome = 'ordem')),
          'E9: atualizar rascunho nunca publicado NÃO grava editado_em');
select ok(pg_temp.salvar_adm(pg_temp.est('G2'), 'G2 editado', jsonb_build_array(pg_temp.bt(21, 'Novo')))::uuid is not null, 'atualizar estudo publicado');
select is((select editado_em from public.estudos where id = pg_temp.est('G2')), '2026-12-10 12:00:00+00'::timestamptz, 'E9: atualizar publicado grava editado_em = agora');
select ok(pg_temp.salvar_adm(pg_temp.est('X3'), 'X3 editado', jsonb_build_array(pg_temp.bt(22, 'Novo')))::uuid is not null, 'atualizar estudo arquivado');
select is((select editado_em from public.estudos where id = pg_temp.est('X3')), '2026-12-10 12:00:00+00'::timestamptz, 'E9: atualizar arquivado também grava editado_em');
update public.estudos set publicado_em = '2026-11-01 10:00+00' where id = (select id from guardado where nome = 'ordem');  -- foi publicado e voltou a rascunho
select ok(pg_temp.salvar_adm((select id from guardado where nome = 'ordem'), 'Ordem', jsonb_build_array(pg_temp.bt(13, 'C novo')))::uuid is not null, 'atualizar rascunho que JÁ foi publicado');
select is((select editado_em from public.estudos where id = (select id from guardado where nome = 'ordem')), '2026-12-10 12:00:00+00'::timestamptz,
          'E9: rascunho que já foi publicado (despublicado) grava editado_em ao atualizar');
select ok((select editado_em is null from public.estudos where id = pg_temp.est('G1')), 'o rascunho G1 (nunca publicado) segue sem editado_em');

-- E13: o escopo não muda ---------------------------------------------------------------------------------------------------------------
select is(pg_temp.salvar('ADM', pg_temp.est('X2'), pg_temp.mi('Y'), 'T', 'R', null, '[]'::jsonb), 'escopo_imutavel', 'E13: p_ministerio diferente do estudo é recusado');
select is(pg_temp.salvar('ADM', pg_temp.est('X2'), null, 'T', 'R', null, '[]'::jsonb), pg_temp.est('X2')::text, 'p_ministerio nulo na atualização é aceito (o escopo é o do estudo)');
select is(pg_temp.salvar('ADM', pg_temp.est('X2'), pg_temp.mi('X'), 'T', 'R', null, '[]'::jsonb), pg_temp.est('X2')::text, 'p_ministerio igual ao do estudo é aceito');
select is(pg_temp.salvar('ADM', pg_temp.est('G2'), pg_temp.mi('X'), 'T', 'R', null, '[]'::jsonb), 'escopo_imutavel', 'E13: tornar um estudo geral de ministério também é recusado');

-- E14: textos hostis e vazios ---------------------------------------------------------------------------------------------------------------
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bt(31, '<script>alert(1)</script>'))), 'texto_invalido', 'E14: marca de HTML');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bt(31, 'veja [aqui](javascript:alert(1))'))), 'texto_invalido', 'E14: link javascript:');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bt(31, '[aqui](data:text/html,x)'))), 'texto_invalido', 'E14: link data:');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bt(31, '***'))), 'texto_invalido', 'E14: só marcas de formatação');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bt(31, '   '))), 'texto_invalido', 'E14: texto só com espaços');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bt(31, '## '))), 'texto_invalido', 'E14: título vazio sozinho');

-- E15: vídeo --------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bv(41, 'curto', 'Título do vídeo'))), 'video_invalido', 'E15: video_id fora do formato');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bv(41, 'dQw4w9WgXc!', 'Título do vídeo'))), 'video_invalido', 'E15: video_id com caractere inválido');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bv(41, 'dQw4w9WgXcQ', '  '))), 'video_invalido', 'E15: título do vídeo vazio');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bv(41, 'dQw4w9WgXcQ', repeat('a', 101)))), 'video_invalido', 'E15: título do vídeo com 101 caracteres');
select ok(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bv(41, 'dQw4w9WgXcQ', 'Título do vídeo')))::uuid is not null, 'um vídeo válido é aceito');

-- Título, resumo e limites ---------------------------------------------------------------------------------------------------------------------
select is(pg_temp.salvar_adm(null, '   ', '[]'::jsonb), 'titulo_invalido', 'título só com espaços');
select is(pg_temp.salvar_adm(null, repeat('a', 121), '[]'::jsonb), 'titulo_invalido', 'título com 121 caracteres');
select is(pg_temp.salvar('ADM', null, null, 'T', '', null, '[]'::jsonb), 'resumo_invalido', 'resumo vazio');
select is(pg_temp.salvar('ADM', null, null, 'T', repeat('a', 301), null, '[]'::jsonb), 'resumo_invalido', 'resumo com 301 caracteres');
select is(pg_temp.salvar_adm(null, 'T', (select jsonb_agg(pg_temp.bt(i, 'Texto ' || i)) from generate_series(100, 130) i)), 'limite_blocos', '31 blocos: limite_blocos');
select ok(pg_temp.salvar_adm(null, 'T', (select jsonb_agg(pg_temp.bt(i, 'Texto ' || i)) from generate_series(100, 129) i))::uuid is not null, '30 blocos são aceitos');

-- blocos_invalidos -------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bt(51, 'A'), pg_temp.bt(51, 'B'))), 'blocos_invalidos', 'id de bloco repetido');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(jsonb_build_object('id', pg_temp.u(52), 'tipo', 'audio'))), 'blocos_invalidos', 'tipo desconhecido');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(jsonb_build_object('id', pg_temp.u(53), 'tipo', 'texto', 'texto', 'A', 'video_id', 'dQw4w9WgXcQ'))), 'blocos_invalidos', 'campo de outro tipo no bloco de texto');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(jsonb_build_object('id', pg_temp.u(54), 'tipo', 'fotos', 'fotos', '[]'::jsonb))), 'blocos_invalidos', 'bloco de fotos sem nenhuma foto');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(jsonb_build_object('id', 'não-é-uuid', 'tipo', 'texto', 'texto', 'A'))), 'blocos_invalidos', 'id de bloco que não é identificador');
select is(pg_temp.salvar_adm(null, 'T', '{"a": 1}'::jsonb), 'blocos_invalidos', 'p_blocos que não é lista');
select is(pg_temp.salvar_adm(pg_temp.est('Y2'), 'T', jsonb_build_array(jsonb_build_object('id', pg_temp.bloco('G3', 1), 'tipo', 'texto', 'texto', 'A'))), 'blocos_invalidos',
          'id de bloco que já é de OUTRO estudo');
select is((select texto from public.blocos_estudo where id = pg_temp.bloco('G3', 1)), 'Texto fictício do estudo G3.', 'o bloco do outro estudo não foi tocado');

-- E1: atomicidade ---------------------------------------------------------------------------------------------------------------------------------
create temp table antes_e1 as select (select count(*) from public.estudos) as e, (select count(*) from public.blocos_estudo) as b;
select is(pg_temp.salvar_adm(null, 'Não pode ficar', jsonb_build_array(pg_temp.bt(61, 'Bom'), pg_temp.bt(62, 'Bom também'), pg_temp.bt(63, '<b>ruim</b>'))),
          'texto_invalido', 'E1: um bloco inválido no fim do JSON recusa tudo');
select is((select count(*) from public.estudos) || '/' || (select count(*) from public.blocos_estudo),
          (select e || '/' || b from antes_e1), 'E1: na criação, nem o estudo nem os blocos bons foram gravados');
select is(pg_temp.salvar_adm(pg_temp.est('Y2'), 'Título que não pode valer', jsonb_build_array(pg_temp.bt(64, 'Bom'), pg_temp.bt(65, '<b>ruim</b>'))),
          'texto_invalido', 'E1: atualização com um bloco inválido');
select is((select titulo from public.estudos where id = pg_temp.est('Y2')), 'Estudo Y2', 'E1: na atualização, o título continua o de antes');
select is((select count(*) from public.blocos_estudo where estudo_id = pg_temp.est('Y2')), 1::bigint, 'E1: na atualização, os blocos continuam os de antes');

-- Criar em ministério desativado -----------------------------------------------------------------------------------------------------------------------
select is(pg_temp.salvar('ADM', null, pg_temp.mi('Z'), 'T', 'R', null, '[]'::jsonb), 'ministerio_inativo', 'criar em ministério desativado: ministerio_inativo');

-- Duas gravações seguidas: vale a última ------------------------------------------------------------------------------------------------------------
select ok(pg_temp.salvar_adm(pg_temp.est('G3'), 'Primeira gravação', jsonb_build_array(pg_temp.bt(71, 'Primeira')))::uuid is not null
          and pg_temp.salvar_adm(pg_temp.est('G3'), 'Segunda gravação', jsonb_build_array(pg_temp.bt(72, 'Segunda')))::uuid is not null, 'duas gravações seguidas');
select is((select titulo from public.estudos where id = pg_temp.est('G3')) || '|' || pg_temp.blocos(array[71, 72]), 'Segunda gravação|1:72', 'vale a última gravação (e o bloco antigo saiu)');

select * from finish();
rollback;
