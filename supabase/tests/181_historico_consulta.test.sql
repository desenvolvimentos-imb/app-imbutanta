-- 029 / US1, US3, US4, US6 (RF-014 a RF-023): QUEM consulta o histórico e o que cada filtro devolve, COMO cada pessoa (administrador, líder de X, líder de Y,
-- participante, conta pendente, sem acesso e visitante). Controle positivo em cada negação. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(40);

\ir fixtures/relatorios_massa.inc

select ok(pg_temp.relatorios_ok(), 'a massa existe e deixou registros') ;
select ok((select count(*) from public.historico_atividades) > 20, 'a massa deixou registros no histórico');

-- Quem pode abrir ---------------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.ler('ADM', 'select (count(*) > 0)::text from public.historico_listar()'), 'true', 'controle positivo: administrador lê a lista');
select is(pg_temp.exec('PX', 'select count(*) from public.historico_listar()'), 'sem_permissao', 'participante: recusado');
select is(pg_temp.exec('PEN', 'select count(*) from public.historico_listar()'), 'sem_permissao', 'conta pendente: recusada');
select is(pg_temp.exec('REC', 'select count(*) from public.historico_listar()'), 'sem_permissao', 'conta sem acesso: recusada');
select is(pg_temp.exec('ANO', 'select count(*) from public.historico_listar()'), 'negado_banco', 'visitante: sem permissão de executar');
select is(pg_temp.exec('PX', 'select * from public.historico_inicio()'), 'sem_permissao', 'participante: início recusado');
select is(pg_temp.exec('PX', 'select public.historico_opcoes()::text'), 'sem_permissao', 'participante: opções recusadas');

-- Líder: só o ministério que lidera ---------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.ler('LX', 'select (count(*) > 0)::text from public.historico_listar()'), 'true', 'controle positivo: líder de X lê');
select is(pg_temp.ler('LX', format('select count(*) from public.historico_listar() where ministerio_id is distinct from %L', pg_temp.mi('X'))), '0', 'líder de X só vê registros de X (nenhum de outro ministério nem sem ministério)');
select is(pg_temp.ler('LY', format('select count(*) from public.historico_listar() where ministerio_id is distinct from %L', pg_temp.mi('Y'))), '0', 'líder de Y só vê registros de Y');
select is(pg_temp.ler('LX', format('select count(*) from public.historico_listar(jsonb_build_object(''ministerio'', %L))', pg_temp.mi('Y'))), '0', 'líder de X pedindo Y: nada');
select is(pg_temp.ler('LX', 'select count(*) from public.historico_listar(''{"area":"contas"}'')'), '0', 'líder não vê a área de contas');

-- Detalhe: mesma resposta para o que não existe e para o que não pode ver ---------------------------------------------------------------------------------------
select h.id as id_x from public.historico_atividades h where h.ministerio_id = pg_temp.mi('X') order by h.id limit 1 \gset
select h.id as id_y from public.historico_atividades h where h.ministerio_id = pg_temp.mi('Y') order by h.id limit 1 \gset
select h.id as id_conta from public.historico_atividades h where h.tipo_item = 'conta' order by h.id limit 1 \gset
select is(pg_temp.ler('ADM', format('select id::text from public.historico_detalhe(%s)', :id_x)), :'id_x', 'administrador abre o detalhe');
select is(pg_temp.ler('LX', format('select id::text from public.historico_detalhe(%s)', :id_x)), :'id_x', 'líder abre o detalhe de X');
select is(pg_temp.exec('LY', format('select id::text from public.historico_detalhe(%s)', :id_x)), 'sem_permissao', 'líder de Y: detalhe de X recusado');
select is(pg_temp.exec('LX', format('select id::text from public.historico_detalhe(%s)', :id_conta)), 'sem_permissao', 'líder: detalhe de uma conta recusado');
select is(pg_temp.exec('LX', 'select id::text from public.historico_detalhe(999999999)'), 'sem_permissao', 'detalhe inexistente dá o MESMO erro');
select is(pg_temp.exec('PX', format('select id::text from public.historico_detalhe(%s)', :id_x)), 'sem_permissao', 'participante: detalhe recusado');

