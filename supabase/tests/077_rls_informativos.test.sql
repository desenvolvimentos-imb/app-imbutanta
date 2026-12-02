-- T014: a MATRIZ DE LEITURA dos informativos (feature 007; contracts/matriz-permissoes.md §3).
-- Para cada um dos 12 recursos, os 13 atores consultam a TABELA, a VISÃO e a IMAGEM, e o mapa de
-- quem vê (v) e quem não vê (x) é comparado com a tabela do contrato, copiada aqui.
-- Como funciona (§8): cada ator roda a consulta com o papel e o JWT dele (`pg_temp.como`), nunca como
-- dono do banco; o mapa traz ✓ e ✗, então "0 linhas" nunca é confundido com "massa ausente".
begin;
create extension if not exists pgtap with schema extensions;
select plan(60);

\ir fixtures/informativos_matriz.inc

-- Consulta de contagem de um recurso, por tabela (a imagem segue o id do informativo).
create function pg_temp.q(p_tabela text, p_codigo text) returns text language sql immutable as $$
  select case p_tabela
    when 'imagens_informativo'
      then format('select count(*) from public.imagens_informativo where informativo_id = pg_temp.inf(%L)', p_codigo)
    else format('select count(*) from public.%I where id = pg_temp.inf(%L)', p_tabela, p_codigo)
  end
$$;

-- A massa existe (como dono do banco) e `como` mesmo troca de papel ----------------------------------
select ok(pg_temp.massa_ok(), 'a massa de teste existe: 12 informativos, 6 imagens, 14 contas, PEN pendente, REC sem acesso');

select pg_temp.como('PX');
select is(current_user::text, 'authenticated', 'como(PX): o papel do banco é authenticated (não o dono)');
select is(auth.uid(), pg_temp.ator('PX'), 'como(PX): o JWT carrega o id do PX');
select pg_temp.como('ANO');
select is(current_user::text, 'anon', 'como(ANO): o papel do banco é anon');
select is(auth.uid(), null::uuid, 'como(ANO): não há identidade');
reset role;

-- Matriz §3 (ordem das colunas: ADM LX LY LXY PX REB EXP ENT NM PY PEN REC ANO) --------------------
-- Pela TABELA
select is(pg_temp.mapa(pg_temp.q('informativos', v.codigo)), pg_temp.esperado(v.quem), v.codigo || ': quem lê, pela tabela')
  from (values
    ('G1', 'ADM'),
    ('G2', 'ADM LX LY LXY PX REB EXP ENT NM PY'),
    ('G3', 'ADM LX LY LXY PX REB EXP ENT NM PY'),
    ('G4', 'ADM LX LY LXY PX REB EXP ENT NM PY'),
    ('X1', 'ADM LX LXY'),
    ('X2', 'ADM LX LXY PX REB ENT'),
    ('X3', 'ADM LX LXY PX REB ENT'),
    ('X4', 'ADM LX LXY PX REB ENT'),
    ('Y1', 'ADM LY LXY'),
    ('Y2', 'ADM LY LXY PY'),
    ('Z1', 'ADM'),
    ('Z3', 'ADM')
  ) as v (codigo, quem);

-- Pela VISÃO dos leitores: o mesmo resultado
select is(pg_temp.mapa(pg_temp.q('informativos_leitura', v.codigo)), pg_temp.esperado(v.quem), v.codigo || ': quem lê, pela visão')
  from (values
    ('G1', 'ADM'),
    ('G2', 'ADM LX LY LXY PX REB EXP ENT NM PY'),
    ('G3', 'ADM LX LY LXY PX REB EXP ENT NM PY'),
    ('G4', 'ADM LX LY LXY PX REB EXP ENT NM PY'),
    ('X1', 'ADM LX LXY'),
    ('X2', 'ADM LX LXY PX REB ENT'),
    ('X3', 'ADM LX LXY PX REB ENT'),
    ('X4', 'ADM LX LXY PX REB ENT'),
    ('Y1', 'ADM LY LXY'),
    ('Y2', 'ADM LY LXY PY'),
    ('Z1', 'ADM'),
    ('Z3', 'ADM')
  ) as v (codigo, quem);

-- Pela IMAGEM: a imagem segue a linha (quem não lê o informativo não lê a imagem); sem imagem, ninguém.
-- Têm imagem: G1, G2, X1, X2, X3, Y2.
select is(pg_temp.mapa(pg_temp.q('imagens_informativo', v.codigo)), pg_temp.esperado(v.quem), v.codigo || ': quem lê a imagem')
  from (values
    ('G1', 'ADM'),
    ('G2', 'ADM LX LY LXY PX REB EXP ENT NM PY'),
    ('G3', ''),
    ('G4', ''),
    ('X1', 'ADM LX LXY'),
    ('X2', 'ADM LX LXY PX REB ENT'),
    ('X3', 'ADM LX LXY PX REB ENT'),
    ('X4', ''),
    ('Y1', ''),
    ('Y2', 'ADM LY LXY PY'),
    ('Z1', ''),
    ('Z3', '')
  ) as v (codigo, quem);

