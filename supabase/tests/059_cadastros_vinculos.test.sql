-- T021: grupos familiares, dependências e exceções de acúmulo (feature 005, História 1).
begin;
create extension if not exists pgtap with schema extensions;
select plan(33);

-- 5901 líder do ministério A, 5902..5905 participantes (Ana, Beto, Caio, Duda), 5906 saiu depois,
-- 5907 não participa, 5908 participante comum que não lidera, 5909 líder do ministério B (sem regras)
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000059' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.59@exemplo.com', now(),
       jsonb_build_object('nome', 'Pessoa ' || n), 'authenticated', 'authenticated'
  from unnest(array[1, 2, 3, 4, 5, 6, 7, 8, 9]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000059%';
insert into public.ministerios (id, nome, descricao) values
  ('00000000-0000-0000-0000-00000059000a', 'Teste Louvor 59 A', ''),
  ('00000000-0000-0000-0000-00000059000b', 'Teste Sem Regras 59 B', '');
select public.semear_regras_louvor('00000000-0000-0000-0000-00000059000a');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000059000a', '00000000-0000-0000-0000-000000005901', 'lider'),
  ('00000000-0000-0000-0000-00000059000a', '00000000-0000-0000-0000-000000005902', 'participante'),
  ('00000000-0000-0000-0000-00000059000a', '00000000-0000-0000-0000-000000005903', 'participante'),
  ('00000000-0000-0000-0000-00000059000a', '00000000-0000-0000-0000-000000005904', 'participante'),
  ('00000000-0000-0000-0000-00000059000a', '00000000-0000-0000-0000-000000005905', 'participante'),
  ('00000000-0000-0000-0000-00000059000a', '00000000-0000-0000-0000-000000005906', 'participante'),
  ('00000000-0000-0000-0000-00000059000a', '00000000-0000-0000-0000-000000005908', 'participante'),
  ('00000000-0000-0000-0000-00000059000b', '00000000-0000-0000-0000-000000005909', 'lider');
insert into public.funcoes_ministerio (id, ministerio_id, nome, ativa) values
  ('00000000-0000-0000-0000-00000059f001', '00000000-0000-0000-0000-00000059000a', 'Ministro de Louvor', true),
  ('00000000-0000-0000-0000-00000059f002', '00000000-0000-0000-0000-00000059000a', 'Guitarra', true),
  ('00000000-0000-0000-0000-00000059f003', '00000000-0000-0000-0000-00000059000a', 'Teclado', true),
  ('00000000-0000-0000-0000-00000059f004', '00000000-0000-0000-0000-00000059000a', 'Antiga', false);
-- Beto (5903) é apto em Ministro e Guitarra; Ana (5902) só em Ministro; Duda (5905) em Ministro e Antiga
insert into public.aptidoes (funcao_id, perfil_id, tipo) values
  ('00000000-0000-0000-0000-00000059f001', '00000000-0000-0000-0000-000000005903', 'principal'),
  ('00000000-0000-0000-0000-00000059f002', '00000000-0000-0000-0000-000000005903', 'principal'),
  ('00000000-0000-0000-0000-00000059f001', '00000000-0000-0000-0000-000000005902', 'principal'),
  ('00000000-0000-0000-0000-00000059f001', '00000000-0000-0000-0000-000000005905', 'principal'),
  ('00000000-0000-0000-0000-00000059f004', '00000000-0000-0000-0000-000000005905', 'principal');

create temp table ids (nome text primary key, valor uuid);
grant all on ids to authenticated;

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005901", "role": "authenticated"}', true);
set local role authenticated;

-- Grupos familiares ------------------------------------------------------------------------------
insert into ids select 'g1', public.salvar_grupo_familiar('00000000-0000-0000-0000-00000059000a', null, 'Família Exemplo',
  array['00000000-0000-0000-0000-000000005902', '00000000-0000-0000-0000-000000005903']::uuid[]);
select isnt((select valor from ids where nome = 'g1'), null, 'cria o grupo com 2 integrantes e devolve o id');
select is(jsonb_array_length(public.listar_dados_apoio('00000000-0000-0000-0000-00000059000a') -> 'grupos'), 1, 'o grupo aparece na lista');
select is(jsonb_array_length(public.listar_dados_apoio('00000000-0000-0000-0000-00000059000a') -> 'grupos' -> 0 -> 'integrantes'), 2, 'com 2 integrantes');
select throws_ok($$select public.salvar_grupo_familiar('00000000-0000-0000-0000-00000059000a', null, 'Um só',
  array['00000000-0000-0000-0000-000000005904']::uuid[])$$, 'P0001', 'grupo_invalido', 'menos de 2 integrantes → grupo_invalido');
select throws_ok($$select public.salvar_grupo_familiar('00000000-0000-0000-0000-00000059000a', null, 'X',
  array['00000000-0000-0000-0000-000000005904', '00000000-0000-0000-0000-000000005905']::uuid[])$$, 'P0001', 'grupo_invalido', 'nome de 1 caractere → grupo_invalido');
select throws_ok($$select public.salvar_grupo_familiar('00000000-0000-0000-0000-00000059000a', null, 'Outra',
  array['00000000-0000-0000-0000-000000005904', '00000000-0000-0000-0000-000000005907']::uuid[])$$, 'P0001', 'grupo_invalido', 'pessoa fora do ministério → grupo_invalido');
select throws_ok($$select public.salvar_grupo_familiar('00000000-0000-0000-0000-00000059000a', null, 'Outra',
  array['00000000-0000-0000-0000-000000005903', '00000000-0000-0000-0000-000000005904']::uuid[])$$, 'P0001', 'pessoa_em_outro_grupo', 'pessoa já em outro grupo → pessoa_em_outro_grupo');
select throws_ok($$select public.salvar_grupo_familiar('00000000-0000-0000-0000-00000059000a', null, ' família   EXEMPLO ',
  array['00000000-0000-0000-0000-000000005904', '00000000-0000-0000-0000-000000005905']::uuid[])$$, 'P0001', 'grupo_invalido', 'nome repetido (ignorando caixa e acento) → grupo_invalido');
select is(jsonb_array_length(public.listar_dados_apoio('00000000-0000-0000-0000-00000059000a') -> 'grupos'), 1,
          'tudo ou nada: as tentativas inválidas não deixaram grupo gravado');

-- Substituir integrantes: Ana sai, Caio e Duda entram
insert into ids select 'g1b', public.salvar_grupo_familiar('00000000-0000-0000-0000-00000059000a', (select valor from ids where nome = 'g1'), 'Família Exemplo 2',
  array['00000000-0000-0000-0000-000000005903', '00000000-0000-0000-0000-000000005904', '00000000-0000-0000-0000-000000005905']::uuid[]);
select is((select valor from ids where nome = 'g1b'), (select valor from ids where nome = 'g1'), 'editar devolve o mesmo id do grupo');
select is(jsonb_array_length(public.listar_dados_apoio('00000000-0000-0000-0000-00000059000a') -> 'grupos' -> 0 -> 'integrantes'), 3, 'agora com 3 integrantes');
select is(public.listar_dados_apoio('00000000-0000-0000-0000-00000059000a') -> 'grupos' -> 0 ->> 'nome', 'Família Exemplo 2', 'e o novo nome');
select lives_ok($$select public.remover_grupo_familiar((select valor from ids where nome = 'g1'))$$, 'remove o grupo');
select is(jsonb_array_length(public.listar_dados_apoio('00000000-0000-0000-0000-00000059000a') -> 'grupos'), 0, 'lista vazia depois de remover');

-- Dependências ------------------------------------------------------------------------------------
select lives_ok($$select public.salvar_dependencia('00000000-0000-0000-0000-00000059000a',
  '00000000-0000-0000-0000-000000005902', '00000000-0000-0000-0000-000000005903')$$, 'cadastra a dependência (Ana só com Beto)');
select lives_ok($$select public.salvar_dependencia('00000000-0000-0000-0000-00000059000a',
  '00000000-0000-0000-0000-000000005902', '00000000-0000-0000-0000-000000005903')$$, 'é idempotente');
select is(jsonb_array_length(public.listar_dados_apoio('00000000-0000-0000-0000-00000059000a') -> 'dependencias'), 1, 'uma só linha');
select throws_ok($$select public.salvar_dependencia('00000000-0000-0000-0000-00000059000a',
  '00000000-0000-0000-0000-000000005902', '00000000-0000-0000-0000-000000005902')$$, 'P0001', 'dependencia_invalida', 'mesma pessoa → dependencia_invalida');
select throws_ok($$select public.salvar_dependencia('00000000-0000-0000-0000-00000059000a',
  '00000000-0000-0000-0000-000000005902', '00000000-0000-0000-0000-000000005907')$$, 'P0001', 'dependencia_invalida', 'pessoa fora do ministério → dependencia_invalida');
select throws_ok($$select public.salvar_dependencia('00000000-0000-0000-0000-00000059000a',
  '00000000-0000-0000-0000-000000005903', '00000000-0000-0000-0000-000000005902')$$, 'P0001', 'dependencia_mutua', 'B já depende de A → dependencia_mutua');
select lives_ok($$select public.remover_dependencia('00000000-0000-0000-0000-00000059000a',
  '00000000-0000-0000-0000-000000005902', '00000000-0000-0000-0000-000000005903')$$, 'remove a dependência');
select is(jsonb_array_length(public.listar_dados_apoio('00000000-0000-0000-0000-00000059000a') -> 'dependencias'), 0, 'lista vazia');

-- Exceções de acúmulo -------------------------------------------------------------------------------
insert into ids select 'e1', public.salvar_excecao_acumulo('00000000-0000-0000-0000-00000059000a',
  '00000000-0000-0000-0000-000000005903', '00000000-0000-0000-0000-00000059f002', '00000000-0000-0000-0000-00000059f001');
select isnt((select valor from ids where nome = 'e1'), null, 'cadastra (par informado fora da ordem canônica)');
insert into ids select 'e1b', public.salvar_excecao_acumulo('00000000-0000-0000-0000-00000059000a',
  '00000000-0000-0000-0000-000000005903', '00000000-0000-0000-0000-00000059f001', '00000000-0000-0000-0000-00000059f002');
select is((select valor from ids where nome = 'e1b'), (select valor from ids where nome = 'e1'), 'o par nos dois sentidos é o mesmo e é idempotente');
select throws_ok($$select public.salvar_excecao_acumulo('00000000-0000-0000-0000-00000059000a',
  '00000000-0000-0000-0000-000000005903', '00000000-0000-0000-0000-00000059f001', '00000000-0000-0000-0000-00000059f001')$$,
  'P0001', 'excecao_invalida', 'funções iguais → excecao_invalida');
select throws_ok($$select public.salvar_excecao_acumulo('00000000-0000-0000-0000-00000059000a',
  '00000000-0000-0000-0000-000000005902', '00000000-0000-0000-0000-00000059f001', '00000000-0000-0000-0000-00000059f002')$$,
  'P0001', 'excecao_invalida', 'sem aptidão em uma das funções → excecao_invalida');
select throws_ok($$select public.salvar_excecao_acumulo('00000000-0000-0000-0000-00000059000a',
  '00000000-0000-0000-0000-000000005905', '00000000-0000-0000-0000-00000059f001', '00000000-0000-0000-0000-00000059f004')$$,
  'P0001', 'excecao_invalida', 'função inativa → excecao_invalida');
select is(jsonb_array_length(public.listar_dados_apoio('00000000-0000-0000-0000-00000059000a') -> 'excecoes'), 1, 'uma exceção listada');
select lives_ok($$select public.remover_excecao_acumulo((select valor from ids where nome = 'e1'))$$, 'remove a exceção');

-- Quem saiu: vínculos ocultos; ao voltar, voltam a valer -------------------------------------------
select public.salvar_dependencia('00000000-0000-0000-0000-00000059000a', '00000000-0000-0000-0000-000000005906', '00000000-0000-0000-0000-000000005902');
reset role;
delete from public.participacoes_ministerio where ministerio_id = '00000000-0000-0000-0000-00000059000a' and perfil_id = '00000000-0000-0000-0000-000000005906';
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005901", "role": "authenticated"}', true);
set local role authenticated;
select is(jsonb_array_length(public.listar_dados_apoio('00000000-0000-0000-0000-00000059000a') -> 'dependencias'), 0, 'dependência de quem saiu fica oculta');
reset role;
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000059000a', '00000000-0000-0000-0000-000000005906', 'participante');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005901", "role": "authenticated"}', true);
set local role authenticated;
select is(jsonb_array_length(public.listar_dados_apoio('00000000-0000-0000-0000-00000059000a') -> 'dependencias'), 1, 'ao voltar, a dependência volta a valer');
reset role;

-- Barreiras: participante comum e líder de outro ministério ------------------------------------------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005908", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.salvar_dependencia('00000000-0000-0000-0000-00000059000a',
  '00000000-0000-0000-0000-000000005902', '00000000-0000-0000-0000-000000005903')$$, 'P0001', 'sem_permissao', 'participante comum não cadastra dependência');
select throws_ok($$select public.salvar_grupo_familiar('00000000-0000-0000-0000-00000059000a', null, 'Grupo',
  array['00000000-0000-0000-0000-000000005902', '00000000-0000-0000-0000-000000005903']::uuid[])$$, 'P0001', 'sem_permissao', 'participante comum não cadastra grupo');
reset role;

select * from finish();
rollback;
