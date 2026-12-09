-- T006: as RESTRIÇÕES das tabelas de estudos (feature 010), testadas como dono do banco (é ele quem pode
-- gravar direto; a RLS e as funções têm testes próprios). Cada restrição precisa RECUSAR o dado ruim e o
-- teste confere o código do erro: 23514 = restrição de checagem, 23505 = valor repetido, P0001 = gatilho.
-- Relógio fixo: hoje = 2026-12-10.
begin;
create extension if not exists pgtap with schema extensions;
select plan(55);

\ir fixtures/estudos_matriz.inc

select ok(pg_temp.massa_ok(), 'a massa de teste existe');

-- Escopo imutável (E13) ------------------------------------------------------------------------------------------------------------
select throws_ok(
  format($$update public.estudos set ministerio_id = %L where id = %L$$, pg_temp.mi('Y'), pg_temp.est('X2')),
  'P0001', 'escopo_imutavel', 'o gatilho recusa mudar o escopo, até para o dono do banco');
select throws_ok(
  format($$update public.estudos set ministerio_id = null where id = %L$$, pg_temp.est('X2')),
  'P0001', 'escopo_imutavel', 'o gatilho recusa também tornar o estudo geral');
select lives_ok(
  format($$update public.estudos set titulo = 'Estudo X2 (novo título)' where id = %L$$, pg_temp.est('X2')),
  'mudar o título continua permitido');

-- Data de publicação -------------------------------------------------------------------------------------------------------------
select throws_ok(
  format($$update public.estudos set publicado_em = null where id = %L$$, pg_temp.est('G2')),
  '23514', null, 'publicado sem data de publicação é recusado');
select throws_ok(
  format($$update public.estudos set publicado_em = null where id = %L$$, pg_temp.est('G3')),
  '23514', null, 'arquivado sem data de publicação é recusado');
select lives_ok(
  format($$update public.estudos set situacao = 'rascunho' where id = %L$$, pg_temp.est('X2')),
  'rascunho que JÁ foi publicado (despublicado) mantém a data e é aceito');
select lives_ok(
  format($$insert into public.estudos (titulo, resumo) values ('Novo rascunho', 'Resumo') $$),
  'rascunho nunca publicado, sem data, é aceito');

-- Capa copiada no estudo -----------------------------------------------------------------------------------------------------------
select throws_ok(
  format($$update public.estudos set capa_id = gen_random_uuid() where id = %L$$, pg_temp.est('G3')),
  '23514', null, 'capa_id sem capa_alt é recusado');
select throws_ok(
  format($$update public.estudos set capa_alt = 'Descrição' where id = %L$$, pg_temp.est('G3')),
  '23514', null, 'capa_alt sem capa_id é recusado');

-- Título e resumo --------------------------------------------------------------------------------------------------------------
select throws_ok($$insert into public.estudos (titulo, resumo) values ('   ', 'Resumo')$$, '23514', null, 'título só com espaços é recusado');
select throws_ok(format($$insert into public.estudos (titulo, resumo) values (%L, 'Resumo')$$, repeat('a', 121)), '23514', null, 'título com 121 caracteres é recusado');
select throws_ok($$insert into public.estudos (titulo, resumo) values ('Título', '')$$, '23514', null, 'resumo vazio é recusado');
select throws_ok(format($$insert into public.estudos (titulo, resumo) values ('Título', %L)$$, repeat('a', 301)), '23514', null, 'resumo com 301 caracteres é recusado');
select lives_ok(format($$insert into public.estudos (titulo, resumo) values (%L, %L)$$, repeat('a', 120), repeat('b', 300)), 'título de 120 e resumo de 300 são aceitos');

-- Blocos: restrições por tipo -----------------------------------------------------------------------------------------------------
select throws_ok(
  format($$insert into public.blocos_estudo (id, estudo_id, posicao, tipo) values (gen_random_uuid(), %L, 9, 'texto')$$, pg_temp.est('G3')),
  '23514', null, 'bloco de texto sem texto é recusado');
select throws_ok(
  format($$insert into public.blocos_estudo (id, estudo_id, posicao, tipo, texto, video_id) values (gen_random_uuid(), %L, 9, 'texto', 'Olá', 'AAAAAAAAAAA')$$, pg_temp.est('G3')),
  '23514', null, 'bloco de texto com video_id é recusado');
select throws_ok(
  format($$insert into public.blocos_estudo (id, estudo_id, posicao, tipo, texto) values (gen_random_uuid(), %L, 9, 'texto', '<script>alert(1)</script>')$$, pg_temp.est('G3')),
  '23514', null, 'bloco de texto com HTML é recusado');
