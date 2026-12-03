-- T044 (feature 008): MUDANÇAS ao longo do tempo (contracts/matriz-acesso-publico.md §5). O mesmo informativo, depois
-- de cada ação da administradora (pelas funções da 007, com o papel e o JWT dela), muda de resultado para o visitante
-- IMEDIATAMENTE: não há cache de dados nem tarefa agendada. Cada passo confere LISTA (L), LEITURA (R) e IMAGEM (I) do
-- visitante antes e depois: 'LRI' = aparece na lista, abre e tem imagem; '---' = nada; '-' no lugar da imagem = sem imagem.
-- Relógio fixo: hoje = 2026-12-10 (São Paulo), pela massa da 007. Usa a massa da T005 (P1..P4 etc.).
begin;
create extension if not exists pgtap with schema extensions;
select plan(31);

\ir fixtures/informativos_matriz.inc
\ir fixtures/informativos_publicos.inc

-- Executa uma chamada como um ator e devolve o resultado como jsonb (padrão da 091).
create function pg_temp.exec(p_ator text, p_sql text) returns jsonb language plpgsql as $$
declare v jsonb;
begin
  perform pg_temp.como(p_ator);
  execute p_sql into v;
  reset role;
  return v;
end $$;

-- O que o visitante enxerga do recurso: L (lista) R (leitura) I (imagem), '-' quando não.
create function pg_temp.vis(p_codigo text) returns text language plpgsql as $$
declare v_lista boolean; v_le boolean; v_img boolean;
begin
  v_lista := position(p_codigo in (select pg_temp.lista_publica('ANO'))) > 0;
  v_le := pg_temp.le_publico('ANO', p_codigo) = 'v';
  v_img := pg_temp.bytes_imagem_publica('ANO', p_codigo, 'leitura') is not null;
  return case when v_lista then 'L' else '-' end || case when v_le then 'R' else '-' end || case when v_img then 'I' else '-' end;
end $$;

create function pg_temp.agora(p_instante text) returns void language plpgsql as $$
begin
  execute format('create or replace function public.agora_sp() returns timestamptz language sql stable as $f$ select %L::timestamptz $f$', p_instante);
end $$;

-- Atalho para editar mantendo o texto: editar(id, título, fixado, público)
create function pg_temp.editar(p_codigo text, p_titulo text, p_fixado boolean, p_publico boolean) returns jsonb language sql as $$
  select pg_temp.exec('ADM', format('select to_jsonb(public.editar_informativo(%L, %L, %L, %L, %L, null))',
         pg_temp.pub(p_codigo), p_titulo, (select texto from public.informativos where id = pg_temp.pub(p_codigo)), p_fixado, p_publico))
$$;

-- T1: marcar "público" em geral PUBLICADO (G1) -> entra, com a imagem ----------------------------------------------------------
select is(pg_temp.vis('G1'), '---', 'T1 antes: G1 (publicado, não marcado) não aparece');
select is(pg_temp.vis('P1'), 'LRI', 'T1 controle positivo: P1 aparece');
select pg_temp.editar('G1', 'Informativo G1', false, true);
select is(pg_temp.vis('G1'), 'LRI', 'T1 depois: G1 passa a aparecer na lista, na leitura e na imagem');

-- T2: marcar em RASCUNHO (R2) não aparece; depois de publicar, aparece ------------------------------------------------------------
select is(pg_temp.vis('R2'), '---', 'T2 antes: R2 (rascunho) não aparece');
select pg_temp.editar('R2', 'Informativo R2', false, true);
select is(pg_temp.vis('R2'), '---', 'T2: marcado público ainda em rascunho, continua fora');
select pg_temp.exec('ADM', format('select to_jsonb(public.publicar_informativo(%L, null, false))', pg_temp.pub('R2')));
select is(pg_temp.vis('R2'), 'LR-', 'T2 depois de publicar: R2 aparece (na lista e na leitura; sem imagem)');

-- T3: desmarcar (P1) -> sai de tudo ------------------------------------------------------------------------------------------------
select pg_temp.editar('P1', 'Informativo P1', false, false);
select is(pg_temp.vis('P1'), '---', 'T3: desmarcar "público" tira P1 da lista, da leitura e da imagem');
select pg_temp.editar('P1', 'Informativo P1', false, true);
select is(pg_temp.vis('P1'), 'LRI', 'T3: marcar de novo traz P1 de volta, no mesmo id');

-- T4 e T5: arquivar (P3) sai; voltar a publicar volta NO MESMO ID ---------------------------------------------------------------------
select pg_temp.exec('ADM', format('select to_jsonb(public.arquivar_informativo(%L))', pg_temp.pub('P3')));
select is(pg_temp.vis('P3'), '---', 'T4: arquivar tira P3 de tudo');
select pg_temp.exec('ADM', format('select to_jsonb(public.publicar_informativo(%L, null, false))', pg_temp.pub('P3')));
select is(pg_temp.vis('P3'), 'LRI', 'T5: voltar a publicar traz P3 de volta');
select is(pg_temp.lista_publica('ANO') like '%P3%', true, 'T5: e é o mesmo id (o link antigo volta a funcionar)');

