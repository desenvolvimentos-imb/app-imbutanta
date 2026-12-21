begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
\ir fixtures/folha_culto.inc

create function pg_temp.salvar(p_culto integer, p_versao integer, p_momentos jsonb) returns text language sql as $$
  select pg_temp.folha_como(9, format('select public.salvar_ordem_culto(%L,%L,%L)', pg_temp.folha_id(p_culto), p_versao, p_momentos))
$$;
create function pg_temp.publicar(p_culto integer, p_versao integer, p_publicar boolean) returns text language sql as $$
  select pg_temp.folha_como(9, format('select public.publicar_ordem_culto(%L,%L,%L)', pg_temp.folha_id(p_culto), p_versao, p_publicar))
$$;
create function pg_temp.copiar(p_destino integer, p_origem integer, p_versao integer, p_substituir boolean) returns text language sql as $$
  select pg_temp.folha_como(9, format('select public.copiar_ordem_culto(%L,%L,%L,%L)', pg_temp.folha_id(p_destino), pg_temp.folha_id(p_origem), p_versao, p_substituir))
$$;

select is(pg_temp.folha_como(n, comando), case when n = 0 then 'negado_banco' else 'sem_permissao' end, operacao || ': pessoa ' || n)
from unnest(array[0,1,2,3,4,5,6,7,8,10,11,12,13,14]) n
cross join (values
  ('salvar',format('select public.salvar_ordem_culto(%L,0,''[]'')',pg_temp.folha_id(51))),
  ('salvar culto inexistente',format('select public.salvar_ordem_culto(%L,0,''[]'')',pg_temp.folha_id(999))),
  ('publicar',format('select public.publicar_ordem_culto(%L,0,true)',pg_temp.folha_id(51))),
  ('despublicar',format('select public.publicar_ordem_culto(%L,0,false)',pg_temp.folha_id(51))),
  ('copiar',format('select public.copiar_ordem_culto(%L,%L,0,false)',pg_temp.folha_id(52),pg_temp.folha_id(51)))
) v(operacao,comando);