-- Linha extra da §3: em Z (desativado), PZ (participante) lê Z3, e o líder de Z não lê o rascunho Z1,
-- pois deixou de ser líder válido com o ministério desativado.
select is(pg_temp.mapa(pg_temp.q('informativos', 'Z3'), array['PZ', 'LZ']),
          pg_temp.esperado('PZ LZ', array['PZ', 'LZ']), 'Z3: PZ e LZ (participantes de Z) leem o arquivado');
select is(pg_temp.mapa(pg_temp.q('informativos', 'Z1'), array['PZ', 'LZ']),
          pg_temp.esperado('', array['PZ', 'LZ']), 'Z1: o líder de Z não lê o rascunho de ministério desativado');
select is(pg_temp.mapa(pg_temp.q('informativos', 'G2'), array['PZ', 'LZ']),
          pg_temp.esperado('PZ LZ', array['PZ', 'LZ']), 'G2: PZ e LZ leem o geral publicado (controle positivo)');

-- E17: leitor não lê `publico` nem `criado_por` (nem direto na tabela, nem pela visão) ----------------
select pg_temp.como('PX');
select throws_ok($$select publico from public.informativos$$, '42501', null, 'E17: PX não lê "publico" na tabela');
select throws_ok($$select criado_por from public.informativos$$, '42501', null, 'E17: PX não lê "criado_por" na tabela');
select throws_ok($$select * from public.informativos$$, '42501', null, 'E17: "select *" na tabela é recusado (há coluna sem permissão)');
select throws_ok($$select publico from public.informativos_leitura$$, '42703', null, 'E17: a visão não tem a coluna "publico"');
select throws_ok($$select criado_por from public.informativos_leitura$$, '42703', null, 'E17: a visão não tem a coluna "criado_por"');
select pg_temp.como('ADM');
select throws_ok($$select publico from public.informativos$$, '42501', null, 'E17: nem o administrador lê "publico" direto (só pela função de gestão)');
reset role;

-- E18: ninguém escreve direto na tabela, nem o administrador, nem no próprio informativo ---------------
select is(pg_temp.mapa_tenta($$insert into public.informativos (titulo, texto) values ('x', 'y')$$),
          pg_temp.esperado_tenta('', 'negado_banco'), 'E18: insert direto em informativos é negado a todos');
select is(pg_temp.mapa_tenta($$update public.informativos set titulo = 'x' where id = pg_temp.inf('X2')$$),
          pg_temp.esperado_tenta('', 'negado_banco'), 'E18: update direto em informativos é negado a todos');
select is(pg_temp.mapa_tenta($$delete from public.informativos where id = pg_temp.inf('X2')$$),
          pg_temp.esperado_tenta('', 'negado_banco'), 'E18: delete direto em informativos é negado a todos');
select is(pg_temp.mapa_tenta($$insert into public.imagens_informativo (informativo_id, leitura, miniatura)
                               values (pg_temp.inf('G3'), '\xffd8ff'::bytea, '\xffd8ff'::bytea)$$),
          pg_temp.esperado_tenta('', 'negado_banco'), 'E18: insert direto em imagens_informativo é negado a todos');
select is(pg_temp.mapa_tenta($$update public.imagens_informativo set miniatura = '\xffd8ff'::bytea where informativo_id = pg_temp.inf('X2')$$),
          pg_temp.esperado_tenta('', 'negado_banco'), 'E18: update direto em imagens_informativo é negado a todos');
select is(pg_temp.mapa_tenta($$delete from public.imagens_informativo where informativo_id = pg_temp.inf('X2')$$),
          pg_temp.esperado_tenta('', 'negado_banco'), 'E18: delete direto em imagens_informativo é negado a todos');

-- E19: o visitante não toca em nada ---------------------------------------------------------------------
select pg_temp.como('ANO');
select throws_ok($$select count(*) from public.informativos$$, '42501', null, 'E19: visitante não lê a tabela');
select throws_ok($$select count(*) from public.informativos_leitura$$, '42501', null, 'E19: visitante não lê a visão');
select throws_ok($$select count(*) from public.imagens_informativo$$, '42501', null, 'E19: visitante não lê a imagem');
select throws_ok($$select public.pode_ler_informativo(null, 'publicado')$$, '42501', null, 'E19: visitante não executa a regra de leitura');
reset role;

select * from finish();
rollback;