select throws_ok(
  format($$insert into public.blocos_estudo (id, estudo_id, posicao, tipo, texto) values (gen_random_uuid(), %L, 9, 'texto', E'## \n**  **')$$, pg_temp.est('G3')),
  '23514', null, 'bloco de texto só com marcas de formatação (título vazio, negrito vazio) é recusado');
select throws_ok(
  format($$insert into public.blocos_estudo (id, estudo_id, posicao, tipo, video_id) values (gen_random_uuid(), %L, 9, 'video', 'AAAAAAAAAAA')$$, pg_temp.est('G3')),
  '23514', null, 'bloco de vídeo sem título é recusado');
select throws_ok(
  format($$insert into public.blocos_estudo (id, estudo_id, posicao, tipo, video_titulo) values (gen_random_uuid(), %L, 9, 'video', 'Título')$$, pg_temp.est('G3')),
  '23514', null, 'bloco de vídeo sem video_id é recusado');
select throws_ok(
  format($$insert into public.blocos_estudo (id, estudo_id, posicao, tipo, video_id, video_titulo) values (gen_random_uuid(), %L, 9, 'video', 'AAAAAAAAAA', 'Título')$$, pg_temp.est('G3')),
  '23514', null, 'video_id com 10 caracteres é recusado');
select throws_ok(
  format($$insert into public.blocos_estudo (id, estudo_id, posicao, tipo, video_id, video_titulo) values (gen_random_uuid(), %L, 9, 'video', 'AAAAAAAAAA!', 'Título')$$, pg_temp.est('G3')),
  '23514', null, 'video_id com caractere inválido é recusado');
select throws_ok(
  format($$insert into public.blocos_estudo (id, estudo_id, posicao, tipo, video_id, video_titulo) values (gen_random_uuid(), %L, 9, 'video', 'AAAAAAAAAAA', %L)$$, pg_temp.est('G3'), repeat('a', 101)),
  '23514', null, 'título de vídeo com 101 caracteres é recusado');
select throws_ok(
  format($$insert into public.blocos_estudo (id, estudo_id, posicao, tipo, texto) values (gen_random_uuid(), %L, 9, 'fotos', 'Texto')$$, pg_temp.est('G3')),
  '23514', null, 'bloco de fotos com texto é recusado');
select throws_ok(
  format($$insert into public.blocos_estudo (id, estudo_id, posicao, tipo, texto) values (gen_random_uuid(), %L, 0, 'texto', 'Olá')$$, pg_temp.est('G3')),
  '23514', null, 'posição 0 é recusada');
select throws_ok(
  format($$insert into public.blocos_estudo (id, estudo_id, posicao, tipo, texto) values (gen_random_uuid(), %L, 1, 'texto', 'Olá')$$, pg_temp.est('G3')),
  '23505', null, 'posição repetida no mesmo estudo é recusada');
select lives_ok(
  format($$insert into public.blocos_estudo (id, estudo_id, posicao, tipo, video_id, video_titulo) values (gen_random_uuid(), %L, 9, 'video', 'a-_Z0123456', 'Vídeo válido')$$, pg_temp.est('G3')),
  'bloco de vídeo válido é aceito (identificador com letras, números, hífen e sublinhado)');

-- Imagens: restrições por papel -------------------------------------------------------------------------------------------------------
-- (G3 não tem capa; X3 já tem; o bloco 2 de G2 já tem 2 fotos)
select throws_ok(
  format($$insert into public.imagens_estudo (estudo_id, bloco_id, papel, descricao, largura, altura, leitura, miniatura) values (%L, %L, 'capa', 'Desc', 1, 1, pg_temp.jpeg(), pg_temp.jpeg())$$, pg_temp.est('G3'), pg_temp.bloco('G3', 1)),
  '23514', null, 'capa ligada a um bloco é recusada');
select throws_ok(
  format($$insert into public.imagens_estudo (estudo_id, papel, descricao, largura, altura, leitura) values (%L, 'capa', 'Desc', 1, 1, pg_temp.jpeg())$$, pg_temp.est('G3')),
  '23514', null, 'capa sem miniatura é recusada');
select throws_ok(
  format($$insert into public.imagens_estudo (estudo_id, papel, largura, altura, leitura, miniatura) values (%L, 'capa', 1, 1, pg_temp.jpeg(), pg_temp.jpeg())$$, pg_temp.est('G3')),
  '23514', null, 'capa sem descrição é recusada');
