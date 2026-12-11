-- Feature 025, T010: QUEM lê os totais de instalação (A4) e a janela de 30 dias. COMO cada pessoa, com controle positivo. Só dados fictícios; hoje = 2026-12-10.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

\ir fixtures/relatorios_massa.inc

insert into public.instalacao_contadores (dia, sistema, navegador, evento, total) values
  ('2026-12-10', 'ios',     'safari', 'guia_visto',            4),
  ('2026-11-11', 'ios',     'safari', 'guia_visto',            3),   -- 29 dias atrás: dentro da janela
  ('2026-11-10', 'ios',     'safari', 'guia_visto',            50),  -- 30 dias atrás: fora
  ('2026-12-09', 'android', 'chrome', 'guia_visto',            6),
  ('2026-12-09', 'android', 'chrome', 'instalacao_confirmada', 2);

create function pg_temp.rel(p_ator text) returns text language sql as
  $$ select pg_temp.exec(p_ator, 'select string_agg(r.evento || '':'' || r.sistema || ''/'' || r.navegador || ''='' || r.total, '','' order by r.evento, r.sistema, r.navegador) from public.relatorio_instalacao_app() r') $$;

select ok(pg_temp.relatorios_ok(), 'a massa de teste existe');

-- Controle positivo: o administrador lê, e só os últimos 30 dias entram (o dia 30 atrás, não).
select is(pg_temp.rel('ADM'), 'ok:guia_visto:android/chrome=6,guia_visto:ios/safari=7,instalacao_confirmada:android/chrome=2', 'A4: administrador lê os totais dos últimos 30 dias');

-- A4: ninguém mais lê.
select is(pg_temp.rel('LX'), 'sem_permissao', 'A4: líder de ministério recusado');
select is(pg_temp.rel('LXY'), 'sem_permissao', 'A4: líder de dois ministérios recusado');
select is(pg_temp.rel('PX'), 'sem_permissao', 'A4: participante recusado');
select is(pg_temp.rel('PY'), 'sem_permissao', 'A4: outro participante recusado');
select is(pg_temp.rel('PEN'), 'sem_permissao', 'A4: conta pendente recusada');
select is(pg_temp.rel('REC'), 'sem_permissao', 'A4: conta sem acesso recusada');
select is(pg_temp.rel('ANO'), 'negado_banco', 'A4: visitante sem permissão de executar');

-- Só contagens: as colunas devolvidas não identificam ninguém.
select is((select pg_get_function_result(p.oid) from pg_proc p where p.proname = 'relatorio_instalacao_app'), 'TABLE(sistema text, navegador text, evento text, total integer)', 'só sistema, navegador, evento e total');

select * from finish();
rollback;
