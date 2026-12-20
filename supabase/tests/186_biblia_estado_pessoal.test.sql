-- 030 / T009: estado pessoal da Bíblia (biblia_estado_pessoal e biblia_marcacoes): restrições, RLS (só os próprios dados), privilégios e escrita direta negada
-- a todos os papéis, ausência de gatilhos. Só dados fictícios; nenhum texto bíblico. Escritos sem rodar o banco; execução pendente (npm run test:db).
begin;
create extension if not exists pgtap with schema extensions;
select plan(39);

\ir fixtures/relatorios_massa.inc

-- Executa um comando como anon ou service_role (os atores do fixture cobrem authenticated). Devolve 'ok:<valor>', 'negado_banco' (42501) ou a mensagem.
create function pg_temp.papel(p_papel text, p_sql text) returns text language plpgsql as $$
declare
  v text;
begin
  reset role;
  perform set_config('request.jwt.claims', json_build_object('role', p_papel)::text, true);
  execute format('set local role %I', p_papel);
  begin
    execute p_sql into v;
    v := 'ok:' || coalesce(v, '');
  exception when others then
    v := case when sqlstate = '42501' then 'negado_banco' else sqlerrm end;
  end;
  reset role;
  return v;
end $$;

-- Massa fictícia (como dono do banco): PX com versão padrão, posição e duas marcações (uma é tombstone); LX só com uma marcação.
insert into public.biblia_estado_pessoal (pessoa_id, revisao, versao_padrao, preferencia_momento, preferencia_sequencia, preferencia_operacao,
                                          posicao_versao, posicao_livro, posicao_capitulo, posicao_momento, posicao_sequencia, posicao_operacao)
values (pg_temp.ator('PX'), 3, 'versao-ficticia', '2026-12-10 12:00+00', 1, '00000000-0000-0000-0000-0000000f0001',
        'versao-ficticia', 'livro-a', 2, '2026-12-10 12:01+00', 2, '00000000-0000-0000-0000-0000000f0002');
insert into public.biblia_estado_pessoal (pessoa_id, revisao) values (pg_temp.ator('LX'), 1);
insert into public.biblia_marcacoes (pessoa_id, versao, livro, capitulo, versiculo, marcada, momento, sequencia, operacao_id, revisao) values
  (pg_temp.ator('PX'), 'versao-ficticia', 'livro-a', 1, 1, true,  '2026-12-10 12:02+00', 3, '00000000-0000-0000-0000-0000000f0003', 2),
  (pg_temp.ator('PX'), 'versao-ficticia', 'livro-a', 1, 2, false, '2026-12-10 12:03+00', 4, '00000000-0000-0000-0000-0000000f0004', 3),
  (pg_temp.ator('LX'), 'versao-ficticia', 'livro-a', 1, 1, true,  '2026-12-10 12:04+00', 1, '00000000-0000-0000-0000-0000000f0005', 1);

-- Estrutura: RLS ligada, índice de sincronização, sem gatilhos e sem coluna de texto bíblico.
select ok((select relrowsecurity from pg_class where oid = 'public.biblia_estado_pessoal'::regclass), 'RLS ligada em biblia_estado_pessoal');
select ok((select relrowsecurity from pg_class where oid = 'public.biblia_marcacoes'::regclass), 'RLS ligada em biblia_marcacoes');
select is((select count(*) from pg_trigger where tgrelid in ('public.biblia_estado_pessoal'::regclass, 'public.biblia_marcacoes'::regclass) and not tgisinternal), 0::bigint,
  'nenhum gatilho (histórico, log ou telemetria) nas duas tabelas');
select is((select count(*) from pg_indexes where schemaname = 'public' and tablename = 'biblia_marcacoes' and indexname = 'biblia_marcacoes_sincronizar'), 1::bigint,
  'índice de sincronização por revisão existe');
select is((select count(*) from information_schema.columns where table_schema = 'public' and table_name in ('biblia_estado_pessoal', 'biblia_marcacoes')
            and column_name ~ 'texto|conteudo|anotacao'), 0::bigint, 'nenhuma coluna guarda texto bíblico ou anotação');
select is((select count(*) from public.historico_atividades where tipo_item ilike '%biblia%' or area ilike '%biblia%'), 0::bigint, 'a massa não gerou registro no histórico de atividades');

