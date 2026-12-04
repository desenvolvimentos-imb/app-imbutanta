-- T018: quem LÊ cada estudo (feature 010), pela tabela `estudos`, pela visão `estudos_leitura`, pelos blocos e pelas
-- imagens. As quatro superfícies têm de dar o MESMO mapa dos 13 atores: quem vê o estudo vê blocos e imagens, e quem
-- não vê não vê NADA dele. Resultado esperado = matriz §3 (contracts/matriz-permissoes.md), escrito antes do código.
-- Todo "x" tem controle positivo (a mesma consulta, como um ator que vê, dá "v": a massa existe).
-- Relógio fixo pela massa: hoje = 2026-12-10 (São Paulo).
begin;
create extension if not exists pgtap with schema extensions;
select plan(58);

\ir fixtures/estudos_matriz.inc

-- Consulta que conta as linhas de UMA superfície para UM estudo (usada por pg_temp.mapa).
create function pg_temp.q(p_cod text, p_sup text) returns text language sql immutable as $$
  select format('select count(*) from public.%s where %s = %L',
                case p_sup when 'estudos' then 'estudos' when 'visao' then 'estudos_leitura'
                           when 'blocos' then 'blocos_estudo' else 'imagens_estudo' end,
                case when p_sup in ('estudos', 'visao') then 'id' else 'estudo_id' end,
                pg_temp.est(p_cod))
$$;

select ok(pg_temp.massa_ok(), 'a massa de teste existe');

