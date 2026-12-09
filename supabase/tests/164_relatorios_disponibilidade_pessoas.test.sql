-- T024 (feature 020): consultas de disponibilidade e pessoas do ministério (R-T11, RF-015 e RF-016). Só totais; nenhum nome. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

\ir fixtures/relatorios_massa.inc

create function pg_temp.disp(p_ator text, p_min text, p_de text, p_ate text) returns text language sql as $$
  select pg_temp.ler(p_ator, format('select string_agg(titulo || '':'' || aberta || '':'' || coalesce(percentual_respondido::text, ''-'') || '':'' || coalesce(faltam::text, ''-''), '' | '' order by ord)
                                       from public.relatorio_disponibilidade(%L, %L, %L) with ordinality as t(id, titulo, aberta, percentual_respondido, faltam, ord)',
                                    pg_temp.mi(p_min), p_de, p_ate))
$$;

select ok(pg_temp.relatorios_ok(), 'a massa de teste dos relatórios existe');

-- Disponibilidade (RF-015) ---------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.disp('LX', 'X', '2026-12-01', '2026-12-31'), 'Consulta C1:true:40:3 | Consulta C2:false:100:-',
          'dezembro: C1 aberta (2 de 5 responderam; EXP não é participante e não conta; faltam 3) e C2 encerrada dentro do período (100%, sem "faltam"); C3 e C4 ficam fora');
select is(pg_temp.disp('LX', 'X', '2026-11-01', '2026-11-30'), 'Consulta C2:false:100:- | Consulta C3:false:0:-', 'novembro: C2 foi criada nele e C3 foi criada e encerrada nele (0% de respostas)');
select is(pg_temp.disp('ADM', 'X', '2026-12-01', '2026-12-31'), pg_temp.disp('LX', 'X', '2026-12-01', '2026-12-31'), 'administrador e líder veem o mesmo');
select is(pg_temp.disp('PX', 'X', '2026-12-01', '2026-12-31'), 'sem_permissao', 'participante comum: recusado');
select is(pg_temp.ler('ADM', 'select pg_get_function_result(''public.relatorio_disponibilidade(uuid, date, date)''::regprocedure)'),
          'TABLE(consulta_id uuid, titulo text, aberta boolean, percentual_respondido integer, faltam integer)', 'a função não devolve nenhuma pessoa (só a consulta e totais)');

-- Pessoas do ministério (RF-016) ---------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.rc('LX', 'X', '{pessoas,ativos}'), '5', 'ativos: LX, LXY, PX, REB e ENT (PEN pendente e REC sem acesso não contam)');
select is(pg_temp.rc('LX', 'X', '{pessoas,pedidos_pendentes}'), '1', 'pedidos de entrada pendentes: 1');
select is(pg_temp.rc('LX', 'X', '{pessoas,entradas}'), '1', 'novas entradas em dezembro: ENT (entrou em 08/12)');
select is(pg_temp.rc('LX', 'X', '{pessoas,saidas}'), '0', 'nenhuma saída registrada ainda');

-- Saídas: o gatilho conta 1 por participação apagada, sem guardar quem ---------------------------------------------------------------------------------------------
reset role;
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel, desde) values (pg_temp.mi('X'), pg_temp.ator('PY'), 'participante', '2026-11-01 10:00+00');
delete from public.participacoes_ministerio where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('PY');
select is(pg_temp.rc('LX', 'X', '{pessoas,saidas}'), '1', 'depois de uma participação apagada: 1 saída em dezembro (hoje é 10/12)');
select is(pg_temp.ler('LX', format('select public.relatorio_resumo(%L, %L, %L) #>> %L', pg_temp.mi('X'), '2026-11-01', '2026-11-30', '{pessoas,saidas}')), '0', 'a saída não aparece em novembro');
select is(pg_temp.rc('LX', 'X', '{pessoas,ativos}'), '5', 'quem saiu não conta como ativo');

select * from finish();
rollback;
