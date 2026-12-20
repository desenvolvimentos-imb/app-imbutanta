-- 030 / T051: a seção "biblia" de meus_dados() traz só o que é DA PRÓPRIA pessoa (decisão, versão padrão, posição, marcações e desmarcações retidas),
-- sem colunas técnicas de sincronização, sem texto bíblico e sem nada de outra pessoa. Dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

\ir fixtures/relatorios_massa.inc

insert into public.biblia_estado_pessoal (pessoa_id, versao_padrao, preferencia_momento, preferencia_sequencia, preferencia_operacao,
                                          posicao_versao, posicao_livro, posicao_capitulo, posicao_momento, posicao_sequencia, posicao_operacao) values
  (pg_temp.ator('PX'), 'versao-ficticia', now(), 1, gen_random_uuid(), 'versao-ficticia', 'livro-a', 2, now(), 2, gen_random_uuid()),
  (pg_temp.ator('PZ'), 'versao-outra', now(), 1, gen_random_uuid(), null, null, null, null, null, null);
insert into public.biblia_marcacoes (pessoa_id, versao, livro, capitulo, versiculo, marcada, momento, sequencia, operacao_id, revisao) values
  (pg_temp.ator('PX'), 'versao-ficticia', 'livro-a', 1, 1, true,  now(), 3, gen_random_uuid(), 1),
  (pg_temp.ator('PX'), 'versao-ficticia', 'livro-a', 1, 2, false, now(), 4, gen_random_uuid(), 2),
  (pg_temp.ator('PZ'), 'versao-outra',    'livro-b', 5, 5, true,  now(), 1, gen_random_uuid(), 1);
insert into public.biblia_consentimentos (perfil_id, decisao, versao_do_aviso) values (pg_temp.ator('PX'), 'aceito', 1);

select is(pg_temp.exec('PX', $$select (public.meus_dados() -> 'biblia' ->> 'versao_padrao')$$), 'ok:versao-ficticia', 'versão padrão da própria pessoa');
select is(pg_temp.exec('PX', $$select (public.meus_dados() -> 'biblia' -> 'posicao')::text$$), 'ok:{"livro": "livro-a", "versao": "versao-ficticia", "capitulo": 2}', 'posição de leitura da própria pessoa');
select is(pg_temp.exec('PX', $$select jsonb_array_length(public.meus_dados() -> 'biblia' -> 'marcacoes')::text$$), 'ok:2', 'marcação e desmarcação retida entram na cópia');
select is(pg_temp.exec('PX', $$select (public.meus_dados() -> 'biblia' -> 'marcacoes' -> 1 ->> 'marcada')$$), 'ok:false', 'a desmarcação aparece como tal');
select is(pg_temp.exec('PX', $$select (public.meus_dados() -> 'biblia' ->> 'consentimento') is not null$$), 'ok:true', 'a decisão de consentimento continua na seção');
select is(pg_temp.exec('PX', $$select (select count(*) from jsonb_object_keys(public.meus_dados() -> 'biblia' -> 'marcacoes' -> 0))::text$$), 'ok:6',
  'marcação só tem versão, livro, capítulo, versículo, marcada e momento (sem geração, revisão, sequência, id de operação)');
select is(pg_temp.exec('PZ', $$select (public.meus_dados() -> 'biblia' ->> 'versao_padrao') || '/' || jsonb_array_length(public.meus_dados() -> 'biblia' -> 'marcacoes')::text$$), 'ok:versao-outra/1', 'outra pessoa vê só o que é dela');
select is(pg_temp.exec('ADM', $$select (public.meus_dados() -> 'biblia' -> 'marcacoes')::text$$), 'ok:[]', 'administrador não recebe dados de outra pessoa: só os próprios (vazios)');

select * from finish();
rollback;
