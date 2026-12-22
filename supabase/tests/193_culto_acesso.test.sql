-- Feature 031: quem vê a página do culto, o que ela mostra e quem organiza (FR-001 a FR-013, FR-024; SC-002).
begin;
create extension if not exists pgtap with schema extensions;
select plan(37);
\ir fixtures/culto_massa.inc

create function pg_temp.ve_culto(p_ator text, p_oc uuid) returns text language sql as $$
  select pg_temp.ler(p_ator, format('select public.pode_ver_culto(%L)::text', p_oc))
$$;
create function pg_temp.culto(p_ator text, p_oc uuid, p_caminho text) returns text language sql as $$
  select pg_temp.ler(p_ator, format('select coalesce((public.ler_culto(%L) #>> %L), ''nulo'')', p_oc, string_to_array(p_caminho, '.')))
$$;

-- Configuração: só administrador ------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.ler('LX', format('select public.configurar_culto(array[%L]::uuid[], null)::text', pg_temp.mi('X'))), 'sem_permissao', 'líder não configura');
select is(pg_temp.ler('NM', 'select coalesce(public.ler_configuracao_culto()::text, ''nulo'')'), 'nulo', 'membro não lê a configuração');
select is(pg_temp.ler('NM', format('select public.salvar_observacoes_culto(%L, ''x'')::text', pg_temp.oc('EV1'))), 'sem_permissao', 'membro não escreve observações');

-- Antes de haver escalas: administração e líderes de equipe veem; participantes e membros não ------------------------------------------------------------
select is(pg_temp.ve_culto('ADM', pg_temp.oc('EV1')), 'true', 'administrador vê');
select is(pg_temp.ve_culto('LX', pg_temp.oc('EV1')), 'true', 'líder de equipe vê');
select is(pg_temp.ve_culto('PX', pg_temp.oc('EV1')), 'false', 'participante sem escala não vê');
select is(pg_temp.ve_culto('NM', pg_temp.oc('EV1')), 'false', 'membro sem escala não vê');
select is(pg_temp.ve_culto('PEN', pg_temp.oc('EV1')), 'false', 'conta pendente não vê');
select is(pg_temp.culto('NM', pg_temp.oc('EV1'), 'culto.titulo'), 'nulo', 'quem não vê recebe nulo (mesma resposta de culto que não existe)');
select is(pg_temp.culto('ADM', gen_random_uuid(), 'culto.titulo'), 'nulo', 'culto que não existe');

-- Rascunho não dá acesso; publicar dá --------------------------------------------------------------------------------------------------------------------
select is(pg_temp.nova('LX', 'x1', 'X', pg_temp.oc('EV1')), 'ok', 'líder cria a escala do culto');
select is(pg_temp.vaga('LX', 'x1', 'PX', pg_temp.fx()), 'true:', 'escala PX');
select is(pg_temp.ve_culto('PX', pg_temp.oc('EV1')), 'false', 'rascunho não dá acesso');
select is(pg_temp.culto('ADM', pg_temp.oc('EV1'), 'equipes.0.situacao'), 'indefinida', 'rascunho aparece como ainda não definida');
select is(pg_temp.publica('LX', 'x1'), 'publicada', 'publica');
select is(pg_temp.ve_culto('PX', pg_temp.oc('EV1')), 'true', 'escalado passa a ver');
select is(pg_temp.culto('PX', pg_temp.oc('EV1'), 'equipes.0.situacao'), 'definida', 'equipe X definida');
select is(pg_temp.culto('PX', pg_temp.oc('EV1'), 'equipes.0.pessoas.0.funcoes.0'), 'Funcao X 031', 'com a função');
select is(pg_temp.culto('PX', pg_temp.oc('EV1'), 'equipes.1.situacao'), 'indefinida', 'equipe Y sem escala');
select is(pg_temp.ler('PX', 'select public.meu_proximo_culto() #>> ''{titulo}'''), 'Evento EV1', 'cartão do início');
select ok(pg_temp.ler('PX', format('select public.ler_culto(%L)::text', pg_temp.oc('EV1'))) !~ '(resposta|motivo|troca)', 'a página não traz respostas, motivos nem trocas');

