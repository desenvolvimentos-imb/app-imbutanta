-- T041 (feature 019): TOTAIS para a liderança e a prova de que trilhas NÃO guardam nada sobre pessoas (matriz T12 e T13, RF-025 a RF-030). Prova: com menos de
-- 5 pessoas com acesso só `{suficiente: false}` (nenhum número); com 5 ou mais, só contagens; rascunho e arquivada não entram; quem não gerencia é recusado;
-- nenhuma coluna ou chave liga pessoa a trilha; `meus_dados()` não ganhou nada. Controle positivo em cada negação. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(27);

\ir fixtures/trilhas_massa.inc

create function pg_temp.totais(p_ator text, p_cod text) returns text language sql as
  $$ select pg_temp.exec(p_ator, format('select public.totais_conclusao_trilha(%L)::text', pg_temp.tri(p_cod))) $$;
create function pg_temp.campo(p_ator text, p_cod text, p_campo text) returns text language sql as
  $$ select pg_temp.ler(p_ator, format('select public.totais_conclusao_trilha(%L) ->> %L', pg_temp.tri(p_cod), p_campo)) $$;

select ok(pg_temp.trilhas_ok(), 'a massa de teste das trilhas existe');

-- T12: números só com 5 ou mais pessoas com acesso ------------------------------------------------------------------------------------------------------
select is(pg_temp.campo('ADM', 'TG1', 'suficiente'), 'true', 'TG1 (12 pessoas com acesso): há totais');
select is(pg_temp.campo('ADM', 'TG1', 'com_acesso') || '/' || pg_temp.campo('ADM', 'TG1', 'concluiram'), '12/3', 'TG1: 3 de 12 concluíram (ADM, PX e NM concluíram G2)');
select is(pg_temp.campo('ADM', 'TX1', 'com_acesso') || '/' || pg_temp.campo('ADM', 'TX1', 'concluiram'), '6/1', 'TX1: 1 de 6 (só PX concluiu G2 e X2; o arquivado e o rascunho não contam)');
select is(pg_temp.campo('LX', 'TX1', 'concluiram'), '1', 'LX gerencia TX1 e vê o mesmo total que o administrador');
select is(pg_temp.totais('ADM', 'TY1'), 'ok:{"suficiente": false}', 'TY1 (4 pessoas com acesso): SÓ suficiente=false, nenhum número');
select is(pg_temp.totais('LY', 'TY1'), 'ok:{"suficiente": false}', 'LY recebe o mesmo');
reset role;
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel, desde) values (pg_temp.mi('Y'), pg_temp.ator('PZ'), 'participante', '2026-12-10 10:00+00');
select is(pg_temp.campo('LY', 'TY1', 'com_acesso') || '/' || pg_temp.campo('LY', 'TY1', 'concluiram'), '5/0', 'com 5 pessoas com acesso o total aparece (0 concluíram)');
reset role;
delete from public.participacoes_ministerio where ministerio_id = pg_temp.mi('Y') and perfil_id = pg_temp.ator('PZ');
select is(pg_temp.totais('LY', 'TY1'), 'ok:{"suficiente": false}', 'voltando a 4, deixa de aparecer');
select is(pg_temp.ler('ADM', 'select array(select jsonb_object_keys(public.totais_conclusao_trilha(' || quote_literal(pg_temp.tri('TG1')) || ')) order by 1)::text'),
          '{com_acesso,concluiram,suficiente}', 'o retorno tem só as 3 chaves de contagem (nada de datas, ids, nomes ou listas)');
select is(pg_temp.totais('ADM', 'TG2'), 'ok:{"indisponivel": true}', 'rascunho não entra em totais');
select is(pg_temp.totais('ADM', 'TG3'), 'ok:{"indisponivel": true}', 'arquivada não entra em totais');
select is(pg_temp.totais('LX', 'TX2'), 'ok:{"indisponivel": true}', 'rascunho de X (LX gerencia): também indisponível');

-- Quem pode pedir (controle positivo acima) -------------------------------------------------------------------------------------------------------------
select is(pg_temp.totais('LX', 'TG1'), 'sem_permissao', 'líder de ministério não vê totais da trilha da igreja');
select is(pg_temp.totais('LY', 'TX1'), 'sem_permissao', 'líder de Y não vê totais da trilha de X');
select is(pg_temp.totais('PX', 'TX1'), 'sem_permissao', 'participante não vê totais');
select is(pg_temp.totais('PEN', 'TG1'), 'sem_permissao', 'pendente não vê');
select is(pg_temp.totais('ANO', 'TG1'), 'negado_banco', 'visitante: sem permissão de executar');
select is(pg_temp.exec('LX', format('select public.totais_conclusao_trilha(%L)::text', gen_random_uuid())), 'sem_permissao', 'trilha que não existe: o mesmo erro de quem não gerencia');
select is(pg_temp.exec('ADM', format('select public.totais_conclusao_trilha(%L)::text', gen_random_uuid())), 'nao_encontrado', 'o administrador é avisado');

-- T13: nada novo sobre pessoas ---------------------------------------------------------------------------------------------------------------------------
select is((select count(*)::int from pg_constraint c
            where c.contype = 'f' and c.conrelid in ('public.trilhas'::regclass, 'public.passos_trilha'::regclass)
              and c.confrelid in ('public.perfis'::regclass, 'auth.users'::regclass)), 0, 'nenhuma chave estrangeira de trilhas ou passos aponta para pessoa ou conta');
select is((select count(*)::int from information_schema.columns
            where table_schema = 'public' and table_name in ('trilhas', 'passos_trilha')
              and (column_name ilike '%pessoa%' or column_name ilike '%perfil%' or column_name ilike '%usuario%' or column_name ilike '%autor%' or column_name ilike '%criado_por%')), 0,
          'nenhuma coluna de trilhas ou passos tem nome de pessoa (sem autoria, sem inscrição)');
select is((select count(*)::int from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and (relname ilike '%trilha%') and relname not in ('trilhas', 'passos_trilha')), 0, 'não existe tabela de inscrição, atribuição ou participantes de trilha');
select is((select count(*)::int from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname ilike '%trilha%'
              and exists (select 1 from unnest(coalesce(p.proargnames, '{}')) a where a ilike '%pessoa%' or a ilike '%perfil%')), 0, 'nenhuma função de trilhas recebe ou devolve pessoa');
select is((select count(*)::int from pg_trigger where tgrelid in ('public.trilhas'::regclass, 'public.passos_trilha'::regclass) and not tgisinternal and tgname not like 'historico\_%'), 2, 'só os 2 gatilhos de escopo (nenhum aviso nasce de trilha)');
select is(pg_temp.ler('PX', 'select (public.meus_dados()::text ilike ''%trilha%'')::text'), 'false', '"Meus dados" não menciona trilhas: nada de trilha é dado da pessoa');
select is(pg_temp.ler('PX', 'select (public.meus_dados() ? ''progresso'')::text'), 'true', 'controle positivo: "Meus dados" segue trazendo o progresso dos estudos (017)');

select * from finish();
rollback;
