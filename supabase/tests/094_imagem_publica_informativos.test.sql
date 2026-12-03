-- T024 (feature 008): a IMAGEM pública (contracts/banco-rpc.md §3.3). Para os 4 atores e os 14 recursos, só
-- P1, P3 e P4 (públicos COM imagem) entregam bytes; o resto devolve nulo, sem erro. O papel de quem pede
-- não muda nada. Relógio fixo: hoje = 2026-12-10.
begin;
create extension if not exists pgtap with schema extensions;
select plan(66);

\ir fixtures/informativos_matriz.inc
\ir fixtures/informativos_publicos.inc

select ok(pg_temp.massa_publica_ok(), 'a massa existe: 12 informativos, 9 imagens, D1 excluído e N1 inexistente');

-- Matriz: 4 atores x 12 recursos (D1 e N1 não têm imagem por construção) x tamanho 'leitura'.
-- 'v' = devolve bytes JPEG; 'x' = nulo.
select is(
  case when pg_temp.bytes_imagem_publica(a.ator, r.codigo, 'leitura') is null then 'x'
       when substring(pg_temp.bytes_imagem_publica(a.ator, r.codigo, 'leitura') from 1 for 2) = '\xffd8'::bytea then 'v'
       else '?' end,
  case when r.codigo in ('P1', 'P3', 'P4') then 'v' else 'x' end,
  a.ator || ' pede a imagem de ' || r.codigo || ': ' || case when r.codigo in ('P1', 'P3', 'P4') then 'bytes JPEG' else 'nulo' end)
  from unnest(array['ANO', 'NM', 'ADM', 'PEN']) as a (ator)
  cross join unnest(array['P1','P2','P3','P4','R1','R2','G1','A1','V1','X1','X2','XA','D1','N1']) as r (codigo)
 order by a.ator, r.codigo;

-- Tamanhos: a leitura é MAIOR que a miniatura, e cada um devolve os bytes do tamanho pedido.
select ok(length(pg_temp.bytes_imagem_publica('ANO', 'P1', 'leitura')) > length(pg_temp.bytes_imagem_publica('ANO', 'P1', 'miniatura')),
          'a leitura é maior que a miniatura (cada tamanho devolve os próprios bytes)');
select is(pg_temp.bytes_imagem_publica('ANO', 'P1', 'miniatura'),
          (select m.miniatura from public.imagens_informativo m where m.informativo_id = pg_temp.pub('P1')),
          'a miniatura devolvida é exatamente a gravada');
select is(pg_temp.bytes_imagem_publica('ANO', 'P1', 'leitura'),
          (select m.leitura from public.imagens_informativo m where m.informativo_id = pg_temp.pub('P1')),
          'a leitura devolvida é exatamente a gravada');

-- Tamanho inválido e id nulo: nulo (nunca erro), mesmo para um público com imagem
select is(pg_temp.bytes_imagem_publica('ANO', 'P1', null), null::bytea, 'tamanho nulo: nulo');
select is(pg_temp.bytes_imagem_publica('ANO', 'P1', ''), null::bytea, 'tamanho vazio: nulo');
select is(pg_temp.bytes_imagem_publica('ANO', 'P1', 'original'), null::bytea, 'tamanho "original": nulo');
select pg_temp.como('ANO');
select is(public.ler_imagem_informativo_publica(null, 'leitura')::bytea, null::bytea, 'id nulo: nulo');
reset role;

-- Excluir um público (T8): a imagem deixa de existir
delete from public.informativos where id = pg_temp.pub('P4');
select is(pg_temp.bytes_imagem_publica('ANO', 'P4', 'leitura'), null::bytea, 'depois de excluir P4, a imagem não sai mais');
select is(pg_temp.bytes_imagem_publica('ANO', 'P1', 'leitura') is not null, true, 'controle positivo: a imagem de P1 segue saindo');

select * from finish();
rollback;
