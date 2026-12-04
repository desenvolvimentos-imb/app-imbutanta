-- T037: IMAGENS dos estudos (feature 010): a área de espera (`guardar_imagem_pendente_estudo`) e o que `salvar_estudo`
-- faz com elas: E3 (descrição obrigatória), E4 (só JPEG, tetos, miniatura), E5 (limites), E6 (pendente alheia, inexistente e
-- de outro estudo), E7 (apagar o que deixou de ser citado) e E8 (pendentes com mais de 24 h). Relógio fixo pela massa.
begin;
create extension if not exists pgtap with schema extensions;
select plan(80);

\ir fixtures/estudos_matriz.inc
\ir fixtures/estudos_salvar.inc

select ok(pg_temp.massa_ok(), 'a massa de teste existe');
create temp table g (nome text primary key, id uuid);

-- Guardar pendente: o que é aceito ------------------------------------------------------------------------------------------
select ok(pg_temp.guardar('ADM', 'foto', 1, 1, pg_temp.jpeg(), null)::uuid is not null, 'foto: JPEG mínimo aceito');
select ok(pg_temp.guardar('ADM', 'capa', 4000, 4000, pg_temp.jpeg(), pg_temp.jpeg())::uuid is not null, 'capa com miniatura, 4000x4000: aceita');
select ok(pg_temp.guardar('ADM', 'previa_video', 1, 1, pg_temp.jpeg(), null)::uuid is not null, 'pré-visualização de vídeo: aceita');
select ok(pg_temp.guardar('ADM', 'foto', 1, 1, pg_temp.jpeg_de(512000), null)::uuid is not null, 'foto de exatamente 500 KB: aceita');
select is((select count(*) from public.imagens_pendentes_estudo where criado_por = pg_temp.ator('ADM')), 4::bigint, 'as quatro ficaram na área de espera');

-- E4: o que é recusado -----------------------------------------------------------------------------------------------------------
select is(pg_temp.guardar('ADM', 'foto', 1, 1, '\x89504e470d0a1a0a'::bytea, null), 'imagem_invalida', 'E4: PNG (não é JPEG) é recusado');
select is(pg_temp.guardar('ADM', 'foto', 1, 1, '\x00'::bytea, null), 'imagem_invalida', 'E4: arquivo qualquer é recusado');
select is(pg_temp.guardar('ADM', 'foto', 1, 1, pg_temp.jpeg_de(512001), null), 'imagem_invalida', 'E4: foto de 500 KB + 1 byte é recusada');
select is(pg_temp.guardar('ADM', 'previa_video', 1, 1, pg_temp.jpeg_de(153601), null), 'imagem_invalida', 'E4: pré-visualização acima de 150 KB é recusada');
select ok(pg_temp.guardar('ADM', 'previa_video', 1, 1, pg_temp.jpeg_de(153600), null)::uuid is not null, 'E4: pré-visualização de exatamente 150 KB é aceita');
select is(pg_temp.guardar('ADM', 'capa', 1, 1, pg_temp.jpeg(), pg_temp.jpeg_de(61441)), 'imagem_invalida', 'E4: miniatura acima de 60 KB é recusada');
select is(pg_temp.guardar('ADM', 'capa', 1, 1, pg_temp.jpeg(), null), 'imagem_invalida', 'E4: capa sem miniatura é recusada');
select is(pg_temp.guardar('ADM', 'foto', 1, 1, pg_temp.jpeg(), pg_temp.jpeg()), 'imagem_invalida', 'E4: miniatura em foto é recusada');
select is(pg_temp.guardar('ADM', 'previa_video', 1, 1, pg_temp.jpeg(), pg_temp.jpeg()), 'imagem_invalida', 'E4: miniatura em pré-visualização é recusada');
select is(pg_temp.guardar('ADM', 'foto', 0, 1, pg_temp.jpeg(), null), 'imagem_invalida', 'E4: largura 0');
select is(pg_temp.guardar('ADM', 'foto', 1, 4001, pg_temp.jpeg(), null), 'imagem_invalida', 'E4: altura 4001');
select is(pg_temp.guardar('ADM', 'foto', 1, 1, null, null), 'imagem_invalida', 'E4: sem imagem');

