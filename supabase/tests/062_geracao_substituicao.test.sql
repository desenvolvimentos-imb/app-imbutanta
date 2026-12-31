-- T042: salvar_geracao e as escalas que já existem nas datas: rascunho (confirmação), publicada (nunca
-- muda), cancelada (ignorada) e versão desatualizada. Feature 005, História 2. Relógio: 10/11/2026.
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

create or replace function public.agora_sp() returns timestamptz language sql stable as
  $$ select '2026-11-10 12:00:00+00'::timestamptz $$;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000062' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.62@exemplo.com', now(),
       jsonb_build_object('nome', case n when 1 then 'Lider' when 2 then 'Ana' else 'Beto' end), 'authenticated', 'authenticated'
  from unnest(array[1, 2, 3]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000062%';
insert into public.ministerios (id, nome, descricao) values ('00000000-0000-0000-0000-00000062000a', 'Teste Louvor 62 A', '');
select public.semear_regras_louvor('00000000-0000-0000-0000-00000062000a');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000062000a', '00000000-0000-0000-0000-000000006201', 'lider'),
  ('00000000-0000-0000-0000-00000062000a', '00000000-0000-0000-0000-000000006202', 'participante'),
  ('00000000-0000-0000-0000-00000062000a', '00000000-0000-0000-0000-000000006203', 'participante');
insert into public.funcoes_ministerio (id, ministerio_id, nome) values
  ('00000000-0000-0000-0000-00000062f001', '00000000-0000-0000-0000-00000062000a', 'Vocal');
insert into public.consultas_disponibilidade (id, ministerio_id, titulo) values
  ('00000000-0000-0000-0000-00000062c001', '00000000-0000-0000-0000-00000062000a', 'Novembro');
insert into public.datas_consulta (consulta_id, ministerio_id, data) values
  ('00000000-0000-0000-0000-00000062c001', '00000000-0000-0000-0000-00000062000a', '2026-11-15'),
  ('00000000-0000-0000-0000-00000062c001', '00000000-0000-0000-0000-00000062000a', '2026-11-22'),
  ('00000000-0000-0000-0000-00000062c001', '00000000-0000-0000-0000-00000062000a', '2026-11-29');

-- Escalas já existentes: 15/11 rascunho, 22/11 publicada, 29/11 cancelada
insert into public.escalas (id, ministerio_id, evento, data, horario, situacao) values
  ('00000000-0000-0000-0000-00000062e001', '00000000-0000-0000-0000-00000062000a', 'Culto antigo', '2026-11-15', '09:00', 'rascunho'),
  ('00000000-0000-0000-0000-00000062e002', '00000000-0000-0000-0000-00000062000a', 'Culto publicado', '2026-11-22', '09:00', 'publicada'),
  ('00000000-0000-0000-0000-00000062e003', '00000000-0000-0000-0000-00000062000a', 'Cancelado', '2026-11-29', '09:00', 'cancelada');
insert into public.vagas_escala (id, escala_id, funcao_id, rotulo, perfil_id, ordem) values
  ('00000000-0000-0000-0000-00000062b001', '00000000-0000-0000-0000-00000062e001', '00000000-0000-0000-0000-00000062f001', 'Rascunho antigo', '00000000-0000-0000-0000-000000006202', 1),
  ('00000000-0000-0000-0000-00000062b002', '00000000-0000-0000-0000-00000062e002', '00000000-0000-0000-0000-00000062f001', 'Publicada', '00000000-0000-0000-0000-000000006202', 1);

create temp table payloads (nome text primary key, valor jsonb);
grant select on payloads to authenticated;
create temp table versoes (valor text);
grant select on versoes to authenticated;
-- 006: a geração informa a versão das regras com que foi feita (a vigente quando o retrato foi lido).
create temp table versao_regras_tmp (valor uuid);
grant select on versao_regras_tmp to authenticated;
insert into versao_regras_tmp values (public.versao_vigente_id('00000000-0000-0000-0000-00000062000a'));
create temp table retorno (nome text, v jsonb);
grant all on retorno to authenticated;
insert into versoes values (public.versao_das_escalas_do_mes('00000000-0000-0000-0000-00000062000a', '2026-11-01'));

insert into payloads values
 ('tres', jsonb_build_object('mes', '2026-11-01', 'evento', 'Culto novo', 'horario', '19:00', 'ministros', '[]'::jsonb,
   'escalas', jsonb_build_array(
     jsonb_build_object('data', '2026-11-15', 'vagas', jsonb_build_array(
       jsonb_build_object('funcao_id', '00000000-0000-0000-0000-00000062f001', 'rotulo', 'Vocal 1', 'perfil_id', '00000000-0000-0000-0000-000000006203'))),
     jsonb_build_object('data', '2026-11-22', 'vagas', jsonb_build_array(
       jsonb_build_object('funcao_id', '00000000-0000-0000-0000-00000062f001', 'rotulo', 'Vocal 1', 'perfil_id', '00000000-0000-0000-0000-000000006203'))),
     jsonb_build_object('data', '2026-11-29', 'vagas', jsonb_build_array(
       jsonb_build_object('funcao_id', '00000000-0000-0000-0000-00000062f001', 'rotulo', 'Vocal 1', 'perfil_id', '00000000-0000-0000-0000-000000006203')))),
   'limitacoes', '[]'::jsonb, 'resumo', '{}'::jsonb)),
 ('so_publicada', jsonb_build_object('mes', '2026-11-01', 'evento', 'Culto novo', 'horario', '19:00', 'ministros', '[]'::jsonb,
   'escalas', jsonb_build_array(
     jsonb_build_object('data', '2026-11-22', 'vagas', jsonb_build_array(
       jsonb_build_object('funcao_id', '00000000-0000-0000-0000-00000062f001', 'rotulo', 'Vocal 1', 'perfil_id', '00000000-0000-0000-0000-000000006203')))),
   'limitacoes', '[]'::jsonb, 'resumo', '{}'::jsonb));

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006201", "role": "authenticated"}', true);
set local role authenticated;

-- 1) Rascunho na data e SEM confirmação: nada é gravado e o app recebe a pergunta ---------------------------
insert into retorno select 'sem_confirmar', public.salvar_geracao('00000000-0000-0000-0000-00000062000a', '00000000-0000-0000-0000-00000062c001',
  (select valor from payloads where nome = 'tres'), (select valor from versoes), (select valor from versao_regras_tmp), false);
