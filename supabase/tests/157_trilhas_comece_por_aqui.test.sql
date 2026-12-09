-- T012 (feature 019): "COMECE POR AQUI" (matriz T8). Prova: só o administrador marca; só trilha da igreja PUBLICADA; uma só marca por vez (marcar outra move
-- a marca); arquivar tira a marca; marcar não muda a versão. Controle positivo em cada negação. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

\ir fixtures/trilhas_massa.inc

create function pg_temp.marcar(p_ator text, p_cod text, p_marcar boolean default true) returns text language sql as
  $$ select pg_temp.exec(p_ator, format('select public.marcar_comece_por_aqui(%L, %L)::text', pg_temp.tri(p_cod), p_marcar)) $$;
create function pg_temp.marcadas() returns text language sql as
  $$ select coalesce(string_agg(nome, ',' order by nome), '-') from public.trilhas where comece_por_aqui $$;

select ok(pg_temp.trilhas_ok(), 'a massa de teste das trilhas existe');
select is(pg_temp.marcadas(), '-', 'ninguém marcada no começo');

select is(pg_temp.marcar('LX', 'TG1'), 'sem_permissao', 'líder de ministério não marca');
select is(pg_temp.marcar('LXY', 'TG1'), 'sem_permissao', 'nem quem lidera dois ministérios');
select is(pg_temp.marcar('PX', 'TG1'), 'sem_permissao', 'participante não marca');
select is(pg_temp.marcar('PEN', 'TG1'), 'sem_permissao', 'pendente não marca');
select is(pg_temp.marcar('ANO', 'TG1'), 'negado_banco', 'visitante: sem permissão de executar');
select is(pg_temp.marcadas(), '-', 'nada mudou depois das recusas');
select is(pg_temp.marcar('ADM', 'TG1'), 'ok:', 'controle positivo: ADM marca a trilha da igreja publicada');
select is(pg_temp.marcadas(), 'Trilha TG1', 'ficou marcada');
select is((select versao from public.trilhas where id = pg_temp.tri('TG1')), 1, 'marcar não soma a versão');

select is(pg_temp.marcar('ADM', 'TG2'), 'trilha_nao_marcavel', 'rascunho não pode ser marcado');
select is(pg_temp.marcar('ADM', 'TG3'), 'trilha_nao_marcavel', 'arquivada não pode ser marcada');
select is(pg_temp.marcar('ADM', 'TX1'), 'trilha_nao_marcavel', 'trilha de ministério não pode ser marcada');
select is(pg_temp.exec('ADM', format('select public.marcar_comece_por_aqui(%L, true)::text', gen_random_uuid())), 'nao_encontrado', 'trilha que não existe');
select is(pg_temp.marcadas(), 'Trilha TG1', 'as recusas não tiraram a marca');

-- Marcar outra MOVE a marca: nunca duas ---------------------------------------------------------------------------------------------------------------
reset role;
insert into public.trilhas (id, nome, situacao) values ('00000000-0000-0000-0000-00000000e0f3', 'Outra da igreja', 'publicado');
select is(pg_temp.exec('ADM', 'select public.marcar_comece_por_aqui(''00000000-0000-0000-0000-00000000e0f3'', true)::text'), 'ok:', 'ADM marca outra');
select is(pg_temp.marcadas(), 'Outra da igreja', 'a marca MOVEU: só uma');

-- Arquivar tira a marca --------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.exec('ADM', 'select public.arquivar_trilha(''00000000-0000-0000-0000-00000000e0f3'', 1)::text') like 'ok:%', true, 'ADM arquiva a marcada');
select is(pg_temp.marcadas(), '-', 'arquivar tirou a marca');

select * from finish();
rollback;
