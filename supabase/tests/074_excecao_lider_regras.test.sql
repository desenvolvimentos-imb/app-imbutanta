-- 006 (T061): registrar_excecao_lider aceita o código de qualquer regra OBRIGATÓRIA e ATIVA de limite de
-- participações ou "uma função por culto" da versão vigente (inclusive as criadas pelo líder).
-- Relógio: 10/11/2026.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

create or replace function public.agora_sp() returns timestamptz language sql stable as
  $$ select '2026-11-10 12:00:00+00'::timestamptz $$;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000074' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.74@exemplo.com', now(),
       jsonb_build_object('nome', 'Pessoa ' || n), 'authenticated', 'authenticated'
  from unnest(array[1, 2]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000074%';
insert into public.ministerios (id, nome, descricao) values ('00000000-0000-0000-0000-00000074000a', 'Teste Louvor 74', '');
select public.semear_regras_louvor('00000000-0000-0000-0000-00000074000a');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000074000a', '00000000-0000-0000-0000-000000007401', 'lider'),
  ('00000000-0000-0000-0000-00000074000a', '00000000-0000-0000-0000-000000007402', 'participante');
insert into public.funcoes_ministerio (id, ministerio_id, nome) values ('00000000-0000-0000-0000-00000074f001', '00000000-0000-0000-0000-00000074000a', 'Vocal 3');
insert into public.escalas (id, ministerio_id, evento, data, horario, situacao) values
  ('00000000-0000-0000-0000-00000074e001', '00000000-0000-0000-0000-00000074000a', 'Culto', '2026-11-22', '19:00', 'rascunho');
insert into public.vagas_escala (escala_id, funcao_id, rotulo, perfil_id, ordem) values
  ('00000000-0000-0000-0000-00000074e001', '00000000-0000-0000-0000-00000074f001', 'Vocal 3', '00000000-0000-0000-0000-000000007402', 1);

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007401", "role": "authenticated"}', true);
set local role authenticated;
select lives_ok($$select public.registrar_excecao_lider('00000000-0000-0000-0000-00000074e001', '00000000-0000-0000-0000-000000007402', 'vocal3_complementar')$$, 'limite por função obrigatório (Vocal 3): aceito');
select lives_ok($$select public.registrar_excecao_lider('00000000-0000-0000-0000-00000074e001', '00000000-0000-0000-0000-000000007402', 'uma_funcao_por_culto')$$, '"uma função por culto": aceito');
select throws_ok($$select public.registrar_excecao_lider('00000000-0000-0000-0000-00000074e001', '00000000-0000-0000-0000-000000007402', 'limite_mensal')$$,
                 'P0001', 'regra_desconhecida', 'limite mensal em PREFERÊNCIA: não admite exceção');
select throws_ok($$select public.registrar_excecao_lider('00000000-0000-0000-0000-00000074e001', '00000000-0000-0000-0000-000000007402', 'dependencia_pessoas')$$,
                 'P0001', 'regra_desconhecida', 'regra de outro tipo (dependência): não admite');
select throws_ok($$select public.registrar_excecao_lider('00000000-0000-0000-0000-00000074e001', '00000000-0000-0000-0000-000000007402', 'inventada')$$,
                 'P0001', 'regra_desconhecida', 'código que não existe: não admite');

-- Versão 2: limite mensal vira OBRIGATÓRIO, nasce um limite por função criado pelo líder, e a Vocal 3 é desativada
select public.criar_edicao('00000000-0000-0000-0000-00000074000a');
select public.salvar_regra_edicao('00000000-0000-0000-0000-00000074000a', 'limite_mensal', 'obrigatoria', '{"escopo":"pessoa","preferido":2,"pode_ultrapassar_para":[]}'::jsonb, true, null, 1);
select public.criar_regra_edicao('00000000-0000-0000-0000-00000074000a', 'limite_participacoes', 'limite_funcao', 'obrigatoria',
  '{"escopo":"funcao","funcao":"Áudio","maximo_por_mes":1,"nao_ocupa_vagas":[],"completa_composicao":false,"vaga_opcional":false,"pode_ultrapassar_para":[]}'::jsonb, null);
select public.salvar_regra_edicao('00000000-0000-0000-0000-00000074000a', 'vocal3_complementar', 'obrigatoria',
  '{"escopo":"funcao","funcao":"Vocal 3","maximo_por_mes":1,"nao_ocupa_vagas":[],"completa_composicao":false,"vaga_opcional":true,"pode_ultrapassar_para":[]}'::jsonb, false, null, 1);
select public.publicar_edicao('00000000-0000-0000-0000-00000074000a', 4, 'Novas regras');

select lives_ok($$select public.registrar_excecao_lider('00000000-0000-0000-0000-00000074e001', '00000000-0000-0000-0000-000000007402', 'limite_mensal')$$, 'limite mensal OBRIGATÓRIO (agora): aceito');
select lives_ok($$select public.registrar_excecao_lider('00000000-0000-0000-0000-00000074e001', '00000000-0000-0000-0000-000000007402', 'limite_funcao_1')$$, 'limite por função criado pelo líder (obrigatório): aceito');
select throws_ok($$select public.registrar_excecao_lider('00000000-0000-0000-0000-00000074e001', '00000000-0000-0000-0000-000000007402', 'vocal3_complementar')$$,
                 'P0001', 'regra_desconhecida', 'regra obrigatória DESATIVADA na vigente: não admite');
reset role;
select is((select count(*)::int from public.excecoes_do_lider where escala_id = '00000000-0000-0000-0000-00000074e001'), 4, 'quatro marcas gravadas (as aceitas)');
select is((select array_agg(regra order by regra) from public.excecoes_do_lider where escala_id = '00000000-0000-0000-0000-00000074e001'),
          array['limite_funcao_1', 'limite_mensal', 'uma_funcao_por_culto', 'vocal3_complementar'], 'com os códigos das regras');

select * from finish();
rollback;
