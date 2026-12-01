-- T020: definir_sexo e listar_dados_apoio (sexo). Feature 005, História 1.
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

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

-- Líder grava, corrige e remove --------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005801", "role": "authenticated"}', true);
set local role authenticated;
select lives_ok($$select public.definir_sexo('00000000-0000-0000-0000-00000058000a', '00000000-0000-0000-0000-000000005802', 'feminino')$$,
                'líder grava o sexo de um participante');
select public.definir_sexo('00000000-0000-0000-0000-00000058000a', '00000000-0000-0000-0000-000000005803', 'masculino');
select public.definir_sexo('00000000-0000-0000-0000-00000058000a', '00000000-0000-0000-0000-000000005804', 'feminino');
select is((select p ->> 'sexo' from jsonb_array_elements(public.listar_dados_apoio('00000000-0000-0000-0000-00000058000a') -> 'participantes') p
            where p ->> 'nome' = 'Ana'), 'feminino', 'listar_dados_apoio mostra o sexo gravado');
select public.definir_sexo('00000000-0000-0000-0000-00000058000a', '00000000-0000-0000-0000-000000005802', 'masculino');
select is((select p ->> 'sexo' from jsonb_array_elements(public.listar_dados_apoio('00000000-0000-0000-0000-00000058000a') -> 'participantes') p
            where p ->> 'nome' = 'Ana'), 'masculino', 'líder corrige o sexo');
select public.definir_sexo('00000000-0000-0000-0000-00000058000a', '00000000-0000-0000-0000-000000005802', null);
select is((select p -> 'sexo' from jsonb_array_elements(public.listar_dados_apoio('00000000-0000-0000-0000-00000058000a') -> 'participantes') p
            where p ->> 'nome' = 'Ana'), 'null'::jsonb, 'líder remove o sexo (pedido do titular): volta a não informado');
select throws_ok($$select public.definir_sexo('00000000-0000-0000-0000-00000058000a', '00000000-0000-0000-0000-000000005806', 'feminino')$$,
                 'P0001', 'sexo_invalido', 'pessoa que não participa do ministério → sexo_invalido');
select throws_ok($$select public.definir_sexo('00000000-0000-0000-0000-00000058000b', '00000000-0000-0000-0000-000000005807', 'feminino')$$,
                 'P0001', 'sem_permissao', 'líder de A não grava em outro ministério');
select is(jsonb_array_length(public.listar_dados_apoio('00000000-0000-0000-0000-00000058000a') -> 'participantes'), 4,
          'lista os 4 participantes ativos (líder, Ana, Beto e Saiu)');
reset role;

-- Quem saiu do ministério some da lista; ao voltar, o sexo reaparece (não foi apagado)
delete from public.participacoes_ministerio
 where ministerio_id = '00000000-0000-0000-0000-00000058000a' and perfil_id = '00000000-0000-0000-0000-000000005804';
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005801", "role": "authenticated"}', true);
set local role authenticated;
select is(jsonb_array_length(public.listar_dados_apoio('00000000-0000-0000-0000-00000058000a') -> 'participantes'), 3,
          'quem saiu do ministério não aparece na lista');
reset role;
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000058000a', '00000000-0000-0000-0000-000000005804', 'participante');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005801", "role": "authenticated"}', true);
set local role authenticated;
select is((select p ->> 'sexo' from jsonb_array_elements(public.listar_dados_apoio('00000000-0000-0000-0000-00000058000a') -> 'participantes') p
            where p ->> 'nome' = 'Saiu'), 'feminino', 'ao voltar ao ministério, o sexo reaparece');
reset role;

-- Quem não é gestor não grava nem lê -------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005803", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.definir_sexo('00000000-0000-0000-0000-00000058000a', '00000000-0000-0000-0000-000000005803', 'feminino')$$,
                 'P0001', 'sem_permissao', 'participante comum não grava');
select is(public.listar_dados_apoio('00000000-0000-0000-0000-00000058000a'), null, 'participante comum não lê os dados de apoio');
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005807", "role": "authenticated"}', true);
set local role authenticated;
select is(public.listar_dados_apoio('00000000-0000-0000-0000-00000058000a'), null, 'líder de outro ministério não lê');
reset role;
set local role anon;
select throws_ok($$select public.definir_sexo('00000000-0000-0000-0000-00000058000a', '00000000-0000-0000-0000-000000005803', 'feminino')$$,
                 '42501', null, 'anônimo não tem nem permissão de executar');
reset role;

-- Ministério sem regras de geração -----------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005807", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.definir_sexo('00000000-0000-0000-0000-00000058000b', '00000000-0000-0000-0000-000000005807', 'feminino')$$,
                 'P0001', 'geracao_sem_regras', 'ministério sem regras de geração recusa');
reset role;

-- Ministério desativado: escrita recusada; administrador também ------------------------------------
update public.ministerios set ativo = false, desativado_em = now() where id = '00000000-0000-0000-0000-00000058000a';
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005805", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.definir_sexo('00000000-0000-0000-0000-00000058000a', '00000000-0000-0000-0000-000000005803', 'feminino')$$,
                 'P0001', 'ministerio_inativo', 'ministério desativado → ministerio_inativo, até para o administrador');
reset role;
update public.ministerios set ativo = true, desativado_em = null where id = '00000000-0000-0000-0000-00000058000a';

-- Exclusão de conta (LGPD) apaga o sexo -------------------------------------------------------------
select is((select count(*)::int from public.sexos_participantes where perfil_id = '00000000-0000-0000-0000-000000005803'), 1, 'Beto tem sexo gravado');
delete from public.perfis where id = '00000000-0000-0000-0000-000000005803';
select is((select count(*)::int from public.sexos_participantes where perfil_id = '00000000-0000-0000-0000-000000005803'), 0, 'excluir a conta apaga o sexo');

select * from finish();
rollback;
