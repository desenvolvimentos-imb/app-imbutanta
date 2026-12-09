-- T036 (feature 019): a trilha ACOMPANHA as mudanças de estudos e de acesso (matriz T9 e T11, RF-019 e RF-020). Prova: estudo que volta a rascunho, é
-- arquivado ou excluído sai do cálculo e da lista; trilha com todos os passos indisponíveis mostra 0 disponíveis (a tela diz "sem passos"); quem sai
-- do ministério deixa de ver os passos exclusivos e, ao voltar, o progresso volta como estava. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

\ir fixtures/trilhas_massa.inc

create function pg_temp.prog(p_ator text) returns text language sql as $$
  select pg_temp.ler(p_ator, 'select string_agg(nome || ''='' || concluidos || ''/'' || disponiveis, '','' order by nome) from public.trilhas_leitura')
$$;
create function pg_temp.titulos(p_ator text) returns text language sql as $$
  select pg_temp.ler(p_ator, 'select coalesce(string_agg(distinct titulo, '','' order by titulo), ''-'') from public.passos_trilha_leitura')
$$;

select ok(pg_temp.trilhas_ok(), 'a massa de teste das trilhas existe');
select is(pg_temp.prog('PX'), 'Trilha TG1=1/1,Trilha TX1=2/2', 'antes: PX tem TX1 2/2');

-- Estudo volta a rascunho / é arquivado ----------------------------------------------------------------------------------------------------------------
reset role;
update public.estudos set situacao = 'rascunho' where id = pg_temp.est('X2');
select is(pg_temp.prog('PX'), 'Trilha TG1=1/1,Trilha TX1=1/1', 'X2 voltou a rascunho: TX1 passa a 1/1 (o passo sai do cálculo)');
select is(pg_temp.titulos('PX'), 'Estudo G2', 'e o título de X2 não aparece mais em nenhum passo');
reset role;
update public.estudos set situacao = 'publicado' where id = pg_temp.est('X2');
select is(pg_temp.prog('PX'), 'Trilha TG1=1/1,Trilha TX1=2/2', 'X2 publicado de novo: volta a contar, com a conclusão que estava guardada');
reset role;
update public.estudos set situacao = 'arquivado' where id = pg_temp.est('X2');
select is(pg_temp.prog('PX'), 'Trilha TG1=1/1,Trilha TX1=1/1', 'X2 arquivado: sai do cálculo');
reset role;
update public.estudos set situacao = 'publicado' where id = pg_temp.est('X2');

-- Todos os passos indisponíveis ------------------------------------------------------------------------------------------------------------------------
reset role;
update public.estudos set situacao = 'arquivado' where id = pg_temp.est('Y2');
select is(pg_temp.prog('PY'), 'Trilha TG1=0/1,Trilha TY1=0/0', 'Y2 arquivado: TY1 fica com 0 passos disponíveis (a tela mostra "sem passos", nunca "0 de 0")');
select is(pg_temp.titulos('PY'), 'Estudo G2', 'nenhum título de Y2');
reset role;
update public.estudos set situacao = 'publicado' where id = pg_temp.est('Y2');

-- Sair do ministério e voltar ---------------------------------------------------------------------------------------------------------------------------
reset role;
set local session_replication_role = replica;
delete from public.participacoes_ministerio where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('PX');
set local session_replication_role = origin;
select is(pg_temp.prog('PX'), 'Trilha TG1=1/1', 'PX saiu de X: a trilha de X some');
select is(pg_temp.titulos('PX'), 'Estudo G2', 'e nenhum título de estudo de X aparece (nem a observação de TX1)');
select is(pg_temp.ler('PX', 'select count(*) from public.conclusoes_estudo'), '3', 'as 3 conclusões de PX continuam guardadas');
reset role;
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel, desde) values (pg_temp.mi('X'), pg_temp.ator('PX'), 'participante', '2026-12-10 10:00+00');
select is(pg_temp.prog('PX'), 'Trilha TG1=1/1,Trilha TX1=2/2', 'PX voltou a X: o progresso volta como estava');

-- Excluir o estudo e excluir a trilha ----------------------------------------------------------------------------------------------------------------------
reset role;
delete from public.estudos where id = pg_temp.est('X2');
select is(pg_temp.prog('PX'), 'Trilha TG1=1/1,Trilha TX1=1/1', 'X2 excluído: o passo some e a trilha continua');
select is(pg_temp.ler('PX', 'select count(*) from public.conclusoes_estudo'), '2', 'as conclusões do estudo excluído foram embora com ele (regra da 017); as outras ficam');
reset role;
delete from public.trilhas where id = pg_temp.tri('TX1');
select is((select count(*)::int from public.conclusoes_estudo where pessoa_id = pg_temp.ator('PX')), 2, 'excluir a trilha não mexe nas conclusões');
select is((select count(*)::int from public.estudos where id = pg_temp.est('G2')), 1, 'nem nos estudos');

select * from finish();
rollback;