-- T6 e T7: a validade vence sozinha (relógio dois dias adiante); nova validade traz de volta ------------------------------------------
select pg_temp.agora('2026-12-13 12:00:00+00');
select is(pg_temp.vis('P3'), '---', 'T6: com a validade vencida (12/12), P3 sai sem tarefa agendada');
select pg_temp.exec('ADM', format('select to_jsonb(public.publicar_informativo(%L, %L::date, true))', pg_temp.pub('P3'), '2026-12-31'));
select is(pg_temp.vis('P3'), 'LRI', 'T7: com nova validade (31/12), P3 volta');
select pg_temp.editar('P3', 'Informativo P3', false, true);  -- editar sem validade = remove a validade
select is(pg_temp.vis('P3'), 'LRI', 'T7: sem validade (removida), P3 segue aparecendo');
select pg_temp.agora('2026-12-10 12:00:00+00');

-- T8: excluir (P4, com imagem) -> some e a imagem deixa de existir --------------------------------------------------------------------------
select is(pg_temp.vis('P4'), 'LRI', 'T8 antes: P4 aparece, com imagem');
select pg_temp.exec('ADM', format('select to_jsonb(public.excluir_informativo(%L))', pg_temp.pub('P4')));
select is(pg_temp.vis('P4'), '---', 'T8: excluir tira P4 de tudo');
select is((select count(*) from public.imagens_informativo where informativo_id = pg_temp.pub('P4')), 0::bigint, 'T8: e a imagem deixa de existir');

-- T9: editar conteúdo -> o conteúdo novo aparece, "editado em" preenchido, mesmo id --------------------------------------------------------------
select pg_temp.exec('ADM', format('select to_jsonb(public.editar_informativo(%L, ''Título novo'', ''Texto novo'', false, true, null))', pg_temp.pub('P1')));
select is((select titulo || '|' || texto from public.ler_informativo_publico(pg_temp.pub('P1'))), 'Título novo|Texto novo', 'T9: o conteúdo novo é o que o visitante lê');
select is((select editado_em is not null from public.ler_informativo_publico(pg_temp.pub('P1'))), true, 'T9: "editado em" fica preenchido');
select is(pg_temp.le_publico('ANO', 'P1'), 'v', 'T9: no mesmo id');

-- T10: trocar a imagem -> a versão muda e a imagem nova é entregue ---------------------------------------------------------------------------------
create temp table versao_antes as select imagem_versao from public.informativos where id = pg_temp.pub('P1');
select pg_temp.exec('ADM', format($q$select to_jsonb(public.salvar_imagem_informativo(%L, 'Nova descrição', %L::bytea, %L::bytea))$q$,
  pg_temp.pub('P1'),
  '\xffd8ffe000104a46494600010100000100010000' || '0a0b0c0d' || 'ffd9',
  '\xffd8ffe000104a46494600010100000100010000ffd9'));
select isnt((select imagem_versao from public.informativos where id = pg_temp.pub('P1')), (select imagem_versao from versao_antes), 'T10: a versão da imagem mudou (o endereço da imagem muda junto)');
select is(substring(pg_temp.bytes_imagem_publica('ANO', 'P1', 'leitura') from 21 for 4), '\x0a0b0c0d'::bytea, 'T10: o visitante recebe a imagem NOVA');
select is((select imagem_alt from public.ler_informativo_publico(pg_temp.pub('P1'))), 'Nova descrição', 'T10: com a nova descrição');

-- T11: fixar (P3) -> sobe ao topo sem aparecer o campo "fixado" ------------------------------------------------------------------------------------
select pg_temp.editar('P3', 'Informativo P3', true, true);
select is(position('P3' in pg_temp.lista_publica('ANO')) < position('P1' in pg_temp.lista_publica('ANO')), true, 'T11: P3 fixado fica antes de P1');
select is(pg_get_function_result('public.listar_informativos_publicos(integer)'::regprocedure) like '%fixado%', false, 'T11: o campo "fixado" não aparece na resposta');

-- T12: tornar público um de ministério é recusado pela 007 e segue fora --------------------------------------------------------------------------
select is(pg_temp.tenta('ADM', format('select public.editar_informativo(%L, ''Informativo X1'', ''Texto'', false, true, null)', pg_temp.pub('X1'))),
          'publico_so_geral', 'T12: marcar público um de ministério: publico_so_geral');
select is(pg_temp.vis('X1'), '---', 'T12: X1 continua fora');

-- T13: marcado público e voltando a rascunho (forçado no banco) -> sai ------------------------------------------------------------------------------
select is(pg_temp.vis('G1'), 'LRI', 'T13 antes: G1 aparece');
update public.informativos set situacao = 'rascunho', publicado_em = null where id = pg_temp.pub('G1');
select is(pg_temp.vis('G1'), '---', 'T13: voltou a rascunho, sai de tudo (mesmo marcado público)');

-- T14: três mudanças seguidas -> vale a última, nunca um estado intermediário -------------------------------------------------------------------------
select pg_temp.exec('ADM', format('select to_jsonb(public.publicar_informativo(%L, null, false))', pg_temp.pub('G1')));
select pg_temp.exec('ADM', format('select to_jsonb(public.arquivar_informativo(%L))', pg_temp.pub('G1')));
select is(pg_temp.vis('G1'), '---', 'T14: arquivado, fora');
select pg_temp.exec('ADM', format('select to_jsonb(public.publicar_informativo(%L, null, false))', pg_temp.pub('G1')));
select is(pg_temp.vis('G1'), 'LRI', 'T14: publicado de novo, dentro: o estado final reflete a última ação');

select * from finish();
rollback;