select is(pg_temp.mapa(pg_temp.q('G1', 'estudos')), pg_temp.esperado('ADM'), 'G1: quem lê, pelo mapa de 13 atores (a tabela estudos)');
select is(pg_temp.mapa(pg_temp.q('G1', 'visao')), pg_temp.esperado('ADM'), 'G1: quem lê, pelo mapa de 13 atores (a visão estudos_leitura)');
select is(pg_temp.mapa(pg_temp.q('G1', 'blocos')), pg_temp.esperado('ADM'), 'G1: quem lê, pelo mapa de 13 atores (os blocos)');
select is(pg_temp.mapa(pg_temp.q('G1', 'imagens')), pg_temp.esperado('ADM'), 'G1: quem lê, pelo mapa de 13 atores (as imagens)');
select is(pg_temp.mapa(pg_temp.q('G2', 'estudos')), pg_temp.esperado('ADM LX LY LXY PX REB EXP ENT NM PY'), 'G2: quem lê, pelo mapa de 13 atores (a tabela estudos)');
select is(pg_temp.mapa(pg_temp.q('G2', 'visao')), pg_temp.esperado('ADM LX LY LXY PX REB EXP ENT NM PY'), 'G2: quem lê, pelo mapa de 13 atores (a visão estudos_leitura)');
select is(pg_temp.mapa(pg_temp.q('G2', 'blocos')), pg_temp.esperado('ADM LX LY LXY PX REB EXP ENT NM PY'), 'G2: quem lê, pelo mapa de 13 atores (os blocos)');
select is(pg_temp.mapa(pg_temp.q('G2', 'imagens')), pg_temp.esperado('ADM LX LY LXY PX REB EXP ENT NM PY'), 'G2: quem lê, pelo mapa de 13 atores (as imagens)');
select is(pg_temp.mapa(pg_temp.q('G3', 'estudos')), pg_temp.esperado('ADM LX LY LXY PX REB EXP ENT NM PY'), 'G3: quem lê, pelo mapa de 13 atores (a tabela estudos)');
select is(pg_temp.mapa(pg_temp.q('G3', 'visao')), pg_temp.esperado('ADM LX LY LXY PX REB EXP ENT NM PY'), 'G3: quem lê, pelo mapa de 13 atores (a visão estudos_leitura)');
select is(pg_temp.mapa(pg_temp.q('G3', 'blocos')), pg_temp.esperado('ADM LX LY LXY PX REB EXP ENT NM PY'), 'G3: quem lê, pelo mapa de 13 atores (os blocos)');
select is(pg_temp.mapa(pg_temp.q('X1', 'estudos')), pg_temp.esperado('ADM LX LXY'), 'X1: quem lê, pelo mapa de 13 atores (a tabela estudos)');
select is(pg_temp.mapa(pg_temp.q('X1', 'visao')), pg_temp.esperado('ADM LX LXY'), 'X1: quem lê, pelo mapa de 13 atores (a visão estudos_leitura)');
select is(pg_temp.mapa(pg_temp.q('X1', 'blocos')), pg_temp.esperado('ADM LX LXY'), 'X1: quem lê, pelo mapa de 13 atores (os blocos)');
select is(pg_temp.mapa(pg_temp.q('X1', 'imagens')), pg_temp.esperado('ADM LX LXY'), 'X1: quem lê, pelo mapa de 13 atores (as imagens)');
select is(pg_temp.mapa(pg_temp.q('X2', 'estudos')), pg_temp.esperado('ADM LX LXY PX REB ENT'), 'X2: quem lê, pelo mapa de 13 atores (a tabela estudos)');
select is(pg_temp.mapa(pg_temp.q('X2', 'visao')), pg_temp.esperado('ADM LX LXY PX REB ENT'), 'X2: quem lê, pelo mapa de 13 atores (a visão estudos_leitura)');
select is(pg_temp.mapa(pg_temp.q('X2', 'blocos')), pg_temp.esperado('ADM LX LXY PX REB ENT'), 'X2: quem lê, pelo mapa de 13 atores (os blocos)');
select is(pg_temp.mapa(pg_temp.q('X2', 'imagens')), pg_temp.esperado('ADM LX LXY PX REB ENT'), 'X2: quem lê, pelo mapa de 13 atores (as imagens)');
select is(pg_temp.mapa(pg_temp.q('X3', 'estudos')), pg_temp.esperado('ADM LX LXY PX REB ENT'), 'X3: quem lê, pelo mapa de 13 atores (a tabela estudos)');
select is(pg_temp.mapa(pg_temp.q('X3', 'visao')), pg_temp.esperado('ADM LX LXY PX REB ENT'), 'X3: quem lê, pelo mapa de 13 atores (a visão estudos_leitura)');
select is(pg_temp.mapa(pg_temp.q('X3', 'blocos')), pg_temp.esperado('ADM LX LXY PX REB ENT'), 'X3: quem lê, pelo mapa de 13 atores (os blocos)');
select is(pg_temp.mapa(pg_temp.q('X3', 'imagens')), pg_temp.esperado('ADM LX LXY PX REB ENT'), 'X3: quem lê, pelo mapa de 13 atores (as imagens)');
select is(pg_temp.mapa(pg_temp.q('Y1', 'estudos')), pg_temp.esperado('ADM LY LXY'), 'Y1: quem lê, pelo mapa de 13 atores (a tabela estudos)');
select is(pg_temp.mapa(pg_temp.q('Y1', 'visao')), pg_temp.esperado('ADM LY LXY'), 'Y1: quem lê, pelo mapa de 13 atores (a visão estudos_leitura)');
select is(pg_temp.mapa(pg_temp.q('Y1', 'blocos')), pg_temp.esperado('ADM LY LXY'), 'Y1: quem lê, pelo mapa de 13 atores (os blocos)');
select is(pg_temp.mapa(pg_temp.q('Y2', 'estudos')), pg_temp.esperado('ADM LY LXY PY'), 'Y2: quem lê, pelo mapa de 13 atores (a tabela estudos)');
select is(pg_temp.mapa(pg_temp.q('Y2', 'visao')), pg_temp.esperado('ADM LY LXY PY'), 'Y2: quem lê, pelo mapa de 13 atores (a visão estudos_leitura)');
select is(pg_temp.mapa(pg_temp.q('Y2', 'blocos')), pg_temp.esperado('ADM LY LXY PY'), 'Y2: quem lê, pelo mapa de 13 atores (os blocos)');
select is(pg_temp.mapa(pg_temp.q('Y2', 'imagens')), pg_temp.esperado('ADM LY LXY PY'), 'Y2: quem lê, pelo mapa de 13 atores (as imagens)');
select is(pg_temp.mapa(pg_temp.q('Z1', 'estudos')), pg_temp.esperado('ADM'), 'Z1: quem lê, pelo mapa de 13 atores (a tabela estudos)');
select is(pg_temp.mapa(pg_temp.q('Z1', 'visao')), pg_temp.esperado('ADM'), 'Z1: quem lê, pelo mapa de 13 atores (a visão estudos_leitura)');
select is(pg_temp.mapa(pg_temp.q('Z1', 'blocos')), pg_temp.esperado('ADM'), 'Z1: quem lê, pelo mapa de 13 atores (os blocos)');
select is(pg_temp.mapa(pg_temp.q('Z3', 'estudos')), pg_temp.esperado('ADM'), 'Z3: quem lê, pelo mapa de 13 atores (a tabela estudos)');
select is(pg_temp.mapa(pg_temp.q('Z3', 'visao')), pg_temp.esperado('ADM'), 'Z3: quem lê, pelo mapa de 13 atores (a visão estudos_leitura)');
select is(pg_temp.mapa(pg_temp.q('Z3', 'blocos')), pg_temp.esperado('ADM'), 'Z3: quem lê, pelo mapa de 13 atores (os blocos)');
select is(pg_temp.mapa(pg_temp.q('Z1', 'estudos'), array['PZ','LZ']), 'PZ:x LZ:x', 'Z1: PZ e LZ (a tabela estudos)');
select is(pg_temp.mapa(pg_temp.q('Z1', 'visao'), array['PZ','LZ']), 'PZ:x LZ:x', 'Z1: PZ e LZ (a visão estudos_leitura)');
select is(pg_temp.mapa(pg_temp.q('Z1', 'blocos'), array['PZ','LZ']), 'PZ:x LZ:x', 'Z1: PZ e LZ (os blocos)');
select is(pg_temp.mapa(pg_temp.q('Z3', 'estudos'), array['PZ','LZ']), 'PZ:v LZ:v', 'Z3: PZ e LZ (a tabela estudos)');
select is(pg_temp.mapa(pg_temp.q('Z3', 'visao'), array['PZ','LZ']), 'PZ:v LZ:v', 'Z3: PZ e LZ (a visão estudos_leitura)');
select is(pg_temp.mapa(pg_temp.q('Z3', 'blocos'), array['PZ','LZ']), 'PZ:v LZ:v', 'Z3: PZ e LZ (os blocos)');

