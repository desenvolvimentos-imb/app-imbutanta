-- 006 (T095): NADA das regras editáveis vaza nem é alterado por quem não é líder do Louvor nem administrador
-- (RF-038 e RF-039). Cada função é chamada, direto no banco, por: participante comum, líder de OUTRO ministério e
-- visitante autenticado sem ministério; o visitante sem login (anon) nem consegue executar. As tabelas não têm acesso
-- direto. O administrador e o líder do Louvor acessam tudo.
begin;
create extension if not exists pgtap with schema extensions;
select plan(45);

-- 6601 líder do Louvor, 6602 participante comum, 6603 administrador, 6604 líder de OUTRO ministério, 6605 visitante autenticado
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000066' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.66@exemplo.com', now(),
       jsonb_build_object('nome', 'Pessoa ' || n), 'authenticated', 'authenticated'
  from unnest(array[1, 2, 3, 4, 5]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000066%';
update public.perfis set papel = 'administrador' where id = '00000000-0000-0000-0000-000000006603';
update public.ministerios set ativo = false, desativado_em = now() where id = '22222222-2222-2222-2222-222222222201';
insert into public.ministerios (id, nome, descricao) values
  ('00000000-0000-0000-0000-00000066000a', 'Louvor', ''), ('00000000-0000-0000-0000-00000066000b', 'Teatro 66', '');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000066000a', '00000000-0000-0000-0000-000000006601', 'lider'),
  ('00000000-0000-0000-0000-00000066000a', '00000000-0000-0000-0000-000000006602', 'participante'),
  ('00000000-0000-0000-0000-00000066000b', '00000000-0000-0000-0000-000000006604', 'lider');

create temp table escritas (nome text, chamada text);
grant select on escritas to authenticated, anon;
insert into escritas values
  ('criar_edicao', $$select public.criar_edicao('00000000-0000-0000-0000-00000066000a')$$),
  ('descartar_edicao', $$select public.descartar_edicao('00000000-0000-0000-0000-00000066000a')$$),
  ('salvar_regra_edicao', $$select public.salvar_regra_edicao('00000000-0000-0000-0000-00000066000a', 'limite_mensal', 'preferencia', '{}'::jsonb, true, null, 1)$$),
  ('criar_regra_edicao', $$select public.criar_regra_edicao('00000000-0000-0000-0000-00000066000a', 'limite_participacoes', 'limite_funcao', 'obrigatoria', '{}'::jsonb, null)$$),
  ('substituir_edicao', $$select public.substituir_edicao('00000000-0000-0000-0000-00000066000a', '[]'::jsonb, true)$$),
  ('restaurar_versao', $$select public.restaurar_versao('00000000-0000-0000-0000-00000066000a', 1, true)$$),
  ('publicar_edicao', $$select public.publicar_edicao('00000000-0000-0000-0000-00000066000a', 1, null, true)$$);
create temp table leituras (nome text, expressao text);
grant select on leituras to authenticated, anon;
insert into leituras values
  ('listar_regras', $$public.listar_regras('00000000-0000-0000-0000-00000066000a')::text$$),
  ('ler_conjunto_regras', $$public.ler_conjunto_regras('00000000-0000-0000-0000-00000066000a')::text$$),
  ('ler_historico_regras', $$public.ler_historico_regras('00000000-0000-0000-0000-00000066000a')::text$$),
  ('ler_versao_regras', $$public.ler_versao_regras('00000000-0000-0000-0000-00000066000a', 1)::text$$),
  ('ler_codigos_regras', $$public.ler_codigos_regras('00000000-0000-0000-0000-00000066000a')::text$$);
create temp table resultados (quem text, nome text, valor text);
grant all on resultados to authenticated;

-- Para cada chamador sem acesso: as 7 escritas dão sem_permissao e as 5 leituras dão null
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006602", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok(chamada, 'P0001', 'sem_permissao', 'participante comum: ' || nome) from escritas order by nome;
do $$ declare l record; v text; begin
  for l in select * from leituras loop execute 'select ' || l.expressao into v; insert into resultados values ('comum', l.nome, coalesce(v, 'NULO')); end loop; end $$;
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006604", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok(chamada, 'P0001', 'sem_permissao', 'líder de outro ministério: ' || nome) from escritas order by nome;
do $$ declare l record; v text; begin
  for l in select * from leituras loop execute 'select ' || l.expressao into v; insert into resultados values ('outro_lider', l.nome, coalesce(v, 'NULO')); end loop; end $$;
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006605", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok(chamada, 'P0001', 'sem_permissao', 'visitante sem ministério: ' || nome) from escritas order by nome;
do $$ declare l record; v text; begin
  for l in select * from leituras loop execute 'select ' || l.expressao into v; insert into resultados values ('visitante', l.nome, coalesce(v, 'NULO')); end loop; end $$;
reset role;
select is((select count(*)::int from resultados where valor <> 'NULO'), 0, 'nenhuma leitura devolveu dado para quem não é gestor');
select is((select count(*)::int from resultados), 15, '15 leituras conferidas (3 chamadores x 5 funções)');

-- Visitante sem login (anon): nem consegue executar nenhuma das 12 funções
select set_config('request.jwt.claims', '{"role": "anon"}', true);
set local role anon;
select throws_ok(chamada, '42501', null, 'anônimo não executa ' || nome) from escritas order by nome;
select throws_ok('select ' || expressao, '42501', null, 'anônimo não executa ' || nome) from leituras order by nome;
reset role;

-- As tabelas não têm acesso direto (nem para o líder do Louvor): só pelas funções
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006601", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select * from public.versoes_regras$$, '42501', null, 'líder não lê versoes_regras direto da tabela');
select throws_ok($$select * from public.regras_ministerio$$, '42501', null, 'líder não lê regras_ministerio direto da tabela');
reset role;

-- O líder do Louvor e o administrador acessam tudo
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006601", "role": "authenticated"}', true);
set local role authenticated;
select isnt(public.ler_conjunto_regras('00000000-0000-0000-0000-00000066000a'), null, 'líder do Louvor lê o conjunto');
select isnt(public.ler_historico_regras('00000000-0000-0000-0000-00000066000a'), null, 'e o histórico');
select isnt(public.ler_codigos_regras('00000000-0000-0000-0000-00000066000a'), null, 'e os códigos de regra');
select is((public.criar_edicao('00000000-0000-0000-0000-00000066000a') ->> 'criada')::boolean, true, 'e cria a edição');
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006603", "role": "authenticated"}', true);
set local role authenticated;
select is(jsonb_array_length(public.listar_regras('00000000-0000-0000-0000-00000066000a')), 12, 'administrador lê as regras');
select isnt(public.ler_versao_regras('00000000-0000-0000-0000-00000066000a', 1), null, 'administrador lê uma versão');
select is((public.criar_edicao('00000000-0000-0000-0000-00000066000a') ->> 'criada')::boolean, false, 'administrador abre a mesma edição');
select lives_ok($$select public.descartar_edicao('00000000-0000-0000-0000-00000066000a')$$, 'e a descarta');
reset role;

select * from finish();
rollback;