-- Privilégios (catálogo): ninguém da API escreve; só authenticated lê.
select is((select string_agg(p, ',' order by p) from (select r || ':' || t as p from unnest(array['anon', 'authenticated', 'service_role']) r,
            unnest(array['public.biblia_estado_pessoal', 'public.biblia_marcacoes']) t,
            unnest(array['INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) priv where has_table_privilege(r, t, priv)) x), null,
  'anon, authenticated e service_role não têm INSERT/UPDATE/DELETE/TRUNCATE');
select ok(has_table_privilege('authenticated', 'public.biblia_estado_pessoal', 'SELECT') and has_table_privilege('authenticated', 'public.biblia_marcacoes', 'SELECT'),
  'authenticated lê (restrito pela RLS)');
select ok(not has_table_privilege('anon', 'public.biblia_estado_pessoal', 'SELECT') and not has_table_privilege('anon', 'public.biblia_marcacoes', 'SELECT'),
  'anon não lê');
select ok(not has_table_privilege('service_role', 'public.biblia_estado_pessoal', 'SELECT') and not has_table_privilege('service_role', 'public.biblia_marcacoes', 'SELECT'),
  'service_role não lê dado pessoal');

-- Restrições (como dono do banco).
select throws_ok($$insert into public.biblia_estado_pessoal (pessoa_id, versao_padrao) values (pg_temp.ator('PY'), 'versao-ficticia')$$, '23514', null,
  'versão padrão sem relógio da preferência é recusada');
select throws_ok($$insert into public.biblia_estado_pessoal (pessoa_id, preferencia_momento, preferencia_sequencia, preferencia_operacao)
  values (pg_temp.ator('PY'), now(), 1, '00000000-0000-0000-0000-0000000f0010')$$, '23514', null, 'relógio da preferência sem versão padrão é recusado');
select throws_ok($$insert into public.biblia_estado_pessoal (pessoa_id, posicao_versao, posicao_livro, posicao_capitulo)
  values (pg_temp.ator('PY'), 'versao-ficticia', 'livro-a', 1)$$, '23514', null, 'posição sem relógio próprio é recusada');
select throws_ok($$insert into public.biblia_estado_pessoal (pessoa_id, posicao_versao, posicao_momento, posicao_sequencia, posicao_operacao)
  values (pg_temp.ator('PY'), 'versao-ficticia', now(), 1, '00000000-0000-0000-0000-0000000f0011')$$, '23514', null, 'posição incompleta é recusada');
select throws_ok($$insert into public.biblia_estado_pessoal (pessoa_id, posicao_versao, posicao_livro, posicao_capitulo, posicao_momento, posicao_sequencia, posicao_operacao)
  values (pg_temp.ator('PY'), 'versao-ficticia', 'livro-a', 0, now(), 1, '00000000-0000-0000-0000-0000000f0012')$$, '23514', null, 'capítulo 0 na posição é recusado');
select throws_ok($$insert into public.biblia_estado_pessoal (pessoa_id, revisao) values (pg_temp.ator('PY'), -1)$$, '23514', null, 'revisão negativa é recusada');
select throws_ok($$insert into public.biblia_estado_pessoal (pessoa_id, versao_padrao, preferencia_momento, preferencia_sequencia, preferencia_operacao)
  values (pg_temp.ator('PY'), 'Versao Ruim', now(), 1, '00000000-0000-0000-0000-0000000f0013')$$, '23514', null, 'versão fora do kebab-case é recusada');
select throws_ok($$insert into public.biblia_estado_pessoal (pessoa_id) values ('00000000-0000-0000-0000-00000000ffff')$$, '23503', null, 'pessoa inexistente é recusada');
select throws_ok($$insert into public.biblia_marcacoes (pessoa_id, versao, livro, capitulo, versiculo, marcada, momento, sequencia, operacao_id, revisao)
  values (pg_temp.ator('PY'), 'versao-ficticia', 'livro-a', 1, 1, true, now(), 1, '00000000-0000-0000-0000-0000000f0014', 1)$$, '23503', null,
  'marcação sem a linha de estado da pessoa é recusada');
select throws_ok($$insert into public.biblia_marcacoes (pessoa_id, versao, livro, capitulo, versiculo, marcada, momento, sequencia, operacao_id, revisao)
  values (pg_temp.ator('PX'), 'versao-ficticia', 'livro-a', 1, 1, true, now(), 1, '00000000-0000-0000-0000-0000000f0015', 4)$$, '23505', null,
  'a mesma pessoa/versão/livro/capítulo/versículo não repete');
select throws_ok($$insert into public.biblia_marcacoes (pessoa_id, versao, livro, capitulo, versiculo, marcada, momento, sequencia, operacao_id, revisao)
  values (pg_temp.ator('PX'), 'versao-ficticia', 'livro-a', 1, 1000, true, now(), 1, '00000000-0000-0000-0000-0000000f0016', 4)$$, '23514', null, 'versículo acima de 999 é recusado');
select throws_ok($$insert into public.biblia_marcacoes (pessoa_id, versao, livro, capitulo, versiculo, marcada, momento, sequencia, operacao_id, revisao)
  values (pg_temp.ator('PX'), 'versao-ficticia', 'Livro A', 1, 3, true, now(), 1, '00000000-0000-0000-0000-0000000f0017', 4)$$, '23514', null, 'livro fora do kebab-case é recusado');
select throws_ok($$insert into public.biblia_marcacoes (pessoa_id, versao, livro, capitulo, versiculo, marcada, momento, sequencia, operacao_id, revisao)
  values (pg_temp.ator('PX'), 'versao-ficticia', 'livro-a', 1, 3, true, now(), -1, '00000000-0000-0000-0000-0000000f0018', 4)$$, '23514', null, 'sequência negativa é recusada');
select throws_ok($$insert into public.biblia_marcacoes (pessoa_id, versao, livro, capitulo, versiculo, marcada, momento, sequencia, operacao_id, revisao)
  values (pg_temp.ator('PX'), 'versao-ficticia', 'livro-a', 1, 3, true, now(), 1, '00000000-0000-0000-0000-0000000f0019', 0)$$, '23514', null, 'revisão da marcação começa em 1');

-- Leitura: cada pessoa vê só o que é seu; liderança, administração, anônimo e service_role não leem dado alheio.
select is(pg_temp.exec('PX', 'select count(*)::text from public.biblia_marcacoes'), 'ok:2', 'PX lê as duas marcações próprias (a desmarcação retida inclusive)');
select is(pg_temp.exec('PX', 'select count(*)::text from public.biblia_marcacoes where marcada = false'), 'ok:1', 'PX lê o próprio tombstone');
select is(pg_temp.exec('PX', 'select count(*)::text from public.biblia_estado_pessoal'), 'ok:1', 'PX lê só a própria linha de estado');
select is(pg_temp.exec('LX', 'select count(*)::text from public.biblia_marcacoes'), 'ok:1', 'LX (líder) lê só a própria marcação, não as de PX');
select is(pg_temp.exec('LX', $$select count(*)::text from public.biblia_estado_pessoal where pessoa_id = pg_temp.ator('PX')$$), 'ok:0', 'líder não lê o estado de outra pessoa pelo identificador');
select is(pg_temp.exec('ADM', 'select count(*)::text from public.biblia_marcacoes'), 'ok:0', 'administrador não lê marcações de ninguém');
select is(pg_temp.exec('ADM', 'select count(*)::text from public.biblia_estado_pessoal'), 'ok:0', 'administrador não lê o estado de ninguém');
select is(pg_temp.papel('anon', 'select count(*)::text from public.biblia_marcacoes'), 'negado_banco', 'anônimo não lê marcações');
select is(pg_temp.papel('anon', 'select count(*)::text from public.biblia_estado_pessoal'), 'negado_banco', 'anônimo não lê o estado');
select is(pg_temp.papel('service_role', 'select count(*)::text from public.biblia_marcacoes'), 'negado_banco', 'service_role não lê marcações');

-- Escrita direta negada, para todos os papéis, inclusive sobre a própria linha.
select is(pg_temp.exec('PX', $$insert into public.biblia_marcacoes (pessoa_id, versao, livro, capitulo, versiculo, marcada, momento, sequencia, operacao_id, revisao)
  values (pg_temp.ator('PX'), 'versao-ficticia', 'livro-a', 1, 3, true, now(), 1, '00000000-0000-0000-0000-0000000f0020', 4)$$), 'negado_banco', 'PX não insere marcação direto');
select is(pg_temp.exec('PX', 'update public.biblia_marcacoes set marcada = true'), 'negado_banco', 'PX não altera marcação direto');
select is(pg_temp.exec('PX', 'delete from public.biblia_estado_pessoal'), 'negado_banco', 'PX não apaga o próprio estado direto (só pela RPC de limpeza)');
select is(pg_temp.exec('ADM', $$update public.biblia_estado_pessoal set revisao = 99$$), 'negado_banco', 'administrador não altera estado de ninguém');
select is(pg_temp.papel('service_role', $$update public.biblia_marcacoes set marcada = false$$), 'negado_banco', 'service_role não altera marcações');

select * from finish();
rollback;