-- E5: limite de 50 pendentes por pessoa -----------------------------------------------------------------------------------------
insert into public.imagens_pendentes_estudo (criado_por, papel, largura, altura, leitura)
select pg_temp.ator('LX'), 'foto', 1, 1, pg_temp.jpeg() from generate_series(1, 50);
select is(pg_temp.guardar('LX', 'foto', 1, 1, pg_temp.jpeg(), null), 'limite_pendentes', 'E5: a 51ª pendente da mesma pessoa é recusada');
select ok(pg_temp.guardar('LY', 'foto', 1, 1, pg_temp.jpeg(), null)::uuid is not null, 'E5: o limite é por pessoa (LY ainda guarda)');
delete from public.imagens_pendentes_estudo where criado_por = pg_temp.ator('LX');

-- E8: pendentes com mais de 24 h somem ao guardar outra imagem ---------------------------------------------------------------------
create temp table velhas as
  select pg_temp.pendente_direta('LY', 'foto', now() - interval '25 hours') as velha_alheia,
         pg_temp.pendente_direta('ADM', 'foto', now() - interval '25 hours') as velha_propria,
         pg_temp.pendente_direta('ADM', 'foto', now() - interval '23 hours') as recente;
select ok(pg_temp.guardar('ADM', 'foto', 1, 1, pg_temp.jpeg(), null)::uuid is not null, 'guardar mais uma imagem');
select is((select count(*) from public.imagens_pendentes_estudo where id in (select velha_alheia from velhas union select velha_propria from velhas)),
          0::bigint, 'E8: as pendentes de mais de 24 h (de qualquer pessoa) foram apagadas');
select is((select count(*) from public.imagens_pendentes_estudo where id = (select recente from velhas)), 1::bigint, 'E8: a de 23 h continua');

-- E8: ... e também ao salvar -----------------------------------------------------------------------------------------------------------
create temp table velha2 as select pg_temp.pendente_direta('LY', 'foto', now() - interval '30 hours') as id;
select ok(pg_temp.salvar_adm(null, 'Limpa pendentes', '[]'::jsonb)::uuid is not null, 'salvar um estudo');
select is((select count(*) from public.imagens_pendentes_estudo where id = (select id from velha2)), 0::bigint, 'E8: salvar também apaga as pendentes de mais de 24 h');
delete from public.imagens_pendentes_estudo;

-- Salvar com capa: a pendente vira a capa do estudo ------------------------------------------------------------------------------
insert into g values ('capa_pend', pg_temp.guardar('ADM', 'capa', 7, 9, pg_temp.jpeg_de(100), pg_temp.jpeg_de(40))::uuid);
insert into g select 'estudo', pg_temp.salvar('ADM', null, null, 'Com capa', 'Resumo',
  jsonb_build_object('imagem_id', (select id from g where nome = 'capa_pend'), 'descricao', 'Uma igreja ao pôr do sol'),
  jsonb_build_array(pg_temp.bt(1, 'Texto.')))::uuid;
select is((select papel::text || '|' || descricao || '|' || largura || 'x' || altura || '|' || octet_length(leitura) || '|' || octet_length(miniatura)
             from public.imagens_estudo where id = (select id from g where nome = 'capa_pend')),
          'capa|Uma igreja ao pôr do sol|7x9|100|40', 'a capa foi movida (mesmo id), com papel, descrição, dimensões e bytes preservados');
select is((select count(*) from public.imagens_pendentes_estudo where id = (select id from g where nome = 'capa_pend')), 0::bigint, 'a pendente foi apagada ao ser movida');
select is((select capa_id::text || '|' || capa_alt from public.estudos where id = (select id from g where nome = 'estudo')),
          (select id::text from g where nome = 'capa_pend') || '|Uma igreja ao pôr do sol', 'a capa fica copiada no estudo (capa_id e capa_alt)');

-- E3: descrição obrigatória -----------------------------------------------------------------------------------------------------------
create temp table p as select pg_temp.guardar('ADM', 'foto', 1, 1, pg_temp.jpeg(), null)::uuid as foto,
                              pg_temp.guardar('ADM', 'capa', 1, 1, pg_temp.jpeg(), pg_temp.jpeg())::uuid as capa;
