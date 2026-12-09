-- 145 (feature 016, I8): as imagens NÃO revelam o gabarito (RF-023). Varredura do catálogo: as colunas das duas tabelas de imagem
-- são exatamente as esperadas (uma coluna nova, como `correta`, derruba este teste), nenhuma função de imagem lê o gabarito, o id da
-- imagem nasce aleatório no banco (não é derivado do id da alternativa) e o leitor recebe a MESMA forma de metadados para a
-- alternativa correta e para as demais. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

\ir fixtures/quiz_matriz.inc

create function pg_temp.jpg_i() returns bytea language sql immutable as $$ select '\xffd8ffe000104a46494600'::bytea $$;

select ok(pg_temp.massa_quiz_ok(), 'a massa de teste do quiz existe');

-- Colunas: nenhuma pode carregar o gabarito.
select is((select string_agg(column_name, ',' order by column_name) from information_schema.columns
            where table_schema = 'public' and table_name = 'imagens_quiz'),
          'alternativa_id,altura,criado_em,descricao,id,largura,leitura,miniatura,pergunta_id,quiz_id',
          'imagens_quiz tem só as colunas esperadas (nenhuma de gabarito)');
select is((select string_agg(column_name, ',' order by column_name) from information_schema.columns
            where table_schema = 'public' and table_name = 'imagens_pendentes_quiz'),
          'altura,criado_em,criado_por,id,largura,leitura,miniatura',
          'imagens_pendentes_quiz tem só as colunas esperadas');
select is((select count(*) from information_schema.columns where table_schema = 'public' and table_name in ('imagens_quiz', 'imagens_pendentes_quiz')
              and column_name ~* '(corret|gabarit|certa|resposta)'), 0::bigint, 'nenhum nome de coluna fala em resposta certa');

-- Chaves: a imagem não aponta para o gabarito.
select is((select count(*) from pg_constraint c where c.contype = 'f' and c.conrelid in ('public.imagens_quiz'::regclass, 'public.imagens_pendentes_quiz'::regclass)
              and c.confrelid = 'public.gabaritos_quiz'::regclass), 0::bigint, 'nenhuma chave estrangeira das imagens aponta para gabaritos_quiz');

-- Funções: nenhuma menciona o gabarito (o corpo é o que roda).
select is((select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('ler_imagem_quiz', 'guardar_imagem_pendente_quiz', 'ler_imagem_citada_quiz')
              and p.prosrc ~* '(gabarit|corret|certa)'), 0::bigint, 'as funções de imagem não mencionam nem leem o gabarito');
select is((select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('ler_imagem_quiz', 'guardar_imagem_pendente_quiz', 'ler_imagem_citada_quiz')), 3::bigint, 'controle positivo: as 3 funções existem e foram varridas');
select is((select pg_get_expr(d.adbin, d.adrelid) from pg_attrdef d join pg_attribute a on a.attrelid = d.adrelid and a.attnum = d.adnum
            where d.adrelid = 'public.imagens_quiz'::regclass and a.attname = 'id'), 'gen_random_uuid()', 'o id da imagem nasce aleatório no banco');

-- A mesma forma para a correta e as demais.
insert into public.imagens_quiz (quiz_id, pergunta_id, alternativa_id, descricao, largura, altura, leitura, miniatura)
select pg_temp.quiz('QG2'), pg_temp.pergunta('QG2', 1), pg_temp.alt('QG2', 1, m), 'Quadro ' || m, 800, 600, pg_temp.jpg_i(), pg_temp.jpg_i() from generate_series(1, 3) m;
select is((select count(*) from public.imagens_quiz i where i.alternativa_id is not null and i.id in (select id from public.alternativas_quiz)), 0::bigint, 'nenhum id de imagem é igual a um id de alternativa');
create function pg_temp.chaves(p_alt integer) returns text language sql as $$
  select string_agg(k, ',' order by k) from jsonb_object_keys((
    select to_jsonb(r) from (select id, quiz_id, pergunta_id, alternativa_id, descricao, largura, altura from public.imagens_quiz where alternativa_id = pg_temp.alt('QG2', 1, p_alt)) r)) k
$$;
select is(pg_temp.chaves(2), pg_temp.chaves(1), 'metadados da alternativa correta (2) e da errada (1): as mesmas chaves');
create function pg_temp.dim(p_alt integer) returns text language sql as $$
  select largura || 'x' || altura || ':' || char_length(descricao) from public.imagens_quiz where alternativa_id = pg_temp.alt('QG2', 1, p_alt)
$$;
select is(pg_temp.dim(2) = pg_temp.dim(1), true, 'e nada além do conteúdo da imagem as distingue neste teste (dimensões e tamanho do texto iguais)');
select is((select count(*) from public.gabaritos_quiz where pergunta_id = pg_temp.pergunta('QG2', 1) and alternativa_id = pg_temp.alt('QG2', 1, 2)), 1::bigint, 'controle positivo: a alternativa 2 é mesmo a correta da massa');

select * from finish();
rollback;
