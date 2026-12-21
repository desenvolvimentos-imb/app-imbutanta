begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
\ir fixtures/folha_culto.inc

create function pg_temp.ordem_historico(p_culto integer, p_acao text) returns bigint language sql as $$
  select count(*) from public.historico_atividades where area = 'agenda' and tipo_item = 'ordem_culto'
    and item_id = pg_temp.folha_id(p_culto)::text and acao = p_acao and autor_id = pg_temp.folha_id(9)
$$;
create function pg_temp.executar_ordem(p_funcao text, p_argumentos text) returns text language sql as $$
  select pg_temp.folha_como(9, format('select public.%I(%s)', p_funcao, p_argumentos))
$$;

select is(pg_temp.executar_ordem('salvar_ordem_culto', format('%L,0,%L',pg_temp.folha_id(51),jsonb_build_array(
  jsonb_build_object('titulo','Título em sigilo','responsavel_texto','Nome digitado em sigilo','observacao','Observação em sigilo'),
  jsonb_build_object('titulo','Outro título em sigilo','responsavel_perfil_id',pg_temp.folha_id(6))
))), '1', 'Cria ordem com conteúdo fictício privado');
select ok(pg_temp.ordem_historico(51,'criou') >= 1, 'Criação registrada com autoria e área corretas');
select pg_temp.ordem_historico(51,'alterou') as alteracoes \gset
select is(pg_temp.executar_ordem('salvar_ordem_culto', format('%L,1,%L',pg_temp.folha_id(51),'[{"titulo":"Título em sigilo"}]')),
          '2','Salva e remove um dos momentos');
select ok(pg_temp.ordem_historico(51,'alterou') > :alteracoes, 'Salvar e remover momento registram a alteração');
select is(pg_temp.executar_ordem('publicar_ordem_culto',format('%L,2,true',pg_temp.folha_id(51))), '3','Publica');
select is(pg_temp.ordem_historico(51,'publicou'), 1::bigint, 'Publicação registrada uma vez');
select pg_temp.ordem_historico(51,'alterou') as alteracoes \gset
select is(pg_temp.executar_ordem('publicar_ordem_culto',format('%L,3,false',pg_temp.folha_id(51))), '4','Despublica');
select ok(pg_temp.ordem_historico(51,'alterou') > :alteracoes, 'Despublicação registrada');
select is(pg_temp.executar_ordem('copiar_ordem_culto',format('%L,%L,0,false',pg_temp.folha_id(52),pg_temp.folha_id(51))), '1','Copia para destino novo');
select is(pg_temp.ordem_historico(52,'criou'), 1::bigint, 'Destino novo tem um registro de criação');
select is(pg_temp.executar_ordem('copiar_ordem_culto',format('%L,%L,1,true',pg_temp.folha_id(52),pg_temp.folha_id(51))), '2','Copia sobre destino com momentos');
select is(pg_temp.ordem_historico(52,'alterou'), 1::bigint, 'Substituição tem um registro de alteração');
select is((select resumo from public.historico_atividades where tipo_item = 'ordem_culto' and item_id = pg_temp.folha_id(52)::text and acao = 'alterou'),
  jsonb_build_object('copiada_de',pg_temp.folha_id(51),'momentos',1,'substituiu',true), 'Resumo da cópia indica origem, quantidade e substituição');

select is(pg_temp.folha_como(9,format('select (public.ligar_escala_culto(%L,null)).id',pg_temp.folha_id(61))), pg_temp.folha_id(61)::text, 'Desliga escala');
select is(pg_temp.folha_como(9,format('select (public.ligar_escala_culto(%L,%L)).id',pg_temp.folha_id(61),pg_temp.folha_id(51))), pg_temp.folha_id(61)::text, 'Liga escala');
select is(pg_temp.folha_como(9,format('select (public.ligar_escala_culto(%L,%L)).id',pg_temp.folha_id(61),pg_temp.folha_id(52))), pg_temp.folha_id(61)::text, 'Troca culto');
select is(pg_temp.folha_como(9,format('select (public.ligar_escala_culto(%L,%L)).id',pg_temp.folha_id(61),pg_temp.folha_id(52))), pg_temp.folha_id(61)::text, 'Repetição não gera registro');
select is((select count(*) from public.historico_atividades where area = 'escalas' and tipo_item = 'escala'
           and item_id = pg_temp.folha_id(61)::text and acao = 'alterou' and autor_id = pg_temp.folha_id(9)), 3::bigint, 'Uma entrada por ligação efetiva no item da escala');

select is((select count(*) from public.historico_atividades h where tipo_item = 'ordem_culto' and
  to_jsonb(h)::text ~* 'Título em sigilo|Nome digitado em sigilo|Observação em sigilo|Pessoa 06'), 0::bigint,
  'O histórico omite nomes e textos livres dos momentos');

select max(id) as historico_antes from public.historico_atividades \gset
select is(pg_temp.executar_ordem('editar_evento',format(
  '%L,1,''todas'',null,''Culto semanal'',''culto'',%L,''19:00'',''20:00'',false,null,null,null,false,true,false,%L',
  pg_temp.folha_id(41),pg_temp.folha_data(1),pg_temp.folha_data(1))), '2', 'Encurta a série');
select is((select array_agg(tipo_item order by id) from public.historico_atividades where id > :historico_antes), array['evento'], 'Encurtar registra só o evento');

select max(id) as historico_antes from public.historico_atividades \gset
select is(pg_temp.executar_ordem('excluir_evento',format('%L',pg_temp.folha_id(41))), '', 'Exclui o evento');
select is((select array_agg(tipo_item order by id) from public.historico_atividades where id > :historico_antes), array['evento'], 'Excluir registra só o evento');

select ok(exists(
  select 1 from pg_constraint where conrelid = to_regclass('public.momentos_culto')
    and confrelid = 'public.perfis'::regclass and contype = 'f' and confdeltype = 'n'
), 'A referência pessoal é reconhecível pelo catálogo de classificação e limpa na exclusão');
select * from finish();
rollback;
