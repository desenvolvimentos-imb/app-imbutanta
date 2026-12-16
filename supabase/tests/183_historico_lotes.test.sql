-- 029 / US2 (RF-006): gerar a escala do Louvor é UMA atividade: um registro "gerou" com a contagem de vagas, e nenhum por escala, vaga ou limitação.
-- Reaproveita a massa do teste 061 (ministério de Louvor de teste, líder, duas datas, cinco vagas). Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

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
   'resumo', jsonb_build_object('escalas', 2, 'vagasEmAberto', 2, 'limitacoes', 2, 'datasPuladas', '[]'::jsonb)));

-- A líder gera a escala (a função é do banco; a identidade vai no JWT) ------------------------------------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000006101', 'role', 'authenticated')::text, true);
select count(*) as antes_vagas from public.historico_atividades where tipo_item in ('vaga', 'escala', 'geracao') \gset
select (public.salvar_geracao('00000000-0000-0000-0000-00000061000a', '00000000-0000-0000-0000-00000061c001',
          (select valor from payloads where nome = 'duas'), (select valor from versoes), (select valor from versao_regras_tmp), false) ->> 'salva') as salva \gset
select is(:'salva'::text, 'true'::text, 'a geração foi salva');
select is((select count(*) from public.historico_atividades where acao = 'gerou' and ministerio_id = '00000000-0000-0000-0000-00000061000a'), 1::bigint, 'um único registro "gerou"');
select is((select (resumo ->> 'vagas')::int from public.historico_atividades where acao = 'gerou' order by id desc limit 1), 5, 'o resumo traz as 5 vagas');
select is((select (resumo ->> 'escalas')::int from public.historico_atividades where acao = 'gerou' order by id desc limit 1), 2, 'e as 2 escalas');
select is((select autor_id from public.historico_atividades where acao = 'gerou' order by id desc limit 1), '00000000-0000-0000-0000-000000006101'::uuid, 'o autor é a líder');
select is((select count(*) from public.historico_atividades where tipo_item in ('vaga', 'escala') and id > (select max(id) - 1 from public.historico_atividades where acao = 'gerou')), 0::bigint, 'nenhuma linha por vaga ou por escala depois do resumo');
select is((select count(*) from public.historico_atividades where tipo_item in ('vaga', 'escala', 'geracao')), :antes_vagas::bigint + 1, 'a geração acrescentou exatamente 1 registro nessas áreas');
select is((select count(*) from public.vagas_escala where escala_id in (select id from public.escalas where ministerio_id = '00000000-0000-0000-0000-00000061000a')), 5::bigint, 'as 5 vagas existem de verdade (o lote não impediu a gravação)');
select is((select count(*) from public.historico_atividades where mudancas::text like '%00000000-0000-0000-0000-000000006102%'), 0::bigint, 'o resumo não cita as pessoas escaladas');

select * from finish();
rollback;
