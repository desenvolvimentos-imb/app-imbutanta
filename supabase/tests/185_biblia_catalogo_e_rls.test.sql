-- 030 / T008 e T016: catálogo estrutural da Bíblia (biblia_catalogos): formato da estrutura, restrições, RLS, privilégios e imutabilidade da revisão
-- publicada. Só dados fictícios; nenhum texto bíblico. Rodar com a suíte de banco (npm run test:db).
begin;
create extension if not exists pgtap with schema extensions;
select plan(34);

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

-- Estrutura fictícia válida (1 livro, 2 capítulos).
create function pg_temp.est() returns jsonb language sql as $$
  select '{"esquema": 1, "livros": [{"livro": "livro-a", "capitulos": [{"capitulo": 1, "numeros": [1, 2, 3]}, {"capitulo": 2, "numeros": [1, 2]}]}]}'::jsonb
$$;
create function pg_temp.valida(p jsonb) returns boolean language sql as $$ select public.biblia_estrutura_valida(p) $$;

-- A migração não insere versão alguma.
select is((select array_agg(versao) from public.biblia_catalogos), array['blivre-2018-tr'], 'as migrações publicam só a BLIVRE TR (ADR 0043)');

-- Formato da estrutura.
select ok(pg_temp.valida(pg_temp.est()), 'estrutura válida é aceita');
select ok(not pg_temp.valida(null), 'nula é recusada');
select ok(not pg_temp.valida('[]'::jsonb), 'não-objeto é recusado');
select ok(not pg_temp.valida('{"esquema": 2, "livros": [{"livro": "a", "capitulos": [{"capitulo": 1, "numeros": [1]}]}]}'::jsonb), 'esquema diferente de 1 é recusado');
select ok(not pg_temp.valida('{"esquema": 1, "livros": []}'::jsonb), 'sem livros é recusado');
select ok(not pg_temp.valida(pg_temp.est() || '{"texto": "x"}'::jsonb), 'chave extra na raiz é recusada');
select ok(not pg_temp.valida('{"esquema": 1, "livros": [{"livro": "a", "capitulos": [{"capitulo": 1, "numeros": [1], "texto": "x"}]}]}'::jsonb), 'campo de texto no capítulo é recusado');
select ok(not pg_temp.valida('{"esquema": 1, "livros": [{"livro": "Livro_A", "capitulos": [{"capitulo": 1, "numeros": [1]}]}]}'::jsonb), 'id de livro fora do kebab-case é recusado');
select ok(not pg_temp.valida('{"esquema": 1, "livros": [{"livro": "a", "capitulos": [{"capitulo": 1, "numeros": [1]}]}, {"livro": "a", "capitulos": [{"capitulo": 1, "numeros": [1]}]}]}'::jsonb), 'livro repetido é recusado');
select ok(not pg_temp.valida('{"esquema": 1, "livros": [{"livro": "a", "capitulos": [{"capitulo": 1, "numeros": [1]}, {"capitulo": 1, "numeros": [1]}]}]}'::jsonb), 'capítulo repetido é recusado');
select ok(not pg_temp.valida('{"esquema": 1, "livros": [{"livro": "a", "capitulos": [{"capitulo": 0, "numeros": [1]}]}]}'::jsonb), 'capítulo 0 é recusado');
select ok(not pg_temp.valida('{"esquema": 1, "livros": [{"livro": "a", "capitulos": [{"capitulo": 1, "numeros": [1, 1]}]}]}'::jsonb), 'número repetido é recusado');
select ok(not pg_temp.valida('{"esquema": 1, "livros": [{"livro": "a", "capitulos": [{"capitulo": 1, "numeros": []}]}]}'::jsonb), 'capítulo sem números é recusado');
select ok(not pg_temp.valida('{"esquema": 1, "livros": [{"livro": "a", "capitulos": [{"capitulo": 1, "numeros": [1000]}]}]}'::jsonb), 'número acima de 999 é recusado');
select ok(not pg_temp.valida('{"esquema": 1, "livros": [{"livro": "a", "capitulos": [{"capitulo": 1, "numeros": ["1"]}]}]}'::jsonb), 'número como texto é recusado');

-- Massa: v-pub (publicada), v-rasc (rascunho), v-pub revisão antiga não publicada.
insert into public.biblia_catalogos (versao, revisao, nome, edicao, variante, licenca, fonte, verificado_em, atribuicao, estrutura, publicada)
values ('versao-pub',  'r1', 'Versão fictícia publicada', 'Ed', 'Var', 'Lic', 'Fonte', '2026-12-01', 'Atrib', pg_temp.est(), true),
       ('versao-pub',  'r0', 'Versão fictícia antiga',    'Ed', 'Var', 'Lic', 'Fonte', '2026-11-01', 'Atrib', pg_temp.est(), false),
       ('versao-rasc', 'r1', 'Versão fictícia rascunho',  'Ed', 'Var', 'Lic', 'Fonte', '2026-12-01', 'Atrib', pg_temp.est(), false);

