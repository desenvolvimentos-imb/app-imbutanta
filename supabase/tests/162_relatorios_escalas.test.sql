-- T011 (feature 020): os NÚMEROS do resumo e as pendências dos próximos 14 dias (R-T11 e R-T12, RF-007 a RF-011). Os valores esperados estão escritos à mão
-- a partir da massa descrita em fixtures/relatorios_massa.inc. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(33);

\ir fixtures/relatorios_massa.inc

create function pg_temp.pend(p_ator text, p_campo text) returns text language sql as $$
  select pg_temp.ler(p_ator, format('select string_agg(%I::text, '','' order by data) from public.relatorio_pendencias(%L)', p_campo, pg_temp.mi('X')))
$$;

select ok(pg_temp.relatorios_ok(), 'a massa de teste dos relatórios existe');

-- Escalas do período (RF-007) -----------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.rc('LX', 'X', '{escalas,publicadas}'), '5', 'publicadas em dezembro: E1, E2, E3, E7 e E8 (E6 é de novembro)');
select is(pg_temp.rc('LX', 'X', '{escalas,canceladas}'), '1', 'canceladas: E4');
select is(pg_temp.rc('LX', 'X', '{escalas,rascunho}'), '1', 'em rascunho: E5');
select is(pg_temp.ler('LX', format('select public.relatorio_resumo(%L, %L, %L) #>> %L', pg_temp.mi('X'), '2026-11-01', '2026-11-30', '{escalas,publicadas}')), '1', 'o período muda o resultado: em novembro só E6');

-- Vagas (RF-008): só escalas publicadas; E7 não tem vaga; E4 e E5 não entram ------------------------------------------------------------------------------------
select is(pg_temp.rc('LX', 'X', '{vagas,total}'), '9', 'vagas totais: E1 3 + E2 4 + E3 1 + E8 1');
select is(pg_temp.rc('LX', 'X', '{vagas,preenchidas}'), '7', 'vagas preenchidas');
select is(pg_temp.rc('LX', 'X', '{vagas,sem_pessoa}'), '2', 'vagas sem pessoa: uma em E1 e uma em E3');
select is(pg_temp.rc('LX', 'X', '{vagas,percentual}'), '78', 'percentual preenchido: 7 de 9 = 78%');

-- Respostas (RF-009): uma pessoa em duas vagas da mesma escala conta UMA vez (PX em E2) ------------------------------------------------------------------------
select is(pg_temp.rc('LX', 'X', '{respostas,confirmadas}'), '4', 'confirmadas: PX em E1, PX em E2, ENT em E2 e LX em E8');
select is(pg_temp.rc('LX', 'X', '{respostas,pendentes}'), '1', 'pendentes: REB em E1');
select is(pg_temp.rc('LX', 'X', '{respostas,recusadas}'), '1', 'recusadas: LX em E2 (só o total, sem nome)');
select is(pg_temp.rc('LX', 'X', '{respostas,confirmadas_pct}') || '/' || pg_temp.rc('LX', 'X', '{respostas,pendentes_pct}') || '/' || pg_temp.rc('LX', 'X', '{respostas,recusadas_pct}'),
          '67/17/17', 'percentuais sobre as 6 pessoas escaladas');

-- Trocas (RF-010) -----------------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.rc('LX', 'X', '{trocas,feitos}'), '6', 'pedidos feitos em dezembro (o de novembro fica fora)');
select is(pg_temp.rc('LX', 'X', '{trocas,resolvidos}'), '1', 'resolvidos: o aprovado');
select is(pg_temp.rc('LX', 'X', '{trocas,recusados}'), '2', 'recusados: pela indicada e pelo líder');
select is(pg_temp.rc('LX', 'X', '{trocas,em_aberto}'), '1', 'em aberto: só o de E1 (o de E2 perdeu o efeito porque o evento já passou)');