select is((select v ->> 'salva' from retorno where nome = 'sem_confirmar'), 'false', 'rascunho na data e sem confirmação: não salva');
select is((select v ->> 'confirmacao_necessaria' from retorno where nome = 'sem_confirmar'), 'true', 'pede a confirmação');
select is((select v -> 'datas_com_rascunho' from retorno where nome = 'sem_confirmar'), '["2026-11-15"]'::jsonb, 'diz quais datas têm rascunho');
select is((select v -> 'datas_publicadas' from retorno where nome = 'sem_confirmar'), '["2026-11-22"]'::jsonb, 'e quais têm escala publicada (serão puladas)');
reset role;
select is((select count(*)::int from public.escalas where id = '00000000-0000-0000-0000-00000062e001' and evento = 'Culto antigo'), 1, 'o rascunho antigo continua intacto');
select is((select count(*)::int from public.geracoes_escala where ministerio_id = '00000000-0000-0000-0000-00000062000a'), 0, 'nenhuma geração foi gravada');

-- 2) Com confirmação: o rascunho é apagado e recriado; a publicada não muda; a cancelada é ignorada ---------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006201", "role": "authenticated"}', true);
set local role authenticated;
insert into retorno select 'confirmado', public.salvar_geracao('00000000-0000-0000-0000-00000062000a', '00000000-0000-0000-0000-00000062c001',
  (select valor from payloads where nome = 'tres'), (select valor from versoes), (select valor from versao_regras_tmp), true);
select is((select v ->> 'salva' from retorno where nome = 'confirmado'), 'true', 'com confirmação salva');
select is((select v ->> 'escalas_criadas' from retorno where nome = 'confirmado'), '2', 'cria 2 escalas (a data publicada é pulada)');
select is((select v -> 'datas_puladas' from retorno where nome = 'confirmado'), '["2026-11-22"]'::jsonb, 'lista a data pulada');
reset role;
select is((select count(*)::int from public.escalas where id = '00000000-0000-0000-0000-00000062e001'), 0, 'o rascunho antigo foi apagado (e recriado com outro id)');
select is((select evento from public.escalas where ministerio_id = '00000000-0000-0000-0000-00000062000a' and data = '2026-11-15' and situacao = 'rascunho'),
          'Culto novo', 'há um rascunho novo em 15/11');
select is((select count(*)::int from public.vagas_escala where id = '00000000-0000-0000-0000-00000062b001'), 0, 'as vagas do rascunho antigo foram junto');
select is((select count(*)::int from public.escalas where id = '00000000-0000-0000-0000-00000062e002' and evento = 'Culto publicado' and situacao = 'publicada'), 1,
          'a escala PUBLICADA nunca é alterada');
select is((select count(*)::int from public.vagas_escala where id = '00000000-0000-0000-0000-00000062b002'), 1, 'e as vagas dela continuam');
select is((select count(*)::int from public.escalas where ministerio_id = '00000000-0000-0000-0000-00000062000a' and data = '2026-11-29' and situacao = 'cancelada'), 1,
          'a cancelada continua cancelada');
select is((select count(*)::int from public.escalas where ministerio_id = '00000000-0000-0000-0000-00000062000a' and data = '2026-11-29' and situacao = 'rascunho'), 1,
          'e a data dela ganhou um rascunho novo');

-- 3) Versão desatualizada: as escalas do mês mudaram depois da leitura -------------------------------------
update public.escalas set atualizada_em = now() + interval '1 minute' where id = '00000000-0000-0000-0000-00000062e002';
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006201", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.salvar_geracao('00000000-0000-0000-0000-00000062000a', '00000000-0000-0000-0000-00000062c001',
  (select valor from payloads where nome = 'tres'), (select valor from versoes), (select valor from versao_regras_tmp), true)$$, 'P0001', 'geracao_dados_desatualizados',
  'versão antiga (as escalas do mês mudaram) → geracao_dados_desatualizados, sem gravar');
reset role;

select * from finish();
rollback;
