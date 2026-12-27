-- Feature 035: funções do ministério (quem configura, uma por vez), ver separado de editar, a aba Cultos e os lembretes do Início.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
\ir fixtures/culto_massa.inc

create function pg_temp.funcoes(p_ator text, p_min text, p_serve boolean, p_organiza boolean, p_so_lideres boolean, p_musicas boolean) returns text language sql as $$
  select pg_temp.ler(p_ator, format('select public.configurar_funcoes_ministerio(%L, %L, %L, %L, %L)::text', pg_temp.mi(p_min), p_serve, p_organiza, p_so_lideres, p_musicas))
$$;
-- Um campo do culto EV1 na aba do ministério ('nulo' quando a pessoa não vê a aba ou o campo não vem).
create function pg_temp.aba(p_ator text, p_min text, p_caminho text) returns text language sql as $$
  select pg_temp.ler(p_ator, format('select coalesce((select c #>> %L from jsonb_array_elements(public.cultos_do_ministerio(%L)) c where c ->> ''ocorrencia_id'' = %L), ''nulo'')',
    string_to_array(p_caminho, '.'), pg_temp.mi(p_min), pg_temp.oc('EV1')))
$$;
create function pg_temp.lembrete(p_ator text, p_campo text) returns text language sql as $$
  select pg_temp.ler(p_ator, format('select coalesce((select c ->> %L from jsonb_array_elements(public.lembretes_dos_cultos()) c where c ->> ''ocorrencia_id'' = %L), ''nulo'')',
    p_campo, pg_temp.oc('EV1')))
$$;
-- EV1 cai dentro dos sete dias dos lembretes.
update public.ocorrencias_evento set data = public.hoje_sp() + 3 where id = pg_temp.oc('EV1');

-- Sem ministério com a função, o lembrete é do administrador ----------------------------------------------------------------
select is(pg_temp.lembrete('ADM', 'sem_ordem'), 'true', 'sem responsável, o administrador é lembrado da ordem');
select is(pg_temp.lembrete('ADM', 'sem_musicas'), 'true', 'e das músicas');
select is(pg_temp.lembrete('LX', 'sem_ordem'), 'nulo', 'líder sem a função não é lembrado');

-- Configurar -----------------------------------------------------------------------------------------------------------------
select is(pg_temp.funcoes('LX', 'X', true, true, false, true), 'sem_permissao', 'líder não configura o próprio ministério');
select is(pg_temp.funcoes('ANO', 'X', true, true, false, true), 'negado_banco', 'visitante não executa');
select is(pg_temp.funcoes('ADM', 'X', true, true, false, true), '', 'administrador liga as três em X');
select is(pg_temp.funcoes('ADM', 'Y', true, true, false, false), '', 'e passa a ordem para Y');
reset role;
select results_eq($$select organiza_culto, cuida_das_musicas from public.ministerios where id = pg_temp.mi('X')$$, $$values (false, true)$$, 'a ordem saiu de X; as músicas ficaram');
select is(pg_temp.funcoes('ADM', 'X', true, false, true, true), '', '"só os líderes" sem montar a ordem');
reset role;
select is((select so_lideres_organizam from public.ministerios where id = pg_temp.mi('X')), false, 'não fica guardado');

-- Toda a equipe edita; depois, só os líderes, mas todos continuam vendo ------------------------------------------------------
select is(pg_temp.ler('PY', 'select public.organizo_cultos()::text'), 'true', 'toda a equipe edita');
select is(pg_temp.aba('PY', 'Y', 'folha.edito'), 'true', 'e a aba oferece a edição');
select is(pg_temp.funcoes('ADM', 'Y', true, true, true, false), '', 'só os líderes editam');
select is(pg_temp.ler('PY', 'select public.organizo_cultos()::text'), 'false', 'participante deixa de editar');
select is(pg_temp.ler('PY', format('select public.salvar_observacoes_culto(%L, ''x'')::text', pg_temp.oc('EV1'))), 'sem_permissao', 'o banco recusa a gravação');
select is(pg_temp.ler('PY', format('select public.pode_ver_culto(%L)::text', pg_temp.oc('EV1'))), 'true', 'mas continua vendo a folha');
select is(pg_temp.aba('PY', 'Y', 'folha.edito'), 'false', 'e a aba mostra sem oferecer a edição');
select is(pg_temp.ler('LY', 'select public.organizo_cultos()::text'), 'true', 'o líder edita');