-- Pendências dos próximos 14 dias (RF-011) ----------------------------------------------------------------------------------------------------------------------
select is(pg_temp.pend('LX', 'evento'), 'Evento E1', 'só E1 tem pendência nos próximos 14 dias (E3 é depois; E8 está completa e respondida; E7 não tem vagas)');
select is(pg_temp.pend('LX', 'vagas_sem_pessoa') || '/' || pg_temp.pend('LX', 'respostas_pendentes'), '1/1', 'E1: 1 vaga sem pessoa e 1 resposta pendente');
select is(pg_temp.pend('ADM', 'evento'), 'Evento E1', 'o administrador vê a mesma lista');
reset role;
update public.escalas set situacao = 'cancelada' where id = pg_temp.esc('E1');
select is(pg_temp.pend('LX', 'evento'), '', 'escala cancelada sai da lista de pendências');
reset role;
update public.escalas set situacao = 'publicada' where id = pg_temp.esc('E1');
update public.escalas set data = '2026-12-24' where id = pg_temp.esc('E3');
select is(pg_temp.pend('LX', 'evento'), 'Evento E1,Evento E3', 'o último dia da janela (hoje + 14 = 24/12) entra, em ordem de data');
reset role;
update public.escalas set data = '2026-12-25' where id = pg_temp.esc('E3');
select is(pg_temp.pend('LX', 'evento'), 'Evento E1', 'um dia depois já não entra');
reset role;
update public.escalas set data = '2026-12-28' where id = pg_temp.esc('E3');

-- R-T12: mesmos números para quem tem permissão no mesmo escopo e período -----------------------------------------------------------------------------------
select is(pg_temp.ler('ADM', format('select public.relatorio_resumo(%L, %L, %L)::text', pg_temp.mi('X'), '2026-12-01', '2026-12-31')),
          pg_temp.ler('LXY', format('select public.relatorio_resumo(%L, %L, %L)::text', pg_temp.mi('X'), '2026-12-01', '2026-12-31')), 'administrador e líder recebem exatamente o mesmo resumo');

-- Sem base: o percentual é nulo, nunca 0% (RF-024) ------------------------------------------------------------------------------------------------------------
select is(pg_temp.ler('LXY', format('select (public.relatorio_resumo(%L, %L, %L) #> %L)::text', pg_temp.mi('Y'), '2026-12-01', '2026-12-31', '{vagas,percentual}')), 'null', 'sem vagas: percentual nulo');
select is(pg_temp.ler('LXY', format('select (public.relatorio_resumo(%L, %L, %L) #> %L)::text', pg_temp.mi('Y'), '2026-12-01', '2026-12-31', '{respostas,pendentes_pct}')), 'null', 'sem pessoas escaladas: percentual de respostas nulo');
select is(pg_temp.ler('LXY', format('select public.relatorio_resumo(%L, %L, %L) #>> %L', pg_temp.mi('Y'), '2026-12-01', '2026-12-31', '{vagas,total}')), '0', 'sem escalas: os totais são 0 (a tela decide mostrar "nada neste período")');

-- Período (R-T11) -----------------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.exec('LX', format('select public.relatorio_resumo(%L, %L, %L)::text', pg_temp.mi('X'), '2026-01-01', '2027-01-03')), 'periodo_invalido', '367 dias: recusado');
select ok(pg_temp.exec('LX', format('select public.relatorio_resumo(%L, %L, %L)::text', pg_temp.mi('X'), '2026-01-01', '2027-01-02')) like 'ok:%', '366 dias: aceito');
select is(pg_temp.exec('LX', format('select public.relatorio_resumo(%L, %L, %L)::text', pg_temp.mi('X'), '2026-12-31', '2026-12-01')), 'periodo_invalido', 'datas invertidas: recusado');
select is(pg_temp.exec('LX', format('select public.relatorio_resumo(%L, null, %L)::text', pg_temp.mi('X'), '2026-12-01')), 'periodo_invalido', 'data vazia: recusado');
select is(pg_temp.exec('LX', 'select public.relatorio_resumo(null, ''2026-12-01'', ''2026-12-31'')::text'), 'sem_permissao', 'líder sem ministério: recusado (resumo é por ministério)');
select is(pg_temp.exec('ADM', 'select public.relatorio_resumo(null, ''2026-12-01'', ''2026-12-31'')::text'), 'nao_encontrado', 'administrador sem ministério: avisado');

select * from finish();
rollback;
