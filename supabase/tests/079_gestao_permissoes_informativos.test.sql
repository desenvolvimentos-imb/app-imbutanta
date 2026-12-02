-- T028: quem pode ESCREVER (feature 007, matriz §4): 6 operações x 3 escopos (geral, X, Y) x 13 atores.
-- Cada asserção compara o MAPA INTEIRO dos atores com o esperado (tenta + mapa_tenta desfazem tudo).
-- O administrador é o controle positivo de todo mapa: se ele falhar, o teste está errado, não a regra.
-- Negado = `sem_permissao` (idêntico para informativo existente e inexistente), exceto o administrador,
-- que em id inexistente recebe `nao_encontrado`; o visitante (ANO) leva `negado_banco` (sem execute).
begin;
create extension if not exists pgtap with schema extensions;
select plan(28);

\ir fixtures/informativos_matriz.inc

select ok(pg_temp.massa_ok(), 'a massa de teste existe');

-- Texto de imagem mínima e válida (JPEG), usada nas chamadas de imagem
create function pg_temp.jpeg() returns text language sql immutable as
  $$ select '''\xffd8ffe000104a46494600010100000100010000ffd9''::bytea' $$;

-- Quem escreve em cada escopo: só o administrador no geral; admin + líderes aprovados nos ministérios.
-- (REC é líder de X só no papel: a conta perdeu o acesso. PEN está pendente.)
-- 1. criar_informativo -------------------------------------------------------------------------------
select is(pg_temp.mapa_tenta('select public.criar_informativo(null::uuid, ''Título'', ''Texto'', false, false, null)'),
          pg_temp.esperado_tenta('ADM'), 'criar no GERAL: só o administrador');
select is(pg_temp.mapa_tenta(format('select public.criar_informativo(%L, ''Título'', ''Texto'', false, false, null)', pg_temp.mi('X'))),
          pg_temp.esperado_tenta('ADM LX LXY'), 'criar em X: administrador e líderes de X');
select is(pg_temp.mapa_tenta(format('select public.criar_informativo(%L, ''Título'', ''Texto'', false, false, null)', pg_temp.mi('Y'))),
          pg_temp.esperado_tenta('ADM LY LXY'), 'criar em Y: administrador e líderes de Y');

-- 2. editar_informativo (informativo publicado, sem mexer em fixado/validade/público) ---------------------
select is(pg_temp.mapa_tenta(format('select public.editar_informativo(%L, ''Outro título'', ''Outro texto'', true, false, null)', pg_temp.inf('G2'))),
          pg_temp.esperado_tenta('ADM'), 'editar no GERAL (G2): só o administrador');
select is(pg_temp.mapa_tenta(format('select public.editar_informativo(%L, ''Outro título'', ''Outro texto'', true, false, null)', pg_temp.inf('X2'))),
          pg_temp.esperado_tenta('ADM LX LXY'), 'editar em X (X2): administrador e líderes de X');
select is(pg_temp.mapa_tenta(format('select public.editar_informativo(%L, ''Outro título'', ''Outro texto'', false, false, null)', pg_temp.inf('Y2'))),
          pg_temp.esperado_tenta('ADM LY LXY'), 'editar em Y (Y2): administrador e líderes de Y');

-- 3. publicar_informativo (rascunhos) -------------------------------------------------------------------------
select is(pg_temp.mapa_tenta(format('select public.publicar_informativo(%L)', pg_temp.inf('G1'))),
          pg_temp.esperado_tenta('ADM'), 'publicar no GERAL (G1): só o administrador');
select is(pg_temp.mapa_tenta(format('select public.publicar_informativo(%L)', pg_temp.inf('X1'))),
          pg_temp.esperado_tenta('ADM LX LXY'), 'publicar em X (X1): administrador e líderes de X');
select is(pg_temp.mapa_tenta(format('select public.publicar_informativo(%L)', pg_temp.inf('Y1'))),
          pg_temp.esperado_tenta('ADM LY LXY'), 'publicar em Y (Y1): administrador e líderes de Y');

-- 4. fixar (por editar_informativo, em rascunho: a permissão é a mesma e não esbarra no limite) -----------------
select is(pg_temp.mapa_tenta(format('select public.editar_informativo(%L, ''Informativo G1'', ''Texto'', true, false, null)', pg_temp.inf('G1'))),
          pg_temp.esperado_tenta('ADM'), 'fixar no GERAL: só o administrador');
select is(pg_temp.mapa_tenta(format('select public.editar_informativo(%L, ''Informativo X1'', ''Texto'', true, false, null)', pg_temp.inf('X1'))),
          pg_temp.esperado_tenta('ADM LX LXY'), 'fixar em X: administrador e líderes de X');
select is(pg_temp.mapa_tenta(format('select public.editar_informativo(%L, ''Informativo Y1'', ''Texto'', true, false, null)', pg_temp.inf('Y1'))),
          pg_temp.esperado_tenta('ADM LY LXY'), 'fixar em Y: administrador e líderes de Y');

-- 5. salvar_imagem_informativo ---------------------------------------------------------------------------------
select is(pg_temp.mapa_tenta(format('select public.salvar_imagem_informativo(%L, ''Descrição'', %s, %s)', pg_temp.inf('G1'), pg_temp.jpeg(), pg_temp.jpeg())),
          pg_temp.esperado_tenta('ADM'), 'salvar imagem no GERAL: só o administrador');
select is(pg_temp.mapa_tenta(format('select public.salvar_imagem_informativo(%L, ''Descrição'', %s, %s)', pg_temp.inf('X1'), pg_temp.jpeg(), pg_temp.jpeg())),
          pg_temp.esperado_tenta('ADM LX LXY'), 'salvar imagem em X: administrador e líderes de X');
select is(pg_temp.mapa_tenta(format('select public.salvar_imagem_informativo(%L, ''Descrição'', %s, %s)', pg_temp.inf('Y1'), pg_temp.jpeg(), pg_temp.jpeg())),
          pg_temp.esperado_tenta('ADM LY LXY'), 'salvar imagem em Y: administrador e líderes de Y');

-- 6. remover_imagem_informativo ------------------------------------------------------------------------------------
select is(pg_temp.mapa_tenta(format('select public.remover_imagem_informativo(%L)', pg_temp.inf('G1'))),
          pg_temp.esperado_tenta('ADM'), 'remover imagem no GERAL: só o administrador');
select is(pg_temp.mapa_tenta(format('select public.remover_imagem_informativo(%L)', pg_temp.inf('X1'))),
          pg_temp.esperado_tenta('ADM LX LXY'), 'remover imagem em X: administrador e líderes de X');
select is(pg_temp.mapa_tenta(format('select public.remover_imagem_informativo(%L)', pg_temp.inf('Y1'))),
          pg_temp.esperado_tenta('ADM LY LXY'), 'remover imagem em Y: administrador e líderes de Y');

-- Informativo INEXISTENTE: o administrador é avisado; os demais recebem o MESMO erro do existente --------------
create function pg_temp.esperado_inexistente() returns text language sql immutable as
  $$ select replace(pg_temp.esperado_tenta('', 'sem_permissao'), 'ADM:sem_permissao', 'ADM:nao_encontrado') $$;

select is(pg_temp.mapa_tenta('select public.editar_informativo(''00000000-0000-0000-0000-0000000000ff'', ''T'', ''T'', false, false, null)'),
          pg_temp.esperado_inexistente(), 'editar id inexistente: administrador nao_encontrado, os demais sem_permissao');
select is(pg_temp.mapa_tenta('select public.publicar_informativo(''00000000-0000-0000-0000-0000000000ff'')'),
          pg_temp.esperado_inexistente(), 'publicar id inexistente: administrador nao_encontrado, os demais sem_permissao');
select is(pg_temp.mapa_tenta(format('select public.salvar_imagem_informativo(''00000000-0000-0000-0000-0000000000ff'', ''D'', %s, %s)', pg_temp.jpeg(), pg_temp.jpeg())),
          pg_temp.esperado_inexistente(), 'salvar imagem em id inexistente: administrador nao_encontrado, os demais sem_permissao');
select is(pg_temp.mapa_tenta('select public.remover_imagem_informativo(''00000000-0000-0000-0000-0000000000ff'')'),
          pg_temp.esperado_inexistente(), 'remover imagem em id inexistente: administrador nao_encontrado, os demais sem_permissao');

-- Quem NÃO pode, não altera nada: nada vazou das tentativas acima (os mapas desfazem tudo) -------------------------
select is((select titulo from public.informativos where id = pg_temp.inf('G2')), 'Informativo G2', 'G2 continua com o título de antes');
select is((select count(*) from public.informativos where id = any (pg_temp.ids_da_massa())), 12::bigint, 'nenhum informativo foi criado ou perdido');
select is((select count(*) from public.imagens_informativo where informativo_id = any (pg_temp.ids_da_massa())), 6::bigint, 'nenhuma imagem foi criada ou perdida');

-- Quem não gere não consegue nem TRAVAR: a permissão é conferida antes do `for update` ------------------------------
select is(pg_temp.tenta('PX', format('select public.publicar_informativo(%L)', pg_temp.inf('G1'))), 'sem_permissao',
          'participante comum recebe sem_permissao ao tentar publicar rascunho geral');
select is(pg_temp.tenta('ANO', format('select public.editar_informativo(%L, ''T'', ''T'', false, false, null)', pg_temp.inf('G2'))), 'negado_banco',
          'visitante: sem execute nas funções de escrita');

select * from finish();
rollback;
