-- Feature 034: "Avisar a equipe" (quem pode, quem recebe, quando) e as pendências da folha.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);
\ir fixtures/culto_massa.inc

create function pg_temp.avisa(p_ator text, p_oc uuid) returns text language sql as $$
  select pg_temp.ler(p_ator, format('select public.avisar_equipe_culto(%L)::text', p_oc))
$$;
create function pg_temp.sit() returns text language sql as $$
  select pg_temp.ler('ADM', format('select public.situacao_do_aviso(%L) ->> ''situacao''', pg_temp.oc('EV1')))
$$;
create function pg_temp.recebidas(p_pessoa text, p_tipo text) returns integer language sql security definer as $$
  select count(*)::integer from public.notificacoes where perfil_id = pg_temp.ator(p_pessoa) and tipo::text = p_tipo
$$;
create function pg_temp.pend(p_campo text) returns text language sql as $$
  select pg_temp.ler('ADM', format('select c ->> %L from jsonb_array_elements(public.pendencias_cultos()) c where c ->> ''ocorrencia_id'' = %L', p_campo, pg_temp.oc('EV1')))
$$;

select is(pg_temp.avisa('LX', pg_temp.oc('EV1')), 'sem_permissao', 'líder não avisa');
select is(pg_temp.ler('LX', format('select coalesce(public.situacao_do_aviso(%L)::text, ''nulo'')', pg_temp.oc('EV1'))), 'nulo', 'nem lê a situação');
select is(pg_temp.sit(), 'vazia', 'folha vazia');
select is(pg_temp.avisa('ADM', pg_temp.oc('EV1')), 'folha_vazia', 'nada a avisar');
select is(pg_temp.pend('sem_ordem') || pg_temp.pend('sem_pregador') || pg_temp.pend('sem_musicas'), 'truetruetrue', 'pendências da folha');
select is(pg_temp.pend('total_equipes'), '2', 'quantas equipes o culto tem');

select is(pg_temp.nova('LX', 'x1', 'X', pg_temp.oc('EV1')), 'ok', 'escala');
select is(pg_temp.vaga('LX', 'x1', 'PX', pg_temp.fx()), 'true:', 'PX escalado');
select is(pg_temp.publica('LX', 'x1'), 'publicada', 'publica');
select is(pg_temp.ler('ADM', format('select public.salvar_folha_culto(%L, 0, %L, ''[{"titulo":"Palavra"}]'')::text', pg_temp.oc('EV1'), jsonb_build_object('pregador_id', pg_temp.ator('NM')))), '1', 'monta a folha');
select is(pg_temp.pend('sem_ordem') || pg_temp.pend('sem_pregador'), 'falsefalse', 'pendências resolvidas');
select is(pg_temp.sit(), 'nova', 'pronta para o primeiro aviso');
select is(pg_temp.avisa('ADM', pg_temp.oc('EV1')), '2', 'avisa o escalado e quem prega');
select is(pg_temp.recebidas('PX', 'folha_pronta') + pg_temp.recebidas('NM', 'folha_pronta'), 2, 'uma notificação para cada');
select is(pg_temp.avisa('ADM', pg_temp.oc('EV1')), 'equipe_ja_avisada', 'sem mudança, não repete');

select is(pg_temp.ler('ADM', format('select public.salvar_observacoes_culto(%L, ''Chegar cedo'')::text', pg_temp.oc('EV1'))), '', 'muda a observação');
select is(pg_temp.sit(), 'mudou', 'mudou depois do aviso');
select pg_temp.ler('PX', format('select public.responder_escala(%L, ''recusado'', ''viagem'')::text', pg_temp.es('x1')));
select is(pg_temp.avisa('ADM', pg_temp.oc('EV1')), '1', 'quem recusou não é avisado');
select is(pg_temp.recebidas('NM', 'folha_mudou'), 1, 'agora como mudança');
select is(pg_temp.avisa('ADM', pg_temp.oc('EV8', '2026-12-03')), 'culto_encerrado', 'culto passado');

select * from finish();
rollback;
