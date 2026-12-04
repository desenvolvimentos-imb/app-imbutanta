-- Massa de teste do QUIZ (feature 011, T008). Incluída por `\ir fixtures/quiz_matriz.inc` DENTRO de um teste pgTAP,
-- depois de `begin;` e `create extension ... pgtap`. Tudo aqui vive na transação do teste (termina em `rollback`) e usa
-- SÓ dados fictícios (repositório público, ADR 0004). Extensão `.inc` para o `supabase test db` não a executar como teste.
--
-- Contrato: specs/011-quiz-estudos/contracts/matriz-permissoes.md (§2).
-- Inclui `estudos_matriz.inc` (13 atores, PZ, LZ, ministérios X, Y e Z e os 10 estudos, relógio fixo 2026-12-10) e
-- acrescenta:
--   * os 8 quizzes QG1, QG2, QG3, QX1, QX2, QX3, QY2 e QZ3 (cada um sobre o estudo de mesmo sufixo), com 3 perguntas
--     de 3 alternativas, gabarito e explicação fixos e versão fixa;
--   * tentativas fictícias: ADM, PX, LX e NM em QG2 (4 pessoas) e PX e LX em QX2 (2 pessoas);
--   * auxiliares em `pg_temp`: `quiz`, `pergunta`, `alt`, `versao`, `correta`, `respostas_certas`, `respostas_com_erros`,
--     `tent`, `ids_dos_quizzes` e `massa_quiz_ok`.
--
-- Gabarito de TODO quiz da massa: pergunta 1 = alternativa 2, pergunta 2 = alternativa 3, pergunta 3 = alternativa 1.

\ir estudos_matriz.inc

create function pg_temp.codigos_quiz() returns text[] language sql immutable as
  $$ select array['QG1','QG2','QG3','QX1','QX2','QX3','QY2','QZ3'] $$;

-- Identificadores fixos: quiz, pergunta n, alternativa m da pergunta n, versão e tentativa de número n.
create function pg_temp.quiz(p_codigo text) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-00000000e1'
          || lpad(array_position(pg_temp.codigos_quiz(), p_codigo)::text, 2, '0'))::uuid
$$;
create function pg_temp.pergunta(p_codigo text, p_n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-e2'
          || lpad(array_position(pg_temp.codigos_quiz(), p_codigo)::text, 4, '0')
          || lpad(p_n::text, 6, '0'))::uuid
$$;
create function pg_temp.alt(p_codigo text, p_n integer, p_m integer) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-e3'
          || lpad(array_position(pg_temp.codigos_quiz(), p_codigo)::text, 4, '0')
          || lpad(p_n::text, 3, '0') || lpad(p_m::text, 3, '0'))::uuid
$$;
create function pg_temp.versao(p_codigo text) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-e4'
          || lpad(array_position(pg_temp.codigos_quiz(), p_codigo)::text, 4, '0')
          || '000001')::uuid
