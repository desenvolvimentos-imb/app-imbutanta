-- 142 (feature 016, I7 parcial, I12, I13): `guardar_imagem_pendente_quiz` e `salvar_quiz` com imagens. Move as pendentes da própria
-- pessoa, mantém (mesmo id) as já salvas, apaga as não citadas, recusa com o código certo e NADA gravado pela metade, e o formato
-- antigo (sem `imagem`) continua valendo. Quem pode guardar imagem = quem gerencia o estudo (mesmo mapa de `salvar_quiz`, teste 109).
-- Só dados fictícios; relógio fixo pela massa: hoje = 2026-12-10.
begin;
create extension if not exists pgtap with schema extensions;
select plan(38);

\ir fixtures/quiz_matriz.inc

create function pg_temp.jpg_i() returns bytea language sql immutable as $$ select '\xffd8ffe000104a46494600'::bytea $$;
create function pg_temp.valor_i(p_ator text, p_consulta text) returns text language plpgsql as $$
declare v text;
begin
  perform pg_temp.como(p_ator);
  execute p_consulta into v;
  reset role;
  return v;
end $$;

-- Identificadores fixos do quiz de teste (o rascunho QG1 do estudo G1: só a administração o gerencia).
create function pg_temp.idp() returns uuid language sql immutable as $$ select '00000000-0000-4000-8000-0000000000a1'::uuid $$;
create function pg_temp.ida(p_n integer) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-0000000000b' || p_n)::uuid $$;

-- O JSON do quiz de uma pergunta com 2 alternativas; as imagens (ou nulo) vêm de fora.
create function pg_temp.payload(p_img_pergunta jsonb, p_img_alt1 jsonb, p_img_alt2 jsonb default null) returns jsonb language sql immutable as $$
  select jsonb_build_array(jsonb_build_object(
    'id', pg_temp.idp(), 'enunciado', 'Pergunta fictícia', 'explicacao', null, 'correta_id', pg_temp.ida(1),
    'imagem', p_img_pergunta,
    'alternativas', jsonb_build_array(
      jsonb_build_object('id', pg_temp.ida(1), 'texto', 'A', 'imagem', p_img_alt1),
      jsonb_build_object('id', pg_temp.ida(2), 'texto', 'B', 'imagem', p_img_alt2))))
$$;
create function pg_temp.imgq(p_id uuid, p_desc text) returns jsonb language sql immutable as $$
  select jsonb_build_object('id', p_id, 'descricao', p_desc)
$$;
-- Guarda uma imagem pendente como a pessoa (devolve o id dado pelo banco).
create function pg_temp.pend(p_ator text, p_estudo text) returns uuid language plpgsql as $$
declare v uuid;
begin
  perform pg_temp.como(p_ator);
  select public.guardar_imagem_pendente_quiz(pg_temp.est(p_estudo), 800, 600, pg_temp.jpg_i(), pg_temp.jpg_i()) into v;
  reset role;
  return v;
end $$;
create function pg_temp.salvar_como(p_ator text, p_estudo text, p_payload jsonb) returns void language plpgsql as $$
begin
  perform pg_temp.como(p_ator);
  perform public.salvar_quiz(pg_temp.est(p_estudo), p_payload);
  reset role;
end $$;
create function pg_temp.n_imagens() returns bigint language sql as $$ select count(*) from public.imagens_quiz where quiz_id = pg_temp.quiz('QG1') $$;
create function pg_temp.n_pend() returns bigint language sql as $$ select count(*) from public.imagens_pendentes_quiz $$;

select ok(pg_temp.massa_quiz_ok(), 'a massa de teste do quiz existe');

-- Quem guarda imagem: quem gerencia o estudo (como salvar_quiz) ----------------------------------------------------------------------------
select is(pg_temp.mapa_tenta(format($c$select public.guardar_imagem_pendente_quiz(%L, 10, 10, '\xffd8ff'::bytea, '\xffd8ff'::bytea)$c$, pg_temp.est('G1'))),
          pg_temp.esperado_tenta('ADM'), 'guardar_imagem_pendente_quiz no GERAL: só o ADM');
