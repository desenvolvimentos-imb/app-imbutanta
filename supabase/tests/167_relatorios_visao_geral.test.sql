-- T028 (feature 020): a VISÃO GERAL dos ministérios (R-T2, R-T3, R-T11, RF-020 e RF-021). Só administrador; uma linha por ministério ATIVO em ordem alfabética,
-- nunca por números. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

\ir fixtures/relatorios_massa.inc

create function pg_temp.vg(p_ator text, p_sql text) returns text language sql as $$
  select pg_temp.ler(p_ator, p_sql)
$$;
create function pg_temp.linha(p_nome text) returns text language sql as $$
  select pg_temp.vg('ADM', format('select vagas_preenchidas || ''/'' || vagas_total || ''/'' || respostas_pendentes || ''/'' || trocas_em_aberto
                                    from public.relatorio_visao_geral(%L, %L) where nome = %L', '2026-12-01', '2026-12-31', p_nome))
$$;
create function pg_temp.posicao(p_nome text) returns text language sql as $$
  select pg_temp.vg('ADM', format('select ord::text from public.relatorio_visao_geral(%L, %L) with ordinality as t(id, nome, a, b, c, d, ord) where nome = %L', '2026-12-01', '2026-12-31', p_nome))
$$;

select ok(pg_temp.relatorios_ok(), 'a massa de teste dos relatórios existe');

select is(pg_temp.linha('Ministério X (teste)'), '7/9/1/1', 'X: 7 vagas preenchidas de 9, 1 resposta pendente, 1 pedido de troca em aberto (os mesmos números do resumo)');
select is(pg_temp.linha('Ministério Y (teste)'), '0/0/0/0', 'Y: sem escalas, zeros');
select is(pg_temp.vg('ADM', 'select count(*)::text from public.relatorio_visao_geral(''2026-12-01'', ''2026-12-31'') where nome = ''Ministério Z (teste)'''), '0', 'ministério desativado não aparece');
select is(pg_temp.vg('ADM', 'select pg_get_function_result(''public.relatorio_visao_geral(date, date)''::regprocedure)'),
          'TABLE(ministerio_id uuid, nome text, vagas_preenchidas integer, vagas_total integer, respostas_pendentes integer, trocas_em_aberto integer)', 'só ministério e contagens: nenhuma pessoa');

-- Ordem: alfabética, não por números (X tem os maiores números; Y, os menores) ---------------------------------------------------------------------------------
reset role;
update public.ministerios set nome = 'Zeta (teste)' where id = pg_temp.mi('X');
update public.ministerios set nome = 'Alfa (teste)' where id = pg_temp.mi('Y');
select ok(pg_temp.posicao('Alfa (teste)')::int < pg_temp.posicao('Zeta (teste)')::int, 'com nomes trocados: Alfa (menores números) vem antes de Zeta (maiores): não é ordem por números');
reset role;
update public.ministerios set nome = 'Temp (teste)' where id = pg_temp.mi('Y');
update public.ministerios set nome = 'Alfa (teste)' where id = pg_temp.mi('X');
update public.ministerios set nome = 'Zeta (teste)' where id = pg_temp.mi('Y');
select ok(pg_temp.posicao('Alfa (teste)')::int < pg_temp.posicao('Zeta (teste)')::int, 'trocando de novo: continua alfabética (não é ordem inversa de números)');

-- Quem pode --------------------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.exec('LXY', 'select count(*) from public.relatorio_visao_geral(''2026-12-01'', ''2026-12-31'')'), 'sem_permissao', 'líder de dois ministérios: recusado');
select is(pg_temp.exec('PX', 'select count(*) from public.relatorio_visao_geral(''2026-12-01'', ''2026-12-31'')'), 'sem_permissao', 'participante: recusado');
select is(pg_temp.exec('ADM', 'select count(*) from public.relatorio_visao_geral(''2026-12-01'', ''2027-12-31'')'), 'periodo_invalido', 'período maior que 12 meses: recusado');

select * from finish();
rollback;