$$;
create function pg_temp.tent(p_n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-e5' || lpad(p_n::text, 10, '0'))::uuid
$$;

-- Número da alternativa correta de cada pergunta da massa (1 -> 2, 2 -> 3, 3 -> 1).
create function pg_temp.correta(p_n integer) returns integer language sql immutable as $$
  select case p_n when 1 then 2 when 2 then 3 else 1 end
$$;

create function pg_temp.ids_dos_quizzes() returns uuid[] language sql immutable as $$
  select array(select pg_temp.quiz(c) from unnest(pg_temp.codigos_quiz()) as c)
$$;

-- Respostas (pergunta -> alternativa) prontas para enviar: todas certas...
create function pg_temp.respostas_certas(p_codigo text) returns jsonb language sql immutable as $$
  select jsonb_agg(jsonb_build_object('pergunta_id', pg_temp.pergunta(p_codigo, n),
                                      'alternativa_id', pg_temp.alt(p_codigo, n, pg_temp.correta(n))) order by n)
    from generate_series(1, 3) as n
$$;

-- ...ou com as `p_erros` primeiras perguntas erradas (0 = tudo certo, 3 = tudo errado).
create function pg_temp.respostas_com_erros(p_codigo text, p_erros integer) returns jsonb language sql immutable as $$
  select jsonb_agg(jsonb_build_object(
           'pergunta_id', pg_temp.pergunta(p_codigo, n),
           'alternativa_id', pg_temp.alt(p_codigo, n,
              case when n <= p_erros then case pg_temp.correta(n) when 1 then 2 else 1 end else pg_temp.correta(n) end))
         order by n)
    from generate_series(1, 3) as n
$$;

-- Quizzes (matriz §2) -------------------------------------------------------------------------------------
-- (código do quiz, código do estudo, situação do quiz)
insert into public.quizzes (id, estudo_id, situacao, versao, criado_por)
select pg_temp.quiz(v.codigo), pg_temp.est(v.estudo), v.situacao::public.situacao_quiz, pg_temp.versao(v.codigo),
       pg_temp.ator('ADM')
  from (values
    ('QG1', 'G1', 'rascunho'),
    ('QG2', 'G2', 'publicado'),
    ('QG3', 'G3', 'publicado'),
    ('QX1', 'X1', 'publicado'),
    ('QX2', 'X2', 'publicado'),
    ('QX3', 'X3', 'publicado'),
    ('QY2', 'Y2', 'rascunho'),
    ('QZ3', 'Z3', 'publicado')
  ) as v (codigo, estudo, situacao);

-- 3 perguntas por quiz, 3 alternativas por pergunta, gabarito e explicação.
insert into public.perguntas_quiz (id, quiz_id, posicao, enunciado)
select pg_temp.pergunta(c, n), pg_temp.quiz(c), n, 'Pergunta ' || n || ' do quiz ' || c || '?'
  from unnest(pg_temp.codigos_quiz()) as c, generate_series(1, 3) as n;

insert into public.alternativas_quiz (id, pergunta_id, posicao, texto)
select pg_temp.alt(c, n, m), pg_temp.pergunta(c, n), m, 'Alternativa ' || m || ' da pergunta ' || n || ' (' || c || ')'
  from unnest(pg_temp.codigos_quiz()) as c, generate_series(1, 3) as n, generate_series(1, 3) as m;

insert into public.gabaritos_quiz (pergunta_id, alternativa_id, explicacao)
select pg_temp.pergunta(c, n), pg_temp.alt(c, n, pg_temp.correta(n)),
       'Explicação fictícia da pergunta ' || n || ' (' || c || ').'
  from unnest(pg_temp.codigos_quiz()) as c, generate_series(1, 3) as n;

-- Tentativas fictícias (relógio da massa: hoje = 2026-12-10). QG2: 4 pessoas; QX2: 2 pessoas.
insert into public.tentativas_quiz (id, quiz_id, pessoa_id, versao, acertos, total, criado_em)
select pg_temp.tent(v.n), pg_temp.quiz(v.codigo), pg_temp.ator(v.ator), pg_temp.versao(v.codigo), v.acertos, 3,
       v.em::timestamptz
  from (values
    (1, 'QG2', 'ADM', 3, '2026-12-09 12:00+00'),
    (2, 'QG2', 'PX',  2, '2026-12-09 13:00+00'),
    (3, 'QG2', 'LX',  1, '2026-12-09 14:00+00'),
    (4, 'QG2', 'NM',  0, '2026-12-09 15:00+00'),
    (5, 'QX2', 'PX',  3, '2026-12-09 16:00+00'),
    (6, 'QX2', 'LX',  2, '2026-12-09 17:00+00')
  ) as v (n, codigo, ator, acertos, em);

-- Confere (como dono do banco) que a massa do quiz existe: sem isso, um "x" poderia ser só massa ausente.
create function pg_temp.massa_quiz_ok() returns boolean language sql as $$
  select pg_temp.massa_ok()
     and (select count(*) from public.quizzes where id = any (pg_temp.ids_dos_quizzes())) = 8
     and (select count(*) from public.perguntas_quiz where quiz_id = any (pg_temp.ids_dos_quizzes())) = 24
     and (select count(*) from public.alternativas_quiz
           where pergunta_id in (select id from public.perguntas_quiz where quiz_id = any (pg_temp.ids_dos_quizzes()))) = 72
     and (select count(*) from public.gabaritos_quiz
           where pergunta_id in (select id from public.perguntas_quiz where quiz_id = any (pg_temp.ids_dos_quizzes()))) = 24
     and (select count(*) from public.tentativas_quiz where quiz_id = any (pg_temp.ids_dos_quizzes())) = 6
$$;

reset role;