select is(pg_temp.mapa_tenta(format($c$select public.guardar_imagem_pendente_quiz(%L, 10, 10, '\xffd8ff'::bytea, '\xffd8ff'::bytea)$c$, pg_temp.est('X2'))),
          pg_temp.esperado_tenta('ADM LX LXY'), 'guardar_imagem_pendente_quiz em X: ADM, LX e LXY');

-- Recusas na guarda ---------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.tenta('ADM', format($c$select public.guardar_imagem_pendente_quiz(%L, 10, 10, '\x0102030405'::bytea, '\xffd8ff'::bytea)$c$, pg_temp.est('G1'))), 'imagem_invalida', 'a guarda recusa o que não é JPEG');
select is(pg_temp.tenta('ADM', format($c$select public.guardar_imagem_pendente_quiz(%L, 10, 10, '\xffd8ff'::bytea, null)$c$, pg_temp.est('G1'))), 'imagem_invalida', 'a guarda recusa imagem sem miniatura');
select is(pg_temp.tenta('ADM', format($c$select public.guardar_imagem_pendente_quiz(%L, 0, 10, '\xffd8ff'::bytea, '\xffd8ff'::bytea)$c$, pg_temp.est('G1'))), 'imagem_invalida', 'a guarda recusa lado inválido');
select is(pg_temp.tenta('ADM', format($c$select public.guardar_imagem_pendente_quiz(%L, 10, 10, '\xffd8ff'::bytea || decode(repeat('00', 512000), 'hex'), '\xffd8ff'::bytea)$c$, pg_temp.est('G1'))), 'imagem_invalida', 'a guarda recusa imagem acima de 500 KB');

-- Salvar com imagens ---------------------------------------------------------------------------------------------------------------------------
create temp table ids as select pg_temp.pend('ADM', 'G1') as p, pg_temp.pend('ADM', 'G1') as a1;
select is(pg_temp.n_pend(), 2::bigint, 'as duas imagens esperam na área de espera');
select lives_ok(format($$ select pg_temp.salvar_como('ADM', 'G1', pg_temp.payload(pg_temp.imgq(%L::uuid, '  Mapa da região  '), pg_temp.imgq(%L::uuid, 'Quadro A'))) $$, (select p from ids), (select a1 from ids)),
                'salvar_quiz aceita a imagem da pergunta e a de uma alternativa');
select is(pg_temp.n_imagens(), 2::bigint, 'as duas imagens foram movidas para o quiz');
select is(pg_temp.n_pend(), 0::bigint, 'e saíram da área de espera');
select is((select id from public.imagens_quiz where pergunta_id = pg_temp.idp() and alternativa_id is null), (select p from ids), 'a imagem da pergunta mantém o id dado na guarda');
select is((select descricao from public.imagens_quiz where pergunta_id = pg_temp.idp() and alternativa_id is null), 'Mapa da região', 'a descrição é gravada sem espaços nas pontas');
select is((select alternativa_id from public.imagens_quiz where id = (select a1 from ids)), pg_temp.ida(1), 'a imagem da alternativa fica ligada a ela');

-- ler_quiz_para_edicao traz a imagem (sem bytes) -------------------------------------------------------------------------------------------
select is(pg_temp.valor_i('ADM', format($q$select (public.ler_quiz_para_edicao(%L) -> 'perguntas' -> 0 -> 'imagem' ->> 'descricao')$q$, pg_temp.est('G1'))), 'Mapa da região', 'ler_quiz_para_edicao devolve a imagem da pergunta');
select is(pg_temp.valor_i('ADM', format($q$select (public.ler_quiz_para_edicao(%L) -> 'perguntas' -> 0 -> 'alternativas' -> 0 -> 'imagem' ->> 'largura')$q$, pg_temp.est('G1'))), '800', 'ler_quiz_para_edicao devolve a imagem da alternativa com as dimensões');
select is(pg_temp.valor_i('ADM', format($q$select (public.ler_quiz_para_edicao(%L) -> 'perguntas' -> 0 -> 'alternativas' -> 1 -> 'imagem')::text$q$, pg_temp.est('G1'))), 'null', 'alternativa sem imagem: imagem nula');
select ok(pg_temp.valor_i('ADM', format($q$select (public.ler_quiz_para_edicao(%L)::text)$q$, pg_temp.est('G1'))) !~ '(leitura|miniatura)', 'ler_quiz_para_edicao não carrega bytes');

