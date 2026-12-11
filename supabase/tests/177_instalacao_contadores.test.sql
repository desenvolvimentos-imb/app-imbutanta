-- Feature 025, T009: os CONTADORES do guia de instalação (A1 a A3, A5, A6). Prova no banco, COMO cada pessoa, com controle positivo em cada negação.
-- Só dados fictícios; hoje = 2026-12-10 (relógio fixo pela massa).
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

\ir fixtures/relatorios_massa.inc

create function pg_temp.reg(p_ator text, p_sis text, p_nav text, p_ev text) returns text language sql as
  $$ select pg_temp.exec(p_ator, format('select public.registrar_evento_instalacao(%L, %L, %L)::text', p_sis, p_nav, p_ev)) $$;

select ok(pg_temp.relatorios_ok(), 'a massa de teste existe');

-- Controle positivo: quem tem conta aprovada conta.
select is(pg_temp.reg('PX', 'ios', 'safari', 'guia_visto'), 'ok:true', 'participante aprovado: conta');
select is(pg_temp.reg('LX', 'ios', 'safari', 'guia_visto'), 'ok:true', 'líder: conta');
select is(pg_temp.reg('ADM', 'android', 'chrome', 'instalacao_confirmada'), 'ok:true', 'administrador: conta');
select is((select total from public.instalacao_contadores where dia = public.hoje_sp() and sistema = 'ios' and navegador = 'safari' and evento = 'guia_visto'), 2,
          'duas contagens somam 2 na mesma linha do dia');

-- A1: valores fora do previsto são recusados e nada é gravado.
select is(pg_temp.reg('PX', 'windows', 'safari', 'guia_visto'), 'valor_invalido', 'A1: sistema fora do previsto');
select is(pg_temp.reg('PX', 'ios', 'Mozilla/5.0 (iPhone)', 'guia_visto'), 'valor_invalido', 'A1: texto do navegador não passa');
select is(pg_temp.reg('PX', 'ios', 'safari', 'curtiu'), 'valor_invalido', 'A1: evento fora do previsto');
select is(pg_temp.exec('PX', 'select public.registrar_evento_instalacao(null, ''safari'', ''guia_visto'')::text'), 'valor_invalido', 'A1: nulo');
select is((select count(*) from public.instalacao_contadores)::integer, 2, 'nada foi gravado pelas recusas (só as 2 linhas válidas)');

-- A5: conta pendente, recusada e visitante não gravam.
select is(pg_temp.reg('PEN', 'ios', 'safari', 'guia_visto'), 'sem_permissao', 'A5: conta pendente recusada');
select is(pg_temp.reg('REC', 'ios', 'safari', 'guia_visto'), 'sem_permissao', 'A5: conta sem acesso recusada');
select is(pg_temp.reg('ANO', 'ios', 'safari', 'guia_visto'), 'negado_banco', 'A5: visitante (anon) sem permissão de executar');

-- A6: a tabela não tem permissão para ninguém (nem leitura, nem escrita direta).
select is(pg_temp.exec('ADM', 'select count(*)::text from public.instalacao_contadores'), 'negado_banco', 'A6: nem o administrador lê a tabela direto');
select is(pg_temp.exec('PX', 'select count(*)::text from public.instalacao_contadores'), 'negado_banco', 'A6: participante não lê a tabela');
select is(pg_temp.exec('PX', 'insert into public.instalacao_contadores values (current_date, ''ios'', ''safari'', ''guia_visto'', 5)'), 'negado_banco', 'A6: escrita direta recusada');

-- A2: teto por linha (300).
update public.instalacao_contadores set total = 299 where sistema = 'ios' and navegador = 'safari' and evento = 'guia_visto';
select is(pg_temp.reg('PX', 'ios', 'safari', 'guia_visto'), 'ok:true', 'A2: a 300ª contagem entra');
select is(pg_temp.reg('PX', 'ios', 'safari', 'guia_visto'), 'ok:false', 'A2: acima de 300 não conta e não dá erro');

-- A3: teto do dia (2 000): preenche várias linhas e confere que uma linha nova não nasce.
delete from public.instalacao_contadores;
insert into public.instalacao_contadores (dia, sistema, navegador, evento, total)
select public.hoje_sp(), 'android', n, 'guia_visto', 300 from unnest(array['chrome','safari','samsung','firefox','edge','opera','embutido']) as n;
select is(pg_temp.reg('PX', 'ios', 'chrome', 'instalacao_confirmada') || ':' || (select count(*) from public.instalacao_contadores where sistema = 'ios')::text, 'ok:false:0',
          'A3: com 2 100 no dia, nada novo é contado');

select * from finish();
rollback;
