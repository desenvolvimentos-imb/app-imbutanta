-- listar_dados_apoio e o sexo (Feature 005, História 1; reescrito na 013, História 8): o sexo vem SÓ da própria pessoa (dados_pessoais).
-- O líder o lê (só leitura); a escrita pelo líder não existe mais; sem sexo informado, o campo é nulo.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

-- 5801 líder do Louvor de teste (A), 5802 Ana (F), 5803 Beto (M), 5804 saiu, 5805 admin,
-- 5806 participante comum que não participa do A, 5807 líder de outro ministério (B)
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000058' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.58@exemplo.com', now(),
       jsonb_build_object('nome', case n when 1 then 'Lider' when 2 then 'Ana' when 3 then 'Beto' when 4 then 'Saiu'
                                         when 5 then 'Admin' when 6 then 'Fora' else 'LiderB' end),
       'authenticated', 'authenticated'
  from unnest(array[1, 2, 3, 4, 5, 6, 7]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000058%';
update public.perfis set papel = 'administrador' where id = '00000000-0000-0000-0000-000000005805';

-- O seed já tem um "Louvor" ativo; só um ministério ativo pode ter o nome, então usamos nomes próprios
-- e semeamos as regras à mão (o ministério "tem geração" por ter regras).
insert into public.ministerios (id, nome, descricao) values
  ('00000000-0000-0000-0000-00000058000a', 'Teste Louvor 58 A', ''),
  ('00000000-0000-0000-0000-00000058000b', 'Teste Sem Regras 58 B', '');
select public.semear_regras_louvor('00000000-0000-0000-0000-00000058000a');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000058000a', '00000000-0000-0000-0000-000000005801', 'lider'),
  ('00000000-0000-0000-0000-00000058000a', '00000000-0000-0000-0000-000000005802', 'participante'),
  ('00000000-0000-0000-0000-00000058000a', '00000000-0000-0000-0000-000000005803', 'participante'),
  ('00000000-0000-0000-0000-00000058000a', '00000000-0000-0000-0000-000000005804', 'participante'),
  ('00000000-0000-0000-0000-00000058000b', '00000000-0000-0000-0000-000000005807', 'lider');

-- Cada pessoa informa o PRÓPRIO sexo (Ana, Beto e o líder; "Saiu" não informou).
insert into public.dados_pessoais (perfil_id, sexo) values
  ('00000000-0000-0000-0000-000000005801', 'masculino'),
  ('00000000-0000-0000-0000-000000005802', 'feminino'),
  ('00000000-0000-0000-0000-000000005803', 'masculino');

-- Escrita pelo líder não existe mais -----------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005801", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.definir_sexo('00000000-0000-0000-0000-00000058000a', '00000000-0000-0000-0000-000000005802', 'masculino')$$,
                 '42883', null, 'o líder não define o sexo de ninguém: a função não existe mais');
select throws_ok($$insert into public.dados_pessoais (perfil_id, sexo) values ('00000000-0000-0000-0000-000000005806', 'feminino')$$,
                 '42501', null, 'nem escreve direto na tabela de dados pessoais');
select throws_ok($$update public.dados_pessoais set sexo = 'masculino' where perfil_id = '00000000-0000-0000-0000-000000005802'$$,
                 '42501', null, 'nem corrige o sexo de outra pessoa direto na tabela');

-- Líder lê o sexo informado pela pessoa; quem não informou vem nulo ----------------------------------
select is((select p ->> 'sexo' from jsonb_array_elements(public.listar_dados_apoio('00000000-0000-0000-0000-00000058000a') -> 'participantes') p
            where p ->> 'nome' = 'Ana'), 'feminino', 'listar_dados_apoio mostra o sexo informado pela pessoa');
select is((select p ->> 'sexo' from jsonb_array_elements(public.listar_dados_apoio('00000000-0000-0000-0000-00000058000a') -> 'participantes') p
            where p ->> 'nome' = 'Beto'), 'masculino', 'e o do Beto');
select is((select p -> 'sexo' from jsonb_array_elements(public.listar_dados_apoio('00000000-0000-0000-0000-00000058000a') -> 'participantes') p
            where p ->> 'nome' = 'Saiu'), 'null'::jsonb, 'quem não informou o sexo vem nulo');
select is(jsonb_array_length(public.listar_dados_apoio('00000000-0000-0000-0000-00000058000a') -> 'participantes'), 4,
          'lista os 4 participantes ativos (líder, Ana, Beto e Saiu)');
select is((select count(*)::int from jsonb_array_elements(public.listar_dados_apoio('00000000-0000-0000-0000-00000058000a') -> 'participantes') p
            where p::text ~* 'telefone|\+55'), 0, 'o retrato NUNCA traz telefone');
reset role;

-- Quando a pessoa corrige o próprio sexo, o Louvor vê o valor novo (sem cópia) ---------------------
update public.dados_pessoais set sexo = 'masculino' where perfil_id = '00000000-0000-0000-0000-000000005802';
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005801", "role": "authenticated"}', true);
set local role authenticated;
select is((select p ->> 'sexo' from jsonb_array_elements(public.listar_dados_apoio('00000000-0000-0000-0000-00000058000a') -> 'participantes') p
            where p ->> 'nome' = 'Ana'), 'masculino', 'a correção feita pela própria pessoa vale na hora');
reset role;

-- Quem saiu do ministério some da lista ---------------------------------------------------------------
delete from public.participacoes_ministerio
 where ministerio_id = '00000000-0000-0000-0000-00000058000a' and perfil_id = '00000000-0000-0000-0000-000000005804';
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005801", "role": "authenticated"}', true);
set local role authenticated;
select is(jsonb_array_length(public.listar_dados_apoio('00000000-0000-0000-0000-00000058000a') -> 'participantes'), 3,
          'quem saiu do ministério não aparece na lista');
reset role;

-- Quem não gere não recebe nada ------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005806", "role": "authenticated"}', true);
set local role authenticated;
select is(public.listar_dados_apoio('00000000-0000-0000-0000-00000058000a'), null, 'participante comum de fora não lê os dados de apoio');
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005807", "role": "authenticated"}', true);
set local role authenticated;
select is(public.listar_dados_apoio('00000000-0000-0000-0000-00000058000a'), null, 'líder de outro ministério também não');
reset role;

select * from finish();
rollback;
