-- 006 (T059): histórico das versões publicadas, leitura de uma versão com a anterior e restauração
-- (a vigente não muda; confirmação ao substituir uma edição existente).
begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000072' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.72@exemplo.com', now(),
       jsonb_build_object('nome', 'Pessoa ' || n), 'authenticated', 'authenticated'
  from unnest(array[1, 2]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000072%';
update public.ministerios set ativo = false, desativado_em = now() where id = '22222222-2222-2222-2222-222222222201';
insert into public.ministerios (id, nome, descricao) values ('00000000-0000-0000-0000-00000072000a', 'Louvor', '');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000072000a', '00000000-0000-0000-0000-000000007201', 'lider'),
  ('00000000-0000-0000-0000-00000072000a', '00000000-0000-0000-0000-000000007202', 'participante');

-- Hash das regras de uma versão (para provar que "é igual" e que "não mudou")
create function public.hash_regras_72(p_numero integer) returns text language sql stable as $$
  select md5(string_agg(r.codigo || r.tipo || r.classificacao || r.parametros::text || r.ordem || r.ativa || r.essencial || coalesce(r.observacao, ''), '|' order by r.codigo))
    from public.regras_ministerio r join public.versoes_regras v on v.id = r.versao_id
   where v.ministerio_id = '00000000-0000-0000-0000-00000072000a' and v.numero = p_numero $$;

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007201", "role": "authenticated"}', true);
set local role authenticated;
-- Versões 2 (limite 3) e 3 (limite 4)
select public.criar_edicao('00000000-0000-0000-0000-00000072000a');
select public.salvar_regra_edicao('00000000-0000-0000-0000-00000072000a', 'limite_mensal', 'preferencia', '{"escopo":"pessoa","preferido":3,"pode_ultrapassar_para":[]}'::jsonb, true, null, 1);
select public.publicar_edicao('00000000-0000-0000-0000-00000072000a', 2, 'Limite três');
select public.criar_edicao('00000000-0000-0000-0000-00000072000a');
select public.salvar_regra_edicao('00000000-0000-0000-0000-00000072000a', 'limite_mensal', 'preferencia', '{"escopo":"pessoa","preferido":4,"pode_ultrapassar_para":[]}'::jsonb, true, null, 1);
select public.publicar_edicao('00000000-0000-0000-0000-00000072000a', 2, null);
reset role;

create temp table hashes (numero integer primary key, hash text);
insert into hashes select n, public.hash_regras_72(n) from generate_series(1, 3) n;
grant select on hashes to authenticated;

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007201", "role": "authenticated"}', true);
set local role authenticated;
-- Histórico
select is(jsonb_array_length(public.ler_historico_regras('00000000-0000-0000-0000-00000072000a')), 3, 'o histórico lista as 3 versões');
select is((public.ler_historico_regras('00000000-0000-0000-0000-00000072000a') -> 0 ->> 'numero')::int, 3, 'da mais recente para a mais antiga');
select is(public.ler_historico_regras('00000000-0000-0000-0000-00000072000a') -> 1 ->> 'nota', 'Limite três', 'com a nota');
select is(public.ler_historico_regras('00000000-0000-0000-0000-00000072000a') -> 1 ->> 'publicada_por_nome', 'Pessoa 1', 'e quem publicou');
select is(public.ler_historico_regras('00000000-0000-0000-0000-00000072000a') -> 2 ->> 'publicada_por_nome', null, 'a versão 1 não tem autor');
select ok((public.ler_historico_regras('00000000-0000-0000-0000-00000072000a') -> 0 ->> 'publicada_em') is not null, 'e a data');

-- Uma versão com a anterior
select is((public.ler_versao_regras('00000000-0000-0000-0000-00000072000a', 2) -> 'anterior' ->> 'numero')::int, 1, 'a anterior da 2 é a 1');
select is(public.ler_versao_regras('00000000-0000-0000-0000-00000072000a', 1) -> 'anterior', 'null'::jsonb, 'a versão 1 não tem anterior');
select is(jsonb_array_length(public.ler_versao_regras('00000000-0000-0000-0000-00000072000a', 2) -> 'versao' -> 'regras'), 12, 'a versão traz as 12 regras');
select throws_ok($$select public.ler_versao_regras('00000000-0000-0000-0000-00000072000a', 9)$$, 'P0001', 'versao_inexistente', 'versão que não existe');

-- Restaurar a versão 1: cria a edição igual a ela, sem mexer na vigente
select is((public.restaurar_versao('00000000-0000-0000-0000-00000072000a', 1) ->> 'substituida')::boolean, true, 'restaurar a versão 1');
reset role;
select is((select base_numero from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000072000a' and numero is null), 3, 'a edição tem como base a vigente (3)');
select is((select md5(string_agg(r.codigo || r.tipo || r.classificacao || r.parametros::text || r.ordem || r.ativa || r.essencial || coalesce(r.observacao, ''), '|' order by r.codigo))
             from public.regras_ministerio r join public.versoes_regras v on v.id = r.versao_id
            where v.ministerio_id = '00000000-0000-0000-0000-00000072000a' and v.numero is null),
          (select hash from hashes where numero = 1), 'e as regras são idênticas às da versão 1');
select is((select max(numero) from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000072000a'), 3, 'a vigente continua a versão 3');

-- Já existe edição: pede confirmação e não altera nada
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007201", "role": "authenticated"}', true);
set local role authenticated;
select is(public.restaurar_versao('00000000-0000-0000-0000-00000072000a', 2), '{"substituida": false, "confirmacao_necessaria": true}'::jsonb,
          'com edição aberta, pede confirmação');
reset role;
select is((select md5(string_agg(r.codigo || r.parametros::text, '|' order by r.codigo)) from public.regras_ministerio r join public.versoes_regras v on v.id = r.versao_id
            where v.ministerio_id = '00000000-0000-0000-0000-00000072000a' and v.numero is null),
          (select md5(string_agg(r.codigo || r.parametros::text, '|' order by r.codigo)) from public.regras_ministerio r join public.versoes_regras v on v.id = r.versao_id
            where v.ministerio_id = '00000000-0000-0000-0000-00000072000a' and v.numero = 1), 'sem confirmar, a edição continua igual à versão 1');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007201", "role": "authenticated"}', true);
set local role authenticated;
select is((public.restaurar_versao('00000000-0000-0000-0000-00000072000a', 2, true) ->> 'substituida')::boolean, true, 'confirmado, a edição passa a ser cópia da versão 2');
-- Publicar a restaurada vira a versão 4
select is(public.publicar_edicao('00000000-0000-0000-0000-00000072000a', (select (public.criar_edicao('00000000-0000-0000-0000-00000072000a') ->> 'revisao')::int), 'Restaura a versão 2'),
          '{"publicada": true, "numero": 4}'::jsonb, 'publicar a restaurada cria a versão 4');
reset role;
select is((select string_agg(case when public.hash_regras_72(n) = h.hash then 't' else 'f' end, '' order by n) from generate_series(1, 3) n join hashes h on h.numero = n),
          'ttt', 'as versões 1, 2 e 3 continuam intactas');
select set_config('request.jwt.claims', '{"role": "anon"}', true);
set local role anon;
select throws_ok($$select public.restaurar_versao('00000000-0000-0000-0000-00000072000a', 1)$$, '42501', null, 'visitante (papel anon) não executa');
reset role;

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007202", "role": "authenticated"}', true);
set local role authenticated;
select is(public.ler_historico_regras('00000000-0000-0000-0000-00000072000a'), null, 'participante comum: histórico nulo');
select throws_ok($$select public.restaurar_versao('00000000-0000-0000-0000-00000072000a', 1)$$, 'P0001', 'sem_permissao', 'participante comum não restaura');
reset role;

select * from finish();
rollback;
