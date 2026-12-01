-- 006 (T026): versões das regras do Louvor. As regras da 005 viram a versão 1 (publicada, vigente);
-- numeração, uma única versão em edição, imutabilidade das publicadas, regras essenciais, unicidade do
-- código por versão, semeadura idempotente, exclusão de conta (LGPD) e acesso fechado às tabelas.
begin;
create extension if not exists pgtap with schema extensions;
select plan(29);

-- ===== O Louvor do seed (criado depois das migrações) já recebeu a versão 1 =====
select is((select count(*)::int from public.versoes_regras where ministerio_id = '22222222-2222-2222-2222-222222222201'),
          1, 'o Louvor do seed tem exatamente uma versão');
select is((select numero from public.versoes_regras where ministerio_id = '22222222-2222-2222-2222-222222222201'),
          1, 'e ela é a versão 1');
select ok((select publicada_em is not null and nota = 'Regras iniciais' and publicada_por is null
             from public.versoes_regras where ministerio_id = '22222222-2222-2222-2222-222222222201'),
          'publicada, com a nota "Regras iniciais" e sem autor');
select is((select count(*)::int from public.regras_ministerio r
             join public.versoes_regras v on v.id = r.versao_id
            where v.ministerio_id = '22222222-2222-2222-2222-222222222201' and v.numero = 1),
          12, 'a versão 1 tem as 12 regras padrão');
select is((select array_agg(r.codigo order by r.codigo) from public.regras_ministerio r
            where r.ministerio_id = '22222222-2222-2222-2222-222222222201' and r.essencial),
          array['composicao_vocal','dependencia_pessoas','elegibilidade','ordem_de_conflito','uma_funcao_por_culto'],
          'as 5 regras essenciais estão marcadas');
select is((select count(*)::int from public.regras_ministerio where ministerio_id = '22222222-2222-2222-2222-222222222201' and observacao is not null),
          0, 'nenhuma regra padrão tem observação (e nenhuma traz dado de pessoa)');

-- ===== Imutabilidade das versões publicadas =====
select throws_ok($$update public.regras_ministerio set revisao = revisao + 1 where ministerio_id = '22222222-2222-2222-2222-222222222201' and codigo = 'limite_mensal'$$,
                 'P0001', 'versao_publicada', 'alterar regra de versão publicada é recusado');
select throws_ok($$delete from public.regras_ministerio where ministerio_id = '22222222-2222-2222-2222-222222222201' and codigo = 'limite_mensal'$$,
                 'P0001', 'versao_publicada', 'apagar regra de versão publicada é recusado');
select throws_ok($$insert into public.regras_ministerio (ministerio_id, versao_id, codigo, tipo, classificacao, parametros)
                    select ministerio_id, id, 'nova_regra', 'afinidade_familiar', 'preferencia', '{"mesmo_culto":true}'::jsonb
                      from public.versoes_regras where ministerio_id = '22222222-2222-2222-2222-222222222201'$$,
                 'P0001', 'versao_publicada', 'inserir regra em versão publicada é recusado');

-- ===== Versões em edição: uma só por ministério; número e data andam juntos =====
insert into public.versoes_regras (id, ministerio_id, base_numero) values
  ('00000000-0000-0000-0000-00000067e001', '22222222-2222-2222-2222-222222222201', 1);
select throws_ok($$insert into public.versoes_regras (ministerio_id, base_numero) values ('22222222-2222-2222-2222-222222222201', 1)$$,
                 '23505', null, 'duas versões em edição no mesmo ministério: recusado');
select throws_ok($$insert into public.versoes_regras (ministerio_id, numero) values ('22222222-2222-2222-2222-222222222201', 7)$$,
                 '23514', null, 'número sem data de publicação: recusado');
select throws_ok($$insert into public.versoes_regras (ministerio_id, numero, publicada_em) values ('22222222-2222-2222-2222-222222222201', 1, now())$$,
                 '23505', null, 'número repetido no ministério: recusado');
select throws_ok($$insert into public.versoes_regras (ministerio_id, numero, publicada_em, nota) values ('22222222-2222-2222-2222-222222222201', 2, now(), repeat('x', 301))$$,
                 '23514', null, 'nota com mais de 300 caracteres: recusada');

-- ===== Regras da versão em edição: código único POR VERSÃO, essencial não desativa =====
insert into public.regras_ministerio (ministerio_id, versao_id, codigo, tipo, classificacao, parametros, essencial) values
  ('22222222-2222-2222-2222-222222222201', '00000000-0000-0000-0000-00000067e001', 'elegibilidade', 'elegibilidade', 'obrigatoria',
   '{"somente_resposta":"disponivel","exigir_participante_ativo":true,"exigir_aptidao":true}'::jsonb, true);
