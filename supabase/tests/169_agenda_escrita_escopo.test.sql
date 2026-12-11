-- T014 (feature 024): QUEM GERENCIA eventos (matriz A6, A7, A8 e A9). Líder só do próprio ministério; "Igreja toda" só administrador; as recusas valem para
-- chamadas diretas à API. Prova COMO cada pessoa, com controle positivo. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(34);

\ir fixtures/agenda_massa.inc

-- Chamadas de teste ------------------------------------------------------------------------------------------------------------------------------------
create function pg_temp.criar(p_ator text, p_min text, p_titulo text default 'Reunião de teste') returns text language sql as $$
  select pg_temp.exec(p_ator, format('select evento_id::text from public.criar_evento(%L, %L, ''reuniao'', ''2026-12-22'', ''19:00'', ''20:00'', false, null, null, null, false, true, false, ''nao_repete'', null, false)',
                                     case when p_min is null then null else pg_temp.mi(p_min) end, p_titulo))
$$;
create function pg_temp.edita(p_ator text, p_evento uuid, p_versao integer, p_escopo text default 'todas', p_oc uuid default null, p_titulo text default 'Título novo',
                              p_data date default '2026-12-22', p_hi time default '19:00', p_hf time default '20:00', p_ate date default null) returns text language sql as $$
  select pg_temp.exec(p_ator, format('select public.editar_evento(%L, %L, %L, %L, %L, ''culto'', %L, %L, %L, false, null, null, null, false, true, false, %L, false)::text',
                                     p_evento, p_versao, p_escopo, p_oc, p_titulo, p_data, p_hi, p_hf, p_ate))
$$;

select ok(pg_temp.agenda_ok(), 'a massa de teste da agenda existe');

-- A6: líder só do que lidera ----------------------------------------------------------------------------------------------------------------------------
select ok(pg_temp.criar('LX', 'X') like 'ok:%', 'controle positivo: líder de X cria evento de X');
select is(pg_temp.criar('LX', 'Y'), 'sem_permissao', 'líder de X NÃO cria evento de Y');
select is(pg_temp.criar('LX', null), 'sem_permissao', 'líder de X NÃO cria evento da "Igreja toda"');
select ok(pg_temp.criar('LXY', 'Y') like 'ok:%', 'líder de X e Y cria em Y');
select is(pg_temp.criar('LZ', 'Z'), 'sem_permissao', 'líder de ministério desativado não cria');
select is(pg_temp.edita('LX', pg_temp.ev('EV2'), 1), 'ok:2', 'líder de X edita evento de X (versão vai a 2)');
select is(pg_temp.edita('LX', pg_temp.ev('EV5'), 1), 'sem_permissao', 'líder de X NÃO edita evento de Y');
select is(pg_temp.edita('LX', pg_temp.ev('EV1'), 1), 'sem_permissao', 'líder de X NÃO edita evento da igreja toda');
select is(pg_temp.exec('LX', format('select public.cancelar_ocorrencias(%L, 1, ''todas'', null, true, false)::text', pg_temp.ev('EV7'))), 'ok:1', 'líder de X cancela evento de X');
select is(pg_temp.exec('LY', format('select public.cancelar_ocorrencias(%L, 1, ''todas'', null, true, false)::text', pg_temp.ev('EV5')) ), 'ok:1', 'líder de Y cancela evento de Y');
select is(pg_temp.exec('LY', format('select public.cancelar_ocorrencias(%L, 1, ''todas'', null, true, false)::text', pg_temp.ev('EV2'))), 'sem_permissao', 'líder de Y NÃO cancela evento de X');
select is(pg_temp.exec('LY', format('select public.excluir_evento(%L)', pg_temp.ev('EV6'))), 'sem_permissao', 'líder de Y NÃO exclui evento de X');
select is(pg_temp.exec('LX', format('select public.excluir_evento(%L)', pg_temp.ev('EV4'))), 'sem_permissao', 'líder NÃO exclui evento da igreja toda');
select is(pg_temp.exec('LX', format('select public.excluir_evento(%L)', pg_temp.ev('EV6'))), 'ok:', 'líder de X exclui evento de X');

-- A7: administrador gerencia qualquer evento ------------------------------------------------------------------------------------------------------------
select ok(pg_temp.criar('ADM', null) like 'ok:%', 'administrador cria evento da igreja toda');
select ok(pg_temp.criar('ADM', 'Y') like 'ok:%', 'administrador cria evento de ministério');
select is(pg_temp.edita('ADM', pg_temp.ev('EV5'), 2), 'ok:3', 'administrador edita evento de Y (já na versão 2 pelo cancelamento)');
select is(pg_temp.exec('ADM', format('select public.excluir_evento(%L)', pg_temp.ev('EV1'))), 'ok:', 'administrador exclui evento da igreja toda');
select is(pg_temp.criar('ADM', 'Z'), 'dados_invalidos', 'ninguém cria evento em ministério desativado (nem o administrador)');

-- A8: participante comum, membro, pendente e visitante não gerenciam; o erro é o mesmo de "não existe" ------------------------------------------------------
select is(pg_temp.criar('PX', 'X'), 'sem_permissao', 'participante comum NÃO cria evento do próprio ministério');
select is(pg_temp.criar('NM', null), 'sem_permissao', 'membro NÃO cria');
select is(pg_temp.criar('PEN', 'X'), 'sem_permissao', 'conta pendente NÃO cria');
select is(pg_temp.criar('ANO', 'X'), 'negado_banco', 'visitante (anon) sem permissão de executar');
select is(pg_temp.edita('PX', pg_temp.ev('EV2'), 2), 'sem_permissao', 'participante NÃO edita evento existente');
select is(pg_temp.edita('PX', gen_random_uuid(), 1), 'sem_permissao', 'participante: evento inexistente dá o MESMO erro (não revela o que existe)');
select is(pg_temp.edita('ADM', gen_random_uuid(), 1), 'nao_encontrado', 'administrador é avisado de que o evento não existe');
select is(pg_temp.exec('NM', format('select public.excluir_evento(%L)', pg_temp.ev('EV8'))), 'sem_permissao', 'membro NÃO exclui');
select is((select count(*)::integer from public.eventos where id = pg_temp.ev('EV8')), 1, 'o evento recusado continua existindo');

-- A9: perder a liderança ou ministério desativado tira a gestão NA HORA ----------------------------------------------------------------------------------
reset role;
update public.participacoes_ministerio set papel = 'participante' where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('LX');
select is(pg_temp.criar('LX', 'X'), 'sem_permissao', 'ex-líder não cria mais');
reset role;
update public.participacoes_ministerio set papel = 'lider' where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('LX');
select ok(pg_temp.criar('LX', 'X') like 'ok:%', 'controle positivo: liderança devolvida, criação devolvida');
reset role;
update public.ministerios set ativo = false, desativado_em = now() where id = pg_temp.mi('X');
select is(pg_temp.criar('LX', 'X'), 'sem_permissao', 'ministério desativado: o líder perde a gestão');
select is(pg_temp.edita('LX', pg_temp.ev('EV8'), 1), 'sem_permissao', 'ministério desativado: o líder não edita os eventos que já existem');
select is(pg_temp.edita('ADM', pg_temp.ev('EV8'), 1), 'ok:2', 'o administrador continua gerenciando evento de ministério desativado');

select * from finish();
rollback;
