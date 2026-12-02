-- 006 (T060): a geração registra a versão das regras e é recusada se as regras mudaram no meio.
-- Relógio: 10/11/2026.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

create or replace function public.agora_sp() returns timestamptz language sql stable as
  $$ select '2026-11-10 12:00:00+00'::timestamptz $$;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000073' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.73@exemplo.com', now(),
       jsonb_build_object('nome', 'Pessoa ' || n), 'authenticated', 'authenticated'
  from unnest(array[1, 2]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000073%';
insert into public.ministerios (id, nome, descricao) values ('00000000-0000-0000-0000-00000073000a', 'Teste Louvor 73', '');
select public.semear_regras_louvor('00000000-0000-0000-0000-00000073000a');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000073000a', '00000000-0000-0000-0000-000000007301', 'lider'),
  ('00000000-0000-0000-0000-00000073000a', '00000000-0000-0000-0000-000000007302', 'participante');
insert into public.consultas_disponibilidade (id, ministerio_id, titulo) values
  ('00000000-0000-0000-0000-00000073c001', '00000000-0000-0000-0000-00000073000a', 'Novembro');
insert into public.datas_consulta (consulta_id, ministerio_id, data) values
  ('00000000-0000-0000-0000-00000073c001', '00000000-0000-0000-0000-00000073000a', '2026-11-15'),
  ('00000000-0000-0000-0000-00000073c001', '00000000-0000-0000-0000-00000073000a', '2026-11-22');

create temp table dados (nome text primary key, valor text);
grant select on dados to authenticated;
insert into dados values ('versao_escalas', public.versao_das_escalas_do_mes('00000000-0000-0000-0000-00000073000a', '2026-11-01')),
                         ('versao_1', public.versao_vigente_id('00000000-0000-0000-0000-00000073000a')::text);
create temp table payload (valor jsonb);
grant select on payload to authenticated;
insert into payload values (jsonb_build_object('mes', '2026-11-01', 'evento', 'Culto', 'horario', '19:00', 'ministros', '[]'::jsonb,
  'escalas', jsonb_build_array(jsonb_build_object('data', '2026-11-15', 'vagas', '[]'::jsonb)),
  'limitacoes', '[]'::jsonb, 'resumo', '{}'::jsonb));

select hasnt_function('public', 'salvar_geracao', array['uuid', 'uuid', 'jsonb', 'text', 'boolean'], 'a assinatura antiga de salvar_geracao não existe mais');

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007301", "role": "authenticated"}', true);
set local role authenticated;
-- O retrato traz a versão vigente
select is((public.ler_dados_louvor('00000000-0000-0000-0000-00000073000a', '2026-11-01') -> 'versao_regras' ->> 'numero')::int, 1, 'o retrato traz a versão vigente (1)');
select is(public.ler_dados_louvor('00000000-0000-0000-0000-00000073000a', '2026-11-01') -> 'versao_regras' ->> 'id', (select valor from dados where nome = 'versao_1'),
          'com o identificador da versão');
-- Geração com a versão certa
select is((public.salvar_geracao('00000000-0000-0000-0000-00000073000a', '00000000-0000-0000-0000-00000073c001', (select valor from payload),
           (select valor from dados where nome = 'versao_escalas'), (select valor from dados where nome = 'versao_1')::uuid, false) ->> 'salva')::boolean,
          true, 'gera com a versão vigente');
reset role;
select is((select versao_regras_id::text from public.geracoes_escala where ministerio_id = '00000000-0000-0000-0000-00000073000a'),
          (select valor from dados where nome = 'versao_1'), 'a geração guarda a versão das regras usada');

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007301", "role": "authenticated"}', true);
set local role authenticated;
select is((public.ler_ultima_geracao('00000000-0000-0000-0000-00000073000a') -> 'versao_regras' ->> 'numero')::int, 1, 'a última geração mostra a versão (1)');
select ok((public.ler_ultima_geracao('00000000-0000-0000-0000-00000073000a') -> 'versao_regras' ->> 'publicada_em') is not null, 'e a data dela');

-- Alguém publica a versão 2 enquanto o líder gerava com a 1
select public.criar_edicao('00000000-0000-0000-0000-00000073000a');
select public.salvar_regra_edicao('00000000-0000-0000-0000-00000073000a', 'limite_mensal', 'preferencia', '{"escopo":"pessoa","preferido":3,"pode_ultrapassar_para":[]}'::jsonb, true, null, 1);
select public.publicar_edicao('00000000-0000-0000-0000-00000073000a', 2, null);
reset role;
insert into dados values ('versao_2', public.versao_vigente_id('00000000-0000-0000-0000-00000073000a')::text);
create temp table antes as select (select count(*) from public.escalas) as escalas, (select count(*) from public.geracoes_escala) as geracoes;

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007301", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.salvar_geracao('00000000-0000-0000-0000-00000073000a', '00000000-0000-0000-0000-00000073c001', (select valor from payload),
  (select valor from dados where nome = 'versao_escalas'), (select valor from dados where nome = 'versao_1')::uuid, true)$$,
  'P0001', 'regras_desatualizadas', 'regras que mudaram durante a geração: regras_desatualizadas');
reset role;
select is((select versao_regras_id::text from public.geracoes_escala where ministerio_id = '00000000-0000-0000-0000-00000073000a'),
          (select valor from dados where nome = 'versao_1'), 'nada foi gravado: a geração continua na versão 1');
select is((select count(*) from public.escalas), (select escalas from antes), 'e nenhuma escala foi criada');

-- Um retrato novo (lido depois da geração anterior, que criou uma escala): impressão digital das escalas atualizada
update dados set valor = public.versao_das_escalas_do_mes('00000000-0000-0000-0000-00000073000a', '2026-11-01') where nome = 'versao_escalas';
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007301", "role": "authenticated"}', true);
set local role authenticated;
select is((public.ler_dados_louvor('00000000-0000-0000-0000-00000073000a', '2026-11-01') -> 'versao_regras' ->> 'numero')::int, 2, 'o retrato novo já traz a versão 2');
select is((public.salvar_geracao('00000000-0000-0000-0000-00000073000a', '00000000-0000-0000-0000-00000073c001', (select valor from payload),
           (select valor from dados where nome = 'versao_escalas'), (select valor from dados where nome = 'versao_2')::uuid, true) ->> 'salva')::boolean,
          true, 'gerar de novo com a versão 2 funciona');
reset role;
select is((select versao_regras_id::text from public.geracoes_escala where ministerio_id = '00000000-0000-0000-0000-00000073000a'),
          (select valor from dados where nome = 'versao_2'), 'e registra a versão 2');

select * from finish();
rollback;
