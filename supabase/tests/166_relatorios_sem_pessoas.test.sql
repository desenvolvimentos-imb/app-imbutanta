-- T022 (feature 020): os relatórios NÃO guardam nada novo sobre pessoas e não devolvem dado pessoal (R-T7, R-T9 e R-T10, RF-004 e RF-005).
-- Prova no catálogo do banco: nenhuma tabela de relatório, nenhuma função que escreve, nenhuma coluna devolvida de sexo, telefone, e-mail, motivo ou id de pessoa;
-- as funções só rodam para quem está logado; "Meus dados" não mencionam os relatórios. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

\ir fixtures/relatorios_massa.inc

select ok(pg_temp.relatorios_ok(), 'a massa de teste dos relatórios existe');

select is((select count(*)::int from pg_proc where pronamespace = 'public'::regnamespace and proname like 'relatorio\_%'), 7, 'existem as 7 funções de relatório (6 da 020 e relatorio_instalacao_app da 025, só contagens anônimas)');
select is((select count(*)::int from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p', 'v', 'm') and relname ilike '%relatorio%'), 0,
          'nenhuma tabela, visão ou visão materializada de relatório: tudo é calculado na hora');
select is((select count(*)::int from pg_proc where pronamespace = 'public'::regnamespace and proname like 'relatorio\_%' and prosrc ~* '\m(insert|update|delete)\M'), 0,
          'nenhuma função de relatório escreve no banco (não registra quem consultou)');
select is((select count(*)::int from pg_proc where pronamespace = 'public'::regnamespace and proname like 'relatorio\_%'
              and replace(pg_get_function_result(oid), 'vagas_sem_pessoa', '') ~* '(sexo|telefone|email|motivo|perfil|pessoa|usuario)'), 0,
          'nenhuma função de relatório devolve sexo, telefone, e-mail, motivo, perfil ou pessoa');
select is((select count(*)::int from pg_proc where pronamespace = 'public'::regnamespace and proname like 'relatorio\_%'
              and prosrc ~* '(dados_pessoais|sexo|telefone|motivo)'), 0, 'nenhuma função de relatório lê dados pessoais, sexo, telefone ou motivo de recusa');
select is((select count(*)::int from pg_proc where pronamespace = 'public'::regnamespace and proname like 'relatorio\_%'
              and (has_function_privilege('anon', oid, 'execute') or not has_function_privilege('authenticated', oid, 'execute'))), 0,
          'as funções de relatório rodam para quem está logado e nunca para o visitante');
select is((select count(*)::int from pg_proc where pronamespace = 'public'::regnamespace and proname in ('exigir_acesso_relatorio', 'validar_periodo_relatorio', 'percentual_relatorio', 'registrar_saida_ministerio')
              and has_function_privilege('authenticated', oid, 'execute')), 0, 'as funções auxiliares não são chamáveis pela API');
select is((select count(*)::int from information_schema.columns where table_schema = 'public' and table_name = 'saidas_ministerio'
              and (column_name ilike '%perfil%' or column_name ilike '%pessoa%' or column_name ilike '%usuario%' or column_name ilike '%nome%')), 0, 'saidas_ministerio não tem coluna de pessoa');
select is(pg_temp.ler('PX', 'select (public.meus_dados()::text ~* ''(saida|relatorio)'')::text'), 'false', '"Meus dados" não menciona saídas nem relatórios: nada de relatório é dado da pessoa');
select is(pg_temp.ler('PX', 'select (public.meus_dados() ? ''progresso'')::text'), 'true', 'controle positivo: "Meus dados" segue trazendo o progresso dos estudos');

select * from finish();
rollback;
