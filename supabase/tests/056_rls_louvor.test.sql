-- T008: acesso às tabelas da geração (RLS sem política) e versão das escalas do mês (feature 005).
begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

-- 5601 líder do ministério A, 5602 participante comum, 5603 administrador, 5604 líder do ministério B
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000056' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.56@exemplo.com', now(),
       jsonb_build_object('nome', 'Pessoa ' || n), 'authenticated', 'authenticated'
  from unnest(array[1, 2, 3, 4]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000056%';
update public.perfis set papel = 'administrador' where id = '00000000-0000-0000-0000-000000005603';
insert into public.ministerios (id, nome, descricao) values
  ('00000000-0000-0000-0000-00000056000a', 'Teste Louvor 56 A', ''),
  ('00000000-0000-0000-0000-00000056000b', 'Teste Louvor 56 B', '');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000056000a', '00000000-0000-0000-0000-000000005601', 'lider'),
  ('00000000-0000-0000-0000-00000056000a', '00000000-0000-0000-0000-000000005602', 'participante'),
  ('00000000-0000-0000-0000-00000056000b', '00000000-0000-0000-0000-000000005604', 'lider');

insert into public.sexos_participantes (ministerio_id, perfil_id, sexo) values
  ('00000000-0000-0000-0000-00000056000a', '00000000-0000-0000-0000-000000005602', 'feminino');

-- Nenhum papel lê ou escreve direto nas tabelas novas -------------------------------------------
create temp table tabelas_louvor (nome text);
insert into tabelas_louvor values
  ('regras_ministerio'), ('sexos_participantes'), ('grupos_familiares'), ('integrantes_grupo'),
  ('dependencias_pessoas'), ('excecoes_acumulo'), ('restricoes_mes'), ('geracoes_escala'),
  ('limitacoes_geracao'), ('excecoes_do_lider');

-- Líder, administrador e anônimo: sem permissão de leitura nem de escrita direta em nenhuma tabela
select is((select count(*)::int from tabelas_louvor t
            where has_table_privilege('authenticated', 'public.' || t.nome, 'select')
               or has_table_privilege('authenticated', 'public.' || t.nome, 'insert')
               or has_table_privilege('authenticated', 'public.' || t.nome, 'update')
               or has_table_privilege('authenticated', 'public.' || t.nome, 'delete')),
          0, 'authenticated (inclui líder e administrador) não tem nenhum privilégio direto nas 10 tabelas');
select is((select count(*)::int from tabelas_louvor t
            where has_table_privilege('anon', 'public.' || t.nome, 'select')
               or has_table_privilege('anon', 'public.' || t.nome, 'insert')),
          0, 'anon não tem nenhum privilégio direto nas 10 tabelas');
select is((select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relname in (select nome from tabelas_louvor) and c.relrowsecurity),
          10, 'as 10 tabelas têm RLS ligada');
select is((select count(*)::int from pg_policies where schemaname = 'public' and tablename in (select nome from tabelas_louvor)),
          0, 'nenhuma política de leitura: só funções acessam');

-- Líder tenta ler/gravar direto: negado
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005601", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select * from public.sexos_participantes$$, '42501', null, 'líder não lê o sexo direto da tabela');
select throws_ok($$insert into public.sexos_participantes (ministerio_id, perfil_id, sexo)
                   values ('00000000-0000-0000-0000-00000056000a', '00000000-0000-0000-0000-000000005601', 'masculino')$$,
                 '42501', null, 'líder não grava o sexo direto na tabela');
select throws_ok($$select * from public.regras_ministerio$$, '42501', null, 'líder não lê as regras direto da tabela');
reset role;

-- Participante comum, administrador e anônimo: também negado
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005602", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select * from public.grupos_familiares$$, '42501', null, 'participante comum não lê grupos direto');
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005603", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select * from public.restricoes_mes$$, '42501', null, 'administrador também não lê direto; só pelas funções');
reset role;
set local role anon;
select throws_ok($$select * from public.sexos_participantes$$, '42501', null, 'anônimo não lê direto');
reset role;

-- Funções auxiliares não são chamáveis por quem usa o app ----------------------------------------
select is((select count(*)::int from (values ('exigir_ministerio_com_regras(uuid)'), ('versao_das_escalas_do_mes(uuid,date)')) as f(assinatura)
            where has_function_privilege('authenticated', 'public.' || f.assinatura, 'execute')
               or has_function_privilege('anon', 'public.' || f.assinatura, 'execute')),
          0, 'as auxiliares internas não têm permissão de execução para anon/authenticated');

-- Versão das escalas do mês ----------------------------------------------------------------------
insert into public.escalas (id, ministerio_id, evento, data, horario, situacao, atualizada_em) values
  ('00000000-0000-0000-0000-00000056e001', '00000000-0000-0000-0000-00000056000a', 'Culto', '2026-11-08', '19:00', 'rascunho', '2026-11-01 10:00:00+00'),
  ('00000000-0000-0000-0000-00000056e002', '00000000-0000-0000-0000-00000056000a', 'Culto', '2026-12-06', '19:00', 'rascunho', '2026-11-01 10:00:00+00'),
  ('00000000-0000-0000-0000-00000056e003', '00000000-0000-0000-0000-00000056000a', 'Culto', '2026-11-15', '19:00', 'cancelada', '2026-11-01 10:00:00+00');
create temp table versoes (nome text, valor text);
insert into versoes values ('inicial', public.versao_das_escalas_do_mes('00000000-0000-0000-0000-00000056000a', '2026-11-20'));

-- mexer em escala de OUTRO mês ou CANCELADA não muda a versão de novembro
update public.escalas set atualizada_em = '2026-11-02 10:00:00+00' where id = '00000000-0000-0000-0000-00000056e002';
update public.escalas set atualizada_em = '2026-11-02 10:00:00+00' where id = '00000000-0000-0000-0000-00000056e003';
select is(public.versao_das_escalas_do_mes('00000000-0000-0000-0000-00000056000a', '2026-11-01'),
          (select valor from versoes where nome = 'inicial'),
          'escala de outro mês e escala cancelada não mudam a versão do mês');
-- mexer em escala do mês muda
update public.escalas set atualizada_em = '2026-11-03 10:00:00+00' where id = '00000000-0000-0000-0000-00000056e001';
select isnt(public.versao_das_escalas_do_mes('00000000-0000-0000-0000-00000056000a', '2026-11-01'),
            (select valor from versoes where nome = 'inicial'),
            'alterar uma escala do mês muda a versão');
-- qualquer dia do mês dá a mesma versão
select is(public.versao_das_escalas_do_mes('00000000-0000-0000-0000-00000056000a', '2026-11-01'),
          public.versao_das_escalas_do_mes('00000000-0000-0000-0000-00000056000a', '2026-11-30'),
          'a versão é a mesma para qualquer dia do mês');
-- criar escala nova muda
insert into public.escalas (id, ministerio_id, evento, data, horario) values
  ('00000000-0000-0000-0000-00000056e004', '00000000-0000-0000-0000-00000056000a', 'Culto', '2026-11-22', '19:00');
select isnt(public.versao_das_escalas_do_mes('00000000-0000-0000-0000-00000056000a', '2026-11-01'),
            (select valor from versoes where nome = 'inicial'),
            'criar uma escala no mês muda a versão');

select * from finish();
rollback;