select ok(true, 'o mesmo código existe em duas versões (a 1 e a edição)');
select throws_ok($$insert into public.regras_ministerio (ministerio_id, versao_id, codigo, tipo, classificacao, parametros)
                    values ('22222222-2222-2222-2222-222222222201', '00000000-0000-0000-0000-00000067e001', 'elegibilidade', 'elegibilidade', 'obrigatoria', '{}'::jsonb)$$,
                 '23505', null, 'código repetido na mesma versão: recusado');
select throws_ok($$update public.regras_ministerio set ativa = false where versao_id = '00000000-0000-0000-0000-00000067e001' and codigo = 'elegibilidade'$$,
                 '23514', null, 'o banco impede desativar uma regra essencial');
select throws_ok($$insert into public.regras_ministerio (ministerio_id, versao_id, codigo, tipo, classificacao, parametros)
                    values ('22222222-2222-2222-2222-222222222201', '00000000-0000-0000-0000-00000067e001', 'Limite 2', 'limite_participacoes', 'obrigatoria', '{}'::jsonb)$$,
                 '23514', null, 'código fora do formato (letras minúsculas, números e sublinhado): recusado');
select throws_ok($$insert into public.regras_ministerio (ministerio_id, versao_id, codigo, tipo, classificacao, parametros, observacao)
                    values ('22222222-2222-2222-2222-222222222201', '00000000-0000-0000-0000-00000067e001', 'outra_regra', 'afinidade_familiar', 'preferencia', '{}'::jsonb, repeat('x', 501))$$,
                 '23514', null, 'observação com mais de 500 caracteres: recusada');
select throws_ok($$insert into public.regras_ministerio (ministerio_id, versao_id, codigo, tipo, classificacao, parametros)
                    values ('22222222-2222-2222-2222-222222222202', '00000000-0000-0000-0000-00000067e001', 'regra_x', 'afinidade_familiar', 'preferencia', '{}'::jsonb)$$,
                 '23503', null, 'a regra só entra em versão do MESMO ministério (chave composta)');

-- A edição pode ser apagada junto com as regras (descartar), a versão 1 continua
delete from public.regras_ministerio where versao_id = '00000000-0000-0000-0000-00000067e001';
delete from public.versoes_regras where id = '00000000-0000-0000-0000-00000067e001';
select is((select count(*)::int from public.versoes_regras where ministerio_id = '22222222-2222-2222-2222-222222222201'),
          1, 'descartar a edição não toca a versão 1');

-- ===== Semeadura: cria a versão 1 completa, sem violar o gatilho, e é idempotente =====
update public.ministerios set ativo = false, desativado_em = now() where id = '22222222-2222-2222-2222-222222222201';
insert into public.ministerios (id, nome, descricao) values ('00000000-0000-0000-0000-00000067000a', 'Louvor', '');
select is((select count(*)::int from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000067000a' and numero = 1),
          1, 'criar o ministério "Louvor" cria a versão 1 pelo gatilho');
select is((select count(*)::int from public.regras_ministerio where ministerio_id = '00000000-0000-0000-0000-00000067000a'),
          12, 'com as 12 regras padrão');
select public.semear_regras_louvor('00000000-0000-0000-0000-00000067000a');
select is((select count(*)::int from public.versoes_regras where ministerio_id = '00000000-0000-0000-0000-00000067000a'),
          1, 'semear de novo não cria outra versão (idempotente)');

-- ===== LGPD: excluir a conta de quem criou ou publicou mantém a versão e zera o autor =====
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
values ('00000000-0000-0000-0000-000000006799', 'autor.67@exemplo.com', now(), '{"nome":"Autor 67"}'::jsonb, 'authenticated', 'authenticated');
insert into public.versoes_regras (id, ministerio_id, numero, publicada_em, publicada_por, criada_por, nota)
values ('00000000-0000-0000-0000-00000067e002', '00000000-0000-0000-0000-00000067000a', 2, now(),
        '00000000-0000-0000-0000-000000006799', '00000000-0000-0000-0000-000000006799', 'Teste de exclusão de conta');
delete from auth.users where id = '00000000-0000-0000-0000-000000006799';
select is((select count(*)::int from public.versoes_regras where id = '00000000-0000-0000-0000-00000067e002'),
          1, 'excluir a conta de quem publicou mantém a versão');
select ok((select publicada_por is null and criada_por is null from public.versoes_regras where id = '00000000-0000-0000-0000-00000067e002'),
          'e zera quem criou e quem publicou');

-- ===== Acesso fechado e ligação com a geração =====
select ok((select relrowsecurity from pg_class where oid = 'public.versoes_regras'::regclass), 'versoes_regras com RLS ligada');
select is((select count(*)::int from pg_policies where schemaname = 'public' and tablename = 'versoes_regras'),
          0, 'e sem nenhuma política (nada passa pela API de tabelas)');
select ok(not has_table_privilege('authenticated', 'public.versoes_regras', 'select')
          and not has_table_privilege('anon', 'public.versoes_regras', 'select'), 'sem privilégio de leitura para authenticated e anon');
select has_column('public', 'geracoes_escala', 'versao_regras_id', 'a geração guarda a versão das regras usada');

select * from finish();
rollback;
