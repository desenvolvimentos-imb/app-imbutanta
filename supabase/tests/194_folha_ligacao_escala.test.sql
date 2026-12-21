begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
\ir fixtures/folha_culto.inc

create function pg_temp.ligar(p_pessoa integer, p_escala integer, p_culto integer) returns text language sql as $$
  select pg_temp.folha_como(p_pessoa, format('select (public.ligar_escala_culto(%L,%L)).id',
    pg_temp.folha_id(p_escala),pg_temp.folha_id(p_culto)))
$$;
create function pg_temp.culto(p_pessoa integer, p_escala integer) returns jsonb language sql as $$
  select case when left(valor, 1) = '{' then valor::jsonb end from (select pg_temp.folha_como(p_pessoa, format('select public.culto_da_escala(%L)',pg_temp.folha_id(p_escala))) valor) resposta
$$;

select is(pg_temp.ligar(n,61,52), esperado, 'Não gestor recusado: ' || n)
from (values (0,'negado_banco'),(1,'sem_permissao'),(4,'sem_permissao'),(11,'sem_permissao'),
             (12,'sem_permissao'),(13,'sem_permissao'),(14,'sem_permissao')) v(n,esperado);
select is(pg_temp.ligar(10,64,52), 'escala_cancelada', 'Escala cancelada não pode ser ligada');
select is(pg_temp.ligar(11,67,52), 'escala_somente_leitura', 'Escala passada não pode ser ligada');
select is(pg_temp.ligar(10,61,55), 'culto_cancelado', 'Não liga a culto cancelado');
select is(pg_temp.ligar(10,61,56), 'culto_invalido', 'Não liga a reunião');
select is(pg_temp.ligar(10,61,999), 'culto_invalido', 'Não liga a ocorrência inexistente');

create temp table antes_folha as select to_jsonb(e) - 'culto_ocorrencia_id' as escala,
  (select to_jsonb(r) from public.respostas_escala r where r.escala_id = e.id) as resposta
from public.escalas e where id = pg_temp.folha_id(61);
select is(pg_temp.ligar(10,61,52), pg_temp.folha_id(61)::text, 'Gestor troca vínculo para outra data');
select is(pg_temp.culto(10,61)::jsonb ->> 'divergente', 'true', 'Outra data mostra divergência');
select is(pg_temp.culto(10,61)::jsonb ->> 'ocorrencia_id', pg_temp.folha_id(52)::text, 'Uma escala aponta só para o novo culto');
select is(pg_temp.ligar(10,61,52), pg_temp.folha_id(61)::text, 'Repetir ligação funciona como no-op');
select is(to_jsonb(e) - 'culto_ocorrencia_id', (select escala from antes_folha), 'Todos os demais campos da escala ficam intactos')
from public.escalas e where id = pg_temp.folha_id(61);
select is(to_jsonb(r), (select resposta from antes_folha), 'Resposta e motivo ficam intactos')
from public.respostas_escala r where r.escala_id = pg_temp.folha_id(61);

select is(pg_temp.folha_como(p, format('select count(*) from public.divergencias_do_ministerio(%L)',pg_temp.folha_id(m))),
          esperado, 'Divergências do ministério ' || m || ' para ' || p)
from (values (0,21,'negado_banco'),(1,21,'0'),(4,21,'0'),(9,21,'1'),(10,21,'1'),(10,22,'0'),(11,21,'0')) v(p,m,esperado);
select is(pg_temp.folha_como(p, format('select count(*) from public.listar_cultos_para_escala(%L) where ocorrencia_id = %L',
  pg_temp.folha_id(m),pg_temp.folha_id(53))), esperado, 'Seletor do ministério ' || m || ' para ' || p)