-- Perder a liderança tira o acesso na hora ----------------------------------------------------------------------------------------------------------------------
update public.participacoes_ministerio set papel = 'participante' where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('LX');
select is(pg_temp.exec('LX', 'select count(*) from public.historico_listar()'), 'sem_permissao', 'ex-líder: recusado logo depois de perder a liderança');
update public.participacoes_ministerio set papel = 'lider' where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('LX');
select is(pg_temp.ler('LX', 'select (count(*) > 0)::text from public.historico_listar()'), 'true', 'liderança devolvida, acesso devolvido');

-- Filtros ---------------------------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.ler('ADM', 'select count(*) from public.historico_listar(''{"area":"escalas"}'') where area <> ''escalas'''), '0', 'filtro por área');
select ok(pg_temp.ler('ADM', 'select count(*) from public.historico_listar(''{"area":"escalas"}'')')::int > 0, 'filtro por área devolve algo');
select is(pg_temp.ler('ADM', 'select count(*) from public.historico_listar(''{"autor":"sistema"}'') where autor_tipo <> ''sistema'''), '0', 'filtro por autor Sistema');
select ok(pg_temp.ler('ADM', 'select count(*) from public.historico_listar(''{"texto":"EVENTO e1"}'')')::int > 0, 'texto do item, sem acento e sem diferença de caixa');
select is(pg_temp.ler('ADM', 'select count(*) from public.historico_listar(''{"texto":"zzzz-nada"}'')'), '0', 'texto que não existe devolve zero');
select is(pg_temp.ler('ADM', 'select count(*) from public.historico_listar(''{"de":"2099-01-01"}'')'), '0', 'período no futuro devolve zero');
select is(pg_temp.exec('ADM', 'select count(*) from public.historico_listar(''{"area":"xyz"}'')'), 'filtro_invalido', 'área inválida');
select is(pg_temp.exec('ADM', 'select count(*) from public.historico_listar(''{"autor":"nao-e-uuid"}'')'), 'filtro_invalido', 'autor inválido');
select is(pg_temp.exec('ADM', 'select count(*) from public.historico_listar(''{"qualquer":"coisa"}'')'), 'filtro_invalido', 'filtro desconhecido');
select ok(pg_temp.ler('ADM', format('select count(*) from public.historico_listar(jsonb_build_object(''item_tipo'', ''escala'', ''item_id'', %L))', pg_temp.esc('E1')::text))::int >= 1, 'filtro por item');

-- Paginação por cursor (sem repetir nem pular) ----------------------------------------------------------------------------------------------------------------------
select is(pg_temp.ler('ADM', 'select count(*) from public.historico_listar(''{}'', null, null, 5)'), '6', 'pede limite + 1 para saber se há mais');
select pg_temp.como('ADM');
create temp table pagina1 as select * from public.historico_listar('{}', null, null, 5) order by criado_em desc, id desc limit 5;
select criado_em as c5, id as i5 from pagina1 order by criado_em asc, id asc limit 1 \gset
create temp table pagina2 as select * from public.historico_listar('{}', :'c5', :i5, 5);
reset role;
select ok((select max(id) from pagina2) < (select min(id) from pagina1), 'a segunda página continua de onde a primeira parou, sem repetir');

-- Início e opções ----------------------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.ler('ADM', 'select meses_guarda::text from public.historico_inicio()'), '24', 'o prazo de guarda é de 24 meses');
select is(pg_temp.ler('LX', 'select jsonb_array_length(public.historico_opcoes() -> ''ministerios'')::text'), '1', 'as opções de ministério do líder: só o dele');

-- Planilha: só administrador, e o download deixa rastro -------------------------------------------------------------------------------------------------------------
select is(pg_temp.exec('LX', 'select count(*) from public.historico_exportar()'), 'sem_permissao', 'líder não baixa a planilha');
select is(pg_temp.exec('PX', 'select count(*) from public.historico_exportar()'), 'sem_permissao', 'participante não baixa a planilha');
select pg_temp.como('ADM');
select count(*) as n_export from public.historico_exportar('{"area":"escalas"}') \gset
reset role;
select ok(:n_export > 0, 'administrador baixa as linhas do filtro');
select is((select (resumo ->> 'linhas')::int from public.historico_atividades where tipo_item = 'planilha_historico' order by id desc limit 1), :n_export::int, 'o download foi registrado, com a contagem de linhas');

select * from finish();
rollback;