select throws_ok(
  format($$insert into public.imagens_estudo (estudo_id, bloco_id, papel, posicao, largura, altura, leitura) values (%L, %L, 'foto', 5, 1, 1, pg_temp.jpeg())$$, pg_temp.est('G2'), pg_temp.bloco('G2', 2)),
  '23514', null, 'foto sem descrição é recusada');
select throws_ok(
  format($$insert into public.imagens_estudo (estudo_id, bloco_id, papel, posicao, descricao, largura, altura, leitura) values (%L, %L, 'foto', 5, '   ', 1, 1, pg_temp.jpeg())$$, pg_temp.est('G2'), pg_temp.bloco('G2', 2)),
  '23514', null, 'foto com descrição só de espaços é recusada');
select throws_ok(
  format($$insert into public.imagens_estudo (estudo_id, bloco_id, papel, posicao, descricao, largura, altura, leitura, miniatura) values (%L, %L, 'foto', 5, 'Desc', 1, 1, pg_temp.jpeg(), pg_temp.jpeg())$$, pg_temp.est('G2'), pg_temp.bloco('G2', 2)),
  '23514', null, 'foto com miniatura é recusada');
select throws_ok(
  format($$insert into public.imagens_estudo (estudo_id, papel, posicao, descricao, largura, altura, leitura) values (%L, 'foto', 5, 'Desc', 1, 1, pg_temp.jpeg())$$, pg_temp.est('G2')),
  '23514', null, 'foto sem bloco é recusada');
select throws_ok(
  format($$insert into public.imagens_estudo (estudo_id, bloco_id, papel, descricao, legenda, largura, altura, leitura) values (%L, %L, 'previa_video', 'Título', 'Legenda', 1, 1, pg_temp.jpeg())$$, pg_temp.est('X2'), pg_temp.bloco('X2', 1)),
  '23514', null, 'pré-visualização com legenda é recusada');
select throws_ok(
  format($$insert into public.imagens_estudo (estudo_id, bloco_id, papel, posicao, descricao, largura, altura, leitura) values (%L, %L, 'foto', 5, 'Desc', 1, 1, '\x89504e470d0a1a0a'::bytea)$$, pg_temp.est('G2'), pg_temp.bloco('G2', 2)),
  '23514', null, 'imagem que não é JPEG (assinatura errada) é recusada');
select throws_ok(
  format($$insert into public.imagens_estudo (estudo_id, bloco_id, papel, posicao, descricao, largura, altura, leitura) values (%L, %L, 'foto', 5, 'Desc', 1, 1, '\xffd8ff'::bytea || decode(repeat('00', 512000), 'hex'))$$, pg_temp.est('G2'), pg_temp.bloco('G2', 2)),
  '23514', null, 'foto acima de 500 KB é recusada');
select throws_ok(
  format($$insert into public.imagens_estudo (estudo_id, bloco_id, papel, descricao, largura, altura, leitura) values (%L, %L, 'previa_video', 'Título', 1, 1, '\xffd8ff'::bytea || decode(repeat('00', 153600), 'hex'))$$, pg_temp.est('X2'), pg_temp.bloco('X2', 1)),
  '23514', null, 'pré-visualização acima de 150 KB é recusada');
select throws_ok(
  format($$insert into public.imagens_estudo (estudo_id, papel, descricao, largura, altura, leitura, miniatura) values (%L, 'capa', 'Desc', 1, 1, pg_temp.jpeg(), '\xffd8ff'::bytea || decode(repeat('00', 61440), 'hex'))$$, pg_temp.est('G3')),
  '23514', null, 'miniatura acima de 60 KB é recusada');
select throws_ok(
  format($$insert into public.imagens_estudo (estudo_id, bloco_id, papel, posicao, descricao, largura, altura, leitura) values (%L, %L, 'foto', 5, 'Desc', 0, 1, pg_temp.jpeg())$$, pg_temp.est('G2'), pg_temp.bloco('G2', 2)),
  '23514', null, 'largura 0 é recusada');
select throws_ok(
  format($$insert into public.imagens_estudo (estudo_id, bloco_id, papel, posicao, descricao, largura, altura, leitura) values (%L, %L, 'foto', 5, 'Desc', 1, 4001, pg_temp.jpeg())$$, pg_temp.est('G2'), pg_temp.bloco('G2', 2)),
  '23514', null, 'altura 4001 é recusada');