from (values (0,21,'negado_banco'),(1,21,'0'),(4,21,'0'),(9,21,'1'),(10,21,'1'),(10,22,'0'),(11,21,'0')) v(p,m,esperado);
select is(pg_temp.folha_como(10, format('select count(*) from public.listar_cultos_para_escala(%L) where ocorrencia_id in (%L,%L,%L)',
  pg_temp.folha_id(21),pg_temp.folha_id(54),pg_temp.folha_id(55),pg_temp.folha_id(56))), '0', 'Seletor exclui passado, cancelado e reunião');

select is(pg_temp.ligar(10,61,null), pg_temp.folha_id(61)::text, 'Desliga a escala');
select is(pg_temp.culto(10,61), null, 'Sem vínculo, não há culto');
select is(pg_temp.ligar(10,61,51), pg_temp.folha_id(61)::text, 'Liga novamente ao culto X');
update public.ocorrencias_evento set hora_inicio = '18:00' where id = pg_temp.folha_id(51);
select is(pg_temp.culto(10,61)::jsonb ->> 'divergente', 'true', 'Horário remarcado diverge');
update public.ocorrencias_evento set hora_inicio = '19:00', cancelada = true where id = pg_temp.folha_id(51);
select is(pg_temp.culto(10,61)::jsonb ->> 'divergente', 'false', 'Coincidir novamente limpa divergência');
select is(pg_temp.culto(10,61)::jsonb ->> 'cancelado', 'true', 'Mostra cancelamento');
select is(pg_temp.ler_folha_json(1,51) #>> '{culto,cancelada}', 'true', 'Folha mantém informação do cancelamento');
select is(to_jsonb(e) - 'culto_ocorrencia_id', (select escala from antes_folha), 'Remarcação e cancelamento preservam escala')
from public.escalas e where id = pg_temp.folha_id(61);

select is(pg_temp.folha_como(9, format('select public.salvar_ordem_culto(%L,0,''[{"titulo":"Nota"}]'')',pg_temp.folha_id(51))),
          '1', 'Cria ordem antes da mudança de tipo');
update public.eventos set tipo = 'reuniao' where id = pg_temp.folha_id(41);
select is(pg_temp.culto(10,61), null, 'Culto dormente deixa de aparecer na escala');
select is(pg_temp.ler_folha(9,51), null, 'Culto dormente deixa de ser legível');
select is((select culto_ocorrencia_id from public.escalas where id = pg_temp.folha_id(61)), pg_temp.folha_id(51), 'Vínculo fica guardado');
update public.eventos set tipo = 'culto' where id = pg_temp.folha_id(41);
select is(pg_temp.ler_folha_json(9,51) #>> '{ordem,momentos,0,titulo}', 'Nota', 'Voltar ao tipo ressuscita a ordem');

select is(pg_temp.folha_como(9, format('select public.salvar_ordem_culto(%L,0,''[]'')',pg_temp.folha_id(52))), '1', 'Cria ordem na ocorrência futura');
select is(pg_temp.folha_como(9, format(
  'select public.editar_evento(%L,1,''todas'',null,''Culto semanal'',''culto'',%L,''19:00'',''20:00'',false,null,null,null,false,true,false,%L)',
  pg_temp.folha_id(41),pg_temp.folha_data(1),pg_temp.folha_data(1))), '2', 'Encurtar série pela Agenda');
select is((select culto_ocorrencia_id from public.escalas where id = pg_temp.folha_id(65)), null, 'Escala persiste sem ligação após encurtar');
select is((select count(*) from public.ordens_culto where ocorrencia_id = pg_temp.folha_id(52)), 0::bigint, 'Ordem da ocorrência removida cai em cascata');

select is(pg_temp.folha_como(9, format('select public.excluir_evento(%L)',pg_temp.folha_id(41))), '', 'Exclui evento pela Agenda');
select is((select culto_ocorrencia_id from public.escalas where id = pg_temp.folha_id(61)), null, 'Escala persiste sem ligação após exclusão');
select is((select count(*) from public.ordens_culto where ocorrencia_id = pg_temp.folha_id(51)), 0::bigint, 'Ordem excluída em cascata');
select * from finish();
rollback;
