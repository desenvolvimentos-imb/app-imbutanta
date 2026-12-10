-- T050 (feature 024): REAÇÕES (matriz A10 e A5 para esta tabela). Exige ver o evento, reações ligadas e ocorrência não cancelada; uma por pessoa; trocar e retirar;
-- quem vê o evento lê totais e nomes; ninguém lê nem grava a tabela direto. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

\ir fixtures/agenda_massa.inc

create function pg_temp.reagir(p_ator text, p_codigo text, p_emoji text) returns text language sql as $$
  select pg_temp.exec(p_ator, format('select string_agg(emoji || '':'' || total, '','' order by emoji) from public.reagir(%L, %L)', pg_temp.oc(p_codigo), p_emoji))
$$;
create function pg_temp.linhas(p_codigo text) returns integer language sql as $$
  select count(*)::integer from public.reacoes_evento where ocorrencia_id = pg_temp.oc(p_codigo)
$$;

select ok(pg_temp.agenda_ok(), 'a massa de teste da agenda existe');

select is(pg_temp.reagir('NM', 'EV1', 'amei'), 'ok:amei:1', 'controle positivo: membro reage a evento da igreja toda');
select is(pg_temp.reagir('PX', 'EV1', 'amei'), 'ok:amei:2', 'a segunda pessoa soma no mesmo emoji');
select is(pg_temp.reagir('NM', 'EV1', 'orar'), 'ok:amei:1,orar:1', 'trocar de emoji não duplica: sai de amei e entra em orar');
select is(pg_temp.linhas('EV1'), 2, 'continua uma reação por pessoa');
select is(pg_temp.reagir('NM', 'EV1', null), 'ok:amei:1', 'retirar remove só a própria reação');
select is(pg_temp.reagir('NM', 'EV1', null), 'ok:amei:1', 'retirar de novo não dá erro');

-- Quem vê o evento lê totais e nomes (decisão do produto: todos veem quem reagiu).
select is(pg_temp.ler('NM', format('select count(*)::text from public.reacoes_da_ocorrencia(%L)', pg_temp.oc('EV1'))), '1', 'membro lê os totais');
select ok(pg_temp.ler('NM', format('select array_length(nomes, 1)::text from public.reacoes_da_ocorrencia(%L) limit 1', pg_temp.oc('EV1'))) = '1', 'e os nomes de quem reagiu');

-- Regras do evento ----------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.reagir('NM', 'EV7', 'curtir'), 'reacoes_desligadas', 'evento com reações desligadas recusa');
select is(pg_temp.reagir('NM', 'EV6', 'curtir'), 'evento_cancelado', 'ocorrência cancelada recusa');
select is(pg_temp.exec('NM', format('select count(*)::text from public.reagir(%L, null)', gen_random_uuid())), 'sem_permissao', 'ocorrência inexistente: sem_permissao');
select is(pg_temp.reagir('NM', 'EV3', 'curtir'), 'sem_permissao', 'evento só da liderança: o MESMO erro de inexistente para quem não vê');
select is(pg_temp.reagir('LX', 'EV3', 'curtir'), 'ok:curtir:1', 'controle positivo: líder do ministério reage a evento só da liderança');
select is(pg_temp.reagir('PEN', 'EV1', 'curtir'), 'sem_permissao', 'conta pendente não reage');
select is(pg_temp.reagir('ANO', 'EV1', 'curtir'), 'negado_banco', 'visitante não executa');

-- Retirar a própria reação vale mesmo depois de o evento ser cancelado (direito de apagar o dado) --------------------------------------------------------
reset role;
insert into public.reacoes_evento (ocorrencia_id, perfil_id, emoji) values (pg_temp.oc('EV6'), pg_temp.ator('NM'), 'sorriso');
select is(pg_temp.reagir('NM', 'EV6', null), 'ok:', 'retirar em evento cancelado funciona (e não sobra reação)');
select is(pg_temp.linhas('EV6'), 0, 'nenhuma linha restou');

-- A5: nenhuma leitura nem escrita direta na tabela ----------------------------------------------------------------------------------------------------------
select is(pg_temp.exec('ADM', 'select count(*)::text from public.reacoes_evento'), 'negado_banco', 'nem o administrador lê a tabela direto');
select is(pg_temp.exec('NM', format('insert into public.reacoes_evento (ocorrencia_id, perfil_id, emoji) values (%L, %L, ''curtir'')', pg_temp.oc('EV1'), pg_temp.ator('NM'))), 'negado_banco', 'ninguém insere direto');

select * from finish();
rollback;