-- Imagens: únicos ------------------------------------------------------------------------------------------------------------------
select throws_ok(
  format($$insert into public.imagens_estudo (estudo_id, papel, descricao, largura, altura, leitura, miniatura) values (%L, 'capa', 'Outra capa', 1, 1, pg_temp.jpeg(), pg_temp.jpeg())$$, pg_temp.est('X3')),
  '23505', null, 'segunda capa no mesmo estudo é recusada');
select throws_ok(
  format($$insert into public.imagens_estudo (estudo_id, bloco_id, papel, descricao, largura, altura, leitura) values (%L, %L, 'previa_video', 'Título', 1, 1, pg_temp.jpeg())$$, pg_temp.est('X2'), pg_temp.bloco('X2', 2)),
  '23505', null, 'segunda pré-visualização no mesmo bloco é recusada');
select throws_ok(
  format($$insert into public.imagens_estudo (estudo_id, bloco_id, papel, posicao, descricao, largura, altura, leitura) values (%L, %L, 'foto', 1, 'Desc', 1, 1, pg_temp.jpeg())$$, pg_temp.est('G2'), pg_temp.bloco('G2', 2)),
  '23505', null, 'posição repetida de foto no mesmo bloco é recusada');

-- Área de espera ------------------------------------------------------------------------------------------------------------------
select throws_ok(
  format($$insert into public.imagens_pendentes_estudo (criado_por, papel, largura, altura, leitura) values (%L, 'foto', 1, 1, '\x89504e470d0a1a0a'::bytea)$$, pg_temp.ator('ADM')),
  '23514', null, 'pendente que não é JPEG é recusada');
select throws_ok(
  format($$insert into public.imagens_pendentes_estudo (criado_por, papel, largura, altura, leitura) values (%L, 'capa', 1, 1, pg_temp.jpeg())$$, pg_temp.ator('ADM')),
  '23514', null, 'pendente de capa sem miniatura é recusada');
select lives_ok(
  format($$insert into public.imagens_pendentes_estudo (criado_por, papel, largura, altura, leitura) values (%L, 'foto', 1, 1, pg_temp.jpeg())$$, pg_temp.ator('ADM')),
  'pendente de foto válida é aceita');

-- Cascata e autor -----------------------------------------------------------------------------------------------------------------
delete from public.blocos_estudo where id = pg_temp.bloco('X2', 2);
select is((select count(*) from public.imagens_estudo where id = pg_temp.img('X2', 1)), 0::bigint,
  'apagar o bloco de vídeo apaga a sua pré-visualização');

delete from public.estudos where id = pg_temp.est('G2');
select is((select count(*) from public.blocos_estudo where estudo_id = pg_temp.est('G2'))
        + (select count(*) from public.imagens_estudo where estudo_id = pg_temp.est('G2')), 0::bigint,
  'apagar o estudo apaga blocos, capa e fotos');

update public.estudos set criado_por = pg_temp.ator('NM') where id = pg_temp.est('X3');
delete from auth.users where id = pg_temp.ator('NM');
select is((select criado_por from public.estudos where id = pg_temp.est('X3')), null::uuid,
  'E19: excluir a conta de quem criou deixa criado_por nulo');
select is((select count(*) from public.estudos where id = pg_temp.est('X3')), 1::bigint,
  'E19: ...e o estudo permanece');

-- CS-010: nada de "quem leu" -------------------------------------------------------------------------------------------------------
select is((select array_agg(c.relname::text order by c.relname)
             from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm') and c.relname ~ 'estudo'
              and c.relname <> 'estudos_leitura'
              -- Feature 017: conclusão é marca da própria pessoa (só ela lê), não "quem leu"; testada em 147-153.
              and c.relname not in ('conclusoes_estudo', 'estudos_com_progresso')),
          array['blocos_estudo', 'estudos', 'imagens_estudo', 'imagens_pendentes_estudo'],
  'CS-010: as tabelas de estudos são exatamente as quatro esperadas (nenhuma de leituras)');
select is((select count(*) from information_schema.columns
            where table_schema = 'public'
              and table_name in ('blocos_estudo', 'estudos', 'imagens_estudo', 'imagens_pendentes_estudo', 'estudos_leitura')
              and column_name ~* '(leitor|leu|lido|visualiz|assist)'), 0::bigint,
  'CS-010: nenhuma coluna guarda leitor, leitura ou visualização');
select is((select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relname in ('blocos_estudo', 'estudos', 'imagens_estudo', 'imagens_pendentes_estudo')
              and c.relrowsecurity), 4::bigint, 'a RLS está ligada nas quatro tabelas');

select * from finish();
rollback;