-- I12: salvar sem mexer na imagem não a perde e mantém o id; a descrição pode mudar -----------------------------------------------------------
select lives_ok(format($$ select pg_temp.salvar_como('ADM', 'G1', pg_temp.payload(pg_temp.imgq(%L::uuid, 'Mapa novo'), pg_temp.imgq(%L::uuid, 'Quadro A'))) $$, (select p from ids), (select a1 from ids)),
                'salvar de novo citando as mesmas imagens');
select is(pg_temp.n_imagens(), 2::bigint, 'as duas imagens continuam');
select is((select id from public.imagens_quiz where pergunta_id = pg_temp.idp() and alternativa_id is null), (select p from ids), 'o id da imagem não mudou');
select is((select descricao from public.imagens_quiz where id = (select p from ids)), 'Mapa novo', 'a descrição foi atualizada');

-- Trocar e remover: a antiga deixa de existir (I11 parcial) ----------------------------------------------------------------------------------
create temp table ids2 as select pg_temp.pend('ADM', 'G1') as nova;
select lives_ok(format($$ select pg_temp.salvar_como('ADM', 'G1', pg_temp.payload(pg_temp.imgq(%L::uuid, 'Mapa trocado'), null)) $$, (select nova from ids2)), 'trocar a da pergunta e remover a da alternativa');
select is((select count(*) from public.imagens_quiz where id in ((select p from ids), (select a1 from ids))), 0::bigint, 'as duas antigas foram apagadas');
select is(pg_temp.n_imagens(), 1::bigint, 'resta só a nova');

-- Recusas: código certo e nada gravado --------------------------------------------------------------------------------------------------------
create temp table ids3 as select pg_temp.pend('ADM', 'G1') as p;
select is(pg_temp.tenta('ADM', format($c$select public.salvar_quiz(%L, pg_temp.payload(pg_temp.imgq(%L::uuid, '   '), null))$c$, pg_temp.est('G1'), (select p from ids3))), 'descricao_obrigatoria', 'descrição só com espaços: descricao_obrigatoria');
select is(pg_temp.tenta('ADM', format($c$select public.salvar_quiz(%L, pg_temp.payload(pg_temp.imgq(%L::uuid, repeat('x', 151)), null))$c$, pg_temp.est('G1'), (select p from ids3))), 'texto_muito_longo', 'descrição de 151 caracteres: texto_muito_longo');
select is(pg_temp.tenta('ADM', format($c$select public.salvar_quiz(%L, pg_temp.payload(jsonb_build_object('id', %L, 'descricao', 'x', 'alt', 'y'), null))$c$, pg_temp.est('G1'), (select p from ids3))), 'quiz_invalido', 'chave estranha na imagem: quiz_invalido');
select is(pg_temp.tenta('ADM', format($c$select public.salvar_quiz(%L, pg_temp.payload(pg_temp.imgq(%L::uuid, 'x'), pg_temp.imgq(%L::uuid, 'y')))$c$, pg_temp.est('G1'), (select p from ids3), (select p from ids3))), 'quiz_invalido', 'a mesma imagem citada duas vezes: quiz_invalido');
select is(pg_temp.tenta('ADM', format($c$select public.salvar_quiz(%L, pg_temp.payload(pg_temp.imgq(gen_random_uuid(), 'x'), null))$c$, pg_temp.est('G1'))), 'imagem_nao_encontrada', 'imagem que não existe: imagem_nao_encontrada');
-- A pendente de OUTRA pessoa não serve (I13).
insert into public.imagens_pendentes_quiz (id, criado_por, largura, altura, leitura, miniatura)
values ('00000000-0000-4000-8000-0000000000c1', pg_temp.ator('LX'), 10, 10, pg_temp.jpg_i(), pg_temp.jpg_i());
select is(pg_temp.tenta('ADM', format($c$select public.salvar_quiz(%L, pg_temp.payload(pg_temp.imgq('00000000-0000-4000-8000-0000000000c1'::uuid, 'x'), null))$c$, pg_temp.est('G1'))), 'imagem_nao_encontrada', 'pendente de outra pessoa: imagem_nao_encontrada');
-- Pendente com mais de 24 h expirou.
update public.imagens_pendentes_quiz set criado_em = now() - interval '25 hours' where id = (select p from ids3);
select is(pg_temp.tenta('ADM', format($c$select public.salvar_quiz(%L, pg_temp.payload(pg_temp.imgq(%L::uuid, 'x'), null))$c$, pg_temp.est('G1'), (select p from ids3))), 'imagem_nao_encontrada', 'pendente de mais de 24 h: imagem_nao_encontrada');
-- Mais de 30 imagens: 7 perguntas com 6 imagens cada = 42.
select is(pg_temp.tenta('ADM', format($c$select public.salvar_quiz(%L, (select jsonb_agg(jsonb_build_object('id', gen_random_uuid(), 'enunciado', 'P', 'explicacao', null, 'correta_id', null,
         'imagem', jsonb_build_object('id', gen_random_uuid(), 'descricao', 'x'),
         'alternativas', jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'texto', 'A', 'imagem', jsonb_build_object('id', gen_random_uuid(), 'descricao', 'x')),
                                           jsonb_build_object('id', gen_random_uuid(), 'texto', 'B', 'imagem', jsonb_build_object('id', gen_random_uuid(), 'descricao', 'x')),
                                           jsonb_build_object('id', gen_random_uuid(), 'texto', 'C', 'imagem', jsonb_build_object('id', gen_random_uuid(), 'descricao', 'x')),
                                           jsonb_build_object('id', gen_random_uuid(), 'texto', 'D', 'imagem', jsonb_build_object('id', gen_random_uuid(), 'descricao', 'x')),
                                           jsonb_build_object('id', gen_random_uuid(), 'texto', 'E', 'imagem', jsonb_build_object('id', gen_random_uuid(), 'descricao', 'x')))))
           from generate_series(1, 7)))$c$, pg_temp.est('G1'))), 'limite_imagens', 'mais de 30 imagens: limite_imagens');

