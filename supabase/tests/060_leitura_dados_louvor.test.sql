-- T040: ler_dados_louvor (o retrato do mês) e ler_ultima_geracao. Feature 005, História 2.
-- Relógio fixo: 10/11/2026.
begin;
create extension if not exists pgtap with schema extensions;
select plan(31);

create or replace function public.agora_sp() returns timestamptz language sql stable as
  $$ select '2026-11-10 12:00:00+00'::timestamptz $$;

-- 6001 líder, 6002 Ana (F), 6003 Beto (M), 6004 Caio (sai depois), 6005 admin, 6006 participante comum
-- de OUTRO ministério (não participa do A), 6007 líder do ministério B (sem regras)
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000060' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.60@exemplo.com', now(),
       jsonb_build_object('nome', case n when 1 then 'Lider' when 2 then 'Ana' when 3 then 'Beto' when 4 then 'Caio'
                                         when 5 then 'Admin' when 6 then 'Fora' else 'LiderB' end),
       'authenticated', 'authenticated'
  from unnest(array[1, 2, 3, 4, 5, 6, 7]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000060%';
update public.perfis set papel = 'administrador' where id = '00000000-0000-0000-0000-000000006005';
insert into public.ministerios (id, nome, descricao) values
  ('00000000-0000-0000-0000-00000060000a', 'Teste Louvor 60 A', ''),
  ('00000000-0000-0000-0000-00000060000b', 'Teste Sem Regras 60 B', '');
select public.semear_regras_louvor('00000000-0000-0000-0000-00000060000a');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000060000a', '00000000-0000-0000-0000-000000006001', 'lider'),
  ('00000000-0000-0000-0000-00000060000a', '00000000-0000-0000-0000-000000006002', 'participante'),
  ('00000000-0000-0000-0000-00000060000a', '00000000-0000-0000-0000-000000006003', 'participante'),
  ('00000000-0000-0000-0000-00000060000a', '00000000-0000-0000-0000-000000006004', 'participante'),
  ('00000000-0000-0000-0000-00000060000b', '00000000-0000-0000-0000-000000006007', 'lider');
insert into public.funcoes_ministerio (id, ministerio_id, nome, ativa) values
  ('00000000-0000-0000-0000-00000060f001', '00000000-0000-0000-0000-00000060000a', 'Vocal', true),
  ('00000000-0000-0000-0000-00000060f002', '00000000-0000-0000-0000-00000060000a', 'Guitarra', true),
  ('00000000-0000-0000-0000-00000060f003', '00000000-0000-0000-0000-00000060000a', 'Antiga', false);
insert into public.aptidoes (funcao_id, perfil_id, tipo) values
  ('00000000-0000-0000-0000-00000060f001', '00000000-0000-0000-0000-000000006002', 'principal'),
  ('00000000-0000-0000-0000-00000060f002', '00000000-0000-0000-0000-000000006003', 'secundaria');
insert into public.sexos_participantes (ministerio_id, perfil_id, sexo) values
  ('00000000-0000-0000-0000-00000060000a', '00000000-0000-0000-0000-000000006002', 'feminino');
insert into public.grupos_familiares (id, ministerio_id, nome) values
  ('00000000-0000-0000-0000-00000060a001', '00000000-0000-0000-0000-00000060000a', 'Família Exemplo');
insert into public.integrantes_grupo (grupo_id, ministerio_id, perfil_id) values
  ('00000000-0000-0000-0000-00000060a001', '00000000-0000-0000-0000-00000060000a', '00000000-0000-0000-0000-000000006002'),
  ('00000000-0000-0000-0000-00000060a001', '00000000-0000-0000-0000-00000060000a', '00000000-0000-0000-0000-000000006003');
insert into public.dependencias_pessoas (ministerio_id, dependente_id, requerida_id) values
  ('00000000-0000-0000-0000-00000060000a', '00000000-0000-0000-0000-000000006003', '00000000-0000-0000-0000-000000006002');
insert into public.restricoes_mes (ministerio_id, mes, tipo, perfil_id, funcao_id) values
  ('00000000-0000-0000-0000-00000060000a', '2026-11-01', 'funcao_proibida', '00000000-0000-0000-0000-000000006002', '00000000-0000-0000-0000-00000060f001'),
  ('00000000-0000-0000-0000-00000060000a', '2026-12-01', 'funcao_proibida', '00000000-0000-0000-0000-000000006003', '00000000-0000-0000-0000-00000060f002');

-- Escalas: novembro publicada e cancelada, dezembro rascunho
insert into public.escalas (id, ministerio_id, evento, data, horario, situacao) values
  ('00000000-0000-0000-0000-00000060e001', '00000000-0000-0000-0000-00000060000a', 'Culto', '2026-11-15', '19:00', 'publicada'),
  ('00000000-0000-0000-0000-00000060e002', '00000000-0000-0000-0000-00000060000a', 'Culto', '2026-11-22', '19:00', 'cancelada'),
  ('00000000-0000-0000-0000-00000060e003', '00000000-0000-0000-0000-00000060000a', 'Culto', '2026-12-06', '19:00', 'rascunho');
insert into public.vagas_escala (escala_id, funcao_id, rotulo, perfil_id, ordem) values
  ('00000000-0000-0000-0000-00000060e001', '00000000-0000-0000-0000-00000060f001', 'Vocal 1', '00000000-0000-0000-0000-000000006002', 2),
  ('00000000-0000-0000-0000-00000060e001', '00000000-0000-0000-0000-00000060f002', 'Guitarra', '00000000-0000-0000-0000-000000006003', 1),
  ('00000000-0000-0000-0000-00000060e001', '00000000-0000-0000-0000-00000060f001', 'Vocal 2', null, 3);
insert into public.excecoes_do_lider (ministerio_id, escala_id, perfil_id, regra) values
  ('00000000-0000-0000-0000-00000060000a', '00000000-0000-0000-0000-00000060e001', '00000000-0000-0000-0000-000000006002', 'vocal3_complementar');

-- Duas consultas com datas em novembro (uma com datas em dezembro também)
insert into public.consultas_disponibilidade (id, ministerio_id, titulo, prazo) values
  ('00000000-0000-0000-0000-00000060c001', '00000000-0000-0000-0000-00000060000a', 'Primeira quinzena', '2026-11-30'),
  ('00000000-0000-0000-0000-00000060c002', '00000000-0000-0000-0000-00000060000a', 'Segunda quinzena', '2026-11-30');
insert into public.datas_consulta (id, consulta_id, ministerio_id, data) values
  ('00000000-0000-0000-0000-00000060d001', '00000000-0000-0000-0000-00000060c001', '00000000-0000-0000-0000-00000060000a', '2026-11-15'),
  ('00000000-0000-0000-0000-00000060d002', '00000000-0000-0000-0000-00000060c002', '00000000-0000-0000-0000-00000060000a', '2026-11-22'),
  ('00000000-0000-0000-0000-00000060d003', '00000000-0000-0000-0000-00000060c002', '00000000-0000-0000-0000-00000060000a', '2026-12-06');
insert into public.respostas_disponibilidade (data_id, perfil_id, resposta) values
  ('00000000-0000-0000-0000-00000060d001', '00000000-0000-0000-0000-000000006002', 'disponivel'),
  ('00000000-0000-0000-0000-00000060d001', '00000000-0000-0000-0000-000000006003', 'indisponivel'),
  ('00000000-0000-0000-0000-00000060d001', '00000000-0000-0000-0000-000000006004', 'disponivel'),
  ('00000000-0000-0000-0000-00000060d002', '00000000-0000-0000-0000-000000006002', 'indisponivel');

-- (o app não chama a função de versão: ela é interna; aqui guardamos o valor esperado como dono do banco)
create temp table versao_esperada (v text);
grant select on versao_esperada to authenticated;
insert into versao_esperada values (public.versao_das_escalas_do_mes('00000000-0000-0000-0000-00000060000a', '2026-11-01'));

-- Líder lê o retrato de novembro ------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006001", "role": "authenticated"}', true);
set local role authenticated;
create temp table retrato (v jsonb);
grant all on retrato to authenticated;
insert into retrato select public.ler_dados_louvor('00000000-0000-0000-0000-00000060000a', '2026-11-20');

select is((select v ->> 'mes' from retrato), '2026-11-01', 'o mês vem como primeiro dia do mês');
select is((select v ->> 'hoje' from retrato), '2026-11-10', 'hoje (Brasília) vem no retrato, para o motor não usar relógio');
select is(jsonb_array_length((select v -> 'regras' from retrato)), 12, 'as 12 regras do Louvor');
select is(jsonb_array_length((select v -> 'pessoas' from retrato)), 4, 'participantes ativos: líder, Ana, Beto e Caio');
select is((select p ->> 'sexo' from retrato, jsonb_array_elements(v -> 'pessoas') p where p ->> 'nome' = 'Ana'), 'feminino', 'sexo da Ana');
select is((select jsonb_array_length(p -> 'aptidoes') from retrato, jsonb_array_elements(v -> 'pessoas') p where p ->> 'nome' = 'Beto'), 1, 'aptidões do Beto');
select is(jsonb_array_length((select v -> 'funcoes' from retrato)), 3, 'funções (inclusive a inativa, para os nomes)');
select is((select f ->> 'ativa' from retrato, jsonb_array_elements(v -> 'funcoes') f where f ->> 'nome' = 'Antiga'), 'false', 'a função inativa vem marcada');
select is(jsonb_array_length((select v -> 'grupos' from retrato)), 1, 'um grupo familiar');
select is(jsonb_array_length((select v -> 'dependencias' from retrato)), 1, 'uma dependência');
select is(jsonb_array_length((select v -> 'restricoes_mes' from retrato)), 1, 'restrições SÓ do mês pedido (a de dezembro não vem)');
select is(jsonb_array_length((select v -> 'escalas' from retrato)), 1, 'escalas do mês não canceladas (sem a cancelada e sem a de dezembro)');
select is((select v -> 'escalas' -> 0 -> 'vagas' -> 0 ->> 'rotulo' from retrato), 'Guitarra', 'vagas em ordem (campo ordem)');
select is(jsonb_array_length((select v -> 'consultas' from retrato)), 2, 'as DUAS consultas com datas no mês');
select is((select jsonb_array_length(c -> 'datas') from retrato, jsonb_array_elements(v -> 'consultas') c where c ->> 'titulo' = 'Segunda quinzena'), 1,
          'cada consulta só traz as datas do mês (a de dezembro fica de fora)');
select is((select c -> 'datas' -> 0 -> 'respostas' ->> '00000000-0000-0000-0000-000000006002' from retrato, jsonb_array_elements(v -> 'consultas') c where c ->> 'titulo' = 'Primeira quinzena'),
          'disponivel', 'resposta "disponivel" da Ana em 15/11');
select is((select c -> 'datas' -> 0 -> 'respostas' ->> '00000000-0000-0000-0000-000000006003' from retrato, jsonb_array_elements(v -> 'consultas') c where c ->> 'titulo' = 'Primeira quinzena'),
          'indisponivel', 'resposta "indisponivel" do Beto');
select is((select c ->> 'aberta' from retrato, jsonb_array_elements(v -> 'consultas') c where c ->> 'titulo' = 'Primeira quinzena'), 'true', 'consulta aberta (prazo 30/11)');
select is(jsonb_array_length((select v -> 'excecoes_do_lider' from retrato)), 1, 'exceção do líder da escala do mês');
select is((select v ->> 'versao' from retrato), (select v from versao_esperada), 'a versão é a das escalas do mês');
select is((select v -> 'ultima_geracao' from retrato), 'null'::jsonb, 'sem geração anterior');
reset role;

-- Dezembro: sem consulta com datas além da de 06/12 (a de novembro não entra); restrição de dezembro
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006001", "role": "authenticated"}', true);
set local role authenticated;
select is(jsonb_array_length(public.ler_dados_louvor('00000000-0000-0000-0000-00000060000a', '2026-12-15') -> 'restricoes_mes'), 1, 'em dezembro vem a restrição de dezembro');
select is(jsonb_array_length(public.ler_dados_louvor('00000000-0000-0000-0000-00000060000a', '2027-01-10') -> 'consultas'), 0, 'mês sem consulta devolve lista vazia');
reset role;

-- Quem saiu do ministério não aparece, nem as respostas dele
delete from public.participacoes_ministerio where ministerio_id = '00000000-0000-0000-0000-00000060000a' and perfil_id = '00000000-0000-0000-0000-000000006004';
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006001", "role": "authenticated"}', true);
set local role authenticated;
select is(jsonb_array_length(public.ler_dados_louvor('00000000-0000-0000-0000-00000060000a', '2026-11-20') -> 'pessoas'), 3, 'quem saiu do ministério não aparece');
select is((public.ler_dados_louvor('00000000-0000-0000-0000-00000060000a', '2026-11-20') -> 'consultas' -> 0 -> 'datas' -> 0 -> 'respostas') ? '00000000-0000-0000-0000-000000006004', false,
          'e as respostas dele também não');
select is(public.ler_ultima_geracao('00000000-0000-0000-0000-00000060000a'), null, 'ler_ultima_geracao é null antes de gerar');
reset role;

-- Barreiras ------------------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006002", "role": "authenticated"}', true);
set local role authenticated;
select is(public.ler_dados_louvor('00000000-0000-0000-0000-00000060000a', '2026-11-20'), null, 'participante comum recebe null');
select is(public.ler_ultima_geracao('00000000-0000-0000-0000-00000060000a'), null, 'participante comum não lê a última geração');
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006007", "role": "authenticated"}', true);
set local role authenticated;
select is(public.ler_dados_louvor('00000000-0000-0000-0000-00000060000a', '2026-11-20'), null, 'líder de outro ministério recebe null');
select throws_ok($$select public.ler_dados_louvor('00000000-0000-0000-0000-00000060000b', '2026-11-20')$$, 'P0001', 'geracao_sem_regras', 'ministério sem regras de geração recusa');
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006005", "role": "authenticated"}', true);
set local role authenticated;
select is(jsonb_array_length(public.ler_dados_louvor('00000000-0000-0000-0000-00000060000a', '2026-11-20') -> 'pessoas'), 3, 'administrador lê o retrato');
reset role;

select * from finish();
rollback;