-- Recusar tira o acesso -----------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.ler('PX', format('select public.responder_escala(%L, ''recusado'', ''viagem'')::text', pg_temp.es('x1'))) like '%sem_permissao%', false, 'PX recusa');
select is(pg_temp.ve_culto('PX', pg_temp.oc('EV1')), 'false', 'quem recusou deixa de ver');
select is(pg_temp.culto('ADM', pg_temp.oc('EV1'), 'equipes.0.pessoas'), '[]', 'quem recusou não aparece');

-- Pendências: só organizadores -----------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.ler('LX', 'select coalesce(public.pendencias_cultos()::text, ''nulo'')'), 'nulo', 'líder sem ser organizador não vê pendências');
select is(pg_temp.ler('ADM', format('select (e ->> ''vagas_vazias'') from jsonb_array_elements(public.pendencias_cultos()) c, jsonb_array_elements(c -> ''equipes'') e
   where c ->> ''ocorrencia_id'' = %L and e ->> ''ministerio_id'' = %L', pg_temp.oc('EV1'), pg_temp.mi('X'))), '1', 'vaga de quem recusou conta como vazia');
select is(pg_temp.ler('ADM', format('select (e ->> ''sem_escala'') from jsonb_array_elements(public.pendencias_cultos()) c, jsonb_array_elements(c -> ''equipes'') e
   where c ->> ''ocorrencia_id'' = %L and e ->> ''ministerio_id'' = %L', pg_temp.oc('EV1'), pg_temp.mi('Y'))), 'true', 'equipe Y sem escala');

-- Ministério responsável: organiza, mas não alcança as escalas dos outros ------------------------------------------------------------------------------------
select is(pg_temp.ler('ADM', format('select public.configurar_culto(array[%L, %L]::uuid[], %L)::text', pg_temp.mi('X'), pg_temp.mi('Y'), pg_temp.mi('Y'))), '', 'administrador define o responsável');
select is(pg_temp.ve_culto('PY', pg_temp.oc('EV1')), 'true', 'participante do ministério responsável vê');
select is(pg_temp.ler('PY', format('select public.salvar_observacoes_culto(%L, ''Chegar cedo'')::text', pg_temp.oc('EV1'))), '', 'e escreve observações');
select is(pg_temp.culto('LX', pg_temp.oc('EV1'), 'observacoes'), 'Chegar cedo', 'quem vê a página lê as observações');
select is(pg_temp.ler('PY', format('select coalesce(public.ler_escala(%L)::text, ''nulo'')', pg_temp.es('x1'))), 'nulo', 'organizar não dá acesso à escala de outro ministério');
select is(pg_temp.ler('PY', format('select public.marcar_equipe_no_culto(%L, %L, false)::text', pg_temp.oc('EV1'), pg_temp.mi('X'))), 'equipe_com_escala', 'não marca "não serve" com escala publicada');
select is(pg_temp.ler('PY', format('select public.marcar_equipe_no_culto(%L, %L, false)::text', pg_temp.oc('EV1'), pg_temp.mi('Y'))), '', 'marca Y como não servindo');
select is(pg_temp.culto('ADM', pg_temp.oc('EV1'), 'equipes.1.situacao'), 'nao_serve', 'aparece como não servindo');

-- Navegação entre os cultos que a pessoa vê ------------------------------------------------------------------------------------------------------------------
select is(pg_temp.culto('ADM', pg_temp.oc('EV2'), 'proximo'), pg_temp.oc('EV3')::text, 'próximo culto');
select is(pg_temp.ler('ANO', 'select public.meu_proximo_culto()::text'), 'negado_banco', 'visitante não executa');

select * from finish();
rollback;
