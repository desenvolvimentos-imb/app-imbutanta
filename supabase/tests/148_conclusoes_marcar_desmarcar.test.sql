-- T008 (feature 017): marcar, desmarcar e limpar (matriz §1, regras C2 a C5). Prova: só se marca estudo PUBLICADO que a pessoa pode ler; todas as
-- negativas dão o MESMO erro (não revelam que o estudo existe); repetir não duplica e mantém a primeira data; desmarcar e limpar só mexem
-- nas conclusões da própria pessoa. Controle positivo em cada recusa. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(30);

\ir fixtures/conclusoes_massa.inc

create function pg_temp.marcar(p_ator text, p_cod text) returns text language sql as
  $$ select pg_temp.exec(p_ator, format('select public.marcar_conclusao_estudo(%L)', pg_temp.est(p_cod))) $$;
create function pg_temp.n(p_ator text, p_cod text) returns bigint language sql as
  $$ select count(*) from public.conclusoes_estudo where pessoa_id = pg_temp.ator(p_ator) and estudo_id = pg_temp.est(p_cod) $$;

select ok(pg_temp.conc_ok(), 'a massa de teste da conclusão existe');

-- C2: controle positivo e negativas idênticas -----------------------------------------------------------------------------------------------
select ok(pg_temp.marcar('PY', 'G2') like 'ok:%', 'controle positivo: PY marca G2 (geral, publicado)');
select is(pg_temp.n('PY', 'G2'), 1::bigint, 'a conclusão de PY em G2 existe');
select ok(pg_temp.marcar('PY', 'Y2') like 'ok:%', 'controle positivo: PY marca Y2 (do ministério dela)');
select is(pg_temp.marcar('NM', 'X2'), 'estudo_indisponivel', 'NM não participa de X: estudo_indisponivel');
select is(pg_temp.marcar('PX', 'Y2'), 'estudo_indisponivel', 'PX não participa de Y: estudo_indisponivel');
select is(pg_temp.exec('NM', format('select public.marcar_conclusao_estudo(%L)', gen_random_uuid())), 'estudo_indisponivel', 'estudo que não existe: o MESMO erro');
select is(pg_temp.marcar('LX', 'X1'), 'estudo_indisponivel', 'rascunho de X (nem a líder conclui rascunho): o mesmo erro');
select is(pg_temp.marcar('ADM', 'G1'), 'estudo_indisponivel', 'rascunho geral (nem o administrador, que o lê): o mesmo erro');
select is(pg_temp.marcar('NM', 'G3'), 'estudo_indisponivel', 'arquivado: o mesmo erro (sai do cálculo)');
select is(pg_temp.marcar('PEN', 'G2'), 'estudo_indisponivel', 'conta pendente: o mesmo erro');
select is(pg_temp.marcar('REC', 'G2'), 'estudo_indisponivel', 'conta com acesso removido: o mesmo erro');
select is(pg_temp.marcar('ANO', 'G2'), 'negado_banco', 'visitante: sem permissão de executar');
select ok(pg_temp.marcar('ADM', 'Y2') like 'ok:%', 'administrador conclui estudo publicado de qualquer ministério (ele pode ler)');
select is((select count(distinct m) from (select pg_temp.marcar('NM', 'X2') m union all select pg_temp.marcar('NM', 'G3')
           union all select pg_temp.marcar('NM', 'X1') union all select pg_temp.exec('NM', format('select public.marcar_conclusao_estudo(%L)', gen_random_uuid()))) t),
          1::bigint, 'inexistente, arquivado, rascunho e proibido: UMA só mensagem (nada revela se o estudo existe)');

-- C3: repetir não duplica e mantém a primeira data ---------------------------------------------------------------------------------------------
select is(pg_temp.ler('PX', format('select public.marcar_conclusao_estudo(%L) = %L::timestamptz', pg_temp.est('X2'), '2026-12-09 11:00+00')), 'true', 'marcar de novo devolve a PRIMEIRA data');
select is(pg_temp.n('PX', 'X2'), 1::bigint, 'continua uma só conclusão de PX em X2');

-- C4: desmarcar só apaga a própria -----------------------------------------------------------------------------------------------------------------
select is(pg_temp.exec('LX', format('select public.desmarcar_conclusao_estudo(%L)', pg_temp.est('X2'))), 'ok:', 'LX desmarca X2');
select is(pg_temp.n('LX', 'X2'), 0::bigint, 'a conclusão de LX em X2 sumiu');
select is(pg_temp.n('PX', 'X2'), 1::bigint, 'a de PX em X2 continua (desmarcar não mexe na de outra pessoa)');
select is(pg_temp.exec('ADM', format('select public.desmarcar_conclusao_estudo(%L)', pg_temp.est('X2'))), 'ok:', 'ADM desmarca X2 (não tem conclusão lá): sem erro');
select is(pg_temp.n('PX', 'X2') + pg_temp.n('EXP', 'X2'), 2::bigint, 'ADM não apagou as de PX nem de EXP (administrador não desfaz conclusão alheia)');
select is(pg_temp.exec('EXP', format('select public.desmarcar_conclusao_estudo(%L)', pg_temp.est('X2'))), 'ok:', 'EXP (saiu de X) ainda desmarca a própria');
select is(pg_temp.n('EXP', 'X2'), 0::bigint, 'a de EXP sumiu');
select is(pg_temp.exec('PX', format('select public.desmarcar_conclusao_estudo(%L)', pg_temp.est('X3'))), 'ok:', 'PX desmarca X3 mesmo arquivado (é um dado dela)');

-- C5: limpar só apaga as próprias -------------------------------------------------------------------------------------------------------------------
select is(pg_temp.exec('PX', 'select public.limpar_meu_progresso()'), 'ok:2', 'PX limpa e recebe a contagem (G2 e X2; X3 já tinha desmarcado)');
select is((select count(*) from public.conclusoes_estudo where pessoa_id = pg_temp.ator('PX')), 0::bigint, 'PX ficou sem nenhuma');
select is((select count(*) from public.conclusoes_estudo where pessoa_id <> pg_temp.ator('PX')), 5::bigint, 'as de outras pessoas ficaram (ADM G2 e Y2, NM G2, PY G2 e Y2)');
select is(pg_temp.exec('ANO', 'select public.limpar_meu_progresso()'), 'negado_banco', 'visitante não limpa');
select is(pg_temp.exec('ANO', format('select public.desmarcar_conclusao_estudo(%L)', pg_temp.est('G2'))), 'negado_banco', 'visitante não desmarca');

select * from finish();
rollback;
