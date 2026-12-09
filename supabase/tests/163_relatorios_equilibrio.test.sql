-- T016 (feature 020): o EQUILÍBRIO das escalas, a única informação por pessoa dos relatórios (R-T6 e R-T7, S3, RF-012 a RF-014).
-- Prova: só `nome` e `vezes`, ordem alfabética (nunca por quantidade), quem tem 0 aparece, só escalas publicadas contam, quem saiu mas foi escalado no período
-- aparece, e a função só existe por ministério. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

\ir fixtures/relatorios_massa.inc

create function pg_temp.eq(p_ator text, p_min text, p_de text, p_ate text) returns text language sql as $$
  select pg_temp.ler(p_ator, format('select string_agg(nome || '':'' || vezes, '','' order by ord) from public.relatorio_equilibrio(%L, %L, %L) with ordinality as t(nome, vezes, ord)',
                                    pg_temp.mi(p_min), p_de, p_ate))
$$;

select ok(pg_temp.relatorios_ok(), 'a massa de teste dos relatórios existe');

-- R-T6: o conteúdo e a ordem ---------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.eq('LX', 'X', '2026-12-01', '2026-12-31'), 'Ator ENT:1,Ator LX:2,Ator LXY:0,Ator PX:2,Ator REB:1',
          'alfabética, com quem tem 0 vezes; PX conta 2 escalas (E1 e E2, ainda que em E2 tenha duas vagas)');
select is(pg_temp.eq('ADM', 'X', '2026-12-01', '2026-12-31'), pg_temp.eq('LX', 'X', '2026-12-01', '2026-12-31'), 'o administrador vê a mesma lista que o líder');
select is(pg_temp.eq('LX', 'X', '2026-11-01', '2026-11-30'), 'Ator ENT:0,Ator LX:0,Ator LXY:0,Ator PX:1,Ator REB:0', 'o período muda os números (em novembro só E6 com PX)');
select is(pg_temp.ler('ADM', 'select pg_get_function_result(''public.relatorio_equilibrio(uuid, date, date)''::regprocedure)'), 'TABLE(nome text, vezes integer)',
          'R-T7: a função devolve SÓ nome e vezes (sem recusa, falta, resposta, sexo, telefone ou id)');
select is(pg_temp.exec('ADM', 'select count(*) from public.relatorio_equilibrio(null, ''2026-12-01'', ''2026-12-31'')'), 'nao_encontrado', 'não existe equilíbrio da visão geral (ministério é obrigatório)');
select is(pg_temp.exec('LX', 'select count(*) from public.relatorio_equilibrio(null, ''2026-12-01'', ''2026-12-31'')'), 'sem_permissao', 'líder sem ministério: recusado');

-- Só escalas publicadas contam ----------------------------------------------------------------------------------------------------------------------------------
reset role;
insert into public.vagas_escala (escala_id, funcao_id, perfil_id, ordem) values
  (pg_temp.esc('E5'), '00000000-0000-0000-0000-0000000f0001', pg_temp.ator('LXY'), 9),
  (pg_temp.esc('E4'), '00000000-0000-0000-0000-0000000f0001', pg_temp.ator('LXY'), 9);
select is(pg_temp.eq('LX', 'X', '2026-12-01', '2026-12-31'), 'Ator ENT:1,Ator LX:2,Ator LXY:0,Ator PX:2,Ator REB:1', 'rascunho (E5) e cancelada (E4) não contam');

-- Contas que não estão em condições de aparecer; quem saiu e foi escalado aparece ------------------------------------------------------------------------------------
select is(pg_temp.eq('LX', 'X', '2026-12-01', '2026-12-31') like '%PEN%' or pg_temp.eq('LX', 'X', '2026-12-01', '2026-12-31') like '%REC%', false, 'conta pendente e conta sem acesso não aparecem');
reset role;
delete from public.participacoes_ministerio where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('ENT');
select is(pg_temp.eq('LX', 'X', '2026-12-01', '2026-12-31'), 'Ator ENT:1,Ator LX:2,Ator LXY:0,Ator PX:2,Ator REB:1', 'quem saiu do ministério mas teve escala no período continua aparecendo, com as escalas que teve');
reset role;
delete from public.participacoes_ministerio where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('LXY');
select is(pg_temp.eq('LX', 'X', '2026-12-01', '2026-12-31'), 'Ator ENT:1,Ator LX:2,Ator PX:2,Ator REB:1', 'quem saiu e não teve escala no período não aparece');
select is(pg_temp.eq('LX', 'X', '2026-12-01', '2026-12-31') like '%EXP%' or pg_temp.eq('LX', 'X', '2026-12-01', '2026-12-31') like '%NM%', false, 'quem nunca esteve no ministério não aparece');

-- Quem não pode, não vê (controle positivo nos testes acima) ---------------------------------------------------------------------------------------------------
select is(pg_temp.eq('PX', 'X', '2026-12-01', '2026-12-31'), 'sem_permissao', 'participante comum não vê o equilíbrio');
select is(pg_temp.eq('LY', 'X', '2026-12-01', '2026-12-31'), 'sem_permissao', 'líder de outro ministério não vê');
select is(pg_temp.eq('LX', 'X', '2027-01-01', '2026-12-01'), 'periodo_invalido', 'período inválido é recusado');
select is(pg_temp.eq('ANO', 'X', '2026-12-01', '2026-12-31'), 'negado_banco', 'visitante: sem permissão de executar');

select * from finish();
rollback;
