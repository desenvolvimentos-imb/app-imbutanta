-- 006 (T088): substituir_edicao (usada pela importação de arquivo) e ler_codigos_regras. Cria ou, com confirmação,
-- substitui a versão em edição; herda `essencial` por código da vigente; atômica; nunca toca a vigente.
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000076' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.76@exemplo.com', now(),
       jsonb_build_object('nome', 'Pessoa ' || n), 'authenticated', 'authenticated'
  from unnest(array[1, 2, 3]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000076%';
update public.ministerios set ativo = false, desativado_em = now() where id = '22222222-2222-2222-2222-222222222201';
insert into public.ministerios (id, nome, descricao) values ('00000000-0000-0000-0000-00000076000a', 'Louvor', '');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000076000a', '00000000-0000-0000-0000-000000007601', 'lider'),
  ('00000000-0000-0000-0000-00000076000a', '00000000-0000-0000-0000-000000007602', 'participante');

-- O conjunto da vigente com uma alteração (limite mensal 3) e uma regra nova; as 12 regras da base seguem presentes
create temp table arquivo (nome text primary key, valor jsonb);
grant select on arquivo to authenticated;
insert into arquivo
select 'valido', jsonb_agg(
  case when r.codigo = 'limite_mensal'
       then jsonb_build_object('codigo', r.codigo, 'tipo', r.tipo, 'classificacao', r.classificacao,
              'parametros', '{"escopo":"pessoa","preferido":3,"pode_ultrapassar_para":[]}'::jsonb, 'ordem', r.ordem, 'ativa', r.ativa, 'observacao', 'Evita sobrecarga')
       else jsonb_build_object('codigo', r.codigo, 'tipo', r.tipo, 'classificacao', r.classificacao, 'parametros', r.parametros, 'ordem', r.ordem, 'ativa', r.ativa, 'observacao', null) end
  order by r.ordem) || jsonb_build_array(jsonb_build_object('codigo', 'limite_funcao_1', 'tipo', 'limite_participacoes', 'classificacao', 'obrigatoria',
    'parametros', '{"escopo":"funcao","funcao":"Áudio","maximo_por_mes":2,"nao_ocupa_vagas":[],"completa_composicao":false,"vaga_opcional":false,"pode_ultrapassar_para":[]}'::jsonb,
    'ordem', 13, 'ativa', true, 'observacao', null))
  from public.regras_ministerio r join public.versoes_regras v on v.id = r.versao_id
 where v.ministerio_id = '00000000-0000-0000-0000-00000076000a' and v.numero = 1;
insert into arquivo
select 'elegibilidade_desativada', (select jsonb_agg(case when e ->> 'codigo' = 'elegibilidade' then jsonb_set(e, '{ativa}', 'false') else e end) from jsonb_array_elements((select valor from arquivo where nome = 'valido')) e);
insert into arquivo
select 'sem_elegibilidade', (select jsonb_agg(e) from jsonb_array_elements((select valor from arquivo where nome = 'valido')) e where e ->> 'codigo' <> 'elegibilidade');
insert into arquivo
select 'tipo_invalido', (select jsonb_agg(case when e ->> 'codigo' = 'limite_mensal' then jsonb_set(e, '{tipo}', '"agenda"') else e end) from jsonb_array_elements((select valor from arquivo where nome = 'valido')) e);
insert into arquivo
select 'codigo_repetido', (select valor from arquivo where nome = 'valido') || jsonb_build_array((select e from jsonb_array_elements((select valor from arquivo where nome = 'valido')) e limit 1));

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007601", "role": "authenticated"}', true);
set local role authenticated;

-- ler_codigos_regras
select is(jsonb_array_length(public.ler_codigos_regras('00000000-0000-0000-0000-00000076000a')), 12, 'ler_codigos_regras: os 12 códigos já usados');

-- Sem edição: cria a edição com o conteúdo do arquivo
select is(public.substituir_edicao('00000000-0000-0000-0000-00000076000a', (select valor from arquivo where nome = 'valido'), false) ->> 'substituida', 'true', 'sem edição: cria a edição com o arquivo');
select is(jsonb_array_length(public.ler_conjunto_regras('00000000-0000-0000-0000-00000076000a') -> 'edicao' -> 'regras'), 13, 'a edição tem as 13 regras do arquivo');
select is((public.ler_conjunto_regras('00000000-0000-0000-0000-00000076000a') -> 'edicao' ->> 'base_numero')::int, 1, 'com base na vigente (1)');
select is((select (r -> 'parametros' ->> 'preferido')::int from jsonb_array_elements(public.ler_conjunto_regras('00000000-0000-0000-0000-00000076000a') -> 'edicao' -> 'regras') r where r ->> 'codigo' = 'limite_mensal'), 3, 'com o limite do arquivo (3)');
select is((select r ->> 'observacao' from jsonb_array_elements(public.ler_conjunto_regras('00000000-0000-0000-0000-00000076000a') -> 'edicao' -> 'regras') r where r ->> 'codigo' = 'limite_mensal'), 'Evita sobrecarga', 'e a observação');
select is((select (r ->> 'essencial')::boolean from jsonb_array_elements(public.ler_conjunto_regras('00000000-0000-0000-0000-00000076000a') -> 'edicao' -> 'regras') r where r ->> 'codigo' = 'elegibilidade'),
          true, 'a flag essencial é herdada por código da vigente');
select is((select (r ->> 'essencial')::boolean from jsonb_array_elements(public.ler_conjunto_regras('00000000-0000-0000-0000-00000076000a') -> 'edicao' -> 'regras') r where r ->> 'codigo' = 'limite_funcao_1'),
          false, 'e a regra nova não é essencial');
select is((select (r -> 'parametros' ->> 'preferido')::int from jsonb_array_elements(public.ler_conjunto_regras('00000000-0000-0000-0000-00000076000a') -> 'vigente' -> 'regras') r where r ->> 'codigo' = 'limite_mensal'),
          2, 'a vigente não mudou (limite 2)');

-- Com edição: pede confirmação e não altera nada
select is(public.substituir_edicao('00000000-0000-0000-0000-00000076000a', (select valor from arquivo where nome = 'valido'), false), '{"substituida": false, "confirmacao_necessaria": true}'::jsonb,
          'com edição aberta, pede confirmação');
select is((public.ler_conjunto_regras('00000000-0000-0000-0000-00000076000a') -> 'edicao' ->> 'revisao')::int, 1, 'sem confirmar, nada é alterado');
select is(public.substituir_edicao('00000000-0000-0000-0000-00000076000a', (select valor from arquivo where nome = 'valido'), true) ->> 'substituida', 'true', 'confirmada, substitui');
select is(jsonb_array_length(public.ler_conjunto_regras('00000000-0000-0000-0000-00000076000a') -> 'edicao' -> 'regras'), 13, 'a edição continua com as 13 regras');

-- Atômica: arquivo com essencial desativada / ausente, tipo inválido, código repetido: recusado e a edição fica como estava
select throws_ok($$select public.substituir_edicao('00000000-0000-0000-0000-00000076000a', (select valor from arquivo where nome = 'elegibilidade_desativada'), true)$$, 'P0001', 'regra_essencial', 'essencial desativada: regra_essencial');
select throws_ok($$select public.substituir_edicao('00000000-0000-0000-0000-00000076000a', (select valor from arquivo where nome = 'sem_elegibilidade'), true)$$, 'P0001', 'regra_essencial', 'essencial ausente: regra_essencial');
select throws_ok($$select public.substituir_edicao('00000000-0000-0000-0000-00000076000a', (select valor from arquivo where nome = 'tipo_invalido'), true)$$, 'P0001', 'regra_invalida', 'tipo inválido: regra_invalida');
select throws_ok($$select public.substituir_edicao('00000000-0000-0000-0000-00000076000a', (select valor from arquivo where nome = 'codigo_repetido'), true)$$, 'P0001', 'regra_invalida', 'código repetido: regra_invalida');
select is(jsonb_array_length(public.ler_conjunto_regras('00000000-0000-0000-0000-00000076000a') -> 'edicao' -> 'regras'), 13, 'depois das recusas, a edição continua intacta');
reset role;

-- Acesso
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007602", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.substituir_edicao('00000000-0000-0000-0000-00000076000a', (select valor from arquivo where nome = 'valido'), true)$$, 'P0001', 'sem_permissao', 'participante comum não importa');
reset role;

select * from finish();
rollback;
