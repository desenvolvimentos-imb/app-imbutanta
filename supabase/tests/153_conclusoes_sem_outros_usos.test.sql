-- T039 (feature 017): a conclusão NÃO alimenta nada além do que o contrato diz (regra C10, RF-026). Prova por varredura do catálogo do banco: nenhum gatilho
-- na tabela; só as funções e visões do contrato citam `conclusoes_estudo`; nenhuma política de outra tabela e nenhuma função de avisos a usa.
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

select is((select count(*)::int from pg_trigger where tgrelid = 'public.conclusoes_estudo'::regclass and not tgisinternal), 0, 'nenhum gatilho na tabela de conclusões (nenhum aviso nasce dela)');

select is((select coalesce(array_agg(p.proname::text order by p.proname), '{}')
             from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.prosrc ilike '%conclusoes_estudo%'),
          array['desmarcar_conclusao_estudo', 'limpar_meu_progresso', 'marcar_conclusao_estudo', 'meus_dados', 'totais_conclusao_estudo'],
          'só as 5 funções do contrato citam a tabela (nenhuma de avisos, relatórios ou ranking)');

select is((select coalesce(array_agg(viewname::text order by viewname), '{}') from pg_views where schemaname = 'public' and definition ilike '%conclusoes_estudo%'),
          array['estudos_com_progresso'], 'só a visão do progresso lê a tabela');

select is((select count(*)::int from pg_policies where tablename <> 'conclusoes_estudo' and (qual ilike '%conclusoes_estudo%' or with_check ilike '%conclusoes_estudo%')), 0,
          'nenhuma política de outra tabela depende das conclusões');

select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and (p.proname like '%aviso%') and p.prosrc ilike '%conclus%'), 0, 'nenhuma função de avisos cita conclusão');

select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and (p.proname like '%ranking%' or p.proname like '%relatorio%') and p.prosrc ilike '%conclus%'), 0, 'nenhum ranking ou relatório usa conclusões');

select * from finish();
rollback;
