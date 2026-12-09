-- T017 (feature 017): a visão `estudos_com_progresso` e o `resumo_progresso` (regras C1, C7 e C12). Prova: contam e mostram SÓ estudos publicados que
-- a pessoa pode ler (a regra de acesso é herdada, não copiada); a conclusão exibida é sempre a da própria pessoa; a ordem é "não concluídos do
-- mais recente ao mais antigo, depois concluídos do concluído mais recentemente"; concluídos nunca passam do total; título ilegível nunca aparece.
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

\ir fixtures/conclusoes_massa.inc

create function pg_temp.resumo(p_ator text) returns text language sql as $$ select pg_temp.ler(p_ator, 'select public.resumo_progresso()::text') $$;
-- Ids (códigos) da lista de publicados, na ordem do contrato.
create function pg_temp.lista(p_ator text) returns text language plpgsql as $$
declare v text;
begin
  perform pg_temp.como(p_ator);
  select string_agg(replace(titulo, 'Estudo ', ''), ',' order by concluido_em desc nulls first, publicado_em desc, id)
    into v from public.estudos_com_progresso where situacao = 'publicado';
  reset role;
  return coalesce(v, '');
end $$;

select ok(pg_temp.conc_ok(), 'a massa de teste da conclusão existe');

-- resumo_progresso por ator -------------------------------------------------------------------------------------------------------------------
select is(pg_temp.resumo('PX')::jsonb, '{"total": 2, "concluidos": 2}'::jsonb, 'PX: G2 e X2 publicados e concluídos (X3 arquivado não conta)');
select is(pg_temp.resumo('NM')::jsonb, '{"total": 1, "concluidos": 1}'::jsonb, 'NM: só G2 (X2 é de outro ministério)');
select is(pg_temp.resumo('ADM')::jsonb, '{"total": 3, "concluidos": 1}'::jsonb, 'ADM: G2, X2 e Y2 publicados; concluiu G2');
select is(pg_temp.resumo('LX')::jsonb, '{"total": 2, "concluidos": 1}'::jsonb, 'LX: G2 e X2; concluiu X2');
select is(pg_temp.resumo('PY')::jsonb, '{"total": 2, "concluidos": 0}'::jsonb, 'PY: G2 e Y2; nenhum concluído');
select is(pg_temp.resumo('EXP')::jsonb, '{"total": 1, "concluidos": 0}'::jsonb, 'EXP saiu de X: só G2 no total e a conclusão guardada de X2 NÃO conta');
select is(pg_temp.resumo('PEN')::jsonb, '{"total": 0, "concluidos": 0}'::jsonb, 'conta pendente: nada disponível');
select is(pg_temp.exec('ANO', 'select public.resumo_progresso()'), 'negado_banco', 'visitante: sem permissão');
select ok(not exists (select 1 from unnest((pg_temp.siglas())[1:12]) a where a <> 'ANO'
                        and (pg_temp.resumo(a)::jsonb ->> 'concluidos')::int > (pg_temp.resumo(a)::jsonb ->> 'total')::int),
          'concluídos nunca passam do total, para nenhum ator');

-- Visão: ordem, filtros e a conclusão da própria pessoa ---------------------------------------------------------------------------------------
select is(pg_temp.lista('PX'), 'G2,X2', 'PX: concluídos do mais recente (G2 às 12h) ao mais antigo (X2 às 11h)');
select is(pg_temp.lista('PY'), 'G2,Y2', 'PY: nenhum concluído, do mais recente ao mais antigo publicado');
select is(pg_temp.lista('ADM'), 'Y2,X2,G2', 'ADM: não concluídos primeiro (Y2 e X2 por data de publicação), depois o concluído (G2)');
select is(pg_temp.lista('NM'), 'G2', 'NM: só o que pode ler');
select is(pg_temp.ler('LX', format('select concluido_em::text from public.estudos_com_progresso where id = %L', pg_temp.est('X2'))), '2026-12-09 13:00:00+00',
          'LX vê a SUA data em X2 (13h), não a de PX (11h)');
select is(pg_temp.ler('LXY', format('select count(*) from public.estudos_com_progresso where id = %L and concluido_em is null', pg_temp.est('X2'))), '1',
          'LXY não concluiu X2: vê o estudo como não concluído (a conclusão de outras pessoas não aparece)');
select is(pg_temp.ler('PX', 'select count(*) from public.estudos_com_progresso where concluido_em is not null and situacao = ''arquivado'''), '1',
          'o arquivado concluído aparece na visão (a lista de arquivados mostra a marca), mas o resumo o ignora');

-- C12: título ilegível nunca aparece --------------------------------------------------------------------------------------------------------------
select is(pg_temp.ler('NM', 'select count(*) from public.estudos_com_progresso where titulo in (''Estudo X2'', ''Estudo Y2'', ''Estudo X3'')'), '0', 'NM: nenhum título de estudo de ministério alheio');
select is(pg_temp.ler('PX', 'select count(*) from public.estudos_com_progresso where titulo = ''Estudo Y2'''), '0', 'PX: não vê o título de Y2');
select is(pg_temp.ler('EXP', 'select count(*) from public.estudos_com_progresso where titulo = ''Estudo X2'''), '0', 'EXP (saiu de X): não vê X2, apesar da conclusão guardada');
select is(pg_temp.ler('PX', 'select count(*) from public.estudos_com_progresso where titulo in (''Estudo X1'', ''Estudo G1'')'), '0', 'rascunhos não aparecem para quem não os gerencia');
select is(pg_temp.exec('ANO', 'select count(*) from public.estudos_com_progresso'), 'negado_banco', 'visitante: a visão é negada');
select ok(not has_function_privilege('anon', 'public.resumo_progresso()', 'execute') and has_function_privilege('authenticated', 'public.resumo_progresso()', 'execute'),
          'execute: authenticated sim, anon não (controle positivo)');
select is((select reloptions::text from pg_class where oid = 'public.estudos_com_progresso'::regclass), '{security_invoker=true}', 'a visão é security_invoker (a RLS de estudos vale por baixo)');

select * from finish();
rollback;
