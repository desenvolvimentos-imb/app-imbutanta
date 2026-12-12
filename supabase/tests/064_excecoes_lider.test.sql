-- T102: registrar_excecao_lider e alertas_da_vaga (feature 005, História 6). Relógio: 10/11/2026.
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

create or replace function public.agora_sp() returns timestamptz language sql stable as
  $$ select '2026-11-10 12:00:00+00'::timestamptz $$;

-- 6401 líder do Louvor de teste (A), 6402 Ana (escalada), 6403 Beto (não escalado), 6404 participante comum,
-- 6405 líder do B (sem regras)
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000064' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.64@exemplo.com', now(),
       jsonb_build_object('nome', 'Pessoa ' || n), 'authenticated', 'authenticated'
  from unnest(array[1, 2, 3, 4, 5]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000064%';
insert into public.ministerios (id, nome, descricao) values
  ('00000000-0000-0000-0000-00000064000a', 'Teste Louvor 64 A', ''),
  ('00000000-0000-0000-0000-00000064000b', 'Teste Sem Regras 64 B', '');
select public.semear_regras_louvor('00000000-0000-0000-0000-00000064000a');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000064000a', '00000000-0000-0000-0000-000000006401', 'lider'),
  ('00000000-0000-0000-0000-00000064000a', '00000000-0000-0000-0000-000000006402', 'participante'),
  ('00000000-0000-0000-0000-00000064000a', '00000000-0000-0000-0000-000000006403', 'participante'),
  ('00000000-0000-0000-0000-00000064000a', '00000000-0000-0000-0000-000000006404', 'participante'),
  ('00000000-0000-0000-0000-00000064000b', '00000000-0000-0000-0000-000000006405', 'lider');
insert into public.funcoes_ministerio (id, ministerio_id, nome) values
  ('00000000-0000-0000-0000-00000064f001', '00000000-0000-0000-0000-00000064000a', 'Vocal 3');
insert into public.escalas (id, ministerio_id, evento, data, horario, situacao) values
  ('00000000-0000-0000-0000-00000064e001', '00000000-0000-0000-0000-00000064000a', 'Culto', '2026-11-22', '19:00', 'rascunho'),
  ('00000000-0000-0000-0000-00000064e002', '00000000-0000-0000-0000-00000064000a', 'Culto', '2026-11-29', '19:00', 'cancelada'),
  ('00000000-0000-0000-0000-00000064e003', '00000000-0000-0000-0000-00000064000a', 'Culto', '2026-11-01', '19:00', 'rascunho');
insert into public.vagas_escala (escala_id, funcao_id, rotulo, perfil_id, ordem) values
  ('00000000-0000-0000-0000-00000064e001', '00000000-0000-0000-0000-00000064f001', 'Vocal 3', '00000000-0000-0000-0000-000000006402', 1);

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006401", "role": "authenticated"}', true);
set local role authenticated;
select lives_ok($$select public.registrar_excecao_lider('00000000-0000-0000-0000-00000064e001', '00000000-0000-0000-0000-000000006402', 'vocal3_complementar')$$,
                'gestor registra a exceção');
select lives_ok($$select public.registrar_excecao_lider('00000000-0000-0000-0000-00000064e001', '00000000-0000-0000-0000-000000006402', 'vocal3_complementar')$$,
                'é idempotente');
select lives_ok($$select public.registrar_excecao_lider('00000000-0000-0000-0000-00000064e001', '00000000-0000-0000-0000-000000006402', 'uma_funcao_por_culto')$$,
                'a outra regra permitida também');
select throws_ok($$select public.registrar_excecao_lider('00000000-0000-0000-0000-00000064e001', '00000000-0000-0000-0000-000000006402', 'dependencia_pessoas')$$,
                 'P0001', 'regra_desconhecida', 'outra regra → regra_desconhecida');
select throws_ok($$select public.registrar_excecao_lider('00000000-0000-0000-0000-00000064e001', '00000000-0000-0000-0000-000000006403', 'vocal3_complementar')$$,
                 'P0001', 'nao_escalado', 'a pessoa precisa ocupar vaga na escala');
select throws_ok($$select public.registrar_excecao_lider('00000000-0000-0000-0000-00000064e002', '00000000-0000-0000-0000-000000006402', 'vocal3_complementar')$$,
                 'P0001', 'escala_cancelada', 'escala cancelada é somente leitura');
reset role;
select is((select count(*)::int from public.excecoes_do_lider where escala_id = '00000000-0000-0000-0000-00000064e001'), 2, 'duas marcas gravadas (a repetida não duplicou)');
select is((select ministerio_id from public.excecoes_do_lider where escala_id = '00000000-0000-0000-0000-00000064e001' limit 1),
          '00000000-0000-0000-0000-00000064000a'::uuid, 'com o ministério da escala');

-- Escala passada: somente leitura
update public.escalas set data = '2026-11-01' where id = '00000000-0000-0000-0000-00000064e001';
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006401", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.registrar_excecao_lider('00000000-0000-0000-0000-00000064e001', '00000000-0000-0000-0000-000000006402', 'vocal3_complementar')$$,
                 'P0001', 'escala_somente_leitura', 'escala que já passou → escala_somente_leitura');
reset role;
update public.escalas set data = '2026-11-22' where id = '00000000-0000-0000-0000-00000064e001';

-- alertas_da_vaga (os avisos do servidor, sem gravar) para o líder
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006401", "role": "authenticated"}', true);
set local role authenticated;
select is(jsonb_array_length(public.alertas_da_vaga('00000000-0000-0000-0000-00000064e001', '00000000-0000-0000-0000-000000006403', '00000000-0000-0000-0000-00000064f001')), 1,
          'alertas_da_vaga devolve o aviso de falta de aptidão (a pessoa não é apta em Vocal 3)');
select is(public.alertas_da_vaga('00000000-0000-0000-0000-00000064e001', '00000000-0000-0000-0000-000000006403', '00000000-0000-0000-0000-00000064f001') -> 0 ->> 'tipo',
          'sem_aptidao', 'do tipo sem_aptidao');
reset role;

-- Barreiras ------------------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006404", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.registrar_excecao_lider('00000000-0000-0000-0000-00000064e001', '00000000-0000-0000-0000-000000006402', 'vocal3_complementar')$$,
                 'P0001', 'sem_permissao', 'participante comum → sem_permissao');
select is(public.alertas_da_vaga('00000000-0000-0000-0000-00000064e001', '00000000-0000-0000-0000-000000006403', '00000000-0000-0000-0000-00000064f001'), null,
          'participante comum não lê os avisos da vaga');
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006405", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.registrar_excecao_lider('00000000-0000-0000-0000-00000064e001', '00000000-0000-0000-0000-000000006402', 'vocal3_complementar')$$,
                 'P0001', 'sem_permissao', 'líder de outro ministério → sem_permissao');
reset role;
set local role anon;
select throws_ok($$select public.registrar_excecao_lider('00000000-0000-0000-0000-00000064e001', '00000000-0000-0000-0000-000000006402', 'vocal3_complementar')$$,
                 '42501', null, 'anônimo não executa');
reset role;

-- A marca some junto com a escala (cascata)
delete from public.escalas where id = '00000000-0000-0000-0000-00000064e001';
select is((select count(*)::int from public.excecoes_do_lider where escala_id = '00000000-0000-0000-0000-00000064e001'), 0, 'as marcas somem com a escala');

select * from finish();
rollback;