-- Restrições da tabela (como dono do banco).
select throws_ok($$insert into public.biblia_catalogos (versao, revisao, nome, edicao, variante, licenca, fonte, verificado_em, atribuicao, estrutura)
  values ('x', 'r1', 'N', 'E', 'V', 'L', 'F', '2026-12-01', 'A', '{"esquema": 1, "livros": []}')$$, '23514', null, 'estrutura inválida não entra na tabela');
select throws_ok($$insert into public.biblia_catalogos (versao, revisao, nome, edicao, variante, licenca, fonte, verificado_em, atribuicao, estrutura)
  values ('Versao Ruim', 'r1', 'N', 'E', 'V', 'L', 'F', '2026-12-01', 'A', '{"esquema": 1, "livros": [{"livro": "a", "capitulos": [{"capitulo": 1, "numeros": [1]}]}]}')$$, '23514', null, 'id de versão fora do kebab-case é recusado');
select throws_ok($$insert into public.biblia_catalogos (versao, revisao, nome, edicao, variante, licenca, fonte, verificado_em, atribuicao, estrutura)
  values ('y', 'r1', '  ', 'E', 'V', 'L', 'F', '2026-12-01', 'A', '{"esquema": 1, "livros": [{"livro": "a", "capitulos": [{"capitulo": 1, "numeros": [1]}]}]}')$$, '23514', null, 'metadado em branco é recusado');
select throws_ok($$update public.biblia_catalogos set publicada = true where versao = 'versao-pub' and revisao = 'r0'$$, '23505', null, 'só uma revisão publicada por versão');

-- Leitura por papel: só publicadas.
select is(pg_temp.papel('anon', 'select count(*)::text from public.biblia_catalogos'), 'ok:2', 'anônimo lê só a versão publicada');
select is(pg_temp.papel('anon', $$select count(*)::text from public.biblia_catalogos where versao = 'versao-rasc'$$), 'ok:0', 'rascunho é invisível ao anônimo');
select is(pg_temp.exec('PX', 'select count(*)::text from public.biblia_catalogos'), 'ok:2', 'pessoa autenticada lê só a versão publicada');
select is(pg_temp.exec('ADM', 'select count(*)::text from public.biblia_catalogos'), 'ok:2', 'administrador também não vê rascunho');
select is(pg_temp.exec('PX', $$select count(*)::text from public.biblia_catalogos where not publicada$$), 'ok:0', 'nenhuma revisão não publicada chega à API');

-- Escrita pela API é negada, para todos os papéis.
select is(pg_temp.papel('anon', $$insert into public.biblia_catalogos (versao, revisao, nome, edicao, variante, licenca, fonte, verificado_em, atribuicao, estrutura)
  values ('z', 'r1', 'N', 'E', 'V', 'L', 'F', '2026-12-01', 'A', '{"esquema": 1, "livros": [{"livro": "a", "capitulos": [{"capitulo": 1, "numeros": [1]}]}]}')$$), 'negado_banco', 'anônimo não escreve');
select is(pg_temp.exec('ADM', $$update public.biblia_catalogos set nome = 'Outro'$$), 'negado_banco', 'administrador não altera o catálogo');
select is(pg_temp.exec('PX', 'delete from public.biblia_catalogos'), 'negado_banco', 'pessoa autenticada não apaga');
select is(pg_temp.papel('service_role', $$update public.biblia_catalogos set nome = 'Outro'$$), 'negado_banco', 'service_role não altera o catálogo');
select is(pg_temp.exec('PX', 'select public.biblia_estrutura_valida(null)::text'), 'negado_banco', 'a função de validação não é chamável pela API');

-- Imutabilidade da revisão publicada (vale para o dono do banco).
select throws_ok($$update public.biblia_catalogos set estrutura = '{"esquema": 1, "livros": [{"livro": "b", "capitulos": [{"capitulo": 1, "numeros": [1]}]}]}' where versao = 'versao-pub' and revisao = 'r1'$$,
  'P0001', 'catalogo_publicado_imutavel', 'estrutura publicada não muda');
select throws_ok($$update public.biblia_catalogos set revisao = 'r9' where versao = 'versao-pub' and revisao = 'r1'$$,
  'P0001', 'catalogo_publicado_imutavel', 'identidade da revisão publicada não muda');
select throws_ok($$delete from public.biblia_catalogos where versao = 'versao-pub' and revisao = 'r1'$$,
  'P0001', 'catalogo_publicado_imutavel', 'revisão publicada não é apagada');
select lives_ok($$update public.biblia_catalogos set estrutura = '{"esquema": 1, "livros": [{"livro": "b", "capitulos": [{"capitulo": 1, "numeros": [1]}]}]}' where versao = 'versao-rasc'$$,
  'rascunho ainda pode ter a estrutura corrigida');

select * from finish();
rollback;
