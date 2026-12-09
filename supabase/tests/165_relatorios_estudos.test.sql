-- T026 (feature 020): estudos, trilhas e quiz no relatório (R-T8, S4, RF-017 a RF-019). Reaproveita os totais da 017, 019 e 011: abaixo de 5 pessoas com acesso só
-- `{"suficiente": false}`; nenhuma lista de pessoas; só publicados do próprio ministério. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

\ir fixtures/relatorios_massa.inc

create function pg_temp.est_rel(p_ator text, p_min text, p_caminho text) returns text language sql as $$
  select pg_temp.ler(p_ator, format('select public.relatorio_estudos(%L) #>> %L', pg_temp.mi(p_min), p_caminho))
$$;

select ok(pg_temp.relatorios_ok(), 'a massa de teste dos relatórios existe');

-- Estudos de X (ADM, LX, LXY, PX, REB e ENT têm acesso: 6 pessoas) ---------------------------------------------------------------------------------------------
select is(pg_temp.est_rel('LX', 'X', '{estudos,0,titulo}'), 'Estudo X2', 'só o estudo publicado de X (X1 é rascunho e X3 arquivado; G2 é da igreja)');
select is(pg_temp.est_rel('LX', 'X', '{estudos}')::jsonb ->> 'x' is null and jsonb_array_length(pg_temp.est_rel('LX', 'X', '{estudos}')::jsonb) = 1, true, 'a lista tem 1 estudo');
select is(pg_temp.est_rel('LX', 'X', '{estudos,0,total,suficiente}'), 'true', 'X2 tem 6 pessoas com acesso: há totais');
select is(pg_temp.est_rel('LX', 'X', '{estudos,0,total,concluiram}') || '/' || pg_temp.est_rel('LX', 'X', '{estudos,0,total,com_acesso}'), '2/6', 'X2: PX e LX concluíram (EXP saiu do ministério e não entra)');
select is(pg_temp.ler('LX', format('select array(select jsonb_object_keys(public.relatorio_estudos(%L) #> %L) order by 1)::text', pg_temp.mi('X'), '{estudos,0}')), '{id,titulo,total}',
          'cada estudo traz só id, título e totais: nenhuma lista de pessoas');

-- Trilhas ------------------------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.est_rel('LX', 'X', '{trilhas,0,nome}'), 'Trilha TX1', 'só a trilha publicada de X (TX2 é rascunho; TG1 é da igreja)');
select is(pg_temp.est_rel('LX', 'X', '{trilhas,0,total,concluiram}') || '/' || pg_temp.est_rel('LX', 'X', '{trilhas,0,total,com_acesso}'), '1/6', 'TX1: 1 de 6 concluiu todos os passos publicados');

-- Menos de 5 pessoas com acesso (Y: LY, LXY, PY e ADM = 4): só suficiente=false ------------------------------------------------------------------------------------
select is(pg_temp.est_rel('LXY', 'Y', '{estudos,0,total}'), '{"suficiente": false}', 'Y2 (4 pessoas com acesso): SÓ suficiente=false, nenhum número');
select is(pg_temp.est_rel('LXY', 'Y', '{trilhas,0,total}'), '{"suficiente": false}', 'TY1 (4 pessoas com acesso): SÓ suficiente=false');

-- Quiz: o resumo do dono do quiz, mas só com 5 ou mais pessoas com acesso ---------------------------------------------------------------------------------------
reset role;
insert into public.quizzes (id, estudo_id, situacao) values
  ('00000000-0000-0000-0000-0000000e1001', pg_temp.est('X2'), 'publicado'),
  ('00000000-0000-0000-0000-0000000e1002', pg_temp.est('Y2'), 'publicado');
insert into public.tentativas_quiz (id, quiz_id, pessoa_id, versao, acertos, total)
select gen_random_uuid(), q.id, pg_temp.ator(v.ator), q.versao, v.acertos, 10
  from (values ('00000000-0000-0000-0000-0000000e1001', 'PX', 8), ('00000000-0000-0000-0000-0000000e1001', 'LX', 6), ('00000000-0000-0000-0000-0000000e1001', 'ENT', 10),
               ('00000000-0000-0000-0000-0000000e1002', 'PY', 5), ('00000000-0000-0000-0000-0000000e1002', 'LY', 5), ('00000000-0000-0000-0000-0000000e1002', 'LXY', 5)) as v (quiz, ator, acertos)
  join public.quizzes q on q.id = v.quiz::uuid;
select is(pg_temp.est_rel('LX', 'X', '{quizzes,0,total,pessoas}') || '/' || pg_temp.est_rel('LX', 'X', '{quizzes,0,total,media_percentual}'), '3/80', 'quiz de X2: 3 pessoas e média 80%');
select is(pg_temp.ler('LX', format('select array(select jsonb_object_keys(public.relatorio_estudos(%L) #> %L) order by 1)::text', pg_temp.mi('X'), '{quizzes,0,total}')), '{media_percentual,pessoas,suficiente}', 'o quiz mostra só contagens: ninguém identificado');
select is(pg_temp.est_rel('LXY', 'Y', '{quizzes,0,total}'), '{"suficiente": false}', 'S4: o quiz de Y2 tem 3 respondentes, mas só 4 pessoas com acesso: nenhum número (o limiar de 5 vale)');

-- Quem pode ---------------------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.exec('PX', format('select public.relatorio_estudos(%L)::text', pg_temp.mi('X'))), 'sem_permissao', 'participante: recusado');
select is(pg_temp.exec('LY', format('select public.relatorio_estudos(%L)::text', pg_temp.mi('X'))), 'sem_permissao', 'líder de outro ministério: recusado');
select is(pg_temp.ler('ADM', format('select (public.relatorio_estudos(%L) -> %L -> 0 ->> %L)', pg_temp.mi('X'), 'estudos', 'titulo')), 'Estudo X2', 'o administrador vê o mesmo');

select * from finish();
rollback;
