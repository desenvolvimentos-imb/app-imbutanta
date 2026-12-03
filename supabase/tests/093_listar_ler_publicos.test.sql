-- T007 (feature 008): o que as funções públicas DEVOLVEM ao visitante (contracts/banco-rpc.md §3):
-- colunas exatas (nada de ministério, situação, validade, fixado, marcação "público" ou autor), ordem,
-- limite máximo (anti-abuso: mesmo chamando a API direto, não se leva a tabela inteira), trecho e id nulo.
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

\ir fixtures/informativos_matriz.inc
\ir fixtures/informativos_publicos.inc

-- Colunas EXATAS (pelo catálogo): o que não está aqui não sai para o visitante ------------------------------------------
select is(pg_get_function_result('public.listar_informativos_publicos(integer)'::regprocedure),
          'TABLE(id uuid, titulo text, trecho text, publicado_em timestamp with time zone, imagem_alt text, imagem_versao timestamp with time zone)',
          'a lista devolve exatamente: id, titulo, trecho, publicado_em, imagem_alt, imagem_versao');
select is(pg_get_function_result('public.ler_informativo_publico(uuid)'::regprocedure),
          'TABLE(id uuid, titulo text, texto text, publicado_em timestamp with time zone, editado_em timestamp with time zone, imagem_alt text, imagem_versao timestamp with time zone)',
          'a leitura devolve exatamente: id, titulo, texto, publicado_em, editado_em, imagem_alt, imagem_versao');
select doesnt_match(pg_get_function_result('public.listar_informativos_publicos(integer)'::regprocedure),
              '(ministerio|situacao|validade|fixado|publico|criado_por)'::text,
              'a lista não tem ministério, situação, validade, fixado, público nem autor'::text);
select doesnt_match(pg_get_function_result('public.ler_informativo_publico(uuid)'::regprocedure),
              '(ministerio|situacao|validade|fixado|publico|criado_por)'::text,
              'a leitura não tem ministério, situação, validade, fixado, público nem autor'::text);

-- O conteúdo sai sem alteração: título, texto, datas e a descrição da imagem ------------------------------------------------
-- (conteúdo conferido como dono do banco: aqui o que importa é o que a função devolve; QUEM pode chamar é do 092)
select is((select l.titulo || '|' || l.texto || '|' || l.publicado_em::text || '|' || l.editado_em::text || '|' || l.imagem_alt
             from public.ler_informativo_publico(pg_temp.pub('P1')) l),
          (select i.titulo || '|' || i.texto || '|' || i.publicado_em::text || '|' || i.editado_em::text || '|' || i.imagem_alt
             from public.informativos i where i.id = pg_temp.pub('P1')),
          'a leitura devolve título, texto, datas e descrição da imagem sem alteração');

-- id nulo e inexistente: zero linhas (nunca erro) ----------------------------------------------------------------------------
select pg_temp.como('ANO');
select is((select count(*) from public.ler_informativo_publico(null)), 0::bigint, 'ler com id nulo: zero linhas');
select is((select count(*) from public.ler_informativo_publico('00000000-0000-0000-0000-000000000000')), 0::bigint, 'ler com id inexistente: zero linhas');
reset role;

-- Trecho: no máximo 400 caracteres (o corte final de ~160 é do app) ---------------------------------------------------------
update public.informativos set texto = repeat('palavra ', 200) where id = pg_temp.pub('P1');
select pg_temp.como('ANO');
select is((select char_length(trecho) from public.listar_informativos_publicos(10) where id = pg_temp.pub('P1')), 400, 'o trecho tem 400 caracteres no máximo');
select is((select char_length(texto) from public.ler_informativo_publico(pg_temp.pub('P1'))), 1600, 'a leitura devolve o texto inteiro, não o trecho');
reset role;

-- Desempate estável: dois públicos com a MESMA data de publicação saem por id crescente ------------------------------------
insert into public.informativos (id, titulo, texto, situacao, publico, publicado_em) values
  ('00000000-0000-0000-0000-0000000e0002', 'Empate B', 'Texto.', 'publicado', true, '2026-12-09 12:00+00'),
  ('00000000-0000-0000-0000-0000000e0001', 'Empate A', 'Texto.', 'publicado', true, '2026-12-09 12:00+00');
select pg_temp.como('ANO');
select is((select string_agg(titulo, ',' order by ord) from public.listar_informativos_publicos(2) with ordinality as l (id, titulo, trecho, pub, alt, ver, ord)),
          'Informativo P2,Empate A',
          'fixado primeiro; depois o mais recente, e o desempate é pelo id crescente');
select is((select string_agg(titulo, ',' order by ord) from public.listar_informativos_publicos(4) with ordinality as l (id, titulo, trecho, pub, alt, ver, ord)),
          'Informativo P2,Empate A,Empate B,Informativo P3',
          'o empate sai sempre na mesma ordem');
reset role;

-- Limite: nulo -> 10, menor que 1 -> 1, enorme -> no máximo 101 (A11). Usa 110 públicos criados nesta transação ---------------
insert into public.informativos (titulo, texto, situacao, publico, publicado_em)
select 'Em massa ' || n, 'Texto.', 'publicado', true, '2026-11-01 12:00+00'::timestamptz + (n || ' minutes')::interval
  from generate_series(1, 110) n;
select pg_temp.como('ANO');
select is((select count(*) from public.listar_informativos_publicos(null)), 10::bigint, 'p_limite nulo: 10 itens');
select is((select count(*) from public.listar_informativos_publicos(0)), 1::bigint, 'p_limite 0: sobe para 1');
select is((select count(*) from public.listar_informativos_publicos(-5)), 1::bigint, 'p_limite negativo: sobe para 1');
select is((select count(*) from public.listar_informativos_publicos(5)), 5::bigint, 'p_limite 5: 5 itens');
select is((select count(*) from public.listar_informativos_publicos(10000)), 101::bigint, 'A11: p_limite enorme devolve no máximo 101 itens');
reset role;

select * from finish();
rollback;