select is(pg_temp.salvar('ADM', null, null, 'T', 'R', jsonb_build_object('imagem_id', (select capa from p), 'descricao', '  '), '[]'::jsonb),
          'descricao_obrigatoria', 'E3: capa sem descrição (só espaços)');
select is(pg_temp.salvar('ADM', null, null, 'T', 'R', jsonb_build_object('imagem_id', (select capa from p)), '[]'::jsonb),
          'descricao_obrigatoria', 'E3: capa sem o campo descrição');
select is(pg_temp.salvar('ADM', null, null, 'T', 'R', jsonb_build_object('imagem_id', (select capa from p), 'descricao', repeat('a', 201)), '[]'::jsonb),
          'descricao_obrigatoria', 'E3: descrição de capa com 201 caracteres');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bf(2, jsonb_build_array(pg_temp.foto((select foto from p), ''))))),
          'descricao_obrigatoria', 'E3: foto sem descrição');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bf(2, jsonb_build_array(pg_temp.foto((select foto from p), '   '))))),
          'descricao_obrigatoria', 'E3: foto com descrição só de espaços');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bf(2, jsonb_build_array(pg_temp.foto((select foto from p), repeat('a', 201)))))),
          'descricao_obrigatoria', 'E3: descrição de foto com 201 caracteres');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bf(2, jsonb_build_array(pg_temp.foto((select foto from p), 'Boa', repeat('a', 151)))))),
          'legenda_invalida', 'E3: legenda com 151 caracteres');
select is((select count(*) from public.imagens_pendentes_estudo where id in ((select foto from p), (select capa from p))), 2::bigint, 'as recusas não moveram nada');

-- Fotos num bloco: movidas na ordem, com legenda opcional ------------------------------------------------------------------------------
create temp table f as select pg_temp.guardar('ADM', 'foto', 5, 6, pg_temp.jpeg_de(60), null)::uuid as a,
                              pg_temp.guardar('ADM', 'foto', 5, 6, pg_temp.jpeg_de(70), null)::uuid as b,
                              pg_temp.guardar('ADM', 'foto', 5, 6, pg_temp.jpeg_de(80), null)::uuid as c;
insert into g select 'fotos', pg_temp.salvar_adm(null, 'Com fotos', jsonb_build_array(
    pg_temp.bt(10, 'Antes das fotos.'),
    pg_temp.bf(11, jsonb_build_array(pg_temp.foto((select a from f), 'Foto A', 'Legenda A'), pg_temp.foto((select b from f), 'Foto B'), pg_temp.foto((select c from f), 'Foto C', '   ')))))::uuid;
select is((select string_agg(descricao || ':' || posicao || ':' || coalesce(legenda, '-') || ':' || papel, ' ' order by posicao)
             from public.imagens_estudo where bloco_id = pg_temp.u(11)),
          'Foto A:1:Legenda A:foto Foto B:2:-:foto Foto C:3:-:foto', 'as fotos foram movidas na ordem, com papel foto e legenda opcional (vazia vira nula)');
select is((select string_agg(octet_length(leitura)::text || '/' || largura || 'x' || altura, ' ' order by posicao) from public.imagens_estudo where bloco_id = pg_temp.u(11)),
          '60/5x6 70/5x6 80/5x6', 'os bytes e as dimensões das fotos foram preservados');
select is((select count(*) from public.imagens_pendentes_estudo where id in ((select a from f), (select b from f), (select c from f))), 0::bigint, 'as três pendentes foram apagadas ao serem movidas');

-- Reordenar e reescrever as fotos JÁ gravadas (cita pelo mesmo id): sem bytes novos --------------------------------------------------
select ok(pg_temp.salvar_adm((select id from g where nome = 'fotos'), 'Com fotos', jsonb_build_array(
    pg_temp.bt(10, 'Antes das fotos.'),
    pg_temp.bf(11, jsonb_build_array(pg_temp.foto((select c from f), 'Foto C nova', 'Legenda C'), pg_temp.foto((select a from f), 'Foto A', null), pg_temp.foto((select b from f), 'Foto B'))))
  )::uuid is not null, 'reordenar as fotos já gravadas');
