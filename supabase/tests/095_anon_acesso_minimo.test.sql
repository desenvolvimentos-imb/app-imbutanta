-- T008 (feature 008): a FOTOGRAFIA DE PRIVILÉGIOS do visitante (papel `anon`), contracts/matriz-acesso-publico.md §4.
-- O requisito: "a regra de acesso sem login é a mais restrita possível e não abre leitura geral nas tabelas
-- existentes". Um teste de comportamento não percebe uma permissão que ninguém exercitou; este percebe: em vez
-- de provar que "a coisa X é negada" (lista infinita), prova que "a lista do que o visitante PODE é exatamente
-- esta". Qualquer porta nova quebra o teste e obriga a decidir de propósito (atualizar a lista e justificar no PR).
--
-- Lê o CATÁLOGO do banco; não depende de massa de dados. `has_*_privilege('anon', ...)` já considera o que o
-- visitante herda de `public` (o grupo de todos), por isso pega também a permissão "esquecida" em função nova.
-- Exceção aprovada na feature 030/T008: leitura do catálogo estrutural (sem texto bíblico), somente linhas publicadas via RLS.
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

-- Tabelas, visões e colunas: LEITURA -------------------------------------------------------------------------------------
-- (1) nenhuma tabela/visão privada legível pelo visitante; o catálogo estrutural público é a única exceção.
select is((select coalesce(string_agg(c.relname, ', ' order by c.relname), '')
             from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relkind in ('r', 'v', 'm', 'p', 'f')
              and has_table_privilege('anon', c.oid, 'select') and c.relname <> 'biblia_catalogos'),
          '', 'A1 a A5: o visitante não tem select em tabela privada nem visão do esquema público');

-- (2) nenhuma coluna legível, exceto as 4 de `ministerios` concedidas pela 002 (para o cadastro; a página pública não as usa)
select is((select coalesce(string_agg(c.relname || '.' || a.attname, ', ' order by c.relname collate "C", a.attname collate "C"), '')
             from pg_class c join pg_namespace n on n.oid = c.relnamespace
             join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
            where n.nspname = 'public' and c.relkind in ('r', 'v', 'm', 'p', 'f')
              and has_column_privilege('anon', c.oid, a.attnum, 'select')),
          'biblia_catalogos.atribuicao, biblia_catalogos.criada_em, biblia_catalogos.edicao, biblia_catalogos.estrutura, biblia_catalogos.fonte, biblia_catalogos.licenca, biblia_catalogos.nome, biblia_catalogos.publicada, biblia_catalogos.revisao, biblia_catalogos.variante, biblia_catalogos.verificado_em, biblia_catalogos.versao, ministerios.ativo, ministerios.descricao, ministerios.id, ministerios.nome',
          'A13/T008: além das 4 colunas de ministerios, só o catálogo estrutural público é legível; nenhuma coluna de avisos');

-- (3) as tabelas desta funcionalidade, uma a uma (mensagem clara se alguém abrir uma delas)
select is(has_table_privilege('anon', 'public.avisos', 'select')
          or has_column_privilege('anon', 'public.avisos', 'titulo', 'select')
          or has_column_privilege('anon', 'public.avisos', 'publico', 'select'),
          false, 'A1/A4: o visitante não lê avisos, nem por coluna (nem a marcação "publico")');
select is(has_table_privilege('anon', 'public.avisos_leitura', 'select'), false, 'A2: o visitante não lê a visão avisos_leitura');
select is(has_table_privilege('anon', 'public.imagens_aviso', 'select')
          or has_column_privilege('anon', 'public.imagens_aviso', 'leitura', 'select'),
          false, 'A3: o visitante não lê imagens_aviso');

-- Escrita: nenhuma -----------------------------------------------------------------------------------------------------------
select is((select coalesce(string_agg(c.relname, ', ' order by c.relname), '')
             from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relkind in ('r', 'v', 'm', 'p', 'f')
              and (has_table_privilege('anon', c.oid, 'insert') or has_table_privilege('anon', c.oid, 'update')
                   or has_table_privilege('anon', c.oid, 'delete') or has_table_privilege('anon', c.oid, 'truncate'))),
          '', 'A6: o visitante não escreve (insert, update, delete, truncate) em nenhuma tabela');
select is((select coalesce(string_agg(c.relname || '.' || a.attname, ', '), '')
             from pg_class c join pg_namespace n on n.oid = c.relnamespace
             join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
            where n.nspname = 'public' and c.relkind in ('r', 'p')
              and (has_column_privilege('anon', c.oid, a.attnum, 'insert') or has_column_privilege('anon', c.oid, a.attnum, 'update'))),
          '', 'A6: o visitante não escreve em nenhuma coluna de nenhuma tabela');

