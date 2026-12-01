-- 006 (T035): salvar uma regra da versão em edição e ler o conjunto (vigente + edição). Revisão por regra
-- (edição simultânea), regra essencial, formato geral e acesso. A vigente só muda por publicação.
begin;
create extension if not exists pgtap with schema extensions;
select plan(26);

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000069' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.69@exemplo.com', now(),
       jsonb_build_object('nome', 'Pessoa ' || n), 'authenticated', 'authenticated'
  from unnest(array[1, 2, 3, 4]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000069%';
update public.perfis set papel = 'administrador' where id = '00000000-0000-0000-0000-000000006903';

update public.ministerios set ativo = false, desativado_em = now() where id = '22222222-2222-2222-2222-222222222201';
insert into public.ministerios (id, nome, descricao) values
  ('00000000-0000-0000-0000-00000069000a', 'Louvor', ''),
  ('00000000-0000-0000-0000-00000069000c', 'Teatro 69', '');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000069000a', '00000000-0000-0000-0000-000000006901', 'lider'),
  ('00000000-0000-0000-0000-00000069000a', '00000000-0000-0000-0000-000000006902', 'participante'),
  ('00000000-0000-0000-0000-00000069000c', '00000000-0000-0000-0000-000000006904', 'lider');

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006901", "role": "authenticated"}', true);
set local role authenticated;

-- Sem edição: leitura mostra só a vigente; escrita recusa
select is(public.ler_conjunto_regras('00000000-0000-0000-0000-00000069000a') -> 'edicao', 'null'::jsonb, 'sem edição: o campo edicao é nulo');
select is((public.ler_conjunto_regras('00000000-0000-0000-0000-00000069000a') -> 'vigente' ->> 'numero')::int, 1, 'a vigente é a versão 1');
select is(jsonb_array_length(public.ler_conjunto_regras('00000000-0000-0000-0000-00000069000a') -> 'vigente' -> 'regras'), 12, 'com as 12 regras');
select throws_ok($$select public.salvar_regra_edicao('00000000-0000-0000-0000-00000069000a', 'limite_mensal', 'preferencia', '{}'::jsonb, true, null, 1)$$,
                 'P0001', 'edicao_inexistente', 'sem edição: salvar recusa');

select public.criar_edicao('00000000-0000-0000-0000-00000069000a');
select is(jsonb_array_length(public.ler_conjunto_regras('00000000-0000-0000-0000-00000069000a') -> 'edicao' -> 'regras'), 12, 'com edição: ela traz as 12 regras');
select is((public.ler_conjunto_regras('00000000-0000-0000-0000-00000069000a') -> 'edicao' ->> 'base_numero')::int, 1, 'e a base é a versão 1');

-- Salvar a regra: classificação, parâmetros, observação
select is(
  public.salvar_regra_edicao('00000000-0000-0000-0000-00000069000a', 'limite_mensal', 'obrigatoria',
    '{"escopo":"pessoa","preferido":3,"pode_ultrapassar_para":["vaga_principal"]}'::jsonb, true, '  Evita sobrecarga.  ', 1),
  '{"revisao_regra": 2, "revisao_versao": 2}'::jsonb, 'salvar devolve as novas revisões da regra e da versão');
select is((select r ->> 'classificacao' from jsonb_array_elements(public.ler_conjunto_regras('00000000-0000-0000-0000-00000069000a') -> 'edicao' -> 'regras') r where r ->> 'codigo' = 'limite_mensal'),
          'obrigatoria', 'a edição passou a obrigatória');
select is((select (r -> 'parametros' ->> 'preferido')::int from jsonb_array_elements(public.ler_conjunto_regras('00000000-0000-0000-0000-00000069000a') -> 'edicao' -> 'regras') r where r ->> 'codigo' = 'limite_mensal'),
          3, 'com o limite 3');
select is((select r ->> 'observacao' from jsonb_array_elements(public.ler_conjunto_regras('00000000-0000-0000-0000-00000069000a') -> 'edicao' -> 'regras') r where r ->> 'codigo' = 'limite_mensal'),
          'Evita sobrecarga.', 'e a observação sem espaços nas pontas');
select is((select (r -> 'parametros' ->> 'preferido')::int from jsonb_array_elements(public.ler_conjunto_regras('00000000-0000-0000-0000-00000069000a') -> 'vigente' -> 'regras') r where r ->> 'codigo' = 'limite_mensal'),
          2, 'a vigente continua com o limite 2');
select is((select r ->> 'classificacao' from jsonb_array_elements(public.ler_conjunto_regras('00000000-0000-0000-0000-00000069000a') -> 'vigente' -> 'regras') r where r ->> 'codigo' = 'limite_mensal'),
          'preferencia', 'e como preferência');

-- Edição simultânea: a revisão antiga é recusada
select throws_ok($$select public.salvar_regra_edicao('00000000-0000-0000-0000-00000069000a', 'limite_mensal', 'obrigatoria', '{"escopo":"pessoa","preferido":1,"pode_ultrapassar_para":[]}'::jsonb, true, null, 1)$$,
                 'P0001', 'regra_alterada', 'revisão da regra desatualizada: regra_alterada');
select is(public.salvar_regra_edicao('00000000-0000-0000-0000-00000069000a', 'limite_mensal', 'obrigatoria', '{"escopo":"pessoa","preferido":3,"pode_ultrapassar_para":[]}'::jsonb, true, '', 2),
          '{"revisao_regra": 3, "revisao_versao": 3}'::jsonb, 'com a revisão certa, salva; observação vazia vira nula');
select ok((select r -> 'observacao' = 'null'::jsonb from jsonb_array_elements(public.ler_conjunto_regras('00000000-0000-0000-0000-00000069000a') -> 'edicao' -> 'regras') r where r ->> 'codigo' = 'limite_mensal'),
          'observação em branco fica nula');

-- Regra essencial não desativa; não essencial sim
select throws_ok($$select public.salvar_regra_edicao('00000000-0000-0000-0000-00000069000a', 'elegibilidade', 'obrigatoria', '{"somente_resposta":"disponivel","exigir_participante_ativo":true,"exigir_aptidao":true}'::jsonb, false, null, 1)$$,
                 'P0001', 'regra_essencial', 'desativar regra essencial: regra_essencial');
select lives_ok($$select public.salvar_regra_edicao('00000000-0000-0000-0000-00000069000a', 'afinidade_familiar', 'preferencia', '{"mesmo_culto":true}'::jsonb, false, null, 1)$$,
                'desativar regra que não é essencial');
select throws_ok($$select public.salvar_regra_edicao('00000000-0000-0000-0000-00000069000a', 'nao_existe', 'preferencia', '{}'::jsonb, true, null, 1)$$,
                 'P0001', 'regra_inexistente', 'código que não existe na edição');
select throws_ok($$select public.salvar_regra_edicao('00000000-0000-0000-0000-00000069000a', 'equilibrio', 'preferencia', null, true, null, 1)$$,
                 'P0001', 'regra_invalida', 'parâmetros nulos: formato inválido');
select throws_ok($$select public.salvar_regra_edicao('00000000-0000-0000-0000-00000069000a', 'equilibrio', 'preferencia', '[]'::jsonb, true, null, 1)$$,
                 'P0001', 'regra_invalida', 'parâmetros que não são um objeto: formato inválido');
select throws_ok($$select public.salvar_regra_edicao('00000000-0000-0000-0000-00000069000a', 'equilibrio', 'preferencia', '{}'::jsonb, true, repeat('x', 501), 1)$$,
                 'P0001', 'regra_invalida', 'observação grande demais: formato inválido');
reset role;

select is((select revisao from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000069000a' and numero is null),
          4, 'a revisão da versão sobe a cada escrita (4 depois de 3 salvamentos)');

-- ===== Acesso =====
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006902", "role": "authenticated"}', true);
set local role authenticated;
select is(public.ler_conjunto_regras('00000000-0000-0000-0000-00000069000a'), null, 'participante comum: leitura nula');
select throws_ok($$select public.salvar_regra_edicao('00000000-0000-0000-0000-00000069000a', 'limite_mensal', 'preferencia', '{}'::jsonb, true, null, 1)$$,
                 'P0001', 'sem_permissao', 'participante comum não salva');
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006904", "role": "authenticated"}', true);
set local role authenticated;
select is(public.ler_conjunto_regras('00000000-0000-0000-0000-00000069000a'), null, 'líder de outro ministério: leitura nula');
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006903", "role": "authenticated"}', true);
set local role authenticated;
select is(jsonb_array_length(public.ler_conjunto_regras('00000000-0000-0000-0000-00000069000a') -> 'edicao' -> 'regras'), 12, 'administrador lê o conjunto');
reset role;

select * from finish();
rollback;
