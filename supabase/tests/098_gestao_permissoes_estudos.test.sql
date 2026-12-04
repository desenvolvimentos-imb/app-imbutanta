-- T035: QUEM pode escrever (feature 010), pela matriz §4 (contracts/matriz-permissoes.md): 3 operações (`salvar_estudo`
-- criando, `salvar_estudo` atualizando e `guardar_imagem_pendente_estudo`) x escopos G, X e Y x os 13 atores. Quem não
-- gerencia o escopo recebe `sem_permissao` e NADA muda (contagem antes e depois). `nao_encontrado` só para o ADM.
-- Cada comando roda como o ator num sub-bloco que SEMPRE desfaz (pg_temp.tenta), então "ok_desfazer" = teria dado certo.
-- Relógio fixo pela massa: hoje = 2026-12-10 (São Paulo).
begin;
create extension if not exists pgtap with schema extensions;
select plan(26);

\ir fixtures/estudos_matriz.inc

-- Os comandos testados.
create function pg_temp.criar(p_min uuid) returns text language sql immutable as $$
  select format($f$select public.salvar_estudo(null, %L, 'Título', 'Resumo', null, '[]'::jsonb)$f$, p_min)
$$;
create function pg_temp.atualizar(p_id uuid) returns text language sql immutable as $$
  select format($f$select public.salvar_estudo(%L, null, 'Título novo', 'Resumo novo', null,
                   jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'tipo', 'texto', 'texto', 'Novo texto.')))$f$, p_id)
$$;
create function pg_temp.pendente() returns text language sql immutable as $$
  select $f$select public.guardar_imagem_pendente_estudo('foto', 1, 1, '\xffd8ffe000104a46494600010100000100010000ffd9'::bytea, null)$f$
$$;
create function pg_temp.contagens() returns text language sql as $$
  select (select count(*) from public.estudos)::text || '/' || (select count(*) from public.blocos_estudo)::text || '/'
      || (select count(*) from public.imagens_estudo)::text || '/' || (select count(*) from public.imagens_pendentes_estudo)::text
$$;
-- O valor de uma consulta, como o ator (texto).
create function pg_temp.valor(p_ator text, p_consulta text) returns text language plpgsql as $$
declare
  v text;
begin
  perform pg_temp.como(p_ator);
  execute p_consulta into v;
  reset role;
  return v;
end $$;

select ok(pg_temp.massa_ok(), 'a massa de teste existe');
create temp table antes as select pg_temp.contagens() as c;

-- Criar (salvar_estudo com p_id nulo) -----------------------------------------------------------------------------
select is(pg_temp.mapa_tenta(pg_temp.criar(null)), pg_temp.esperado_tenta('ADM'), 'criar estudo GERAL: só o ADM');
select is(pg_temp.mapa_tenta(pg_temp.criar(pg_temp.mi('X'))), pg_temp.esperado_tenta('ADM LX LXY'), 'criar em X: ADM, LX e LXY');
select is(pg_temp.mapa_tenta(pg_temp.criar(pg_temp.mi('Y'))), pg_temp.esperado_tenta('ADM LY LXY'), 'criar em Y: ADM, LY e LXY');
select is(pg_temp.mapa_tenta(pg_temp.criar(pg_temp.mi('Z')), array['ADM','LZ','PZ']),
          'ADM:ministerio_inativo LZ:sem_permissao PZ:sem_permissao',
          'criar em Z (desativado): o ADM recebe ministerio_inativo; LZ (deixou de ser líder válido) e PZ, sem_permissao');

-- Atualizar (salvar_estudo com o id) ------------------------------------------------------------------------------
select is(pg_temp.mapa_tenta(pg_temp.atualizar(pg_temp.est('G2'))), pg_temp.esperado_tenta('ADM'), 'atualizar o geral G2: só o ADM');
select is(pg_temp.mapa_tenta(pg_temp.atualizar(pg_temp.est('G1'))), pg_temp.esperado_tenta('ADM'), 'atualizar o rascunho geral G1: só o ADM');
select is(pg_temp.mapa_tenta(pg_temp.atualizar(pg_temp.est('X2'))), pg_temp.esperado_tenta('ADM LX LXY'), 'atualizar X2: ADM, LX e LXY');
select is(pg_temp.mapa_tenta(pg_temp.atualizar(pg_temp.est('X3'))), pg_temp.esperado_tenta('ADM LX LXY'), 'atualizar o arquivado X3: ADM, LX e LXY');
select is(pg_temp.mapa_tenta(pg_temp.atualizar(pg_temp.est('Y2'))), pg_temp.esperado_tenta('ADM LY LXY'), 'atualizar Y2: ADM, LY e LXY');
select is(pg_temp.mapa_tenta(pg_temp.atualizar(pg_temp.est('Y1'))), pg_temp.esperado_tenta('ADM LY LXY'), 'atualizar o rascunho Y1: ADM, LY e LXY');
select is(pg_temp.mapa_tenta(pg_temp.atualizar(pg_temp.est('Z1')), array['ADM','LZ','PZ']),
          'ADM:ok_desfazer LZ:sem_permissao PZ:sem_permissao',
          'atualizar Z1 (ministério desativado): só o ADM; LZ não é mais líder válido');

