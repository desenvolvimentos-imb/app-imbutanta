-- T008 (feature 013): restrições de `dados_pessoais`, tabela FECHADA, cascata, `perfis.cadastro_completo` e a revogação do `update (nome)`.
-- Só dados fictícios. Explicação didática: as restrições (`check`) são regras que o próprio banco impõe a toda gravação, não importa por onde ela venha.
begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

-- Tabela fechada (ADR 0021): nenhuma permissão para anon e authenticated --------------------------------------------------------------
select has_table('public', 'dados_pessoais', 'a tabela dados_pessoais existe');
select ok(not has_table_privilege('anon', 'public.dados_pessoais', 'select') and not has_table_privilege('authenticated', 'public.dados_pessoais', 'select'),
          'anon e authenticated NÃO leem dados_pessoais');
select ok(not has_table_privilege('authenticated', 'public.dados_pessoais', 'insert')
      and not has_table_privilege('authenticated', 'public.dados_pessoais', 'update')
      and not has_table_privilege('authenticated', 'public.dados_pessoais', 'delete'),
          'authenticated NÃO escreve em dados_pessoais');
select is((select relrowsecurity from pg_class where oid = 'public.dados_pessoais'::regclass), true, 'a segurança por linha está ligada (rede de proteção contra um grant futuro)');
select ok(not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'dados_pessoais'), 'nenhuma política: só funções leem');
select ok(not has_table_privilege('anon', 'public.paises_telefone', 'select') and not has_table_privilege('authenticated', 'public.paises_telefone', 'select'),
          'paises_telefone também é fechada');
select ok(not has_column_privilege('authenticated', 'public.perfis', 'nome', 'update'), 'o update direto de perfis.nome foi revogado (o nome muda por salvar_meus_dados)');

-- Pessoas para os testes ------------------------------------------------------------------------------------------------------------
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role) values
  ('00000000-0000-0000-0000-0000000f0001', 'p1.f@exemplo.com', now(), '{"nome":"Pessoa Um"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000f0002', 'p2.f@exemplo.com', now(), '{"nome":"Pessoa Dois"}', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000f0003', 'p3.f@exemplo.com', now(), '{"nome":"Pessoa Tres"}', 'authenticated', 'authenticated');

-- Restrições ------------------------------------------------------------------------------------------------------------------------
select throws_ok($$ insert into public.dados_pessoais (perfil_id, telefone_e164) values ('00000000-0000-0000-0000-0000000f0001', '+5511956732628') $$,
                 '23514', null, 'telefone sem país é recusado (os dois vêm juntos)');
select throws_ok($$ insert into public.dados_pessoais (perfil_id, telefone_e164, telefone_pais) values ('00000000-0000-0000-0000-0000000f0001', '11956732628', 'BR') $$,
                 '23514', null, 'telefone sem o formato E.164 (sem +) é recusado');
select throws_ok($$ insert into public.dados_pessoais (perfil_id, telefone_e164, telefone_pais) values ('00000000-0000-0000-0000-0000000f0001', '+55abc', 'BR') $$,
                 '23514', null, 'telefone com letras é recusado');
select throws_ok($$ insert into public.dados_pessoais (perfil_id, telefone_e164, telefone_pais) values ('00000000-0000-0000-0000-0000000f0001', '+5511956732628', 'br') $$,
                 '23514', null, 'país em minúsculas é recusado');
select throws_ok($$ insert into public.dados_pessoais (perfil_id, telefone_e164, telefone_pais) values ('00000000-0000-0000-0000-0000000f0001', '+11956732628', 'BR') $$,
                 'P0001', 'telefone_invalido', 'telefone cujo código não confere com o país é recusado pelo gatilho');
select lives_ok($$ insert into public.dados_pessoais (perfil_id, sexo) values ('00000000-0000-0000-0000-0000000f0001', 'feminino') $$,
                'só o sexo, sem telefone, é aceito (cadastro incompleto)');

-- Sem índice único de telefone: o mesmo número em duas pessoas (famílias) é aceito (RF-018) -----------------------------------------------
select lives_ok($$ update public.dados_pessoais set telefone_e164 = '+5511956732628', telefone_pais = 'BR' where perfil_id = '00000000-0000-0000-0000-0000000f0001' $$,
                'telefone válido gravado na pessoa 1');
select lives_ok($$ insert into public.dados_pessoais (perfil_id, sexo, telefone_e164, telefone_pais) values ('00000000-0000-0000-0000-0000000f0002', 'masculino', '+5511956732628', 'BR') $$,
                'o MESMO telefone na pessoa 2 é aceito');
select ok(not exists (select 1 from pg_indexes where schemaname = 'public' and tablename = 'dados_pessoais' and indexdef ilike '%unique%' and indexdef ilike '%telefone%'),
          'não existe índice único de telefone');

-- perfis.cadastro_completo (data-model §3) ---------------------------------------------------------------------------------------------
select is((select cadastro_completo from public.perfis where id = '00000000-0000-0000-0000-0000000f0003'), false, 'sem linha em dados_pessoais: incompleto');
select is((select cadastro_completo from public.perfis where id = '00000000-0000-0000-0000-0000000f0002'), false,
          'pendente com sexo e telefone mas SEM confirmação de idade: ainda incompleto');
update public.dados_pessoais set maioridade_confirmada_em = now() where perfil_id = '00000000-0000-0000-0000-0000000f0002';
select is((select cadastro_completo from public.perfis where id = '00000000-0000-0000-0000-0000000f0002'), true, 'pendente com sexo, telefone e idade: completo');
-- Depois de aprovada, a confirmação de idade deixa de ser exigida (contas anteriores à 013 não a têm).
update public.perfis set situacao = 'aprovado' where id = '00000000-0000-0000-0000-0000000f0001';
select is((select cadastro_completo from public.perfis where id = '00000000-0000-0000-0000-0000000f0001'), true,
          'aprovada com sexo e telefone, sem confirmação de idade: completa (recalculada ao mudar a situação)');

-- Cascata: apagar a conta apaga os dados (RF-025 e RF-042) -------------------------------------------------------------------------------
delete from auth.users where id = '00000000-0000-0000-0000-0000000f0002';
select is((select count(*) from public.dados_pessoais where perfil_id = '00000000-0000-0000-0000-0000000f0002'), 0::bigint, 'excluir a conta apaga sexo e telefone junto');

select * from finish();
rollback;
