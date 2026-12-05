-- 013 / T026: cadastro com metadados (sexo, telefone, maioridade) e a fila só com cadastro completo.
-- Dados 100% fictícios. Ids específicos (o seed local também tem contas).
begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

insert into public.ministerios (id, nome, descricao) values ('00000000-0000-0000-0000-00000000bb01', 'Ministério Teste 119', '');

-- Administrador (aprovado) e líder do ministério.
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role) values
  ('00000000-0000-0000-0000-0000000001a1', 'adm119@teste.local', now(), '{"nome":"Adm Cento"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000001a2', 'lid119@teste.local', now(), '{"nome":"Lid Cento"}', 'authenticated', 'authenticated');
update public.perfis set situacao = 'aprovado', papel = 'administrador' where id = '00000000-0000-0000-0000-0000000001a1';
update public.perfis set situacao = 'aprovado', papel = 'membro' where id = '00000000-0000-0000-0000-0000000001a2';
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel)
  values ('00000000-0000-0000-0000-00000000bb01', '00000000-0000-0000-0000-0000000001a2', 'lider');

-- Contas novas (e-mail confirmado), todas pedindo o ministério.
-- b1 válida; b2 sem sexo; b3 telefone fixo; b4 telefone inválido; b5 sem maioridade; b6 válida mas e-mail não confirmado; b7 internacional válida.
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role) values
  ('00000000-0000-0000-0000-0000000001b1', 'b1@teste.local', now(),
   '{"nome":"Pessoa B Um","sexo":"feminino","telefone":"+5511956732001","telefone_pais":"BR","maioridade":true,"ministerios":["00000000-0000-0000-0000-00000000bb01"]}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000001b2', 'b2@teste.local', now(),
   '{"nome":"Pessoa B Dois","telefone":"+5511956732002","telefone_pais":"BR","maioridade":true,"ministerios":["00000000-0000-0000-0000-00000000bb01"]}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000001b3', 'b3@teste.local', now(),
   '{"nome":"Pessoa B Tres","sexo":"masculino","telefone":"+551133334444","telefone_pais":"BR","maioridade":true,"ministerios":["00000000-0000-0000-0000-00000000bb01"]}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000001b4', 'b4@teste.local', now(),
   '{"nome":"Pessoa B Quatro","sexo":"masculino","telefone":"abc","telefone_pais":"BR","maioridade":true,"ministerios":["00000000-0000-0000-0000-00000000bb01"]}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000001b5', 'b5@teste.local', now(),
   '{"nome":"Pessoa B Cinco","sexo":"masculino","telefone":"+5511956732005","telefone_pais":"BR","ministerios":["00000000-0000-0000-0000-00000000bb01"]}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000001b6', 'b6@teste.local', null,
   '{"nome":"Pessoa B Seis","sexo":"feminino","telefone":"+5511956732006","telefone_pais":"BR","maioridade":true,"ministerios":["00000000-0000-0000-0000-00000000bb01"]}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000001b7', 'b7@teste.local', now(),
   '{"nome":"Pessoa B Sete","sexo":"feminino","telefone":"+351912345678","telefone_pais":"PT","maioridade":true,"ministerios":["00000000-0000-0000-0000-00000000bb01"]}', 'authenticated', 'authenticated');

-- Conta sempre nasce, completa ou não.
select is((select count(*) from public.perfis where id::text like '00000000-0000-0000-0000-0000000001b%'), 7::bigint,
          'toda conta nasce, mesmo com dado inválido');

select ok((select cadastro_completo from public.perfis where id = '00000000-0000-0000-0000-0000000001b1'), 'b1 (tudo válido) fica completa');
select is((select telefone_e164 from public.dados_pessoais where perfil_id = '00000000-0000-0000-0000-0000000001b1'),
          '+5511956732001', 'b1: telefone gravado');
select ok(not (select cadastro_completo from public.perfis where id = '00000000-0000-0000-0000-0000000001b2'), 'b2 (sem sexo) fica incompleta');
select ok((select sexo is null and telefone_e164 is not null from public.dados_pessoais where perfil_id = '00000000-0000-0000-0000-0000000001b2'),
          'b2: grava o telefone válido e deixa o sexo vazio');
