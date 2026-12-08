-- Feature 015, T006: tabelas de avisos e acesso (contratos banco-rpc.md §5 e §6, sabotagens 1, 7, 11 e 12). Cada pessoa lê só os PRÓPRIOS avisos, os de
-- ministério somem para quem saiu do ministério, ninguém escreve direto, as tabelas de aparelhos e de entregas são fechadas e as cascatas estão ligadas.
begin;
create extension if not exists pgtap with schema extensions;
select plan(23);

\ir fixtures/avisos_massa.inc

select has_table('public', 'avisos', 'existe a tabela avisos');
select has_table('public', 'preferencias_aviso', 'existe a tabela preferencias_aviso');
select has_table('public', 'configuracoes_aviso', 'existe a tabela configuracoes_aviso');
select has_table('public', 'aparelhos_aviso', 'existe a tabela aparelhos_aviso');
select has_table('public', 'entregas_aviso', 'existe a tabela entregas_aviso');

-- Avisos de teste: A1 (PX, do ministério X, ligado à escala E1), A2 (LX, geral), A3 (PX, ligado ao informativo do Lucas), A4 (PX, da consulta).
insert into public.avisos (id, perfil_id, categoria, tipo, dados, link, ministerio_id, escala_id, chave) values
  ('00000000-0000-0000-0000-0000000aa001', pg_temp.ator('PX'), 'escalas_trocas', 'escala_incluida', '{"evento":"Culto de teste"}', '/minhas-escalas',
   pg_temp.mi('X'), '00000000-0000-0000-0000-0000000e0001', 'teste:a1');
insert into public.avisos (id, perfil_id, categoria, tipo, dados, link, chave) values
  ('00000000-0000-0000-0000-0000000aa002', pg_temp.ator('LX'), 'informativos', 'informativo_novo', '{}', '/informativos', 'teste:a2');
insert into public.avisos (id, perfil_id, categoria, tipo, dados, link, informativo_id, chave) values
  ('00000000-0000-0000-0000-0000000aa003', pg_temp.ator('PX'), 'informativos', 'informativo_novo', '{}', '/informativos', '00000000-0000-0000-0000-0000000c0001', 'teste:a3');
insert into public.avisos (id, perfil_id, categoria, tipo, dados, link, ministerio_id, consulta_id, chave) values
  ('00000000-0000-0000-0000-0000000aa004', pg_temp.ator('PX'), 'disponibilidade', 'consulta_aberta', '{}', '/disponibilidade', pg_temp.mi('X'),
   '00000000-0000-0000-0000-0000000a0001', 'teste:a4');

-- Cada pessoa lê só os PRÓPRIOS avisos (líder e administrador também) -------------------------------------------------------------------------
select pg_temp.como('PX');
select is((select count(*) from public.avisos), 3::bigint, 'PX lê só os 3 avisos dele');
select pg_temp.como('LX');
select is((select count(*) from public.avisos), 1::bigint, 'LX (líder de X) lê só o aviso dele, não os de PX');
select pg_temp.como('ADM');
select is((select count(*) from public.avisos), 0::bigint, 'o administrador não lê avisos de outras pessoas');
select pg_temp.como('ANO');
select throws_ok('select count(*) from public.avisos', '42501', null, 'visitante (anon) não lê avisos');

-- Aviso de ministério some para quem saiu do ministério e volta se voltar ---------------------------------------------------------------------
reset role;
delete from public.participacoes_ministerio where perfil_id = pg_temp.ator('PX') and ministerio_id = pg_temp.mi('X');
select pg_temp.como('PX');
select is((select count(*) from public.avisos where id = '00000000-0000-0000-0000-0000000aa001'), 0::bigint, 'ao sair do ministério X, PX deixa de ver o aviso dele');
reset role;
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values (pg_temp.mi('X'), pg_temp.ator('PX'), 'participante');
select pg_temp.como('PX');
select is((select count(*) from public.avisos where id = '00000000-0000-0000-0000-0000000aa001'), 1::bigint, 'ao voltar ao ministério X, PX volta a ver o aviso');

-- Ninguém escreve direto --------------------------------------------------------------------------------------------------------------------
select throws_ok($$insert into public.avisos (perfil_id, categoria, tipo, dados, link, chave)
                   values (pg_temp.ator('PX'), 'informativos', 'informativo_novo', '{}', '/informativos', 'x')$$, '42501', null, 'PX não insere aviso direto');
select throws_ok($$update public.avisos set lido_em = now()$$, '42501', null, 'PX não altera aviso direto');
select throws_ok($$delete from public.avisos$$, '42501', null, 'PX não apaga aviso direto');

-- Tabelas fechadas ---------------------------------------------------------------------------------------------------------------------------
select throws_ok('select count(*) from public.aparelhos_aviso', '42501', null, 'aparelhos_aviso é fechada para authenticated');
select throws_ok('select count(*) from public.entregas_aviso', '42501', null, 'entregas_aviso é fechada para authenticated');

-- Preferências: só as próprias, sem escrita direta --------------------------------------------------------------------------------------------
reset role;
insert into public.preferencias_aviso (perfil_id, categoria, canal, ligado) values (pg_temp.ator('PX'), 'estudos', 'app', false);
select pg_temp.como('PX');
select is((select count(*) from public.preferencias_aviso), 1::bigint, 'PX lê a própria preferência');
select pg_temp.como('LX');
select is((select count(*) from public.preferencias_aviso), 0::bigint, 'LX não lê a preferência de PX');
select pg_temp.como('PX');
select throws_ok($$insert into public.preferencias_aviso (perfil_id, categoria, canal, ligado) values (pg_temp.ator('PX'), 'estudos', 'aparelho', true)$$,
                 '42501', null, 'PX não grava preferência direto');

-- Cascatas (RF-044 e RF-046): excluir o conteúdo ou a conta remove os avisos ---------------------------------------------------------------
reset role;
delete from public.escalas where id = '00000000-0000-0000-0000-0000000e0001';
select is((select count(*) from public.avisos where id = '00000000-0000-0000-0000-0000000aa001'), 0::bigint, 'excluir a escala remove o aviso dela');
delete from public.informativos where id = '00000000-0000-0000-0000-0000000c0001';
select is((select count(*) from public.avisos where id = '00000000-0000-0000-0000-0000000aa003'), 0::bigint, 'excluir o informativo remove o aviso dele');
delete from public.consultas_disponibilidade where id = '00000000-0000-0000-0000-0000000a0001';
select is((select count(*) from public.avisos where id = '00000000-0000-0000-0000-0000000aa004'), 0::bigint, 'excluir a consulta remove o aviso dela');
delete from auth.users where id = pg_temp.ator('LX');
select is((select count(*) from public.avisos where id = '00000000-0000-0000-0000-0000000aa002'), 0::bigint, 'excluir a conta remove os avisos da pessoa');

select * from finish();
rollback;
