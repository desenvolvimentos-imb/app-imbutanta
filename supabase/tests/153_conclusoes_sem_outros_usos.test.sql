-- T039 (feature 017): a conclusão NÃO alimenta nada além do que o contrato diz (regra C10, RF-026). Prova por varredura do catálogo do banco: nenhum gatilho
-- na tabela; só as funções e visões do contrato citam `conclusoes_estudo`; nenhuma política de outra tabela e nenhuma função de avisos a usa.
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

select is((select count(*)::int from pg_trigger where tgrelid = 'public.conclusoes_estudo'::regclass and not tgisinternal), 0, 'nenhum gatilho na tabela de conclusões (nenhum aviso nasce dela)');

select is((select coalesce(array_agg(p.proname::text order by p.proname), '{}')
             from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.prosrc ilike '%conclusoes_estudo%'),
          array['desmarcar_conclusao_estudo', 'limpar_meu_progresso', 'marcar_conclusao_estudo', 'meus_dados', 'totais_conclusao_estudo', 'totais_conclusao_trilha'],
          'só as funções do contrato (017 e 019) citam a tabela (nenhuma de avisos, relatórios ou ranking)');

select is((select coalesce(array_agg(viewname::text order by viewname), '{}') from pg_views where schemaname = 'public' and definition ilike '%conclusoes_estudo%'),
          array['estudos_com_progresso', 'passos_trilha_leitura', 'trilhas_leitura'], 'só as visões do progresso (estudos e trilhas) leem a tabela');

select is((select count(*)::int from pg_policies where tablename <> 'conclusoes_estudo' and (qual ilike '%conclusoes_estudo%' or with_check ilike '%conclusoes_estudo%')), 0,
          'nenhuma política de outra tabela depende das conclusões');

select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and (p.proname like '%aviso%') and p.prosrc ilike '%conclus%'), 0, 'nenhuma função de avisos cita conclusão');

select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and (p.proname like '%ranking%' or p.proname like '%relatorio%') and p.prosrc ilike '%conclus%'
              -- 020: o relatório da liderança só CHAMA as funções de totais (limiar de 5, sem pessoas); nenhuma função lê a tabela (conferido no primeiro teste)
              and p.proname <> 'relatorio_estudos'), 0, 'nenhum ranking ou relatório usa conclusões (a não ser pelos totais anônimos, na 020)');

select * from finish();
rollback;