select is(pg_temp.salvar(51,0,'[{"titulo":"Acolhida"},{"titulo":"Leitura"}]'), '1', 'Primeiro salvamento cria versão 1');
select is(pg_temp.ler_folha_json(1,51) -> 'ordem', 'null'::jsonb, 'Rascunho invisível a pessoa escalada');
select is(pg_temp.ler_folha_json(9,51) #>> '{ordem,situacao}', 'em_edicao', 'Administrador vê rascunho');
select is(pg_temp.salvar(51,0,'[]'), 'conflito_versao', 'Salvar com versão antiga recusa');
select is(pg_temp.publicar(51,0,true), 'conflito_versao', 'Publicar com versão antiga recusa');
select is(pg_temp.publicar(51,1,true), '2', 'Publicar soma uma versão');
select is(pg_temp.publicar(51,2,true), '2', 'Publicar novamente mantém versão');
select is(pg_temp.salvar(51,2,'[{"titulo":"Acolhida editada"}]'), '3', 'Salvar publicada soma uma versão');
select is(pg_temp.ler_folha_json(1,51) #>> '{ordem,momentos,0,titulo}', 'Acolhida editada', 'Edição já aparece na ordem publicada');
select is(pg_temp.salvar(51,3,'[]'), 'ordem_sem_momentos', 'Ordem publicada não pode ficar vazia');
select is(pg_temp.publicar(51,3,false), '4', 'Despublicar soma uma versão');
select is(pg_temp.publicar(51,4,false), '4', 'Despublicar novamente mantém versão');
select is(pg_temp.ler_folha_json(1,51) -> 'ordem', 'null'::jsonb, 'Ordem despublicada invisível');

select is(pg_temp.salvar(51,4, jsonb_agg('{"titulo":"Teste"}'::jsonb)), 'limite_momentos', '41 momentos recusados')
from generate_series(1,41);
select is(pg_temp.salvar(51,4,jsonb_build_array(momento)), 'momento_invalido', descricao)
from (values
  ('Título só com espaços', '{"titulo":" "}'::jsonb),
  ('Título com 81 caracteres', jsonb_build_object('titulo', repeat('x',81))),
  ('Observação com 601 caracteres', jsonb_build_object('titulo','Teste','observacao',repeat('x',601))),
  ('Duração zero', '{"titulo":"Teste","duracao_minutos":0}'),
  ('Duração 601', '{"titulo":"Teste","duracao_minutos":601}'),
  ('Duração fracionária', '{"titulo":"Teste","duracao_minutos":1.5}'),
  ('Responsável texto com 101 caracteres', jsonb_build_object('titulo','Teste','responsavel_texto',repeat('x',101))),
  ('Pessoa e texto juntos', jsonb_build_object('titulo','Teste','responsavel_texto','Pessoa fictícia','responsavel_perfil_id',pg_temp.folha_id(1)))
) v(descricao,momento);

select is(pg_temp.salvar(51,4,jsonb_build_array(jsonb_build_object('titulo','Teste','responsavel_perfil_id',pg_temp.folha_id(3)))),
          'responsavel_invalido', 'Vaga em outro culto não autoriza seleção');
select is(pg_temp.salvar(51,4,jsonb_build_array(
  jsonb_build_object('titulo','Leitura','responsavel_perfil_id',pg_temp.folha_id(1),'duracao_minutos',12,'observacao','Nota fictícia'),
  jsonb_build_object('titulo','Acolhida','responsavel_texto',repeat('n',100))
)), '5', 'Responsável pessoa e texto de 100 caracteres em momentos diferentes');
select coalesce(pg_temp.ler_folha_json(9,51) #>> '{edicao,momentos_ids,0}', pg_temp.folha_id(999)::text) as momento \gset
delete from public.vagas_escala where id = pg_temp.folha_id(71);
update public.perfis set nome = repeat('ç',100) where id = pg_temp.folha_id(1);

select is(pg_temp.salvar(51,5,jsonb_build_array(
  jsonb_build_object('id',:'momento','titulo','Leitura','responsavel_perfil_id',pg_temp.folha_id(1),'duracao_minutos',12,'observacao','Nota fictícia'),
  jsonb_build_object('titulo','Acolhida editada')
)), '6', 'Atribuição mantida conserva o vínculo quando se edita outro momento');
select is(pg_temp.ler_folha_json(9,51) #>> '{edicao,momentos_ids,0}', :'momento', 'Momento conserva seu identificador');
select is(pg_temp.ler_folha_json(9,51) #>> '{edicao,responsaveis,0,escalada}', 'false', 'O editor indica que não tem mais vaga');
select is(pg_temp.ler_folha_json(9,51) #>> '{ordem,momentos,0,responsavel,nome}', repeat('ç',100), 'Lê o nome atual completo');
select is(pg_temp.salvar(51,6,jsonb_build_array(jsonb_build_object('titulo','Teste','responsavel_perfil_id',pg_temp.folha_id(1)))),
          'responsavel_invalido', 'Mesma pessoa sem o id é nova seleção');
select is(pg_temp.salvar(51,6,jsonb_build_array(
  jsonb_build_object('id',:'momento','titulo','Leitura','responsavel_perfil_id',pg_temp.folha_id(1)),
  jsonb_build_object('id',pg_temp.ler_folha_json(9,51) #>> '{edicao,momentos_ids,1}','titulo','Outro','responsavel_perfil_id',pg_temp.folha_id(1))
)), 'responsavel_invalido', 'Mesma pessoa em outro momento é nova seleção');
select is(pg_temp.salvar(51,6,jsonb_build_array(jsonb_build_object('id',:'momento','titulo','Teste','responsavel_perfil_id',pg_temp.folha_id(3)))),
          'responsavel_invalido', 'Trocar responsável também confere vaga');

select is(pg_temp.copiar(52,51,1,true), 'conflito_versao', 'Versão obsoleta não cria destino');
select is(pg_temp.copiar(52,51,0,false), '1', 'Primeira cópia cria destino');
select is(pg_temp.ler_folha_json(9,52) #>> '{ordem,situacao}', 'em_edicao', 'Cópia nasce em edição');
select is(pg_temp.ler_folha_json(9,52) #> '{ordem,momentos,0,responsavel}',
          jsonb_build_object('tipo','texto','nome',repeat('ç',100)), 'Cópia guarda o nome integral de 100 caracteres como texto');
select is(pg_temp.ler_folha_json(9,52) #>> '{ordem,momentos,0,duracao_minutos}', '12', 'Cópia preserva duração');
select is(pg_temp.ler_folha_json(9,52) #>> '{ordem,momentos,0,observacao}', 'Nota fictícia', 'Cópia preserva observação');
select is(pg_temp.ler_folha_json(9,51) #>> '{edicao,versao}', '6', 'Cópia deixa origem intacta');
select is(pg_temp.publicar(52,1,true), '2', 'Administrador publica destino');
select is(pg_temp.copiar(52,51,2,false), 'ordem_ja_existe', 'Sobrescrita exige confirmação');
select is(pg_temp.copiar(52,51,1,true), 'conflito_versao', 'Confirmação antiga não sobrescreve');
select is(pg_temp.copiar(52,51,2,true), '3', 'Substituição confirmada soma versão');
select is(pg_temp.ler_folha_json(3,52) -> 'ordem', 'null'::jsonb, 'Cópia sobre destino publicado esconde ordem para escalada');
select is((select publicada_em from public.ordens_culto where ocorrencia_id = pg_temp.folha_id(52)), null, 'Cópia limpa publicada_em');

delete from auth.users where id = pg_temp.folha_id(1);
select is(pg_temp.ler_folha_json(9,51) #> '{ordem,momentos,0,responsavel}', 'null'::jsonb, 'Excluir conta limpa responsável vinculado');
select is(pg_temp.ler_folha_json(9,52) #>> '{ordem,momentos,0,responsavel,nome}', repeat('ç',100), 'A cópia textual não tem vínculo com a conta');
select is(pg_temp.salvar(54,0,'[{"titulo":"Correção de culto passado"}]'), '1', 'Administrador pode editar culto passado');
select is(pg_temp.folha_como(n,'select count(*) from public.listar_ordens_para_copiar()'), esperado, 'Lista de cópia para ' || n)
from (values (0,'negado_banco'),(1,'0'),(3,'0'),(9,'3'),(10,'0'),(12,'0')) p(n,esperado);

select * from finish();
rollback;
