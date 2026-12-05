-- 013 / T073: o Louvor lê o sexo de `dados_pessoais` (informado pela própria pessoa); só o gestor do ministério recebe; nunca o telefone;
-- `definir_sexo` e `sexos_participantes` não existem mais.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000120' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.120@exemplo.com', now(),
       jsonb_build_object('nome', case n when 1 then 'Lider' when 2 then 'Ana' when 3 then 'Beto' when 4 then 'SemDado' when 5 then 'Comum' else 'Admin' end),
       'authenticated', 'authenticated'
  from unnest(array[1, 2, 3, 4, 5, 6]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000120%';
update public.perfis set papel = 'administrador' where id = '00000000-0000-0000-0000-000000012006';
insert into public.ministerios (id, nome, descricao) values ('00000000-0000-0000-0000-00000120000a', 'Teste Louvor 120', '');
select public.semear_regras_louvor('00000000-0000-0000-0000-00000120000a');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000120000a', '00000000-0000-0000-0000-000000012001', 'lider'),
  ('00000000-0000-0000-0000-00000120000a', '00000000-0000-0000-0000-000000012002', 'participante'),
  ('00000000-0000-0000-0000-00000120000a', '00000000-0000-0000-0000-000000012003', 'participante'),
  ('00000000-0000-0000-0000-00000120000a', '00000000-0000-0000-0000-000000012004', 'participante'),
  ('00000000-0000-0000-0000-00000120000a', '00000000-0000-0000-0000-000000012005', 'participante');
-- Ana e Beto informaram sexo e telefone (fictícios); SemDado não informou nada.
insert into public.dados_pessoais (perfil_id, sexo, telefone_e164, telefone_pais, maioridade_confirmada_em) values
  ('00000000-0000-0000-0000-000000012002', 'feminino', '+5511956732002', 'BR', now()),
  ('00000000-0000-0000-0000-000000012003', 'masculino', '+5511956732003', 'BR', now());

select is((select count(*) from pg_proc where proname = 'definir_sexo'), 0::bigint, 'a função definir_sexo não existe mais');
select is((select to_regclass('public.sexos_participantes')), null, 'a tabela sexos_participantes não existe mais');

-- Líder do ministério
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000012001", "role": "authenticated"}', true);
set local role authenticated;
select is((select p ->> 'sexo' from jsonb_array_elements(public.listar_dados_apoio('00000000-0000-0000-0000-00000120000a') -> 'participantes') p where p ->> 'nome' = 'Ana'),
          'feminino', 'listar_dados_apoio: sexo de Ana, informado por ela');
select is((select p -> 'sexo' from jsonb_array_elements(public.listar_dados_apoio('00000000-0000-0000-0000-00000120000a') -> 'participantes') p where p ->> 'nome' = 'SemDado'),
          'null'::jsonb, 'listar_dados_apoio: quem não informou vem nulo');
select is((select p ->> 'sexo' from jsonb_array_elements(public.ler_dados_louvor('00000000-0000-0000-0000-00000120000a', '2026-12-15') -> 'pessoas') p where p ->> 'nome' = 'Beto'),
          'masculino', 'ler_dados_louvor: sexo de Beto');
select is((select p -> 'sexo' from jsonb_array_elements(public.ler_dados_louvor('00000000-0000-0000-0000-00000120000a', '2026-12-15') -> 'pessoas') p where p ->> 'nome' = 'SemDado'),
          'null'::jsonb, 'ler_dados_louvor: sem sexo informado vem nulo');
select ok(public.listar_dados_apoio('00000000-0000-0000-0000-00000120000a')::text !~ '(\+55|telefone)', 'listar_dados_apoio nunca traz telefone');
select ok(public.ler_dados_louvor('00000000-0000-0000-0000-00000120000a', '2026-12-15')::text !~ '(\+55|telefone)', 'ler_dados_louvor nunca traz telefone');
reset role;

-- Participante comum do ministério: nada
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000012005", "role": "authenticated"}', true);
set local role authenticated;
select is(public.listar_dados_apoio('00000000-0000-0000-0000-00000120000a'), null, 'participante comum não lê os dados de apoio');
select is(public.ler_dados_louvor('00000000-0000-0000-0000-00000120000a', '2026-12-15'), null, 'nem o retrato do mês');
reset role;

-- A correção feita pela própria pessoa vale na hora (sem cópia)
update public.dados_pessoais set sexo = 'masculino' where perfil_id = '00000000-0000-0000-0000-000000012002';
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000012006", "role": "authenticated"}', true);
set local role authenticated;
select is((select p ->> 'sexo' from jsonb_array_elements(public.ler_dados_louvor('00000000-0000-0000-0000-00000120000a', '2026-12-15') -> 'pessoas') p where p ->> 'nome' = 'Ana'),
          'masculino', 'o administrador vê a correção da própria pessoa na hora');
reset role;

-- Visitante: sem permissão
set local role anon;
select throws_ok($$select public.listar_dados_apoio('00000000-0000-0000-0000-00000120000a')$$, '42501', null, 'visitante não executa listar_dados_apoio');
select throws_ok($$select public.ler_dados_louvor('00000000-0000-0000-0000-00000120000a', '2026-12-15')$$, '42501', null, 'nem ler_dados_louvor');
reset role;

select * from finish();
rollback;
