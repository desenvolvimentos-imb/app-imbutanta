-- 006 (T073): criar uma regra nova na versão em edição. Código gerado `<prefixo>_N` com o menor N nunca
-- usado em NENHUMA versão do ministério, ordem no fim, limite de 60 regras, formato e acesso.
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000070' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.70@exemplo.com', now(),
       jsonb_build_object('nome', 'Pessoa ' || n), 'authenticated', 'authenticated'
  from unnest(array[1, 2]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000070%';
update public.ministerios set ativo = false, desativado_em = now() where id = '22222222-2222-2222-2222-222222222201';
insert into public.ministerios (id, nome, descricao) values ('00000000-0000-0000-0000-00000070000a', 'Louvor', '');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000070000a', '00000000-0000-0000-0000-000000007001', 'lider'),
  ('00000000-0000-0000-0000-00000070000a', '00000000-0000-0000-0000-000000007002', 'participante');

create temp table parametros (valor jsonb);
grant select on parametros to authenticated;
insert into parametros values ('{"escopo":"funcao","funcao":"Áudio","maximo_por_mes":2,"nao_ocupa_vagas":[],"completa_composicao":false,"vaga_opcional":false,"pode_ultrapassar_para":[]}'::jsonb);

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007001", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.criar_regra_edicao('00000000-0000-0000-0000-00000070000a', 'limite_participacoes', 'limite_funcao', 'obrigatoria', (select valor from parametros), null)$$,
                 'P0001', 'edicao_inexistente', 'sem edição: edicao_inexistente');
select public.criar_edicao('00000000-0000-0000-0000-00000070000a');

select is(public.criar_regra_edicao('00000000-0000-0000-0000-00000070000a', 'limite_participacoes', 'limite_funcao', 'obrigatoria', (select valor from parametros), '  Evita sobrecarga  '),
          '{"codigo": "limite_funcao_1", "revisao_regra": 1}'::jsonb, 'primeira regra: código limite_funcao_1');
select is(public.criar_regra_edicao('00000000-0000-0000-0000-00000070000a', 'limite_participacoes', 'limite_funcao', 'preferencia', (select valor from parametros), null) ->> 'codigo',
          'limite_funcao_2', 'segunda: limite_funcao_2');
reset role;

select is((select ordem from public.regras_ministerio r join public.versoes_regras v on v.id = r.versao_id where v.numero is null and r.codigo = 'limite_funcao_1'), 13, 'a ordem vai para o fim (13)');
select is((select ordem from public.regras_ministerio r join public.versoes_regras v on v.id = r.versao_id where v.numero is null and r.codigo = 'limite_funcao_2'), 14, 'e a seguinte (14)');
select is((select observacao from public.regras_ministerio r join public.versoes_regras v on v.id = r.versao_id where v.numero is null and r.codigo = 'limite_funcao_1'), 'Evita sobrecarga', 'observação sem espaços nas pontas');
select ok((select ativa and not essencial from public.regras_ministerio r join public.versoes_regras v on v.id = r.versao_id where v.numero is null and r.codigo = 'limite_funcao_1'), 'a regra nova nasce ativa e não essencial');
select is((select revisao from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000070000a' and numero is null), 3, 'a revisão da versão sobe a cada regra criada');
select is((select count(*)::int from public.regras_ministerio r join public.versoes_regras v on v.id = r.versao_id where v.ministerio_id = '00000000-0000-0000-0000-00000070000a' and v.numero = 1), 12, 'a versão 1 continua com 12 regras');

-- Código nunca reutilizado: publica a edição (com _1 e _2), restaura a versão 1 (sem elas) e cria de novo
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007001", "role": "authenticated"}', true);
set local role authenticated;
select public.publicar_edicao('00000000-0000-0000-0000-00000070000a', 3, null);
select public.restaurar_versao('00000000-0000-0000-0000-00000070000a', 1);
select is(public.criar_regra_edicao('00000000-0000-0000-0000-00000070000a', 'limite_participacoes', 'limite_funcao', 'obrigatoria', (select valor from parametros), null) ->> 'codigo',
          'limite_funcao_3', 'os códigos das versões antigas não são reaproveitados (vem o _3)');

-- Formato
select throws_ok($$select public.criar_regra_edicao('00000000-0000-0000-0000-00000070000a', 'limite_participacoes', 'Limite X', 'obrigatoria', (select valor from parametros), null)$$,
                 'P0001', 'codigo_invalido', 'prefixo fora do formato: codigo_invalido');
select throws_ok($$select public.criar_regra_edicao('00000000-0000-0000-0000-00000070000a', 'limite_participacoes', 'limite_funcao', 'obrigatoria', null, null)$$,
                 'P0001', 'regra_invalida', 'parâmetros nulos: regra_invalida');
select throws_ok($$select public.criar_regra_edicao('00000000-0000-0000-0000-00000070000a', 'limite_participacoes', 'limite_funcao', 'obrigatoria', (select valor from parametros), repeat('x', 501))$$,
                 'P0001', 'regra_invalida', 'observação grande demais: regra_invalida');
reset role;

-- Limite de 60 regras: completa a edição com regras desativadas, direto no banco
insert into public.regras_ministerio (ministerio_id, versao_id, codigo, tipo, classificacao, parametros, ordem, ativa)
select '00000000-0000-0000-0000-00000070000a', v.id, 'enchimento_' || n, 'afinidade_familiar', 'preferencia', '{"mesmo_culto":true}'::jsonb, 100 + n, false
  from public.versoes_regras v, generate_series(1, 47) n where v.ministerio_id = '00000000-0000-0000-0000-00000070000a' and v.numero is null;
select is((select count(*)::int from public.regras_ministerio r join public.versoes_regras v on v.id = r.versao_id where v.ministerio_id = '00000000-0000-0000-0000-00000070000a' and v.numero is null), 60, 'a edição está com 60 regras');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007001", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.criar_regra_edicao('00000000-0000-0000-0000-00000070000a', 'limite_participacoes', 'limite_funcao', 'obrigatoria', (select valor from parametros), null)$$,
                 'P0001', 'conjunto_cheio', 'com 60 regras: conjunto_cheio');
reset role;

-- Acesso
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007002", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.criar_regra_edicao('00000000-0000-0000-0000-00000070000a', 'limite_participacoes', 'limite_funcao', 'obrigatoria', (select valor from parametros), null)$$,
                 'P0001', 'sem_permissao', 'participante comum não cria regra');
reset role;
select set_config('request.jwt.claims', '{"role": "anon"}', true);
set local role anon;
select throws_ok($$select public.criar_regra_edicao('00000000-0000-0000-0000-00000070000a', 'limite_participacoes', 'limite_funcao', 'obrigatoria', '{}'::jsonb, null)$$,
                 '42501', null, 'visitante não executa');
reset role;

select * from finish();
rollback;