-- imagens_pendentes_estudo: ninguém lê (nem o dono da linha), nem o visitante ---------------------------------
insert into public.imagens_pendentes_estudo (id, criado_por, papel, largura, altura, leitura)
values ('00000000-0000-0000-0000-0000000000aa', pg_temp.ator('ADM'), 'foto', 1, 1, pg_temp.jpeg());
select is((select count(*) from public.imagens_pendentes_estudo), 1::bigint, 'controle positivo: a pendente existe (dono do banco)');
select is(pg_temp.mapa('select count(*) from public.imagens_pendentes_estudo'),
          pg_temp.esperado(''), 'imagens_pendentes_estudo: nenhum dos 13 atores lê (nem o ADM que enviou)');

-- O visitante (ANO) recebe permissão negada do banco em TODOS os objetos ---------------------------------------
select is(pg_temp.tenta('ANO', 'select count(*) from public.estudos'), 'negado_banco', 'ANO: estudos negado');
select is(pg_temp.tenta('ANO', 'select count(*) from public.estudos_leitura'), 'negado_banco', 'ANO: estudos_leitura negado');
select is(pg_temp.tenta('ANO', 'select count(*) from public.blocos_estudo'), 'negado_banco', 'ANO: blocos_estudo negado');
select is(pg_temp.tenta('ANO', 'select count(*) from public.imagens_estudo'), 'negado_banco', 'ANO: imagens_estudo negado');
select is(pg_temp.tenta('ANO', 'select count(*) from public.imagens_pendentes_estudo'), 'negado_banco', 'ANO: imagens_pendentes_estudo negado');
select is(pg_temp.tenta('ANO', format('select public.pode_ler_estudo(null, %L)', 'publicado')), 'negado_banco', 'ANO: pode_ler_estudo negada');

-- Quem está logado não escreve direto em nada (só as funções da escrita virão depois) ---------------------------
select is(pg_temp.tenta('ADM', format($$update public.estudos set titulo = 'x' where id = %L$$, pg_temp.est('G2'))), 'negado_banco', 'nem o ADM atualiza a tabela direto');
select is(pg_temp.tenta('ADM', format($$delete from public.estudos where id = %L$$, pg_temp.est('G2'))), 'negado_banco', 'nem o ADM exclui direto');
select is(pg_temp.tenta('LX', $$insert into public.estudos (titulo, resumo) values ('t', 'r')$$), 'negado_banco', 'nem o líder insere direto');

-- ler_imagem_estudo (bytes em binário puro): segue a mesma regra de leitura, sem revelar nada ---------------------
select is(pg_temp.mapa(format($$select count(*) from (select public.ler_imagem_estudo(%L, %L, 'leitura') as b) t where b is not null$$,
                              pg_temp.est('X2'), pg_temp.img('X2', 2))),
          pg_temp.esperado('ADM LX LXY PX REB ENT'), 'ler_imagem_estudo: só quem lê X2 recebe os bytes da foto (controle: quem lê, recebe)');
select is(pg_temp.mapa(format($$select count(*) from (select public.ler_imagem_estudo(%L, %L, 'miniatura') as b) t where b is not null$$,
                              pg_temp.est('G2'), pg_temp.capa('G2')), array['PX','NM','PEN','ANO']),
          'PX:v NM:v PEN:x ANO:x', 'ler_imagem_estudo: a miniatura da capa de G2 vai a toda conta aprovada, nunca a PEN nem ao visitante');
select is(pg_temp.mapa(format($$select count(*) from (select public.ler_imagem_estudo(%L, %L, 'leitura') as b) t where b is not null$$,
                              pg_temp.est('G2'), pg_temp.img('X2', 2)), array['ADM','PX']),
          'ADM:x PX:x', 'ler_imagem_estudo: imagem de OUTRO estudo não sai pelo id de um estudo que a pessoa lê');
select is(pg_temp.mapa(format($$select count(*) from (select public.ler_imagem_estudo(%L, %L, 'miniatura') as b) t where b is not null$$,
                              pg_temp.est('G2'), pg_temp.img('G2', 1)), array['ADM','PX']),
          'ADM:x PX:x', 'ler_imagem_estudo: foto não tem miniatura (nulo, não erro); tamanho inválido idem');

select * from finish();
rollback;