-- Id inexistente: nao_encontrado só para o ADM; os demais, sem_permissao (não revelar a existência) -------------------
select is(pg_temp.mapa_tenta(pg_temp.atualizar('00000000-0000-4000-8000-000000000000')),
          replace(pg_temp.esperado_tenta(''), 'ADM:sem_permissao', 'ADM:nao_encontrado'),
          'id inexistente: nao_encontrado só para o ADM; os demais, sem_permissao');

-- Guardar imagem pendente (não tem escopo: vale para quem gerencia ALGUM escopo ativo) ------------------------------------
select is(pg_temp.mapa_tenta(pg_temp.pendente()), pg_temp.esperado_tenta('ADM LX LY LXY'), 'guardar pendente: ADM, LX, LY e LXY');
select is(pg_temp.mapa_tenta(pg_temp.pendente(), array['LZ','PZ']), 'LZ:sem_permissao PZ:sem_permissao',
          'guardar pendente: LZ (só liderava o ministério desativado) e PZ não podem');

-- ministerios_para_estudo: só os ATIVOS que a pessoa gerencia ----------------------------------------------------------------
select is(pg_temp.valor('ADM', format('select count(*) from public.ministerios_para_estudo() where id = any (array[%L, %L, %L]::uuid[])', pg_temp.mi('X'), pg_temp.mi('Y'), pg_temp.mi('Z'))),
          '2', 'ministerios_para_estudo: ADM recebe X e Y (Z desativado nunca)');
select is(pg_temp.valor('LXY', format('select string_agg(nome, %L order by nome) from public.ministerios_para_estudo() where id = any (array[%L, %L, %L]::uuid[])', ',', pg_temp.mi('X'), pg_temp.mi('Y'), pg_temp.mi('Z'))),
          'Ministério X (teste),Ministério Y (teste)', 'ministerios_para_estudo: LXY recebe X e Y');
select is(pg_temp.valor('LX', format('select string_agg(nome, %L) from public.ministerios_para_estudo() where id = any (array[%L, %L, %L]::uuid[])', ',', pg_temp.mi('X'), pg_temp.mi('Y'), pg_temp.mi('Z'))),
          'Ministério X (teste)', 'ministerios_para_estudo: LX recebe só X');
select is(pg_temp.mapa(format('select count(*) from public.ministerios_para_estudo() where id = any (array[%L, %L, %L]::uuid[])', pg_temp.mi('X'), pg_temp.mi('Y'), pg_temp.mi('Z'))),
          pg_temp.esperado('ADM LX LY LXY'), 'ministerios_para_estudo: só ADM, LX, LY e LXY recebem algo (PX, REB, EXP, ENT, NM, PY, PEN e REC não)');
select is(pg_temp.tenta('ANO', 'select * from public.ministerios_para_estudo()'), 'negado_banco', 'ministerios_para_estudo: o visitante não executa');

-- O visitante (anon) não executa nenhuma função de escrita -----------------------------------------------------------------
select is(pg_temp.tenta('ANO', pg_temp.criar(null)), 'negado_banco', 'ANO não cria');
select is(pg_temp.tenta('ANO', pg_temp.atualizar(pg_temp.est('G2'))), 'negado_banco', 'ANO não atualiza');
select is(pg_temp.tenta('ANO', pg_temp.pendente()), 'negado_banco', 'ANO não guarda imagem');
select is(pg_temp.tenta('ADM', format('select public.exigir_gestor_estudo(%L)', pg_temp.est('G2'))), 'negado_banco',
          'exigir_gestor_estudo é interna: nem o ADM a executa direto');

-- Nada mudou no banco depois de tudo isso (as recusas não gravaram nada) -----------------------------------------------------------
select is(pg_temp.contagens(), (select c from antes), 'as contagens de estudos, blocos, imagens e pendentes são as mesmas de antes');
select is((select count(*) from public.estudos where id = any (pg_temp.ids_da_massa()) and titulo like 'Título%'), 0::bigint,
          'nenhum estudo da massa foi alterado');

select * from finish();
rollback;