select is((select string_agg(descricao || ':' || posicao || ':' || coalesce(legenda, '-'), ' ' order by posicao) from public.imagens_estudo where bloco_id = pg_temp.u(11)),
          'Foto C nova:1:Legenda C Foto A:2:- Foto B:3:-', 'a ordem, a descrição e a legenda foram atualizadas (legenda nula apaga a legenda)');
select is((select string_agg(octet_length(leitura)::text, ' ' order by posicao) from public.imagens_estudo where bloco_id = pg_temp.u(11)), '80 60 70', 'os bytes seguem cada foto (trocar a ordem não os mistura)');

-- E7: foto removida do bloco apaga a imagem ------------------------------------------------------------------------------------------
select ok(pg_temp.salvar_adm((select id from g where nome = 'fotos'), 'Com fotos', jsonb_build_array(
    pg_temp.bt(10, 'Antes das fotos.'),
    pg_temp.bf(11, jsonb_build_array(pg_temp.foto((select c from f), 'Foto C nova', 'Legenda C'), pg_temp.foto((select b from f), 'Foto B'))))
  )::uuid is not null, 'remover uma foto do bloco');
select is((select count(*) from public.imagens_estudo where id = (select a from f)), 0::bigint, 'E7: a foto removida do bloco saiu do banco');
select is((select count(*) from public.imagens_estudo where estudo_id = (select id from g where nome = 'fotos')), 2::bigint, 'E7: as outras duas ficaram');
-- E7: bloco removido apaga as imagens dele
select ok(pg_temp.salvar_adm((select id from g where nome = 'fotos'), 'Com fotos', jsonb_build_array(pg_temp.bt(10, 'Antes das fotos.')))::uuid is not null, 'remover o bloco de fotos');
select is((select count(*) from public.imagens_estudo where estudo_id = (select id from g where nome = 'fotos')), 0::bigint, 'E7: remover o bloco apagou as imagens dele');

-- E7: capa trocada apaga a antiga; capa removida apaga a capa --------------------------------------------------------------------------
create temp table c2 as select pg_temp.guardar('ADM', 'capa', 2, 2, pg_temp.jpeg_de(33), pg_temp.jpeg_de(22))::uuid as nova;
select ok(pg_temp.salvar('ADM', (select id from g where nome = 'estudo'), null, 'Com capa', 'Resumo',
    jsonb_build_object('imagem_id', (select nova from c2), 'descricao', 'Capa nova'), jsonb_build_array(pg_temp.bt(1, 'Texto.')))::uuid is not null, 'trocar a capa');
select is((select count(*) from public.imagens_estudo where id = (select id from g where nome = 'capa_pend')), 0::bigint, 'E7: a capa antiga foi apagada');
select is((select capa_id::text || '|' || capa_alt from public.estudos where id = (select id from g where nome = 'estudo')), (select nova::text from c2) || '|Capa nova', 'E7: o estudo aponta para a capa nova');
select is((select count(*) from public.imagens_estudo where estudo_id = (select id from g where nome = 'estudo') and papel = 'capa'), 1::bigint, 'só existe uma capa');
-- manter a capa atual (cita o mesmo id) só muda a descrição
select ok(pg_temp.salvar('ADM', (select id from g where nome = 'estudo'), null, 'Com capa', 'Resumo',
    jsonb_build_object('imagem_id', (select nova from c2), 'descricao', 'Capa nova, descrição melhor'), jsonb_build_array(pg_temp.bt(1, 'Texto.')))::uuid is not null, 'manter a capa e mudar a descrição');
select is((select descricao || '|' || octet_length(leitura) from public.imagens_estudo where id = (select nova from c2)), 'Capa nova, descrição melhor|33', 'a mesma capa (bytes iguais) com a descrição nova');
select ok(pg_temp.salvar('ADM', (select id from g where nome = 'estudo'), null, 'Com capa', 'Resumo', null, jsonb_build_array(pg_temp.bt(1, 'Texto.')))::uuid is not null, 'remover a capa');
select is((select count(*) from public.imagens_estudo where estudo_id = (select id from g where nome = 'estudo')), 0::bigint, 'E7: remover a capa apagou a imagem');
select ok((select capa_id is null and capa_alt is null from public.estudos where id = (select id from g where nome = 'estudo')), 'E7: o estudo ficou sem capa_id e capa_alt');

