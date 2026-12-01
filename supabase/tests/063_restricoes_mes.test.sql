-- T080: salvar_restricoes_mes substitui o conjunto do MÊS e nunca mexe em outro mês (RF-034).
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

create or replace function public.agora_sp() returns timestamptz language sql stable as
  $$ select '2026-11-10 12:00:00+00'::timestamptz $$;

-- 6301 líder do Louvor de teste (A), 6302 Ana, 6303 Beto (participantes), 6304 participante comum,
-- 6305 líder do B (sem regras), 6306 administrador, 6307 não participa
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000063' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.63@exemplo.com', now(),
       jsonb_build_object('nome', 'Pessoa ' || n), 'authenticated', 'authenticated'
  from unnest(array[1, 2, 3, 4, 5, 6, 7]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000063%';
update public.perfis set papel = 'administrador' where id = '00000000-0000-0000-0000-000000006306';
insert into public.ministerios (id, nome, descricao) values
  ('00000000-0000-0000-0000-00000063000a', 'Teste Louvor 63 A', ''),
  ('00000000-0000-0000-0000-00000063000b', 'Teste Sem Regras 63 B', '');
select public.semear_regras_louvor('00000000-0000-0000-0000-00000063000a');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000063000a', '00000000-0000-0000-0000-000000006301', 'lider'),
  ('00000000-0000-0000-0000-00000063000a', '00000000-0000-0000-0000-000000006302', 'participante'),
  ('00000000-0000-0000-0000-00000063000a', '00000000-0000-0000-0000-000000006303', 'participante'),
  ('00000000-0000-0000-0000-00000063000a', '00000000-0000-0000-0000-000000006304', 'participante'),
  ('00000000-0000-0000-0000-00000063000b', '00000000-0000-0000-0000-000000006305', 'lider');
insert into public.funcoes_ministerio (id, ministerio_id, nome, ativa) values
  ('00000000-0000-0000-0000-00000063f001', '00000000-0000-0000-0000-00000063000a', 'Ministro de Louvor', true),
  ('00000000-0000-0000-0000-00000063f002', '00000000-0000-0000-0000-00000063000a', 'Vocal', true),
  ('00000000-0000-0000-0000-00000063f003', '00000000-0000-0000-0000-00000063000b', 'Outra', true),
  ('00000000-0000-0000-0000-00000063f004', '00000000-0000-0000-0000-00000063000a', 'Antiga', false);

create temp table payloads (nome text primary key, valor jsonb);
grant select on payloads to authenticated;
insert into payloads values
 ('tres', '[
   {"tipo":"funcao_proibida","perfil_id":"00000000-0000-0000-0000-000000006302","funcao_id":"00000000-0000-0000-0000-00000063f001"},
   {"tipo":"funcao_em_datas","perfil_id":"00000000-0000-0000-0000-000000006303","funcao_id":"00000000-0000-0000-0000-00000063f001","datas":["2026-11-29"]},
   {"tipo":"limite_participacoes","perfil_id":"00000000-0000-0000-0000-000000006302","limite_preferido":2,"limite_maximo":3}]'::jsonb),
 ('uma', '[{"tipo":"funcao_proibida","perfil_id":"00000000-0000-0000-0000-000000006303","funcao_id":"00000000-0000-0000-0000-00000063f002"}]'::jsonb),
 ('dezembro', '[{"tipo":"limite_participacoes","perfil_id":"00000000-0000-0000-0000-000000006303","limite_preferido":1}]'::jsonb),
 ('funcao_de_outro', '[{"tipo":"funcao_proibida","perfil_id":"00000000-0000-0000-0000-000000006302","funcao_id":"00000000-0000-0000-0000-00000063f003"}]'::jsonb),
 ('funcao_inativa', '[{"tipo":"funcao_proibida","perfil_id":"00000000-0000-0000-0000-000000006302","funcao_id":"00000000-0000-0000-0000-00000063f004"}]'::jsonb),
 ('data_fora_do_mes', '[{"tipo":"funcao_em_datas","perfil_id":"00000000-0000-0000-0000-000000006302","funcao_id":"00000000-0000-0000-0000-00000063f001","datas":["2026-12-06"]}]'::jsonb),
 ('maximo_menor', '[{"tipo":"limite_participacoes","perfil_id":"00000000-0000-0000-0000-000000006302","limite_preferido":3,"limite_maximo":2}]'::jsonb),
 ('pessoa_de_fora', '[{"tipo":"funcao_proibida","perfil_id":"00000000-0000-0000-0000-000000006307","funcao_id":"00000000-0000-0000-0000-00000063f001"}]'::jsonb),
 ('tipo_desconhecido', '[{"tipo":"inventado","perfil_id":"00000000-0000-0000-0000-000000006302","funcao_id":"00000000-0000-0000-0000-00000063f001"}]'::jsonb),
 ('campo_de_outro_tipo', '[{"tipo":"funcao_proibida","perfil_id":"00000000-0000-0000-0000-000000006302","funcao_id":"00000000-0000-0000-0000-00000063f001","limite_preferido":2}]'::jsonb);

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006301", "role": "authenticated"}', true);
set local role authenticated;

-- Gravar e substituir ---------------------------------------------------------------------------------------
select lives_ok($$select public.salvar_restricoes_mes('00000000-0000-0000-0000-00000063000a', '2026-11-20', (select valor from payloads where nome = 'tres'))$$,
                'grava as três restrições do mês (aceita qualquer dia do mês)');
select is(jsonb_array_length(public.ler_dados_louvor('00000000-0000-0000-0000-00000063000a', '2026-11-01') -> 'restricoes_mes'), 3, 'as 3 aparecem no retrato de novembro');
select public.salvar_restricoes_mes('00000000-0000-0000-0000-00000063000a', '2026-12-05', (select valor from payloads where nome = 'dezembro'));
select is(jsonb_array_length(public.ler_dados_louvor('00000000-0000-0000-0000-00000063000a', '2026-12-01') -> 'restricoes_mes'), 1, 'dezembro tem a sua');
select is(jsonb_array_length(public.ler_dados_louvor('00000000-0000-0000-0000-00000063000a', '2026-11-01') -> 'restricoes_mes'), 3, 'gravar dezembro NÃO mexe em novembro');
select public.salvar_restricoes_mes('00000000-0000-0000-0000-00000063000a', '2026-11-01', (select valor from payloads where nome = 'uma'));
select is(jsonb_array_length(public.ler_dados_louvor('00000000-0000-0000-0000-00000063000a', '2026-11-01') -> 'restricoes_mes'), 1, 'regravar novembro SUBSTITUI o conjunto do mês');
select is(jsonb_array_length(public.ler_dados_louvor('00000000-0000-0000-0000-00000063000a', '2026-12-01') -> 'restricoes_mes'), 1, 'e continua sem mexer em dezembro');
select is(jsonb_array_length(public.ler_dados_louvor('00000000-0000-0000-0000-00000063000a', '2027-01-15') -> 'restricoes_mes'), 0, 'outro mês nunca recebe restrições de novembro/dezembro');

-- Recusas: nada muda (tudo ou nada) --------------------------------------------------------------------------
select throws_ok($$select public.salvar_restricoes_mes('00000000-0000-0000-0000-00000063000a', '2026-11-01', (select valor from payloads where nome = 'funcao_de_outro'))$$,
                 'P0001', 'restricao_invalida', 'função de outro ministério → restricao_invalida');
select throws_ok($$select public.salvar_restricoes_mes('00000000-0000-0000-0000-00000063000a', '2026-11-01', (select valor from payloads where nome = 'funcao_inativa'))$$,
                 'P0001', 'restricao_invalida', 'função inativa → restricao_invalida');
select throws_ok($$select public.salvar_restricoes_mes('00000000-0000-0000-0000-00000063000a', '2026-11-01', (select valor from payloads where nome = 'data_fora_do_mes'))$$,
                 'P0001', 'restricao_invalida', 'datas fora do mês → restricao_invalida');
select throws_ok($$select public.salvar_restricoes_mes('00000000-0000-0000-0000-00000063000a', '2026-11-01', (select valor from payloads where nome = 'maximo_menor'))$$,
                 'P0001', 'restricao_invalida', 'limite máximo menor que o preferido → restricao_invalida');
select throws_ok($$select public.salvar_restricoes_mes('00000000-0000-0000-0000-00000063000a', '2026-11-01', (select valor from payloads where nome = 'pessoa_de_fora'))$$,
                 'P0001', 'restricao_invalida', 'pessoa que não participa → restricao_invalida');
select throws_ok($$select public.salvar_restricoes_mes('00000000-0000-0000-0000-00000063000a', '2026-11-01', (select valor from payloads where nome = 'tipo_desconhecido'))$$,
                 'P0001', 'restricao_invalida', 'tipo desconhecido → restricao_invalida');
select throws_ok($$select public.salvar_restricoes_mes('00000000-0000-0000-0000-00000063000a', '2026-11-01', (select valor from payloads where nome = 'campo_de_outro_tipo'))$$,
                 'P0001', 'restricao_invalida', 'campo de outro tipo preenchido → restricao_invalida');
select is(jsonb_array_length(public.ler_dados_louvor('00000000-0000-0000-0000-00000063000a', '2026-11-01') -> 'restricoes_mes'), 1, 'depois de todas as recusas, o conjunto de novembro continua o mesmo');
select lives_ok($$select public.salvar_restricoes_mes('00000000-0000-0000-0000-00000063000a', '2026-11-01', '[]'::jsonb)$$, 'lista vazia limpa o mês');
reset role;

-- Barreiras -----------------------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006304", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.salvar_restricoes_mes('00000000-0000-0000-0000-00000063000a', '2026-11-01', (select valor from payloads where nome = 'uma'))$$,
                 'P0001', 'sem_permissao', 'participante comum → sem_permissao');
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006305", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.salvar_restricoes_mes('00000000-0000-0000-0000-00000063000a', '2026-11-01', (select valor from payloads where nome = 'uma'))$$,
                 'P0001', 'sem_permissao', 'líder de outro ministério → sem_permissao');
reset role;
update public.ministerios set ativo = false, desativado_em = now() where id = '00000000-0000-0000-0000-00000063000a';
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006306", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.salvar_restricoes_mes('00000000-0000-0000-0000-00000063000a', '2026-11-01', (select valor from payloads where nome = 'uma'))$$,
                 'P0001', 'ministerio_inativo', 'ministério inativo → ministerio_inativo');
reset role;

select * from finish();
rollback;