select ok(not (select cadastro_completo from public.perfis where id = '00000000-0000-0000-0000-0000000001b3'), 'b3 (telefone fixo) fica incompleta');
select is((select telefone_e164 from public.dados_pessoais where perfil_id = '00000000-0000-0000-0000-0000000001b3'), null,
          'b3: fixo NÃO é gravado');
select ok(not (select cadastro_completo from public.perfis where id = '00000000-0000-0000-0000-0000000001b4'), 'b4 (telefone inválido) fica incompleta');
select is((select telefone_e164 from public.dados_pessoais where perfil_id = '00000000-0000-0000-0000-0000000001b4'), null,
          'b4: inválido NÃO é gravado');
select ok(not (select cadastro_completo from public.perfis where id = '00000000-0000-0000-0000-0000000001b5'), 'b5 (sem confirmação de idade) fica incompleta');
select ok((select cadastro_completo from public.perfis where id = '00000000-0000-0000-0000-0000000001b7'), 'b7 (internacional válido) fica completa');
select is((select telefone_pais from public.dados_pessoais where perfil_id = '00000000-0000-0000-0000-0000000001b7'), 'PT', 'b7: país gravado');

-- Alterar os metadados depois não muda os dados.
update auth.users set raw_user_meta_data = '{"nome":"Pessoa B Um","sexo":"masculino","telefone":"+5511956739999","telefone_pais":"BR","maioridade":true}'
 where id = '00000000-0000-0000-0000-0000000001b1';
select is((select telefone_e164 from public.dados_pessoais where perfil_id = '00000000-0000-0000-0000-0000000001b1'),
          '+5511956732001', 'alterar metadados depois NÃO muda o telefone');
select is((select sexo::text from public.dados_pessoais where perfil_id = '00000000-0000-0000-0000-0000000001b1'),
          'feminino', 'alterar metadados depois NÃO muda o sexo');

-- Fila (função de pedidos): administrador e líder veem só b1 e b7.
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000001a1", "role": "authenticated"}', true);
set local role authenticated;
select is((select array_agg(nome order by nome) from public.listar_pedidos_pendentes() where ministerio_id = '00000000-0000-0000-0000-00000000bb01'),
          array['Pessoa B Sete', 'Pessoa B Um'], 'administrador: só contas completas e com e-mail confirmado na fila');
select is((select count(*) from public.listar_pedidos_pendentes() where perfil_id in
            ('00000000-0000-0000-0000-0000000001b2', '00000000-0000-0000-0000-0000000001b3', '00000000-0000-0000-0000-0000000001b4',
             '00000000-0000-0000-0000-0000000001b5', '00000000-0000-0000-0000-0000000001b6')), 0::bigint,
          'administrador: incompleta ou não confirmada fica FORA da fila');
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000001a2", "role": "authenticated"}', true);
set local role authenticated;
select is((select array_agg(nome order by nome) from public.listar_pedidos_pendentes()
            where perfil_id::text like '00000000-0000-0000-0000-0000000001b%'),
          array['Pessoa B Sete', 'Pessoa B Um'], 'líder: mesma fila filtrada');
select is((select public.contar_pedidos_pendentes() - (select count(*) from public.listar_pedidos_pendentes() where perfil_id::text not like '00000000-0000-0000-0000-0000000001b%'))::int,
          2, 'a contagem usa a mesma regra');
reset role;

-- Completar depois leva a conta à fila: b2 recebe o sexo (pela função da própria pessoa).
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000001b2", "role": "authenticated"}', true);
set local role authenticated;
select lives_ok($$ select public.salvar_meus_dados('Pessoa B Dois', 'masculino', '+5511956732002', 'BR', true) $$, 'b2 completa o cadastro');
reset role;
select ok((select cadastro_completo from public.perfis where id = '00000000-0000-0000-0000-0000000001b2'), 'b2 passa a completa');
-- b6 confirma o e-mail e continua fora? Não: já tem os dados, então entra.
update auth.users set email_confirmed_at = now() where id = '00000000-0000-0000-0000-0000000001b6';
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000001a1", "role": "authenticated"}', true);
set local role authenticated;
select is((select count(*) from public.listar_pedidos_pendentes() where perfil_id in
            ('00000000-0000-0000-0000-0000000001b2', '00000000-0000-0000-0000-0000000001b6')), 2::bigint,
          'b2 (completou) e b6 (confirmou o e-mail) entram na fila');
reset role;

select * from finish();
rollback;
