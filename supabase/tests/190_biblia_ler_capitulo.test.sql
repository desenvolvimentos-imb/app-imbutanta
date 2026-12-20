-- 030 / T071: `biblia_ler_capitulo` lê UM capítulo da tabela privada, só para quem está autenticado. Dados e "texto" 100% fictícios (marcador TESTE).
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

\ir fixtures/relatorios_massa.inc

create function pg_temp.anon(p_sql text) returns text language plpgsql as $$
declare v text;
begin
  reset role;
  perform set_config('request.jwt.claims', '{"role": "anon"}', true);
  set local role anon;
  begin execute p_sql into v; v := 'ok:' || coalesce(v, '');
  exception when others then v := case when sqlstate = '42501' then 'negado_banco' else sqlerrm end;
  end;
  reset role;
  return v;
end $$;

insert into public.biblia_catalogos (versao, revisao, nome, edicao, variante, licenca, fonte, verificado_em, atribuicao, estrutura, publicada) values
  ('versao-ficticia', 'r1', 'Versão fictícia', 'Ed', 'Var', 'Lic fictícia', 'Fonte fictícia', '2026-12-01', 'Atribuição fictícia',
   '{"esquema": 1, "livros": [{"livro": "livro-a", "capitulos": [{"capitulo": 1, "numeros": [1, 2]}, {"capitulo": 2, "numeros": [1]}]}]}'::jsonb, true),
  ('versao-rascunho', 'r1', 'Rascunho', 'Ed', 'Var', 'Lic', 'Fonte', '2026-12-01', 'Atrib',
   '{"esquema": 1, "livros": [{"livro": "livro-a", "capitulos": [{"capitulo": 1, "numeros": [1]}]}]}'::jsonb, false);
insert into public.biblia_versiculos (versao, revisao, livro, capitulo, numero, texto) values
  ('versao-ficticia', 'r1', 'livro-a', 1, 2, 'TESTE segundo'),
  ('versao-ficticia', 'r1', 'livro-a', 1, 1, 'TESTE primeiro'),
  ('versao-rascunho', 'r1', 'livro-a', 1, 1, 'TESTE rascunho');
-- capítulo 2 está na estrutura publicada, mas sem texto importado.

select ok(has_function_privilege('authenticated', 'public.biblia_ler_capitulo(text,text,integer)', 'execute')
      and not has_function_privilege('anon', 'public.biblia_ler_capitulo(text,text,integer)', 'execute')
      and not has_function_privilege('service_role', 'public.biblia_ler_capitulo(text,text,integer)', 'execute'), 'só authenticated executa');
select ok((select prosecdef from pg_proc where proname = 'biblia_ler_capitulo' and pronamespace = 'public'::regnamespace), 'SECURITY DEFINER');
select is(pg_temp.exec('PX', $$select (public.biblia_ler_capitulo('versao-ficticia', 'livro-a', 1) -> 'unidades' -> 0 ->> 'texto')$$), 'ok:TESTE primeiro', 'devolve o capítulo, em ordem de versículo');
select is(pg_temp.exec('PX', $$select jsonb_array_length(public.biblia_ler_capitulo('versao-ficticia', 'livro-a', 1) -> 'unidades')::text$$), 'ok:2', 'todas as unidades do capítulo');
select is(pg_temp.exec('PX', $$select (public.biblia_ler_capitulo('versao-ficticia', 'livro-a', 1) ->> 'atribuicao')$$), 'ok:Atribuição fictícia', 'traz a atribuição da revisão publicada');
select is(pg_temp.exec('LX', $$select (public.biblia_ler_capitulo('versao-ficticia', 'livro-a', 1) ->> 'capitulo')$$), 'ok:1', 'qualquer pessoa autenticada lê, inclusive conta recusada');
select is(pg_temp.exec('ADM', $$select (public.biblia_ler_capitulo('versao-ficticia', 'livro-a', 1) ->> 'capitulo')$$), 'ok:1', 'administrador lê como qualquer pessoa');
select is(pg_temp.anon($$select public.biblia_ler_capitulo('versao-ficticia', 'livro-a', 1)::text$$), 'negado_banco', 'anônimo negado no banco');
select is(pg_temp.exec('PX', $$select public.biblia_ler_capitulo('versao-rascunho', 'livro-a', 1)::text$$), 'versao_indisponivel', 'versão não publicada não é lida');
select is(pg_temp.exec('PX', $$select public.biblia_ler_capitulo('versao-ficticia', 'livro-a', 9)::text$$), 'referencia_invalida', 'capítulo fora da estrutura publicada');
select is(pg_temp.exec('PX', $$select public.biblia_ler_capitulo('versao-ficticia', 'LIVRO; drop', 1)::text$$), 'referencia_invalida', 'entrada fora do formato é recusada');
select is(pg_temp.exec('PX', $$select public.biblia_ler_capitulo('versao-ficticia', 'livro-a', 2)::text$$), 'versao_indisponivel', 'publicada sem texto importado: não finge capítulo vazio');
select is(pg_temp.exec('PX', $$select count(*)::text from public.biblia_versiculos$$), 'negado_banco', 'segue sem SELECT direto na tabela');
select is((select count(*) from pg_proc where pronamespace = 'public'::regnamespace and prorettype = 'jsonb'::regtype and proname like 'biblia_ler%'), 3::bigint, 'só leitura por chamada: estado, consentimento e capítulo; nenhuma função de listagem de texto');

select * from finish();
rollback;
