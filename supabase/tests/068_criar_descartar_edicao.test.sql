-- 006 (T034): criar e descartar a versão em edição. A edição nasce como cópia da vigente, nunca há duas,
-- descartar não toca a vigente nem o histórico, e só gestor (líder do Louvor ou administrador) usa.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

-- 6801 líder do Louvor, 6802 participante comum, 6803 administrador, 6804 líder de outro ministério (sem regras)
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000068' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.68@exemplo.com', now(),
       jsonb_build_object('nome', 'Pessoa ' || n), 'authenticated', 'authenticated'
  from unnest(array[1, 2, 3, 4]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000068%';
update public.perfis set papel = 'administrador' where id = '00000000-0000-0000-0000-000000006803';

update public.ministerios set ativo = false, desativado_em = now() where id = '22222222-2222-2222-2222-222222222201';
insert into public.ministerios (id, nome, descricao) values
  ('00000000-0000-0000-0000-00000068000a', 'Louvor', ''),
  ('00000000-0000-0000-0000-00000068000c', 'Teatro 68', '');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000068000a', '00000000-0000-0000-0000-000000006801', 'lider'),
  ('00000000-0000-0000-0000-00000068000a', '00000000-0000-0000-0000-000000006802', 'participante'),
  ('00000000-0000-0000-0000-00000068000c', '00000000-0000-0000-0000-000000006804', 'lider');

-- ===== Líder do Louvor =====
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006801", "role": "authenticated"}', true);
set local role authenticated;
select is((public.criar_edicao('00000000-0000-0000-0000-00000068000a') ->> 'criada')::boolean, true, 'criar edição: criada');
reset role;
select is((select count(*)::int from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000068000a' and numero is null),
          1, 'existe uma versão em edição');
select is((select base_numero from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000068000a' and numero is null),
          1, 'com base na versão vigente (1)');
select is((select criada_por from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000068000a' and numero is null),
          '00000000-0000-0000-0000-000000006801'::uuid, 'e registra quem a criou');
select is((select count(*)::int from public.regras_ministerio r join public.versoes_regras v on v.id = r.versao_id
            where v.ministerio_id = '00000000-0000-0000-0000-00000068000a' and v.numero is null),
          12, 'a edição nasce com as 12 regras da vigente');
select is(
  (select md5(string_agg(r.codigo || r.tipo || r.classificacao || r.parametros::text || r.ordem || r.ativa || r.essencial, '|' order by r.codigo))
     from public.regras_ministerio r join public.versoes_regras v on v.id = r.versao_id
    where v.ministerio_id = '00000000-0000-0000-0000-00000068000a' and v.numero is null),
  (select md5(string_agg(r.codigo || r.tipo || r.classificacao || r.parametros::text || r.ordem || r.ativa || r.essencial, '|' order by r.codigo))
     from public.regras_ministerio r join public.versoes_regras v on v.id = r.versao_id
    where v.ministerio_id = '00000000-0000-0000-0000-00000068000a' and v.numero = 1),
  'e é idêntica à vigente');

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006801", "role": "authenticated"}', true);
set local role authenticated;
select is((public.criar_edicao('00000000-0000-0000-0000-00000068000a') ->> 'criada')::boolean, false, 'segunda chamada: não cria outra');
reset role;
select is((select count(*)::int from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000068000a'),
          2, 'continuam só duas versões (a 1 e a edição)');

-- Descartar: apaga só a edição
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006801", "role": "authenticated"}', true);
set local role authenticated;
select lives_ok($$select public.descartar_edicao('00000000-0000-0000-0000-00000068000a')$$, 'descartar a edição');
reset role;
select is((select count(*)::int from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000068000a' and numero is null),
          0, 'a edição deixou de existir');
select is((select count(*)::int from public.regras_ministerio where ministerio_id = '00000000-0000-0000-0000-00000068000a'),
          12, 'só as 12 regras da vigente permanecem');
select is((select numero from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000068000a'),
          1, 'a vigente e o histórico não mudaram');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006801", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.descartar_edicao('00000000-0000-0000-0000-00000068000a')$$, 'P0001', 'edicao_inexistente', 'descartar sem edição');
reset role;

-- ===== Administrador pode; os demais não =====
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006803", "role": "authenticated"}', true);
set local role authenticated;
select is((public.criar_edicao('00000000-0000-0000-0000-00000068000a') ->> 'criada')::boolean, true, 'administrador cria a edição');
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006802", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.criar_edicao('00000000-0000-0000-0000-00000068000a')$$, 'P0001', 'sem_permissao', 'participante comum não cria');
select throws_ok($$select public.descartar_edicao('00000000-0000-0000-0000-00000068000a')$$, 'P0001', 'sem_permissao', 'participante comum não descarta');
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006804", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.criar_edicao('00000000-0000-0000-0000-00000068000a')$$, 'P0001', 'sem_permissao', 'líder de outro ministério não cria');
select throws_ok($$select public.criar_edicao('00000000-0000-0000-0000-00000068000c')$$, 'P0001', 'geracao_sem_regras', 'ministério sem regras de geração recusa');
reset role;

-- ===== Ministério inativo e visitante =====
update public.ministerios set ativo = false, desativado_em = now() where id = '00000000-0000-0000-0000-00000068000a';
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006803", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.descartar_edicao('00000000-0000-0000-0000-00000068000a')$$, 'P0001', 'ministerio_inativo', 'ministério inativo recusa a escrita');
reset role;
select set_config('request.jwt.claims', '{"role": "anon"}', true);
set local role anon;
select throws_ok($$select public.criar_edicao('00000000-0000-0000-0000-00000068000a')$$, '42501', null, 'visitante não executa');
reset role;

select * from finish();
rollback;
