-- T119: NADA da geração de escalas do Louvor vaza para quem não é líder do Louvor nem administrador
-- (feature 005, História 8; RF-043 e RF-044). Cada função é chamada, direto no banco, por: participante
-- comum, líder de OUTRO ministério e visitante autenticado sem ministério. O administrador acessa tudo.
begin;
create extension if not exists pgtap with schema extensions;
select plan(45);

create or replace function public.agora_sp() returns timestamptz language sql stable as
  $$ select '2026-11-10 12:00:00+00'::timestamptz $$;

-- 6501 líder do Louvor de teste (A), 6502 Ana (F, escalada), 6503 Beto, 6504 participante comum de A,
-- 6505 líder do ministério B (sem regras), 6506 administrador, 6507 visitante sem ministério
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000065' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.65@exemplo.com', now(),
       jsonb_build_object('nome', 'Pessoa ' || n), 'authenticated', 'authenticated'
  from unnest(array[1, 2, 3, 4, 5, 6, 7]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000065%';
update public.perfis set papel = 'administrador' where id = '00000000-0000-0000-0000-000000006506';
insert into public.ministerios (id, nome, descricao) values
  ('00000000-0000-0000-0000-00000065000a', 'Teste Louvor 65 A', ''),
  ('00000000-0000-0000-0000-00000065000b', 'Teste Sem Regras 65 B', '');
select public.semear_regras_louvor('00000000-0000-0000-0000-00000065000a');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000065000a', '00000000-0000-0000-0000-000000006501', 'lider'),
  ('00000000-0000-0000-0000-00000065000a', '00000000-0000-0000-0000-000000006502', 'participante'),
  ('00000000-0000-0000-0000-00000065000a', '00000000-0000-0000-0000-000000006503', 'participante'),
  ('00000000-0000-0000-0000-00000065000a', '00000000-0000-0000-0000-000000006504', 'participante'),
  ('00000000-0000-0000-0000-00000065000b', '00000000-0000-0000-0000-000000006505', 'lider');
insert into public.funcoes_ministerio (id, ministerio_id, nome) values
  ('00000000-0000-0000-0000-00000065f001', '00000000-0000-0000-0000-00000065000a', 'Vocal'),
  ('00000000-0000-0000-0000-00000065f002', '00000000-0000-0000-0000-00000065000a', 'Guitarra');
insert into public.aptidoes (funcao_id, perfil_id, tipo) values
  ('00000000-0000-0000-0000-00000065f001', '00000000-0000-0000-0000-000000006502', 'principal'),
  ('00000000-0000-0000-0000-00000065f002', '00000000-0000-0000-0000-000000006502', 'principal');
-- Dados de apoio que NÃO podem vazar
insert into public.sexos_participantes (ministerio_id, perfil_id, sexo) values
  ('00000000-0000-0000-0000-00000065000a', '00000000-0000-0000-0000-000000006502', 'feminino');
insert into public.grupos_familiares (id, ministerio_id, nome) values
  ('00000000-0000-0000-0000-00000065a001', '00000000-0000-0000-0000-00000065000a', 'Família Exemplo');
insert into public.integrantes_grupo (grupo_id, ministerio_id, perfil_id) values
  ('00000000-0000-0000-0000-00000065a001', '00000000-0000-0000-0000-00000065000a', '00000000-0000-0000-0000-000000006502'),
  ('00000000-0000-0000-0000-00000065a001', '00000000-0000-0000-0000-00000065000a', '00000000-0000-0000-0000-000000006503');
insert into public.excecoes_acumulo (id, ministerio_id, perfil_id, funcao_a, funcao_b) values
  ('00000000-0000-0000-0000-00000065d001', '00000000-0000-0000-0000-00000065000a', '00000000-0000-0000-0000-000000006502',
   '00000000-0000-0000-0000-00000065f001', '00000000-0000-0000-0000-00000065f002');
insert into public.consultas_disponibilidade (id, ministerio_id, titulo) values
  ('00000000-0000-0000-0000-00000065c001', '00000000-0000-0000-0000-00000065000a', 'Novembro');
insert into public.datas_consulta (consulta_id, ministerio_id, data) values
  ('00000000-0000-0000-0000-00000065c001', '00000000-0000-0000-0000-00000065000a', '2026-11-22');
-- Escala em RASCUNHO e uma geração com limitações
insert into public.escalas (id, ministerio_id, evento, data, horario, situacao) values
  ('00000000-0000-0000-0000-00000065e001', '00000000-0000-0000-0000-00000065000a', 'Culto', '2026-11-22', '19:00', 'rascunho');
insert into public.vagas_escala (escala_id, funcao_id, rotulo, perfil_id, ordem) values
  ('00000000-0000-0000-0000-00000065e001', '00000000-0000-0000-0000-00000065f001', 'Vocal 1', '00000000-0000-0000-0000-000000006502', 1);
insert into public.geracoes_escala (ministerio_id, consulta_id, mes, datas, evento, horario) values
  ('00000000-0000-0000-0000-00000065000a', '00000000-0000-0000-0000-00000065c001', '2026-11-01', array['2026-11-22'::date], 'Culto', '19:00');
insert into public.limitacoes_geracao (ministerio_id, data, vaga, motivo) values
  ('00000000-0000-0000-0000-00000065000a', '2026-11-22', 'Bateria', 'nenhuma pessoa apta e disponível');

-- As chamadas de ESCRITA (todas devem dar sem_permissao para quem não é gestor)
create temp table escritas (nome text, chamada text);
grant select on escritas to authenticated;
insert into escritas values
  ('definir_sexo', $$select public.definir_sexo('00000000-0000-0000-0000-00000065000a', '00000000-0000-0000-0000-000000006503', 'masculino')$$),
  ('salvar_grupo_familiar', $$select public.salvar_grupo_familiar('00000000-0000-0000-0000-00000065000a', null, 'Novo', array['00000000-0000-0000-0000-000000006503', '00000000-0000-0000-0000-000000006504']::uuid[])$$),
  ('remover_grupo_familiar', $$select public.remover_grupo_familiar('00000000-0000-0000-0000-00000065a001')$$),
  ('salvar_dependencia', $$select public.salvar_dependencia('00000000-0000-0000-0000-00000065000a', '00000000-0000-0000-0000-000000006503', '00000000-0000-0000-0000-000000006502')$$),
  ('remover_dependencia', $$select public.remover_dependencia('00000000-0000-0000-0000-00000065000a', '00000000-0000-0000-0000-000000006503', '00000000-0000-0000-0000-000000006502')$$),
  ('salvar_excecao_acumulo', $$select public.salvar_excecao_acumulo('00000000-0000-0000-0000-00000065000a', '00000000-0000-0000-0000-000000006502', '00000000-0000-0000-0000-00000065f001', '00000000-0000-0000-0000-00000065f002')$$),
  ('remover_excecao_acumulo', $$select public.remover_excecao_acumulo('00000000-0000-0000-0000-00000065d001')$$),
  ('salvar_restricoes_mes', $$select public.salvar_restricoes_mes('00000000-0000-0000-0000-00000065000a', '2026-11-01', '[]'::jsonb)$$),
  ('salvar_geracao', $$select public.salvar_geracao('00000000-0000-0000-0000-00000065000a', '00000000-0000-0000-0000-00000065c001', '{"mes":"2026-11-01","escalas":[]}'::jsonb, 'x', null::uuid, false)$$),
  ('registrar_excecao_lider', $$select public.registrar_excecao_lider('00000000-0000-0000-0000-00000065e001', '00000000-0000-0000-0000-000000006502', 'vocal3_complementar')$$);
-- As de LEITURA (devem dar null ou false)
create temp table leituras (nome text, expressao text, esperado text);
grant select on leituras to authenticated;
insert into leituras values
  ('listar_regras', $$public.listar_regras('00000000-0000-0000-0000-00000065000a')::text$$, null),
  ('listar_dados_apoio', $$public.listar_dados_apoio('00000000-0000-0000-0000-00000065000a')::text$$, null),
  ('ler_dados_louvor', $$public.ler_dados_louvor('00000000-0000-0000-0000-00000065000a', '2026-11-01')::text$$, null),
  ('ler_ultima_geracao', $$public.ler_ultima_geracao('00000000-0000-0000-0000-00000065000a')::text$$, null),
  ('avisos_da_vaga', $$public.avisos_da_vaga('00000000-0000-0000-0000-00000065e001', '00000000-0000-0000-0000-000000006503', '00000000-0000-0000-0000-00000065f001')::text$$, null),
  ('ministerio_tem_geracao', $$public.ministerio_tem_geracao('00000000-0000-0000-0000-00000065000a')::text$$, 'false');
create temp table resultados (quem text, nome text, valor text);
grant all on resultados to authenticated;

-- Para cada chamador sem acesso: as 10 escritas dão sem_permissao e as 6 leituras dão null/false
-- (3 chamadores x 16 = 48 verificações)
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006504", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok(chamada, 'P0001', 'sem_permissao', 'participante comum: ' || nome) from escritas order by nome;
do $$ declare l record; v text; begin
  for l in select * from leituras loop
    execute 'select ' || l.expressao into v;
    insert into resultados values ('comum', l.nome, coalesce(v, 'NULO'));
  end loop; end $$;
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006505", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok(chamada, 'P0001', 'sem_permissao', 'líder de outro ministério: ' || nome) from escritas order by nome;
do $$ declare l record; v text; begin
  for l in select * from leituras loop
    execute 'select ' || l.expressao into v;
    insert into resultados values ('outro_lider', l.nome, coalesce(v, 'NULO'));
  end loop; end $$;
reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006507", "role": "authenticated"}', true);
set local role authenticated;
select throws_ok(chamada, 'P0001', 'sem_permissao', 'visitante sem ministério: ' || nome) from escritas order by nome;
do $$ declare l record; v text; begin
  for l in select * from leituras loop
    execute 'select ' || l.expressao into v;
    insert into resultados values ('visitante', l.nome, coalesce(v, 'NULO'));
  end loop; end $$;
reset role;

-- As leituras devolveram nulo (ou false) para todos os que não podem
select is((select count(*)::int from resultados r join leituras l on l.nome = r.nome
            where r.valor <> coalesce(l.esperado, 'NULO')), 0, 'nenhuma leitura devolveu dado para quem não é gestor');
select is((select count(*)::int from resultados), 18, '18 leituras conferidas (3 chamadores x 6 funções)');

-- Anônimo: nem consegue executar (sem permissão na função)
set local role anon;
select throws_ok($$select public.listar_dados_apoio('00000000-0000-0000-0000-00000065000a')$$, '42501', null, 'anônimo não executa listar_dados_apoio');
select throws_ok($$select public.ler_dados_louvor('00000000-0000-0000-0000-00000065000a', '2026-11-01')$$, '42501', null, 'anônimo não executa ler_dados_louvor');
select throws_ok($$select public.salvar_geracao('00000000-0000-0000-0000-00000065000a', null, '{}'::jsonb, 'x', null::uuid, false)$$, '42501', null, 'anônimo não executa salvar_geracao');
reset role;

-- Nada do que já existia expõe sexo, grupo, dependência ou exceção; rascunho segue invisível ao participante
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006504", "role": "authenticated"}', true);
set local role authenticated;
select is((select count(*)::int from public.listar_participantes('00000000-0000-0000-0000-00000065000a') r
            where to_jsonb(r)::text ~* '(sexo|feminino|masculino|grupo|depend)'), 0, 'listar_participantes não traz sexo nem vínculos');
select is(public.ler_escala('00000000-0000-0000-0000-00000065e001'), null, 'a escala em rascunho gerada não aparece para o participante comum');
reset role;

-- O administrador acessa tudo
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006506", "role": "authenticated"}', true);
set local role authenticated;
select is(jsonb_array_length(public.listar_regras('00000000-0000-0000-0000-00000065000a')), 12, 'administrador lê as regras');
select isnt(public.listar_dados_apoio('00000000-0000-0000-0000-00000065000a'), null, 'administrador lê os dados de apoio');
select isnt(public.ler_dados_louvor('00000000-0000-0000-0000-00000065000a', '2026-11-01'), null, 'administrador lê o retrato do mês');
select is(jsonb_array_length(public.ler_ultima_geracao('00000000-0000-0000-0000-00000065000a') -> 'limitacoes'), 1, 'administrador lê a última geração');
select is(public.ministerio_tem_geracao('00000000-0000-0000-0000-00000065000a'), true, 'administrador vê o atalho do Louvor');
select lives_ok($$select public.definir_sexo('00000000-0000-0000-0000-00000065000a', '00000000-0000-0000-0000-000000006503', 'masculino')$$, 'administrador grava dados de apoio');
reset role;

-- O líder do Louvor também (confirma que a barreira é só para quem não é gestor)
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000006501", "role": "authenticated"}', true);
set local role authenticated;
select isnt(public.ler_dados_louvor('00000000-0000-0000-0000-00000065000a', '2026-11-01'), null, 'o líder do Louvor lê o retrato do mês');
select is(public.ler_escala('00000000-0000-0000-0000-00000065e001') is not null, true, 'e vê a escala em rascunho');
reset role;

select * from finish();
rollback;