-- Funções: o que o visitante EXECUTA (inventário levantado na T003 + exatamente as 3 desta funcionalidade) ------------------
-- As 13 primeiras são funções de gatilho e utilitários que já existiam (a permissão padrão do banco as deixa
-- executáveis por todos; nenhuma devolve dado de tabela ao visitante). As 3 novas estão na ordem alfabética.
select is((select string_agg(p.proname, ', ' order by p.proname collate "C")
             from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')),
          'cancelar_pedidos_da_conta, datas_todas_no_mes, ler_aviso_publico, ler_imagem_aviso_publica, '
          'liberar_vagas_ao_perder_acesso, liberar_vagas_ao_sair_do_ministerio, listar_avisos_publicos, '
          'nome_dos_metadados, normalizar_nome_grupo, normalizar_nome_ministerio, proteger_lideres_ao_perder_acesso, '
          'proteger_ultimo_administrador, proteger_ultimo_lider, regras_versao_publicada_imutavel, '
          'sincronizar_perfil_auth, validar_pessoa_da_vaga',
          'A7/A8/A10: o visitante executa as 13 funções de antes e SÓ MAIS 3 (as públicas de avisos)');

-- Funções de gestão e de escrita da 007: explícitas, para a mensagem de falha ser clara
select is(has_function_privilege('anon', 'public.listar_avisos_gestao(text, uuid, text, integer)', 'execute')
          or has_function_privilege('anon', 'public.ler_aviso_gestao(uuid)', 'execute')
          or has_function_privilege('anon', 'public.ministerios_para_aviso()', 'execute'),
          false, 'A7: o visitante não executa as funções de gestão da 007');
select is(has_function_privilege('anon', 'public.publicar_aviso(uuid, date, boolean)', 'execute')
          or has_function_privilege('anon', 'public.arquivar_aviso(uuid)', 'execute')
          or has_function_privilege('anon', 'public.excluir_aviso(uuid)', 'execute'),
          false, 'A8: o visitante não executa as funções de escrita da 007');

-- A regra interna: ninguém a executa (só as 3 públicas, por dentro) ---------------------------------------------------------
select is(has_function_privilege('anon', 'public.aviso_esta_publico(uuid, boolean, public.situacao_aviso, date)', 'execute'),
          false, 'A9: o visitante não executa a função interna da regra');
select is(has_function_privilege('authenticated', 'public.aviso_esta_publico(uuid, boolean, public.situacao_aviso, date)', 'execute'),
          false, 'A9: o membro logado também não executa a função interna da regra');

-- As 3 funções públicas executam para o visitante E para o membro logado (o dado é o mesmo, público) ------------------------
select is(has_function_privilege('authenticated', 'public.listar_avisos_publicos(integer)', 'execute'), true, 'o membro logado executa listar_avisos_publicos');
select is(has_function_privilege('authenticated', 'public.ler_aviso_publico(uuid)', 'execute'), true, 'o membro logado executa ler_aviso_publico');
select is(has_function_privilege('authenticated', 'public.ler_imagem_aviso_publica(uuid, text)', 'execute'), true, 'o membro logado executa ler_imagem_aviso_publica');

-- As permissões da 007 NÃO mudaram: leitores sem `publico` nem `criado_por`, sem escrita direta -------------------------------
select is((select string_agg(a.attname, ', ' order by a.attname collate "C")
             from pg_attribute a
            where a.attrelid = 'public.avisos'::regclass and a.attnum > 0 and not a.attisdropped
              and has_column_privilege('authenticated', a.attrelid, a.attnum, 'select')),
          'atualizado_em, criado_em, editado_em, fixado, id, imagem_alt, imagem_versao, ministerio_id, publicado_em, referencias_biblicas, situacao, texto, titulo, validade',
          'f: o membro logado lê as 14 colunas de avisos (as 13 de sempre e, desde a 030, referencias_biblicas; sem publico e sem criado_por)');
select is(has_column_privilege('authenticated', 'public.avisos', 'publico', 'select')
          or has_column_privilege('authenticated', 'public.avisos', 'criado_por', 'select'),
          false, 'f: publico e criado_por seguem fora da permissão do membro logado');
select is(has_table_privilege('authenticated', 'public.avisos', 'insert')
          or has_table_privilege('authenticated', 'public.avisos', 'update')
          or has_table_privilege('authenticated', 'public.avisos', 'delete')
          or has_table_privilege('authenticated', 'public.imagens_aviso', 'insert')
          or has_table_privilege('authenticated', 'public.imagens_aviso', 'update')
          or has_table_privilege('authenticated', 'public.imagens_aviso', 'delete'),
          false, 'f: o membro logado continua sem escrita direta em avisos e imagens');
select is(has_table_privilege('authenticated', 'public.avisos_leitura', 'select'), true, 'f: a visão avisos_leitura continua legível pelo membro logado');

select * from finish();
rollback;
