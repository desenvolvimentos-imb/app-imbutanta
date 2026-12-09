-- T011 (feature 019): PUBLICAR, ARQUIVAR, REATIVAR, EXCLUIR e a VERSÃO da edição simultânea (matriz T5, T6 e T11). Prova: publicar confere passos e estudos
-- publicados, cada estado só vale a partir do estado certo, a versão velha dá `conflito_versao` SEM gravar nada, excluir a trilha não apaga estudos nem
-- conclusões, excluir o estudo remove só o passo. Controle positivo em cada negação. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(38);

\ir fixtures/trilhas_massa.inc

create function pg_temp.chamar(p_ator text, p_sql text) returns text language sql as $$ select pg_temp.exec(p_ator, p_sql) $$;
create function pg_temp.pub(p_ator text, p_cod text, p_versao integer) returns text language sql as
  $$ select pg_temp.exec(p_ator, format('select public.publicar_trilha(%L, %L)::text', pg_temp.tri(p_cod), p_versao)) $$;
create function pg_temp.arq(p_ator text, p_cod text, p_versao integer) returns text language sql as
  $$ select pg_temp.exec(p_ator, format('select public.arquivar_trilha(%L, %L)::text', pg_temp.tri(p_cod), p_versao)) $$;
create function pg_temp.rea(p_ator text, p_cod text, p_versao integer) returns text language sql as
  $$ select pg_temp.exec(p_ator, format('select public.reativar_trilha(%L, %L)::text', pg_temp.tri(p_cod), p_versao)) $$;
create function pg_temp.exc(p_ator text, p_cod text) returns text language sql as
  $$ select pg_temp.exec(p_ator, format('select public.excluir_trilha(%L)::text', pg_temp.tri(p_cod))) $$;
create function pg_temp.sit(p_cod text) returns text language sql as
  $$ select situacao::text || ':' || versao::text from public.trilhas where id = pg_temp.tri(p_cod) $$;

select ok(pg_temp.trilhas_ok(), 'a massa de teste das trilhas existe');

-- T5: publicar -----------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.pub('LX', 'TG2', 1), 'sem_permissao', 'líder de X não publica trilha da igreja');
select is(pg_temp.pub('PX', 'TX2', 1), 'sem_permissao', 'participante não publica');
select is(pg_temp.pub('LY', 'TX2', 1), 'sem_permissao', 'líder de Y não publica trilha de X');
select is(pg_temp.sit('TG2'), 'rascunho:1', 'nada mudou depois das recusas');
select is(pg_temp.pub('ADM', 'TG2', 1), format('ok:{"id": "%s", "versao": 2}', pg_temp.tri('TG2')), 'controle positivo: ADM publica a da igreja (versão sobe para 2)');
select is(pg_temp.sit('TG2'), 'publicado:2', 'a trilha ficou publicada');
select is(pg_temp.pub('ADM', 'TG2', 2), 'transicao_invalida', 'publicar o que já está publicado');
select is(pg_temp.pub('LX', 'TX2', 1), format('ok:{"id": "%s", "versao": 2}', pg_temp.tri('TX2')), 'LX publica o rascunho de X');

-- Falhas de publicação, cada uma com o seu código ---------------------------------------------------------------------------------------------------------
reset role;
insert into public.trilhas (id, nome) values ('00000000-0000-0000-0000-00000000e0f1', 'Sem passos');
select is(pg_temp.exec('ADM', 'select public.publicar_trilha(''00000000-0000-0000-0000-00000000e0f1'', 1)::text'), 'sem_passos', 'sem nenhum passo: sem_passos');
reset role;
insert into public.trilhas (id, ministerio_id, nome) values ('00000000-0000-0000-0000-00000000e0f2', pg_temp.mi('X'), 'Com rascunho');
insert into public.passos_trilha (trilha_id, estudo_id, posicao) values ('00000000-0000-0000-0000-00000000e0f2', pg_temp.est('X2'), 1), ('00000000-0000-0000-0000-00000000e0f2', pg_temp.est('X1'), 2);
select is(pg_temp.exec('LX', 'select public.publicar_trilha(''00000000-0000-0000-0000-00000000e0f2'', 1)::text'), 'passo_nao_publicado', 'um estudo em rascunho entre os passos: passo_nao_publicado');
reset role;
delete from public.passos_trilha where trilha_id = '00000000-0000-0000-0000-00000000e0f2' and estudo_id = pg_temp.est('X1');
select is(pg_temp.exec('LX', 'select (public.publicar_trilha(''00000000-0000-0000-0000-00000000e0f2'', 1)::jsonb ->> ''versao'')'), 'ok:2', 'retirado o estudo em rascunho, publica');

