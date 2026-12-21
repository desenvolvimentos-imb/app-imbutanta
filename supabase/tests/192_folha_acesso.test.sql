begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
\ir fixtures/folha_culto.inc

select is(pg_temp.ler_folha(0,51), 'negado_banco', 'Visitante é barrado pelo privilégio');
select is(pg_temp.ler_folha(n,51), null, 'Sem acesso a X: pessoa ' || n)
from unnest(array[3,4,5,8,10,11,12,13,14]) n;
select is(pg_temp.ler_folha(4,998), pg_temp.ler_folha(4,51), 'Inexistente e proibido são indistinguíveis');
select is(pg_temp.ler_folha_json(n,51) ->> 'papel', 'escalada', 'Vaga publicada em X: pessoa ' || n)
from unnest(array[1,2,6,7]) n;
select is(pg_temp.ler_folha_json(9,n) ->> 'papel', 'administrador', 'Administrador sem vaga lê culto ' || n)
from unnest(array[51,55,57]) n;
select is(pg_temp.ler_folha(9,56), null, 'Administrador não lê reunião');
select is(pg_temp.ler_folha_json(1,53) ->> 'papel', 'escalada', 'Culto restrito acessível pela vaga');
select is(jsonb_array_length(pg_temp.ler_folha_json(6,51) -> 'escalas'), 2, 'Só escalas publicadas dos dois ministérios');
select unlike(pg_temp.ler_folha(n,51),
  '%"resposta"%', 'Sem chave de resposta para pessoa ' || n) from unnest(array[6,9]) n;
select ok(not (pg_temp.ler_folha_json(n,51) @? '$.**.keyvalue() ? (@.key == "motivo" || @.key == "telefone" || @.key == "sexo" || @.key == "email" || @.key == "criado_por" || @.key == "descricao" || @.key == "link")'),
  'Nenhuma chave proibida em toda a árvore para pessoa ' || n) from unnest(array[6,9]) n;
select ok(not (pg_temp.ler_folha_json(6,51) @? '$.escalas[*].observacao'), 'Sem observação da escala');
select is(pg_temp.ler_folha_json(6,51) #> '{edicao}', 'null'::jsonb, 'Pessoa escalada não recebe área de edição');

select is(pg_temp.folha_como(10, format('select (public.publicar_escala(%L)).situacao', pg_temp.folha_id(63))), 'publicada', 'Líder publica escala');
select ok(pg_temp.ler_folha(5,51) is not null, 'Publicar permite leitura à pessoa antes só em rascunho');
select is(pg_temp.folha_como(10, format('select (public.cancelar_escala(%L)).situacao', pg_temp.folha_id(63))), 'cancelada', 'Líder cancela escala');
select is(pg_temp.ler_folha(5,51), null, 'Cancelar retira acesso');

delete from public.vagas_escala where id = pg_temp.folha_id(77);
select ok(pg_temp.ler_folha(7,51) is not null, 'Outra vaga publicada mantém acesso');
delete from public.vagas_escala where id = pg_temp.folha_id(78);
select is(pg_temp.ler_folha(7,51), null, 'Retirar a última vaga revoga acesso');
select ok(pg_temp.ler_folha(2,54) is not null, 'Vaga atual dá acesso ao culto passado');
select lives_ok(format('select pg_temp.folha_como(9, %L)', format('select public.desativar_ministerio(%L)', pg_temp.folha_id(22))), 'Desativar ministério');
select is(pg_temp.ler_folha(2,51), null, 'Ministério desativado perde escala futura publicada');
select ok(pg_temp.ler_folha(2,54) is not null, 'Desativar ministério preserva escala publicada passada');
delete from public.vagas_escala where id = pg_temp.folha_id(81);
select is(pg_temp.ler_folha(2,54), null, 'Perda efetiva da vaga revoga acesso passado');
delete from auth.users where id = pg_temp.folha_id(6);
select is(pg_temp.ler_folha(6,51), null, 'Conta excluída perde acesso');

select is(pg_temp.folha_como(1, 'select count(*) from public.cultos_das_minhas_escalas()'), '2', 'Duas vagas publicadas em cultos distintos');
select is(pg_temp.folha_como(n, 'select count(*) from public.cultos_das_minhas_escalas()'), '0', 'Sem vagas publicadas para ' || n)
from unnest(array[4,5,8,9,10,12,13,14]) n;
select is(pg_temp.folha_como(0, 'select count(*) from public.cultos_das_minhas_escalas()'), 'negado_banco', 'Visitante sem execute');
select is(pg_temp.folha_como(n, format('select public.culto_da_escala(%L)->>''pode_ver_folha''', pg_temp.folha_id(61))),
  esperado, 'Visibilidade da escala A para ' || n)
from (values (0,'negado_banco'),(1,'true'),(4,null),(9,'true'),(10,'false'),(11,null),(12,null)) atores(n,esperado);
select is(pg_temp.folha_como(9, format('select public.culto_da_escala(%L)', pg_temp.folha_id(999))), null, 'Escala inexistente');
select * from finish();
rollback;
