-- T006: restrições de integridade das tabelas da geração de escalas do Louvor (feature 005).
-- Valem MESMO por escrita direta (aqui feita como dono do banco), pois são do próprio banco.
begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

-- 5501 P1, 5502 P2, 5503 P3 (todas participantes do ministério A); 5504 sem ministério
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000055' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.55@exemplo.com', now(),
       jsonb_build_object('nome', 'Pessoa ' || n), 'authenticated', 'authenticated'
  from unnest(array[1, 2, 3, 4]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000055%';
insert into public.ministerios (id, nome, descricao) values
  ('00000000-0000-0000-0000-00000055000a', 'Teste Louvor 55 A', ''),
  ('00000000-0000-0000-0000-00000055000b', 'Teste Louvor 55 B', '');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000055000a', '00000000-0000-0000-0000-000000005501', 'participante'),
  ('00000000-0000-0000-0000-00000055000a', '00000000-0000-0000-0000-000000005502', 'participante'),
  ('00000000-0000-0000-0000-00000055000a', '00000000-0000-0000-0000-000000005503', 'participante');
insert into public.funcoes_ministerio (id, ministerio_id, nome) values
  ('00000000-0000-0000-0000-00000055f001', '00000000-0000-0000-0000-00000055000a', 'Vocal'),
  ('00000000-0000-0000-0000-00000055f002', '00000000-0000-0000-0000-00000055000a', 'Guitarra');

-- Grupos familiares -----------------------------------------------------------------------------
insert into public.grupos_familiares (id, ministerio_id, nome) values
  ('00000000-0000-0000-0000-00000055a001', '00000000-0000-0000-0000-00000055000a', 'Família Exemplo'),
  ('00000000-0000-0000-0000-00000055a002', '00000000-0000-0000-0000-00000055000a', 'Outra Família');
insert into public.integrantes_grupo (grupo_id, ministerio_id, perfil_id) values
  ('00000000-0000-0000-0000-00000055a001', '00000000-0000-0000-0000-00000055000a', '00000000-0000-0000-0000-000000005501');

select throws_ok(
  $$insert into public.integrantes_grupo (grupo_id, ministerio_id, perfil_id) values
    ('00000000-0000-0000-0000-00000055a002', '00000000-0000-0000-0000-00000055000a', '00000000-0000-0000-0000-000000005501')$$,
  '23505', null, 'pessoa em dois grupos é rejeitada mesmo por escrita direta');
select throws_ok(
  $$insert into public.grupos_familiares (ministerio_id, nome) values ('00000000-0000-0000-0000-00000055000a', '  FAMÍLIA   exemplo ')$$,
  '23505', null, 'nome de grupo repetido (ignorando caixa, acento e espaços) é rejeitado');
select lives_ok(
  $$insert into public.grupos_familiares (ministerio_id, nome) values ('00000000-0000-0000-0000-00000055000b', 'Família Exemplo')$$,
  'o mesmo nome em outro ministério é permitido');
select throws_ok(
  $$insert into public.grupos_familiares (ministerio_id, nome) values ('00000000-0000-0000-0000-00000055000a', 'X')$$,
  '23514', null, 'nome de grupo com 1 caractere é rejeitado');
select throws_ok(
  $$insert into public.integrantes_grupo (grupo_id, ministerio_id, perfil_id) values
    ('00000000-0000-0000-0000-00000055a002', '00000000-0000-0000-0000-00000055000b', '00000000-0000-0000-0000-000000005502')$$,
  '23503', null, 'integrante só entra em grupo do mesmo ministério (chave composta)');

-- Dependências ----------------------------------------------------------------------------------
select throws_ok(
  $$insert into public.dependencias_pessoas (ministerio_id, dependente_id, requerida_id) values
    ('00000000-0000-0000-0000-00000055000a', '00000000-0000-0000-0000-000000005501', '00000000-0000-0000-0000-000000005501')$$,
  '23514', null, 'dependência de uma pessoa com ela mesma é rejeitada');

-- Exceções de acúmulo ---------------------------------------------------------------------------
select throws_ok(
  $$insert into public.excecoes_acumulo (ministerio_id, perfil_id, funcao_a, funcao_b) values
    ('00000000-0000-0000-0000-00000055000a', '00000000-0000-0000-0000-000000005501',
     '00000000-0000-0000-0000-00000055f002', '00000000-0000-0000-0000-00000055f001')$$,
  '23514', null, 'par de funções fora da ordem canônica é rejeitado');
select lives_ok(
  $$insert into public.excecoes_acumulo (ministerio_id, perfil_id, funcao_a, funcao_b) values
    ('00000000-0000-0000-0000-00000055000a', '00000000-0000-0000-0000-000000005501',
     '00000000-0000-0000-0000-00000055f001', '00000000-0000-0000-0000-00000055f002')$$,
  'par em ordem canônica passa');
select throws_ok(
  $$insert into public.excecoes_acumulo (ministerio_id, perfil_id, funcao_a, funcao_b) values
    ('00000000-0000-0000-0000-00000055000a', '00000000-0000-0000-0000-000000005501',
     '00000000-0000-0000-0000-00000055f001', '00000000-0000-0000-0000-00000055f002')$$,
  '23505', null, 'o mesmo par para a mesma pessoa não se repete');

-- Restrições do mês -----------------------------------------------------------------------------
select lives_ok(
  $$insert into public.restricoes_mes (ministerio_id, mes, tipo, perfil_id, funcao_id) values
    ('00000000-0000-0000-0000-00000055000a', '2026-11-01', 'funcao_proibida',
     '00000000-0000-0000-0000-000000005501', '00000000-0000-0000-0000-00000055f001')$$,
  'restrição "função proibida" no mês passa');
select throws_ok(
  $$insert into public.restricoes_mes (ministerio_id, mes, tipo, perfil_id, funcao_id) values
    ('00000000-0000-0000-0000-00000055000a', '2026-11-15', 'funcao_proibida',
     '00000000-0000-0000-0000-000000005501', '00000000-0000-0000-0000-00000055f001')$$,
  '23514', null, 'mês que não é o dia 1 é rejeitado');
select throws_ok(
  $$insert into public.restricoes_mes (ministerio_id, mes, tipo, perfil_id, funcao_id, limite_preferido) values
    ('00000000-0000-0000-0000-00000055000a', '2026-11-01', 'funcao_proibida',
     '00000000-0000-0000-0000-000000005501', '00000000-0000-0000-0000-00000055f001', 2)$$,
  '23514', null, 'campo de outro tipo preenchido é rejeitado');
select throws_ok(
  $$insert into public.restricoes_mes (ministerio_id, mes, tipo, perfil_id, funcao_id, datas) values
    ('00000000-0000-0000-0000-00000055000a', '2026-11-01', 'funcao_em_datas',
     '00000000-0000-0000-0000-000000005501', '00000000-0000-0000-0000-00000055f001', array['2026-12-06'::date])$$,
  '23514', null, 'data fora do mês é rejeitada');
select lives_ok(
  $$insert into public.restricoes_mes (ministerio_id, mes, tipo, perfil_id, funcao_id, datas) values
    ('00000000-0000-0000-0000-00000055000a', '2026-11-01', 'funcao_em_datas',
     '00000000-0000-0000-0000-000000005502', '00000000-0000-0000-0000-00000055f001', array['2026-11-29'::date])$$,
  'função só em datas do mês passa');
select throws_ok(
  $$insert into public.restricoes_mes (ministerio_id, mes, tipo, perfil_id, limite_preferido, limite_maximo) values
    ('00000000-0000-0000-0000-00000055000a', '2026-11-01', 'limite_participacoes',
     '00000000-0000-0000-0000-000000005503', 3, 2)$$,
  '23514', null, 'limite máximo menor que o preferido é rejeitado');
select lives_ok(
  $$insert into public.restricoes_mes (ministerio_id, mes, tipo, perfil_id, limite_preferido, limite_maximo) values
    ('00000000-0000-0000-0000-00000055000a', '2026-11-01', 'limite_participacoes',
     '00000000-0000-0000-0000-000000005503', 2, 3)$$,
  'limite preferido 2 e máximo 3 passa');

-- Sexo ------------------------------------------------------------------------------------------
select throws_ok(
  $$insert into public.sexos_participantes (ministerio_id, perfil_id, sexo) values
    ('00000000-0000-0000-0000-00000055000a', '00000000-0000-0000-0000-000000005501', 'outro')$$,
  '22P02', null, 'sexo só aceita masculino ou feminino');

-- Geração e limitações: apagar a geração apaga as limitações (cascata) ---------------------------
insert into public.geracoes_escala (ministerio_id, mes, datas, evento, horario) values
  ('00000000-0000-0000-0000-00000055000a', '2026-11-01', array['2026-11-08'::date], 'Culto', '19:00');
insert into public.limitacoes_geracao (ministerio_id, data, vaga, motivo, gravidade, ordem) values
  ('00000000-0000-0000-0000-00000055000a', '2026-11-08', 'Bateria', 'nenhuma pessoa apta e disponível', 'limitacao', 1);
delete from public.geracoes_escala where ministerio_id = '00000000-0000-0000-0000-00000055000a';
select is((select count(*)::int from public.limitacoes_geracao where ministerio_id = '00000000-0000-0000-0000-00000055000a'),
          0, 'apagar a geração apaga as limitações por cascata');

-- Exclusão de conta (LGPD): apaga sexo, vínculos, restrições e exceções da pessoa; mantém o resto --
insert into public.sexos_participantes (ministerio_id, perfil_id, sexo) values
  ('00000000-0000-0000-0000-00000055000a', '00000000-0000-0000-0000-000000005501', 'feminino');
insert into public.dependencias_pessoas (ministerio_id, dependente_id, requerida_id) values
  ('00000000-0000-0000-0000-00000055000a', '00000000-0000-0000-0000-000000005502', '00000000-0000-0000-0000-000000005501');
delete from public.perfis where id = '00000000-0000-0000-0000-000000005501';
select is((select count(*)::int from public.sexos_participantes where perfil_id = '00000000-0000-0000-0000-000000005501'),
          0, 'excluir a conta apaga o sexo');
select is((select count(*)::int from public.integrantes_grupo where perfil_id = '00000000-0000-0000-0000-000000005501')
        + (select count(*)::int from public.dependencias_pessoas where requerida_id = '00000000-0000-0000-0000-000000005501')
        + (select count(*)::int from public.excecoes_acumulo where perfil_id = '00000000-0000-0000-0000-000000005501')
        + (select count(*)::int from public.restricoes_mes where perfil_id = '00000000-0000-0000-0000-000000005501'),
          0, 'excluir a conta apaga vínculos, exceções de acúmulo e restrições da pessoa');
select is((select count(*)::int from public.grupos_familiares where id = '00000000-0000-0000-0000-00000055a001'),
          1, 'o grupo continua existindo');

select * from finish();
rollback;
