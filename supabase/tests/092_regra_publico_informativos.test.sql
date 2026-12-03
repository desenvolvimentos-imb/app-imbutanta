-- T006 (feature 008): a REGRA de "informativo público" e a matriz de leitura do visitante
-- (contracts/matriz-acesso-publico.md §2 e §3). Para os 14 recursos e os 4 atores (visitante ANO, membro
-- NM, administrador ADM e conta pendente PEN), a LISTA e a LEITURA públicas devolvem exatamente o mesmo:
-- só P1, P2, P3 e P4 aparecem. A tese da matriz: o papel de quem pede NÃO muda nada (RF-009, RF-023).
-- Cada ator age com o papel e o JWT dele (`pg_temp.como`), nunca como dono do banco (que ignora regras).
-- Relógio fixo: hoje = 2026-12-10 (São Paulo), pela massa da 007.
begin;
create extension if not exists pgtap with schema extensions;
select plan(78);

\ir fixtures/informativos_matriz.inc
\ir fixtures/informativos_publicos.inc

-- A massa existe e `como` mesmo troca de papel -----------------------------------------------------------------------------
select ok(pg_temp.massa_publica_ok(), 'a massa existe: 12 informativos, 9 imagens, D1 excluído e N1 inexistente');

select pg_temp.como('ANO');
select is(current_user::text, 'anon', 'como(ANO): o papel do banco é anon (não o dono)');
select is(auth.uid(), null::uuid, 'como(ANO): não há identidade');
reset role;
select pg_temp.como('NM');
select is(current_user::text, 'authenticated', 'como(NM): o papel do banco é authenticated (não o dono)');
reset role;

-- A LISTA: exatamente P2 (fixado), depois P3, P1 e P4 por data de publicação (mais recente primeiro) ----------------------
select is(pg_temp.lista_publica(a), 'P2 P3 P1 P4', a || ': a lista pública traz só os 4 públicos, fixado primeiro')
  from unnest(array['ANO', 'NM', 'ADM', 'PEN']) as a;

-- Controle positivo explícito: P1 aparece na mesma lista em que G1, R1, A1, V1 e X1 NÃO aparecem
select ok(
  position('P1' in pg_temp.lista_publica('ANO')) > 0
  and position('G1' in pg_temp.lista_publica('ANO')) = 0
  and position('R1' in pg_temp.lista_publica('ANO')) = 0
  and position('A1' in pg_temp.lista_publica('ANO')) = 0
  and position('V1' in pg_temp.lista_publica('ANO')) = 0
  and position('X1' in pg_temp.lista_publica('ANO')) = 0,
  'controle positivo: P1 aparece onde G1, R1, A1, V1 e X1 não aparecem');

-- A LEITURA: 14 recursos x 4 atores. Só P1..P4 devolvem linha; os outros dez, zero linhas (inclusive D1 e N1) ----------------
select is(pg_temp.le_publico(a.ator, r.codigo),
          case when r.codigo in ('P1', 'P2', 'P3', 'P4') then 'v' else 'x' end,
          a.ator || ' lê ' || r.codigo || ': ' || case when r.codigo in ('P1', 'P2', 'P3', 'P4') then 'devolve a linha' else 'zero linhas' end)
  from unnest(array['ANO', 'NM', 'ADM', 'PEN']) as a (ator)
  cross join unnest(pg_temp.codigos_pub()) with ordinality as r (codigo, o)
 order by a.ator, r.o;

-- A função interna (a regra única) é fechada: nem o visitante nem o membro a executam (A9) ---------------------------------
select is(pg_temp.tenta('ANO', 'select public.informativo_esta_publico(null, true, ''publicado'', null)'),
          'negado_banco', 'A9: o visitante não executa a função interna');
select is(pg_temp.tenta('ADM', 'select public.informativo_esta_publico(null, true, ''publicado'', null)'),
          'negado_banco', 'A9: nem o administrador logado executa a função interna');

-- A regra, como dono do banco (é a única forma de chamar a interna) ------------------------------------------------------------
select is(public.informativo_esta_publico(null, true, 'publicado', null), true,  'regra: geral + público + publicado = público');
select is(public.informativo_esta_publico(null, false, 'publicado', null), false, 'regra: não marcado como público = não');
select is(public.informativo_esta_publico(null, true, 'rascunho', null), false,   'regra: rascunho = não');
select is(public.informativo_esta_publico(null, true, 'arquivado', null), false,  'regra: arquivado = não');
select is(public.informativo_esta_publico(pg_temp.mi('X'), true, 'publicado', null), false, 'regra: de ministério = não, mesmo com a marcação');
select is(public.informativo_esta_publico(null, true, 'publicado', '2026-12-09'::date), false, 'regra: validade de ontem (vencida) = não');
select is(public.informativo_esta_publico(null, true, 'publicado', '2026-12-10'::date), true,  'regra: validade hoje ainda vale (até o fim do dia)');
select is(public.informativo_esta_publico(null, null, 'publicado', null), false,  'regra: marcação nula = não (nunca erro, nunca verdadeiro)');
select is(public.informativo_esta_publico(null, true, null, null), false,         'regra: situação nula = não');

-- Mudando o relógio, a validade de hoje vence na virada do dia: P3 (validade 2026-12-11) some dois dias depois ---------------
create or replace function public.agora_sp() returns timestamptz language sql stable as
  $$ select '2026-12-12 12:00:00+00'::timestamptz $$;
select is(pg_temp.lista_publica('ANO'), 'P2 P1 P4', 'relógio adiante: P3 (validade 11/12) deixou de ser público sem tarefa agendada');
select is(pg_temp.le_publico('ANO', 'P3'), 'x', 'relógio adiante: a leitura de P3 também some');
create or replace function public.agora_sp() returns timestamptz language sql stable as
  $$ select '2026-12-10 12:00:00+00'::timestamptz $$;

select * from finish();
rollback;