-- T6: versão (edição simultânea) --------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.exec('LX', format('select public.salvar_trilha(%L, null, %L, %L, %L::jsonb, 1)::text', pg_temp.tri('TX1'), 'Nome da primeira pessoa', '',
          '[{"estudo": "' || pg_temp.est('G2') || '"}]')), format('ok:{"id": "%s", "versao": 2}', pg_temp.tri('TX1')), 'a primeira gravação (versão 1) passa e a versão vira 2');
select is(pg_temp.exec('ADM', format('select public.salvar_trilha(%L, null, %L, %L, %L::jsonb, 1)::text', pg_temp.tri('TX1'), 'Nome da segunda pessoa', '',
          '[{"estudo": "' || pg_temp.est('G2') || '"}]')), 'conflito_versao', 'a segunda, que ainda via a versão 1: conflito_versao');
select is((select nome from public.trilhas where id = pg_temp.tri('TX1')), 'Nome da primeira pessoa', 'nada da segunda foi gravado');
select is(pg_temp.exec('ADM', format('select public.salvar_trilha(%L, null, %L, %L, %L::jsonb, 2)::text', pg_temp.tri('TX1'), 'Nome da segunda pessoa', '',
          '[{"estudo": "' || pg_temp.est('G2') || '"}]')), format('ok:{"id": "%s", "versao": 3}', pg_temp.tri('TX1')), 'com a versão nova (2) a segunda passa');
select is(pg_temp.pub('ADM', 'TG3', 1), 'transicao_invalida', 'publicar uma arquivada: só reativando');
select is(pg_temp.arq('ADM', 'TG1', 99), 'conflito_versao', 'arquivar com versão velha: conflito, nada muda');
select is(pg_temp.sit('TG1'), 'publicado:1', 'continua publicada');

-- Arquivar e reativar ---------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.arq('LX', 'TG1', 1), 'sem_permissao', 'líder de X não arquiva a da igreja');
select is(pg_temp.arq('ADM', 'TG1', 1), format('ok:{"id": "%s", "versao": 2}', pg_temp.tri('TG1')), 'controle positivo: ADM arquiva');
select is(pg_temp.sit('TG1'), 'arquivado:2', 'ficou arquivada (não foi excluída)');
select is(pg_temp.ler('PX', format('select count(*) from public.trilhas where id = %L', pg_temp.tri('TG1'))), '0', 'arquivada some para quem só lê');
select is(pg_temp.arq('ADM', 'TG1', 2), 'transicao_invalida', 'arquivar o que já está arquivado');
select is(pg_temp.rea('LX', 'TG1', 2), 'sem_permissao', 'líder de X não reativa a da igreja');
select is(pg_temp.rea('ADM', 'TG1', 2), format('ok:{"id": "%s", "versao": 3}', pg_temp.tri('TG1')), 'ADM reativa');
select is(pg_temp.sit('TG1'), 'publicado:3', 'volta a publicada, como estava');
select is(pg_temp.rea('ADM', 'TG1', 3), 'transicao_invalida', 'reativar o que não está arquivado');

-- T11: excluir -------------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.exc('LX', 'TG1'), 'sem_permissao', 'líder de X não exclui a da igreja');
select is(pg_temp.exc('LY', 'TX1'), 'sem_permissao', 'líder de Y não exclui a de X');
select is(pg_temp.exc('LX', 'TX1'), 'ok:', 'controle positivo: LX exclui a de X');
select is((select count(*)::int from public.passos_trilha where trilha_id = pg_temp.tri('TX1')), 0, 'os passos da trilha excluída foram embora');
select is((select count(*)::int from public.estudos where id = any (array[pg_temp.est('G2'), pg_temp.est('X2'), pg_temp.est('X3'), pg_temp.est('X1')])), 4, 'os estudos continuam');
select is((select count(*)::int from public.conclusoes_estudo), 7, 'as 7 conclusões continuam');
select is(pg_temp.exc('LY', 'TX1'), 'sem_permissao', 'excluir a que não existe mais: o mesmo erro de quem não gerencia');
select is(pg_temp.exc('ADM', 'TX1'), 'nao_encontrado', 'o administrador é avisado de que não existe');
-- Excluir o ESTUDO remove só o passo; a trilha continua.
reset role;
delete from public.estudos where id = pg_temp.est('G2');
select is((select count(*)::int from public.passos_trilha where estudo_id = pg_temp.est('G2')), 0, 'excluir o estudo remove os passos dele');
select is((select count(*)::int from public.trilhas where id = pg_temp.tri('TG1')), 1, 'a trilha continua existindo');

select * from finish();
rollback;