-- E6: pendente de outra pessoa, inexistente e imagem de outro estudo ------------------------------------------------------------------
create temp table alheia as select pg_temp.pendente_direta('LY', 'foto') as id, pg_temp.pendente_direta('LY', 'capa') as capa;
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bf(2, jsonb_build_array(pg_temp.foto((select id from alheia), 'Foto alheia'))))),
          'imagem_nao_encontrada', 'E6: pendente de OUTRA pessoa');
select is(pg_temp.salvar('ADM', null, null, 'T', 'R', jsonb_build_object('imagem_id', (select capa from alheia), 'descricao', 'Capa alheia'), '[]'::jsonb),
          'imagem_nao_encontrada', 'E6: capa pendente de OUTRA pessoa');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bf(2, jsonb_build_array(pg_temp.foto(gen_random_uuid(), 'Foto fantasma'))))),
          'imagem_nao_encontrada', 'E6: pendente inexistente');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bf(2, jsonb_build_array(pg_temp.foto(pg_temp.img('G2', 1), 'Foto do G2'))))),
          'imagem_nao_encontrada', 'E6: imagem gravada em OUTRO estudo (ao criar)');
select is(pg_temp.salvar_adm(pg_temp.est('Y2'), 'T', jsonb_build_array(pg_temp.bf(2, jsonb_build_array(pg_temp.foto(pg_temp.img('G2', 1), 'Foto do G2'))))),
          'imagem_nao_encontrada', 'E6: imagem gravada em OUTRO estudo (ao atualizar)');
select is((select count(*) from public.imagens_pendentes_estudo where id in ((select id from alheia), (select capa from alheia))), 2::bigint, 'E6: nada foi movido das pendentes alheias');
select is((select count(*) from public.imagens_estudo where estudo_id = pg_temp.est('G2')), 3::bigint, 'E6: as imagens do G2 continuam intactas');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bf(2, jsonb_build_array(pg_temp.foto((select foto from p), 'A'), pg_temp.foto((select foto from p), 'A de novo'))))),
          'imagem_nao_encontrada', 'a mesma imagem citada duas vezes é recusada');
-- papel errado: uma pendente de capa não serve como foto
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bf(2, jsonb_build_array(pg_temp.foto((select capa from p), 'Capa como foto'))))),
          'imagem_nao_encontrada', 'pendente de papel capa não serve como foto');

-- E5: limite de fotos (a capa conta) ------------------------------------------------------------------------------------------------------
create temp table lote as select pg_temp.pendente_direta('ADM', 'foto') as id, n from generate_series(1, 21) n;
create temp table lote_capa as select pg_temp.pendente_direta('ADM', 'capa') as id;
select ok(pg_temp.salvar('ADM', null, null, 'Vinte', 'R', jsonb_build_object('imagem_id', (select id from lote_capa), 'descricao', 'Capa'),
    jsonb_build_array(pg_temp.bf(2, (select jsonb_agg(pg_temp.foto(id, 'Foto ' || n) order by n) from lote where n <= 19))))::uuid is not null,
  'E5: 19 fotos + a capa = 20: aceito');
select is((select count(*) from public.imagens_estudo where estudo_id = (select id from public.estudos where titulo = 'Vinte')), 20::bigint, 'E5: as 20 imagens foram gravadas');
create temp table lote2 as select pg_temp.pendente_direta('ADM', 'foto') as id, n from generate_series(1, 20) n;
create temp table lote2_capa as select pg_temp.pendente_direta('ADM', 'capa') as id;
select is(pg_temp.salvar('ADM', null, null, 'Vinte e uma', 'R', jsonb_build_object('imagem_id', (select id from lote2_capa), 'descricao', 'Capa'),
    jsonb_build_array(pg_temp.bf(41, (select jsonb_agg(pg_temp.foto(id, 'Foto ' || n) order by n) from lote2)))),
  'limite_fotos', 'E5: 20 fotos + a capa = 21: limite_fotos');