-- A aba: cada ministério só com o que lhe cabe ---------------------------------------------------------------------------------
select is(pg_temp.aba('PX', 'X', 'folha'), 'nulo', 'X não monta a ordem: não recebe a folha');
select is(pg_temp.aba('PX', 'X', 'musicas.quantas'), '0', 'X cuida das músicas');
select is(pg_temp.aba('PY', 'Y', 'musicas'), 'nulo', 'Y não cuida das músicas');
select is(pg_temp.aba('PY', 'Y', 'folha.equipes.0.sem_escala'), 'true', 'Y vê que falta a escala de X');
select is(pg_temp.ler('PY', format('select coalesce(public.cultos_do_ministerio(%L)::text, ''nulo'')', pg_temp.mi('X'))), 'nulo', 'quem não participa de X não vê a aba de X');
select is(pg_temp.ler('NM', format('select coalesce(public.cultos_do_ministerio(%L)::text, ''nulo'')', pg_temp.mi('X'))), 'nulo', 'membro também não');
select is(pg_temp.ler('ANO', format('select public.cultos_do_ministerio(%L)::text', pg_temp.mi('X'))), 'negado_banco', 'visitante não executa');

-- Rascunho: só quem gere sabe que existe -----------------------------------------------------------------------------------------
reset role;
update public.funcoes_ministerio set nome = 'Ministra de Louvor' where id = pg_temp.fx();
select is(pg_temp.nova('LX', 'x1', 'X', pg_temp.oc('EV1')), 'ok', 'escala em rascunho');
select is(pg_temp.vaga('LX', 'x1', 'PX', pg_temp.fx()), 'true:', 'PX como ministra');
select is(pg_temp.aba('LX', 'X', 'escala.situacao'), 'rascunho', 'o líder vê o rascunho');
select is(pg_temp.aba('PX', 'X', 'escala'), 'nulo', 'o participante não');
select is(pg_temp.aba('PY', 'Y', 'folha.equipes.0.sem_escala'), 'true', 'nem a equipe que monta a ordem');
select is(pg_temp.lembrete('PX', 'sem_musicas'), 'nulo', 'rascunho não gera lembrete');
select is(pg_temp.publica('LX', 'x1'), 'publicada', 'publica');
select is(pg_temp.aba('PX', 'X', 'escala.situacao'), 'publicada', 'agora o participante vê');
select is(pg_temp.aba('LX', 'X', 'escala.sem_resposta'), '1', 'o líder vê quem falta responder');
select is(pg_temp.aba('PX', 'X', 'escala.sem_resposta'), '0', 'o participante não recebe essa contagem');
select ok(pg_temp.aba('PX', 'X', 'musicas.ministros.0') <> 'nulo', 'mostra quem escolhe as músicas');

-- Lembretes: líderes da função e quem está escalado para ela ---------------------------------------------------------------------
select is(pg_temp.lembrete('PX', 'sem_musicas'), 'true', 'a ministra escalada é lembrada das músicas');
select is(pg_temp.lembrete('PX', 'sem_ordem'), 'false', 'e não da ordem');
select is(pg_temp.lembrete('LX', 'sem_musicas'), 'true', 'o líder de X também');
select is(pg_temp.lembrete('LY', 'sem_ordem'), 'true', 'o líder de Y, da ordem');
select is(pg_temp.lembrete('PY', 'sem_ordem'), 'nulo', 'o resto da equipe, não');
select is(pg_temp.lembrete('ADM', 'sem_ordem'), 'nulo', 'nem o administrador, agora que há responsável');
reset role;
update public.ocorrencias_evento set cancelada = true where id = pg_temp.oc('EV1');
select is(pg_temp.lembrete('LY', 'sem_ordem'), 'nulo', 'culto cancelado não gera lembrete');
select is(pg_temp.aba('LY', 'Y', 'cancelado'), 'true', 'mas aparece como cancelado na aba');

select * from finish();
rollback;
