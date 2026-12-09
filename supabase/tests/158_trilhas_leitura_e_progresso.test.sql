-- T023 (feature 019): as LEITURAS e o PROGRESSO (matriz T9 e T10). Prova: cada pessoa vê o progresso só das trilhas que lê, calculado com as conclusões
-- DELA e só entre os passos disponíveis (estudo publicado que ela pode ler); estudo arquivado ou em rascunho não conta nem mostra título; o aviso no estudo
-- ("passo 3 de 6") conta só os disponíveis e aponta o próximo; quem gerencia vê todos os passos com a situação. Controle positivo em cada negação.
begin;
create extension if not exists pgtap with schema extensions;
select plan(23);

\ir fixtures/trilhas_massa.inc

create function pg_temp.prog(p_ator text) returns text language sql as $$
  select pg_temp.ler(p_ator, 'select string_agg(nome || ''='' || concluidos || ''/'' || disponiveis, '','' order by nome) from public.trilhas_leitura')
$$;
create function pg_temp.aviso(p_ator text, p_cod text) returns text language sql as $$
  select pg_temp.ler(p_ator, format('select coalesce(string_agg(nome || '':'' || posicao || ''/'' || disponiveis || ''>'' || coalesce(proximo_titulo, ''-''), '','' order by nome), ''-'') from public.trilhas_do_estudo(%L)', pg_temp.est(p_cod)))
$$;

select ok(pg_temp.trilhas_ok(), 'a massa de teste das trilhas existe');

-- Progresso: só as trilhas que cada um lê, com as conclusões DELE -------------------------------------------------------------------------------------
select is(pg_temp.prog('PX'), 'Trilha TG1=1/1,Trilha TX1=2/2', 'PX: TG1 1/1 e TX1 2/2 (X3 arquivado e X1 rascunho não contam)');
select is(pg_temp.prog('LX'), 'Trilha TG1=0/1,Trilha TX1=1/2,Trilha TX2=1/1', 'LX: o progresso é o dela (não o de PX), e vê também o rascunho que gerencia');
select is(pg_temp.prog('NM'), 'Trilha TG1=1/1', 'NM: só a da igreja');
select is(pg_temp.prog('PY'), 'Trilha TG1=0/1,Trilha TY1=0/1', 'PY: nenhuma conclusão ainda');
select is(pg_temp.prog('EXP'), 'Trilha TG1=0/1', 'EXP (saiu de X): a conclusão em X2 não aparece em trilha nenhuma que ela lê');
select is(pg_temp.prog('ADM'), 'Trilha TG1=1/1,Trilha TG2=1/1,Trilha TG3=1/1,Trilha TX1=1/2,Trilha TX2=0/1,Trilha TY1=0/1', 'ADM: o próprio progresso em todas');
select is(pg_temp.prog('PEN'), '', 'pendente: nada (a consulta não devolve linhas)');
select is(pg_temp.exec('ANO', 'select count(*) from public.trilhas_leitura'), 'negado_banco', 'visitante: permission denied');

-- Passos disponíveis: nunca título de estudo arquivado, rascunho ou ilegível ---------------------------------------------------------------------------
select is(pg_temp.ler('PX', format('select string_agg(titulo || coalesce('':'' || observacao, ''''), '','' order by posicao) from public.passos_trilha_leitura where trilha_id = %L', pg_temp.tri('TX1'))),
          'Estudo G2:leia antes do encontro de sábado,Estudo X2', 'PX: só os 2 passos disponíveis de TX1, com a observação do passo');
select is(pg_temp.ler('LX', format('select count(*) from public.passos_trilha_leitura where trilha_id = %L', pg_temp.tri('TX1'))), '2', 'LX (que lê rascunhos de X) também só vê os passos publicados na leitura');
select is(pg_temp.ler('NM', format('select count(*) from public.passos_trilha_leitura where trilha_id = %L', pg_temp.tri('TX1'))), '0', 'NM não vê passo de trilha que não lê');
select is(pg_temp.ler('NM', 'select count(*) from public.passos_trilha_leitura where titulo like ''%X%'' or titulo like ''%Y%'''), '0', 'NM: nenhum título de estudo de ministério em nenhum passo');
select is(pg_temp.ler('PX', format('select (concluido_em is not null)::text from public.passos_trilha_leitura where trilha_id = %L and estudo_id = %L', pg_temp.tri('TX1'), pg_temp.est('X2'))), 'true', 'PX vê "concluído" em X2');
select is(pg_temp.ler('LX', format('select (concluido_em is not null)::text from public.passos_trilha_leitura where trilha_id = %L and estudo_id = %L', pg_temp.tri('TX1'), pg_temp.est('G2'))), 'false', 'LX não concluiu G2: não herda a conclusão de PX');

-- Gestão: todos os passos, com a situação; estudo ilegível sem título ------------------------------------------------------------------------------------
select is(pg_temp.ler('LX', format('select string_agg(situacao_estudo, '','' order by posicao) from public.passos_trilha_gestao where trilha_id = %L', pg_temp.tri('TX1'))),
          'publicado,publicado,arquivado,rascunho', 'LX vê os 4 passos de TX1 com a situação de cada estudo');
select is(pg_temp.ler('LY', format('select count(*) from public.passos_trilha_gestao where trilha_id = %L', pg_temp.tri('TX1'))), '0', 'LY não vê passos da trilha de X');
reset role;
insert into public.passos_trilha (trilha_id, estudo_id, posicao) values (pg_temp.tri('TX2'), pg_temp.est('G1'), 2);
select is(pg_temp.ler('LX', format('select titulo || '':'' || situacao_estudo from public.passos_trilha_gestao where trilha_id = %L and posicao = 2', pg_temp.tri('TX2'))),
          'Estudo indisponível:indisponivel', 'LX gerencia TX2 mas não lê o rascunho G1 da igreja: o passo aparece SEM título, como indisponível');
select is(pg_temp.ler('ADM', format('select titulo from public.passos_trilha_gestao where trilha_id = %L and posicao = 2', pg_temp.tri('TX2'))), 'Estudo G1', 'ADM lê o título do mesmo passo (controle positivo)');

-- Aviso no estudo: posição entre os disponíveis, total e próximo passo ------------------------------------------------------------------------------------
select is(pg_temp.aviso('PX', 'G2'), 'Trilha TG1:1/1>-,Trilha TX1:1/2>Estudo X2', 'G2 está em TG1 (único passo) e em TX1 (passo 1 de 2, próximo X2)');
select is(pg_temp.aviso('PX', 'X2'), 'Trilha TX1:2/2>-', 'X2: passo 2 de 2 em TX1 (o rascunho TX2 não conta); último, sem próximo');
select is(pg_temp.aviso('NM', 'G2'), 'Trilha TG1:1/1>-', 'NM só vê o aviso da trilha da igreja');
select is(pg_temp.aviso('PX', 'X3'), '-', 'estudo arquivado: não é passo disponível, nenhum aviso');

select * from finish();
rollback;