-- Nada pela metade: uma boa e uma ruim na mesma chamada não gravam nada.
create temp table ids4 as select pg_temp.pend('ADM', 'G1') as boa;
create temp table antes as select pg_temp.n_imagens() as imgs, pg_temp.n_pend() as pend;
select is(pg_temp.tenta('ADM', format($c$select public.salvar_quiz(%L, pg_temp.payload(pg_temp.imgq(%L::uuid, 'boa'), pg_temp.imgq(gen_random_uuid(), 'ruim')))$c$, pg_temp.est('G1'), (select boa from ids4))), 'imagem_nao_encontrada', 'uma boa e uma que não existe: recusa tudo');
select is((select pg_temp.n_imagens() = imgs and pg_temp.n_pend() = pend from antes), true, 'e nada mudou: a boa continua na espera e as imagens salvas continuam as mesmas');

-- Formato antigo: sem a chave `imagem` ----------------------------------------------------------------------------------------------------------
select lives_ok($$ select pg_temp.salvar_como('ADM', 'G1', jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'enunciado', 'Sem imagem', 'explicacao', null, 'correta_id', null,
                   'alternativas', jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'texto', 'A'), jsonb_build_object('id', gen_random_uuid(), 'texto', 'B'))))) $$, 'o formato antigo (sem imagem) continua valendo');
select is(pg_temp.n_imagens(), 0::bigint, 'e, sem citar, apaga as imagens que existiam');

-- I7 parcial: quiz PUBLICADO não aceita imagem ------------------------------------------------------------------------------------------------
select is(pg_temp.tenta('ADM', format($c$select public.salvar_quiz(%L, pg_temp.payload(pg_temp.imgq(%L::uuid, 'x'), null))$c$, pg_temp.est('G2'), (select boa from ids4))), 'quiz_publicado', 'quiz publicado: salvar com imagem é recusado');

select * from finish();
rollback;
