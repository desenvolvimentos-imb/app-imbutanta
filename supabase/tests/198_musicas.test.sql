-- Feature 033: biblioteca de músicas, quem escolhe as de cada culto e o histórico de uso.
begin;
create extension if not exists pgtap with schema extensions;
select plan(27);
\ir fixtures/culto_massa.inc
-- X vira o Louvor deste teste; o Louvor do seed sai do caminho. PX é escalado como ministro.
update public.ministerios set nome = 'Antigo ' || left(id::text, 8) where public.normalizar_nome_ministerio(nome) = 'louvor';
update public.ministerios set nome = 'Louvor' where id = pg_temp.mi('X');
update public.funcoes_ministerio set nome = 'Ministro de Louvor' where id = pg_temp.fx();
create temp table t_mus (nome text primary key, id uuid);
grant select, insert on t_mus to public;

create function pg_temp.nova_musica(p_ator text, p_titulo text, p_tom text default 'G', p_link text default '') returns text language plpgsql as $$
declare r text;
begin
  r := pg_temp.ler(p_ator, format('select public.salvar_musica(null, %L, ''Autor'', %L, %L)::text', p_titulo, p_tom, p_link));
  if r ~ '^[0-9a-f-]{36}$' then insert into t_mus values (p_titulo, r::uuid); return 'ok'; end if;
  return r;
end $$;
create function pg_temp.escolhe(p_ator text, p_versao integer, p_itens jsonb) returns text language sql as $$
  select pg_temp.ler(p_ator, format('select public.salvar_musicas_culto(%L, %s, %L)::text', pg_temp.oc('EV1'), p_versao, p_itens))
$$;
create function pg_temp.mu(p_nome text) returns uuid language sql as $$ select id from t_mus where nome = p_nome $$;

-- Biblioteca: líder do Louvor e administrador
select is(pg_temp.nova_musica('LX', 'Canção Um'), 'ok', 'líder do Louvor cadastra');
select is(pg_temp.nova_musica('ADM', 'Canção Dois', 'F#m', 'https://exemplo.teste/2'), 'ok', 'administrador cadastra');
select is(pg_temp.nova_musica('PX', 'Canção X'), 'sem_permissao', 'participante do Louvor não cadastra');
select is(pg_temp.nova_musica('LY', 'Canção X'), 'sem_permissao', 'líder de outro ministério não cadastra');
select is(pg_temp.nova_musica('LX', 'cancao um'), 'musica_duplicada', 'mesmo título e autor, sem acento');
select is(pg_temp.nova_musica('LX', 'Canção Três', 'H'), 'dados_invalidos', 'tom que não existe');
select is(pg_temp.nova_musica('LX', 'Canção Três', 'G', 'javascript:alert(1)'), 'dados_invalidos', 'link que não é http');
select is(pg_temp.ler('PX', 'select public.listar_musicas(''CANCAO'') #>> ''{total}'''), '2', 'participante do Louvor lê, com busca sem acento');
select is(pg_temp.ler('NM', 'select coalesce(public.listar_musicas()::text, ''nulo'')'), 'nulo', 'membro não lê a biblioteca');
select is(pg_temp.ler('ANO', 'select public.listar_musicas()::text'), 'negado_banco', 'visitante não executa');

-- Quem escolhe
select is(pg_temp.escolhe('PX', 0, '[]'), 'sem_permissao', 'participante sem escala não escolhe');
select is(pg_temp.nova('LX', 'x1', 'X', pg_temp.oc('EV1')), 'ok', 'escala do Louvor');
select is(pg_temp.vaga('LX', 'x1', 'PX', pg_temp.fx()), 'true:', 'PX como ministro');
select is(pg_temp.escolhe('PX', 0, '[]'), 'sem_permissao', 'rascunho ainda não dá a escolha');
select is(pg_temp.publica('LX', 'x1'), 'publicada', 'publica');
select is(pg_temp.escolhe('PX', 0, jsonb_build_array(jsonb_build_object('musica_id', pg_temp.mu('Canção Um'), 'tom', 'A'),
                                                    jsonb_build_object('musica_id', pg_temp.mu('Canção Dois')))), '1', 'ministro escalado escolhe');
select is(pg_temp.escolhe('LX', 0, '[]'), 'folha_mudou', 'versão antiga é recusada');
reset role;
update public.funcoes_ministerio set nome = 'Vocal' where id = pg_temp.fx();
select is(pg_temp.escolhe('PX', 1, '[]'), 'sem_permissao', 'escalado em outra função não escolhe');
reset role;
update public.funcoes_ministerio set nome = 'Ministro de Louvor' where id = pg_temp.fx();
select is(pg_temp.ler('PX', format('select public.ler_musicas_culto(%L) #>> ''{itens,0,tom}''', pg_temp.oc('EV1'))), 'A', 'quem serve lê as músicas');
select is(pg_temp.ler('NM', format('select coalesce(public.ler_musicas_culto(%L)::text, ''nulo'')', pg_temp.oc('EV1'))), 'nulo', 'quem não serve, não');

-- Arquivada: sai da escolha, continua no culto
select is(pg_temp.ler('LX', format('select public.arquivar_musica(%L, true)::text', pg_temp.mu('Canção Um'))), '', 'arquiva');
select is(pg_temp.escolhe('LX', 1, jsonb_build_array(jsonb_build_object('musica_id', pg_temp.mu('Canção Um')))), '2', 'arquivada que já estava pode ficar');
select is(pg_temp.escolhe('LX', 2, '[]'), '3', 'esvazia');
select is(pg_temp.escolhe('LX', 3, jsonb_build_array(jsonb_build_object('musica_id', pg_temp.mu('Canção Um')))), 'musica_nao_encontrada', 'arquivada não entra de novo');

-- Histórico de uso (hoje = 2026-12-10; EV8 teve culto em 12-03)
reset role;
insert into public.folhas_culto (ocorrencia_id) values (pg_temp.oc('EV8', '2026-12-03')) on conflict do nothing;
insert into public.musicas_culto (ocorrencia_id, musica_id, ordem) values (pg_temp.oc('EV8', '2026-12-03'), pg_temp.mu('Canção Dois'), 1), (pg_temp.oc('EV1'), pg_temp.mu('Canção Dois'), 1);
select is(pg_temp.ler('LX', 'select (public.listar_musicas(''dois'') #>> ''{itens,0,ultima}'') || '' '' || (public.listar_musicas(''dois'') #>> ''{itens,0,vezes}'')'), '2026-12-03 1', 'última vez e quantas vezes');
select is(pg_temp.ler('LX', 'select public.listar_musicas(''dois'') #>> ''{itens,0,proxima}'''), '2026-12-20', 'próximo culto');

-- Recusar a escala tira a escolha
select pg_temp.ler('PX', format('select public.responder_escala(%L, ''recusado'', ''viagem'')::text', pg_temp.es('x1')));
select is(pg_temp.escolhe('PX', 3, '[]'), 'sem_permissao', 'quem recusou não escolhe');

select * from finish();
rollback;
