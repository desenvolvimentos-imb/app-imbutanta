-- 144 (feature 016, I5, I2, I3): `ler_imagem_quiz` e os estados. Os bytes saem para quem vê o quiz e devolvem NULO (nunca erro) para
-- todos os outros; a resposta para "proibida" e "inexistente" é a mesma. Despublicar, estudo em rascunho ou arquivado, quiz e estudo
-- excluídos tiram a imagem do leitor (matriz-permissoes.md §1 e §4). Cada negação tem controle positivo. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

\ir fixtures/quiz_matriz.inc

create function pg_temp.jpg_i() returns bytea language sql immutable as $$ select '\xffd8ffe000104a46494600'::bytea $$;
insert into public.imagens_quiz (id, quiz_id, pergunta_id, alternativa_id, descricao, largura, altura, leitura, miniatura)
select ('00000000-0000-4000-8000-00000000d00' || o)::uuid, pg_temp.quiz(c), pg_temp.pergunta(c, 1), null, 'Mapa ' || c, 800, 600, pg_temp.jpg_i(), pg_temp.jpg_i()
  from unnest(pg_temp.codigos_quiz()) with ordinality as t (c, o);
create function pg_temp.imagem(p_cod text) returns uuid language sql as $$ select id from public.imagens_quiz where quiz_id = pg_temp.quiz(p_cod) $$;
-- 1 quando os bytes saem, 0 quando vem nulo.
create function pg_temp.bytes(p_cod text, p_tam text default 'leitura') returns text language sql as $$
  select format('select (public.ler_imagem_quiz(%L, %L, %L) is not null)::int', pg_temp.est(substr(p_cod, 2)), pg_temp.imagem(p_cod), p_tam)
$$;
create function pg_temp.valor_i(p_ator text, p_consulta text) returns text language plpgsql as $$
declare v text;
begin
  perform pg_temp.como(p_ator);
  execute p_consulta into v;
  reset role;
  return v;
end $$;

select ok(pg_temp.massa_quiz_ok(), 'a massa de teste do quiz existe');

-- Quem recebe os bytes = quem vê o quiz (matriz §1) --------------------------------------------------------------------------------------
select is(pg_temp.mapa(pg_temp.bytes('QG1')), pg_temp.esperado('ADM'), 'QG1 (rascunho): só quem gerencia recebe os bytes');
select is(pg_temp.mapa(pg_temp.bytes('QG2')), pg_temp.esperado('ADM LX LY LXY PX REB EXP ENT NM PY'), 'QG2 (publicado, geral): quem lê o estudo recebe');
select is(pg_temp.mapa(pg_temp.bytes('QX1')), pg_temp.esperado('ADM LX LXY'), 'QX1 (rascunho de X): só quem gerencia X');
select is(pg_temp.mapa(pg_temp.bytes('QX2')), pg_temp.esperado('ADM LX LXY PX REB ENT'), 'QX2 (publicado em X): só o ministério X e a administração');
select is(pg_temp.mapa(pg_temp.bytes('QY2')), pg_temp.esperado('ADM LY LXY'), 'QY2 (rascunho de Y): só quem gerencia Y');
select is(pg_temp.mapa(pg_temp.bytes('QZ3')), pg_temp.esperado('ADM'), 'QZ3 (ministério desativado): só a administração');
select is(pg_temp.mapa(pg_temp.bytes('QX2', 'miniatura')), pg_temp.esperado('ADM LX LXY PX REB ENT'), 'a miniatura segue a mesma regra');

-- A resposta é a mesma para proibida e inexistente (nulo, nunca erro) ------------------------------------------------------------------------
select is(pg_temp.valor_i('PX', format('select public.ler_imagem_quiz(%L, %L, %L) is null', pg_temp.est('X1'), pg_temp.imagem('QX1'), 'leitura')), 'true', 'rascunho para leitor: nulo');
select is(pg_temp.valor_i('PX', format('select public.ler_imagem_quiz(%L, gen_random_uuid(), %L) is null', pg_temp.est('X2'), 'leitura')), 'true', 'imagem inexistente: nulo (igual ao proibido)');
select is(pg_temp.valor_i('PX', format('select public.ler_imagem_quiz(%L, %L, %L) is null', pg_temp.est('X2'), pg_temp.imagem('QG2'), 'leitura')), 'true', 'imagem de outro estudo: nulo');
select is(pg_temp.valor_i('PX', format('select public.ler_imagem_quiz(%L, %L, %L) is null', pg_temp.est('X2'), pg_temp.imagem('QX2'), 'original')), 'true', 'tamanho inválido: nulo');
select is(pg_temp.mapa_tenta(format('select public.ler_imagem_quiz(%L, %L, %L)', pg_temp.est('X2'), pg_temp.imagem('QX2'), 'leitura'), array['ANO']), 'ANO:negado_banco', 'visitante: a função nem executa (o proxy o manda para entrar)');

-- Mudanças no tempo (I5): o leitor PX começa vendo QX2 ------------------------------------------------------------------------------------
select is(pg_temp.valor_i('PX', pg_temp.bytes('QX2')), '1', 'controle positivo: PX recebe os bytes do QX2 publicado');
update public.quizzes set situacao = 'rascunho' where id = pg_temp.quiz('QX2');
select is(pg_temp.valor_i('PX', pg_temp.bytes('QX2')), '0', 'despublicado: PX deixa de receber');
select is(pg_temp.valor_i('LX', pg_temp.bytes('QX2')), '1', 'e quem gerencia continua recebendo (controle positivo)');
update public.quizzes set situacao = 'publicado' where id = pg_temp.quiz('QX2');
select is(pg_temp.valor_i('PX', pg_temp.bytes('QX2')), '1', 'publicado de novo: volta a receber');
update public.estudos set situacao = 'rascunho' where id = pg_temp.est('X2');
select is(pg_temp.valor_i('PX', pg_temp.bytes('QX2')), '0', 'estudo em rascunho: PX deixa de receber');
update public.estudos set situacao = 'publicado' where id = pg_temp.est('X2');
select is(pg_temp.valor_i('PX', pg_temp.bytes('QX2')), '1', 'estudo publicado de novo: volta a receber');
update public.estudos set situacao = 'arquivado' where id = pg_temp.est('X2');
select is(pg_temp.valor_i('PX', pg_temp.bytes('QX2')), '1', 'estudo ARQUIVADO: segue a regra do estudo (o arquivo continua legível a quem lê o estudo)');
-- Perdeu o acesso ao estudo (saiu do ministério X): os bytes deixam de ser entregues.
delete from public.participacoes_ministerio where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('PX');
select is(pg_temp.valor_i('PX', pg_temp.bytes('QX2')), '0', 'quem deixou o ministério deixa de receber as imagens');
-- Excluídos: a imagem some para todos.
delete from public.estudos where id = pg_temp.est('X2');
select is(pg_temp.valor_i('ADM', pg_temp.bytes('QX2')), '0', 'estudo excluído: nem a administração recebe (o endereço deixa de existir)');

select * from finish();
rollback;