select is((select count(*) from public.estudos where titulo = 'Vinte e uma'), 0::bigint, 'E5: nada foi gravado');
select is(pg_temp.salvar_adm(null, 'Vinte e uma sem capa', jsonb_build_array(pg_temp.bf(42, (select jsonb_agg(pg_temp.foto(id, 'Foto ' || n) order by n) from lote2)),
                                                                         pg_temp.bf(43, jsonb_build_array(pg_temp.foto((select id from lote where n = 21), 'Mais uma'))))),
          'limite_fotos', 'E5: 21 fotos, em dois blocos, também passam do limite');

-- Pré-visualização do vídeo: só em bloco de vídeo, e a descrição é o título do vídeo ------------------------------------------------------------
create temp table pv as select pg_temp.guardar('ADM', 'previa_video', 1, 1, pg_temp.jpeg_de(44), null)::uuid as id;
insert into g select 'video', pg_temp.salvar_adm(null, 'Com vídeo', jsonb_build_array(pg_temp.bv(20, 'dQw4w9WgXcQ', 'Título do vídeo', (select id from pv))))::uuid;
select is((select papel::text || '|' || descricao || '|' || octet_length(leitura) || '|' || bloco_id::text from public.imagens_estudo where id = (select id from pv)),
          'previa_video|Título do vídeo|44|' || pg_temp.u(20)::text, 'a pré-visualização foi movida para o bloco de vídeo, com o título como descrição');
select ok(pg_temp.salvar_adm((select id from g where nome = 'video'), 'Com vídeo', jsonb_build_array(pg_temp.bv(20, 'dQw4w9WgXcQ', 'Título novo', (select id from pv))))::uuid is not null, 'mudar o título do vídeo mantendo a pré-visualização');
select is((select descricao from public.imagens_estudo where id = (select id from pv)), 'Título novo', 'a descrição da pré-visualização acompanha o título do vídeo');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(jsonb_build_object('id', pg_temp.u(21), 'tipo', 'texto', 'texto', 'A', 'previa_id', (select id from pv)))),
          'blocos_invalidos', 'pré-visualização num bloco de texto: blocos_invalidos');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(jsonb_build_object('id', pg_temp.u(22), 'tipo', 'video', 'video_id', 'dQw4w9WgXcQ', 'titulo', 'V',
                                                                        'fotos', jsonb_build_array(pg_temp.foto((select foto from p), 'A'))))),
          'blocos_invalidos', 'fotos num bloco de vídeo: blocos_invalidos');
select is(pg_temp.salvar_adm(null, 'T', jsonb_build_array(pg_temp.bv(23, 'dQw4w9WgXcQ', 'V', (select foto from p)))),
          'imagem_nao_encontrada', 'pendente de papel foto não serve como pré-visualização');
select ok(pg_temp.salvar_adm((select id from g where nome = 'video'), 'Com vídeo', jsonb_build_array(pg_temp.bv(20, 'dQw4w9WgXcQ', 'Título novo')))::uuid is not null, 'tirar a pré-visualização do bloco de vídeo');
select is((select count(*) from public.imagens_estudo where id = (select id from pv)), 0::bigint, 'E7: a pré-visualização não citada foi apagada');
-- a pré-visualização é do bloco: não pode ser usada em outro bloco de vídeo do mesmo estudo
create temp table pv2 as select pg_temp.guardar('ADM', 'previa_video', 1, 1, pg_temp.jpeg(), null)::uuid as id;
select ok(pg_temp.salvar_adm((select id from g where nome = 'video'), 'Com vídeo', jsonb_build_array(pg_temp.bv(20, 'dQw4w9WgXcQ', 'V', (select id from pv2)), pg_temp.bv(24, 'aaaaaaaaaaa', 'W')))::uuid is not null, 'guardar uma pré-visualização no bloco 20');
select is(pg_temp.salvar_adm((select id from g where nome = 'video'), 'Com vídeo', jsonb_build_array(pg_temp.bv(20, 'dQw4w9WgXcQ', 'V'), pg_temp.bv(24, 'aaaaaaaaaaa', 'W', (select id from pv2)))),
          'imagem_nao_encontrada', 'a pré-visualização gravada num bloco não passa para outro bloco');

select * from finish();
rollback;
