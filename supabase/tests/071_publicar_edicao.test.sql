-- 006 (T058): publicar a versão em edição. Numeração sequencial, revisão validada, base que mudou,
-- nota, atomicidade e acesso. A vigente só muda aqui.
begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000071' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.71@exemplo.com', now(),
       jsonb_build_object('nome', 'Pessoa ' || n), 'authenticated', 'authenticated'
  from unnest(array[1, 2, 3, 4]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000071%';
update public.ministerios set ativo = false, desativado_em = now() where id = '22222222-2222-2222-2222-222222222201';
insert into public.ministerios (id, nome, descricao) values
  ('00000000-0000-0000-0000-00000071000a', 'Louvor', ''), ('00000000-0000-0000-0000-00000071000c', 'Teatro 71', '');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000071000a', '00000000-0000-0000-0000-000000007101', 'lider'),
  ('00000000-0000-0000-0000-00000071000a', '00000000-0000-0000-0000-000000007102', 'participante'),
  ('00000000-0000-0000-0000-00000071000c', '00000000-0000-0000-0000-000000007104', 'lider');

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007101", "role": "authenticated"}', true);
set local role authenticated;

select throws_ok($$select public.publicar_edicao('00000000-0000-0000-0000-00000071000a', 1, null)$$, 'P0001', 'edicao_inexistente', 'sem edição: edicao_inexistente');

select public.criar_edicao('00000000-0000-0000-0000-00000071000a');
select public.salvar_regra_edicao('00000000-0000-0000-0000-00000071000a', 'limite_mensal', 'preferencia',
  '{"escopo":"pessoa","preferido":3,"pode_ultrapassar_para":["vaga_principal","audio_minimo"]}'::jsonb, true, null, 1);   -- revisão da versão: 2

select throws_ok($$select public.publicar_edicao('00000000-0000-0000-0000-00000071000a', 1, null)$$, 'P0001', 'versao_editada',
                 'revisão validada desatualizada: versao_editada');
select throws_ok($$select public.publicar_edicao('00000000-0000-0000-0000-00000071000a', 2, repeat('x', 301))$$, 'P0001', 'nota_invalida',
                 'nota com mais de 300 caracteres: nota_invalida');
reset role;
select is((select numero from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000071000a' and id = (select id from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000071000a' and numero is null)),
          null, 'as recusas não publicaram nada (a edição continua sem número)');

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007101", "role": "authenticated"}', true);
set local role authenticated;
select is(public.publicar_edicao('00000000-0000-0000-0000-00000071000a', 2, '  Limite três  '), '{"publicada": true, "numero": 2}'::jsonb,
          'publica com a revisão certa: versão 2');
reset role;
select is((select nota from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000071000a' and numero = 2), 'Limite três', 'nota gravada sem espaços nas pontas');
select is((select publicada_por from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000071000a' and numero = 2),
          '00000000-0000-0000-0000-000000007101'::uuid, 'registra quem publicou');
select ok((select publicada_em is not null from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000071000a' and numero = 2), 'e a data');
select is((select count(*)::int from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000071000a' and numero is null),
          0, 'a edição deixou de existir (virou a versão 2)');
select is((select (parametros ->> 'preferido')::int from public.regras_ministerio r join public.versoes_regras v on v.id = r.versao_id
            where v.ministerio_id = '00000000-0000-0000-0000-00000071000a' and v.numero = 2 and r.codigo = 'limite_mensal'),
          3, 'a versão 2 tem o limite 3');
select is((select (parametros ->> 'preferido')::int from public.regras_ministerio r join public.versoes_regras v on v.id = r.versao_id
            where v.ministerio_id = '00000000-0000-0000-0000-00000071000a' and v.numero = 1 and r.codigo = 'limite_mensal'),
          2, 'e a versão 1 continua guardada, com o limite 2');
select is((select count(*)::int from public.regras_ministerio where ministerio_id = '00000000-0000-0000-0000-00000071000a'), 24, 'as duas versões guardam 12 regras cada');

-- A vigente passa a ser a 2
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007101", "role": "authenticated"}', true);
set local role authenticated;
select is((public.ler_conjunto_regras('00000000-0000-0000-0000-00000071000a') -> 'vigente' ->> 'numero')::int, 2, 'a vigente é a versão 2');
select is((select (r -> 'parametros' ->> 'preferido')::int from jsonb_array_elements(public.listar_regras('00000000-0000-0000-0000-00000071000a')) r where r ->> 'codigo' = 'limite_mensal'),
          3, 'e a geração (listar_regras) já lê o limite 3');

-- Base que mudou: a edição nasceu da versão 2; fingimos que ela nasceu da 1 (a vigente andou desde então)
select public.criar_edicao('00000000-0000-0000-0000-00000071000a');
reset role;
update public.versoes_regras set base_numero = 1 where ministerio_id = '00000000-0000-0000-0000-00000071000a' and numero is null;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007101", "role": "authenticated"}', true);
set local role authenticated;
select is(public.publicar_edicao('00000000-0000-0000-0000-00000071000a', 1, null),
          '{"publicada": false, "base_mudou": true, "base_numero": 1, "vigente_numero": 2}'::jsonb, 'base mudou: não publica e informa as duas versões');
reset role;
select is((select count(*)::int from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000071000a' and numero is null),
          1, 'a edição continua lá, sem publicar');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007101", "role": "authenticated"}', true);
set local role authenticated;
select is(public.publicar_edicao('00000000-0000-0000-0000-00000071000a', 1, null, true), '{"publicada": true, "numero": 3}'::jsonb,
          'confirmada a base mudada, publica como versão 3 (numeração sem pular nem repetir)');
reset role;

-- Atomicidade: se algo falha no meio, a vigente e a edição ficam como estavam
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007101", "role": "authenticated"}', true);
set local role authenticated;
select public.criar_edicao('00000000-0000-0000-0000-00000071000a');
reset role;
create function public.falha_forcada_71() returns trigger language plpgsql as $$ begin raise exception 'falha_forcada'; end; $$;
create trigger falha_forcada_71 before update on public.versoes_regras for each row when (new.numero is not null) execute function public.falha_forcada_71();
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007101", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.publicar_edicao('00000000-0000-0000-0000-00000071000a', 1, null, true)$$, 'P0001', 'falha_forcada', 'erro no meio da publicação');
reset role;
select is((select count(*)::int from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000071000a' and numero is null),
          1, 'a edição continua intacta');
select is((select max(numero) from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000071000a'), 3, 'e a vigente continua a versão 3');
drop trigger falha_forcada_71 on public.versoes_regras;

-- Acesso
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007102", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.publicar_edicao('00000000-0000-0000-0000-00000071000a', 1, null)$$, 'P0001', 'sem_permissao', 'participante comum não publica');
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007104", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.publicar_edicao('00000000-0000-0000-0000-00000071000a', 1, null)$$, 'P0001', 'sem_permissao', 'líder de outro ministério não publica');
reset role;

select * from finish();
rollback;
