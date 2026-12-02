-- T041: salvar_geracao aplica o resultado do motor de forma atômica (feature 005, História 2).
-- Relógio fixo: 10/11/2026.
begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

create or replace function public.agora_sp() returns timestamptz language sql stable as
  $$ select '2026-11-10 12:00:00+00'::timestamptz $$;

-- 6101 líder do Louvor de teste (A), 6102 Ana, 6103 Beto, 6104 participante comum (só do B),
-- 6105 líder do B (sem regras), 6106 fora de qualquer ministério
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000061' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.61@exemplo.com', now(),
       jsonb_build_object('nome', case n when 1 then 'Lider' when 2 then 'Ana' when 3 then 'Beto' when 4 then 'Comum'
                                         when 5 then 'LiderB' else 'Fora' end),
       'authenticated', 'authenticated'
  from unnest(array[1, 2, 3, 4, 5, 6]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000061%';
update public.perfis set papel = 'administrador' where id = '00000000-0000-0000-0000-000000006106';
insert into public.ministerios (id, nome, descricao) values
  ('00000000-0000-0000-0000-00000061000a', 'Teste Louvor 61 A', ''),
  ('00000000-0000-0000-0000-00000061000b', 'Teste Sem Regras 61 B', '');
select public.semear_regras_louvor('00000000-0000-0000-0000-00000061000a');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000061000a', '00000000-0000-0000-0000-000000006101', 'lider'),
  ('00000000-0000-0000-0000-00000061000a', '00000000-0000-0000-0000-000000006102', 'participante'),
  ('00000000-0000-0000-0000-00000061000a', '00000000-0000-0000-0000-000000006103', 'participante'),
  ('00000000-0000-0000-0000-00000061000b', '00000000-0000-0000-0000-000000006104', 'participante'),
  ('00000000-0000-0000-0000-00000061000b', '00000000-0000-0000-0000-000000006105', 'lider');
insert into public.funcoes_ministerio (id, ministerio_id, nome) values
  ('00000000-0000-0000-0000-00000061f001', '00000000-0000-0000-0000-00000061000a', 'Vocal'),
  ('00000000-0000-0000-0000-00000061f002', '00000000-0000-0000-0000-00000061000a', 'Guitarra'),
  ('00000000-0000-0000-0000-00000061f003', '00000000-0000-0000-0000-00000061000b', 'Outra');
insert into public.consultas_disponibilidade (id, ministerio_id, titulo) values
  ('00000000-0000-0000-0000-00000061c001', '00000000-0000-0000-0000-00000061000a', 'Novembro');
insert into public.datas_consulta (consulta_id, ministerio_id, data) values
  ('00000000-0000-0000-0000-00000061c001', '00000000-0000-0000-0000-00000061000a', '2026-11-05'),
  ('00000000-0000-0000-0000-00000061c001', '00000000-0000-0000-0000-00000061000a', '2026-11-15'),
  ('00000000-0000-0000-0000-00000061c001', '00000000-0000-0000-0000-00000061000a', '2026-11-22'),
  ('00000000-0000-0000-0000-00000061c001', '00000000-0000-0000-0000-00000061000a', '2026-12-06');

-- Payloads (montados como dono do banco; o app é quem os envia)
create temp table payloads (nome text primary key, valor jsonb);
grant select on payloads to authenticated;
create temp table versoes (valor text);
grant select on versoes to authenticated;
-- 006: a geração informa a versão das regras com que foi feita (a vigente quando o retrato foi lido).
create temp table versao_regras_tmp (valor uuid);
grant select on versao_regras_tmp to authenticated;
insert into versao_regras_tmp values (public.versao_vigente_id('00000000-0000-0000-0000-00000061000a'));
insert into versoes values (public.versao_das_escalas_do_mes('00000000-0000-0000-0000-00000061000a', '2026-11-01'));

insert into payloads values
 ('duas', jsonb_build_object('mes', '2026-11-01', 'evento', 'Culto', 'horario', '19:00', 'ministros', '[]'::jsonb,
   'escalas', jsonb_build_array(
     jsonb_build_object('data', '2026-11-15', 'vagas', jsonb_build_array(
       jsonb_build_object('funcao_id', '00000000-0000-0000-0000-00000061f001', 'rotulo', 'Vocal 1', 'perfil_id', '00000000-0000-0000-0000-000000006102'),
       jsonb_build_object('funcao_id', '00000000-0000-0000-0000-00000061f001', 'rotulo', 'Vocal 2', 'perfil_id', null),
       jsonb_build_object('funcao_id', '00000000-0000-0000-0000-00000061f002', 'rotulo', 'Guitarra', 'perfil_id', '00000000-0000-0000-0000-000000006103'))),
     jsonb_build_object('data', '2026-11-22', 'vagas', jsonb_build_array(
       jsonb_build_object('funcao_id', '00000000-0000-0000-0000-00000061f001', 'rotulo', 'Vocal 1', 'perfil_id', '00000000-0000-0000-0000-000000006103'),
       jsonb_build_object('funcao_id', '00000000-0000-0000-0000-00000061f002', 'rotulo', 'Guitarra', 'perfil_id', null)))),
   'limitacoes', jsonb_build_array(
     jsonb_build_object('data', '2026-11-15', 'vaga', 'Vocal 2', 'regra', null, 'motivo', 'nenhuma pessoa apta e disponível', 'gravidade', 'limitacao'),
     jsonb_build_object('data', '2026-11-22', 'vaga', 'Guitarra', 'regra', null, 'motivo', 'nenhuma pessoa apta e disponível', 'gravidade', 'decisao_do_lider')),
   'resumo', jsonb_build_object('escalas', 2, 'vagasEmAberto', 2, 'limitacoes', 2, 'datasPuladas', '[]'::jsonb))),
 ('outra', jsonb_build_object('mes', '2026-11-01', 'evento', 'Culto', 'horario', '19:00', 'ministros', '[]'::jsonb,
   'escalas', jsonb_build_array(
     jsonb_build_object('data', '2026-11-15', 'vagas', jsonb_build_array(
       jsonb_build_object('funcao_id', '00000000-0000-0000-0000-00000061f001', 'rotulo', 'Vocal 1', 'perfil_id', '00000000-0000-0000-0000-000000006103')))),
   'limitacoes', jsonb_build_array(
     jsonb_build_object('data', '2026-11-15', 'vaga', 'Guitarra', 'regra', null, 'motivo', 'só esta limitação existe agora', 'gravidade', 'limitacao')),
   'resumo', '{}'::jsonb));
-- Variações inválidas a partir da primeira
insert into payloads select 'data_passada', jsonb_set(valor, '{escalas,0,data}', '"2026-11-05"') from payloads where nome = 'duas';
insert into payloads select 'meses_diferentes', jsonb_set(valor, '{escalas,1,data}', '"2026-12-06"') from payloads where nome = 'duas';
insert into payloads select 'fora_da_consulta', jsonb_set(valor, '{escalas,1,data}', '"2026-11-29"') from payloads where nome = 'duas';
insert into payloads select 'funcao_de_outro', jsonb_set(valor, '{escalas,1,vagas,0,funcao_id}', '"00000000-0000-0000-0000-00000061f003"') from payloads where nome = 'duas';
insert into payloads select 'pessoa_de_fora', jsonb_set(valor, '{escalas,1,vagas,0,perfil_id}', '"00000000-0000-0000-0000-000000006106"') from payloads where nome = 'duas';

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006101", "role": "authenticated"}', true);
set local role authenticated;

-- Recusas: nada é gravado ------------------------------------------------------------------------------
select throws_ok($$select public.salvar_geracao('00000000-0000-0000-0000-00000061000a', '00000000-0000-0000-0000-00000061c001',
  (select valor from payloads where nome = 'data_passada'), (select valor from versoes), (select valor from versao_regras_tmp), false)$$, 'P0001', 'geracao_mes_invalido', 'data passada → geracao_mes_invalido');
select throws_ok($$select public.salvar_geracao('00000000-0000-0000-0000-00000061000a', '00000000-0000-0000-0000-00000061c001',
  (select valor from payloads where nome = 'meses_diferentes'), (select valor from versoes), (select valor from versao_regras_tmp), false)$$, 'P0001', 'geracao_mes_invalido', 'datas de meses diferentes → geracao_mes_invalido');
select throws_ok($$select public.salvar_geracao('00000000-0000-0000-0000-00000061000a', '00000000-0000-0000-0000-00000061c001',
  (select valor from payloads where nome = 'fora_da_consulta'), (select valor from versoes), (select valor from versao_regras_tmp), false)$$, 'P0001', 'geracao_mes_invalido', 'data fora da consulta → geracao_mes_invalido');
select throws_ok($$select public.salvar_geracao('00000000-0000-0000-0000-00000061000a', '00000000-0000-0000-0000-00000061c001',
  (select valor from payloads where nome = 'funcao_de_outro'), (select valor from versoes), (select valor from versao_regras_tmp), false)$$, 'P0001', 'geracao_mes_invalido', 'função de outro ministério → recusada');
select throws_ok($$select public.salvar_geracao('00000000-0000-0000-0000-00000061000a', '00000000-0000-0000-0000-00000061c001',
  (select valor from payloads where nome = 'pessoa_de_fora'), (select valor from versoes), (select valor from versao_regras_tmp), false)$$, 'P0001', 'geracao_mes_invalido', 'pessoa que não participa → recusada');
reset role;
select is((select count(*)::int from public.escalas where ministerio_id = '00000000-0000-0000-0000-00000061000a')
        + (select count(*)::int from public.geracoes_escala where ministerio_id = '00000000-0000-0000-0000-00000061000a'),
          0, 'tudo ou nada: as tentativas inválidas não deixaram escala nem geração gravadas (a vaga inválida era a da 2ª data)');

-- Aplicar ---------------------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006101", "role": "authenticated"}', true);
set local role authenticated;
create temp table retorno (v jsonb);
grant all on retorno to authenticated;
insert into retorno select public.salvar_geracao('00000000-0000-0000-0000-00000061000a', '00000000-0000-0000-0000-00000061c001',
  (select valor from payloads where nome = 'duas'), (select valor from versoes), (select valor from versao_regras_tmp), false);
select is((select v ->> 'salva' from retorno), 'true', 'gestor aplica o resultado');
select is((select (v ->> 'escalas_criadas')::int from retorno), 2, 'duas escalas criadas');
reset role;
select is((select count(*)::int from public.escalas where ministerio_id = '00000000-0000-0000-0000-00000061000a' and situacao = 'rascunho'), 2, 'as escalas nascem em RASCUNHO');
select is((select evento || ' ' || horario::text from public.escalas where ministerio_id = '00000000-0000-0000-0000-00000061000a' and data = '2026-11-15'),
          'Culto 19:00:00', 'com o evento e o horário informados');
select is((select count(*)::int from public.vagas_escala v join public.escalas e on e.id = v.escala_id
            where e.ministerio_id = '00000000-0000-0000-0000-00000061000a' and e.data = '2026-11-15'), 3, 'as 3 vagas da 1ª data (inclusive a em aberto)');
select is((select count(*)::int from public.vagas_escala v join public.escalas e on e.id = v.escala_id
            where e.ministerio_id = '00000000-0000-0000-0000-00000061000a' and v.perfil_id is null), 2, 'duas vagas em aberto gravadas como em aberto');
select is((select rotulo from public.vagas_escala v join public.escalas e on e.id = v.escala_id
            where e.data = '2026-11-15' and e.ministerio_id = '00000000-0000-0000-0000-00000061000a' order by v.ordem limit 1), 'Vocal 1', 'a ordem das vagas é a do resultado');
select is((select count(*)::int from public.limitacoes_geracao where ministerio_id = '00000000-0000-0000-0000-00000061000a'), 2, 'as limitações ficam gravadas');
select is((select array_length(datas, 1) from public.geracoes_escala where ministerio_id = '00000000-0000-0000-0000-00000061000a'), 2, 'a geração guarda as 2 datas');

-- ler_ultima_geracao ----------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006101", "role": "authenticated"}', true);
set local role authenticated;
select is(jsonb_array_length(public.ler_ultima_geracao('00000000-0000-0000-0000-00000061000a') -> 'limitacoes'), 2, 'ler_ultima_geracao traz as 2 limitações');
select is(public.ler_ultima_geracao('00000000-0000-0000-0000-00000061000a') ->> 'gerada_por_nome', 'Lider', 'e quem gerou');
reset role;

-- A geração seguinte SUBSTITUI a anterior e as limitações (os rascunhos pedem confirmação) -------------------
delete from versoes;
insert into versoes values (public.versao_das_escalas_do_mes('00000000-0000-0000-0000-00000061000a', '2026-11-01'));
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006101", "role": "authenticated"}', true);
set local role authenticated;
select public.salvar_geracao('00000000-0000-0000-0000-00000061000a', '00000000-0000-0000-0000-00000061c001',
  (select valor from payloads where nome = 'outra'), (select valor from versoes), (select valor from versao_regras_tmp), true);
select is(jsonb_array_length(public.ler_ultima_geracao('00000000-0000-0000-0000-00000061000a') -> 'limitacoes'), 1, 'a geração seguinte substitui as limitações da anterior');
reset role;

-- Barreiras ----------------------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006102", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.salvar_geracao('00000000-0000-0000-0000-00000061000a', '00000000-0000-0000-0000-00000061c001',
  (select valor from payloads where nome = 'duas'), (select valor from versoes), (select valor from versao_regras_tmp), false)$$, 'P0001', 'sem_permissao', 'participante comum → sem_permissao');
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006105", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.salvar_geracao('00000000-0000-0000-0000-00000061000a', '00000000-0000-0000-0000-00000061c001',
  (select valor from payloads where nome = 'duas'), (select valor from versoes), (select valor from versao_regras_tmp), false)$$, 'P0001', 'sem_permissao', 'líder de outro ministério → sem_permissao');
select throws_ok($$select public.salvar_geracao('00000000-0000-0000-0000-00000061000b', '00000000-0000-0000-0000-00000061c001',
  (select valor from payloads where nome = 'duas'), (select valor from versoes), (select valor from versao_regras_tmp), false)$$, 'P0001', 'geracao_sem_regras', 'ministério sem regras → geracao_sem_regras');
reset role;
update public.ministerios set ativo = false, desativado_em = now() where id = '00000000-0000-0000-0000-00000061000a';
-- (só o administrador chega a ver o erro de ministério inativo; o líder de ministério desativado perde o acesso)
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006106", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.salvar_geracao('00000000-0000-0000-0000-00000061000a', '00000000-0000-0000-0000-00000061c001',
  (select valor from payloads where nome = 'duas'), (select valor from versoes), (select valor from versao_regras_tmp), true)$$, 'P0001', 'ministerio_inativo', 'ministério inativo → ministerio_inativo');
reset role;

select * from finish();
rollback;
