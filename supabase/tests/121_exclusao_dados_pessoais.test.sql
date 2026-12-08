-- 013 / T058: excluir a própria conta apaga também sexo e telefone (cascata); o único administrador continua sem poder se excluir.
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role) values
  ('00000000-0000-0000-0000-0000000121a1', 'adm121@teste.local', now(), '{"nome":"Adm Cento Vinte Um"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000121a2', 'mem121@teste.local', now(),
   '{"nome":"Mem Cento Vinte Um","sexo":"masculino","telefone":"+5511956732121","telefone_pais":"BR","maioridade":true}', 'authenticated', 'authenticated');
update public.perfis set situacao = 'aprovado', papel = 'administrador' where id = '00000000-0000-0000-0000-0000000121a1';
update public.perfis set situacao = 'aprovado', papel = 'membro' where id = '00000000-0000-0000-0000-0000000121a2';
insert into public.dados_pessoais (perfil_id, sexo, telefone_e164, telefone_pais, maioridade_confirmada_em)
values ('00000000-0000-0000-0000-0000000121a1', 'feminino', '+5511956732122', 'BR', now());

select is((select count(*) from public.dados_pessoais where perfil_id = '00000000-0000-0000-0000-0000000121a2'), 1::bigint, 'o membro tem sexo e telefone gravados');

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000121a2", "role": "authenticated"}', true);
set local role authenticated;
select lives_ok($$ select public.excluir_minha_conta() $$, 'o membro exclui a própria conta');
reset role;
select is((select count(*) from public.dados_pessoais where perfil_id = '00000000-0000-0000-0000-0000000121a2'), 0::bigint, 'sexo e telefone foram apagados junto');
select is((select count(*) from public.perfis where id = '00000000-0000-0000-0000-0000000121a2'), 0::bigint, 'o perfil também');

-- O administrador do seed é rebaixado só neste teste para a121 ser o único.
alter table public.perfis disable trigger trg_proteger_ultimo_administrador;
update public.perfis set papel = 'membro' where papel = 'administrador' and id <> '00000000-0000-0000-0000-0000000121a1';
alter table public.perfis enable trigger trg_proteger_ultimo_administrador;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000121a1", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$ select public.excluir_minha_conta() $$, 'P0001', 'ultimo_administrador', 'o único administrador não se exclui');
reset role;
select is((select count(*) from public.dados_pessoais where perfil_id = '00000000-0000-0000-0000-0000000121a1'), 1::bigint, 'e os dados dele continuam');

select * from finish();
rollback;
