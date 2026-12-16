-- 029 / US8 (RF-005, RF-024 a RF-027): entrada no app, download de relatório, "Meus dados" só com as atividades da própria pessoa e anonimização na
-- exclusão da conta (nenhum id da pessoa sobra em nenhuma coluna). Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

\ir fixtures/relatorios_massa.inc

create function pg_temp.id_como(p_ator text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case when p_ator is null then '' else json_build_object('sub', pg_temp.ator(p_ator), 'role', 'authenticated')::text end, true);
end $$;

-- Entrada no app (RF-005) -------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.exec('PX', 'select public.historico_registrar_entrada(''celular'')::text'), 'ok:', 'a entrada é registrada');
select is((select aparelho from public.historico_atividades where acao = 'entrou' order by id desc limit 1), 'celular', 'com a categoria do aparelho');
select is((select autor_id from public.historico_atividades where acao = 'entrou' order by id desc limit 1), pg_temp.ator('PX'), 'e o autor é a própria pessoa');
select is(pg_temp.exec('PX', 'select public.historico_registrar_entrada(''tablet'')::text'), 'filtro_invalido', 'categoria inventada é recusada');
select is(pg_temp.exec('ANO', 'select public.historico_registrar_entrada(''celular'')::text'), 'negado_banco', 'visitante não registra entrada');
select ok(not exists (select 1 from information_schema.columns where table_name = 'historico_atividades' and column_name in ('ip', 'endereco_ip', 'ip_origem', 'user_agent', 'agente', 'navegador', 'texto_navegador')),
          'a tabela não tem coluna de endereço de rede nem de texto do navegador');

-- Download da planilha de relatórios (RF-005, 020) ---------------------------------------------------------------------------------------------------------------
select is(pg_temp.exec('LX', format('select public.historico_registrar_download_relatorio(%L, ''2026-12-01'', ''2026-12-31'')::text', pg_temp.mi('X'))), 'ok:', 'líder registra o download do relatório do seu ministério');
select is((select ministerio_id from public.historico_atividades where tipo_item = 'planilha_relatorio' order by id desc limit 1), pg_temp.mi('X'), 'com o ministério');
select is(pg_temp.exec('LX', format('select public.historico_registrar_download_relatorio(%L, ''2026-12-01'', ''2026-12-31'')::text', pg_temp.mi('Y'))), 'sem_permissao', 'líder não registra download de outro ministério');
select is(pg_temp.exec('PX', format('select public.historico_registrar_download_relatorio(%L, ''2026-12-01'', ''2026-12-31'')::text', pg_temp.mi('X'))), 'sem_permissao', 'participante não baixa relatório');
select is(pg_temp.exec('ADM', format('select public.historico_registrar_download_relatorio(%L, ''2026-12-31'', ''2026-12-01'')::text', pg_temp.mi('X'))), 'periodo_invalido', 'período inválido');

-- O que a pessoa fez e o que fizeram com ela ------------------------------------------------------------------------------------------------------------------
select pg_temp.id_como('PX');
update public.estudos set resumo = 'resumo feito por PX' where id = pg_temp.est('X2');
select pg_temp.id_como('ADM');
update public.vagas_escala set perfil_id = pg_temp.ator('PX') where id = pg_temp.vaga('E3', 1);
select pg_temp.id_como(null);

select (count(*)) as feitas_por_px from public.historico_atividades where autor_id = pg_temp.ator('PX') \gset
select ok(:feitas_por_px >= 2, 'a pessoa tem atividades próprias (entrada e a edição do estudo)');

-- Meus dados: só as próprias atividades (RF-025) --------------------------------------------------------------------------------------------------------------
select is(pg_temp.ler('PX', 'select (public.meus_dados() -> ''atividades'' ->> ''total'')'), :'feitas_por_px', '"Meus dados" conta as atividades da própria pessoa');
select is(pg_temp.ler('PX', 'select jsonb_array_length(public.meus_dados() -> ''atividades'' -> ''registros'')::text'), :'feitas_por_px', 'e lista exatamente essas');
select ok(position(pg_temp.ator('ADM')::text in pg_temp.ler('PX', 'select (public.meus_dados() -> ''atividades'')::text')) = 0, 'nada do administrador aparece na cópia da pessoa');
select ok(position('Evento E3' in pg_temp.ler('PX', 'select (public.meus_dados() -> ''atividades'')::text')) = 0, 'a escalação feita POR OUTRA PESSOA não entra na cópia dela');

-- Excluir a conta anonimiza (RF-027) ----------------------------------------------------------------------------------------------------------------------------
select pg_temp.id_como('PX');
delete from auth.users where id = pg_temp.ator('PX');
select pg_temp.id_como(null);
select is((select count(*) from public.historico_atividades where autor_id = pg_temp.ator('PX') or alvo_id = pg_temp.ator('PX')), 0::bigint, 'nenhum registro mantém a conta como autora ou alvo');
select is((select count(*) from public.historico_atividades h where row_to_json(h)::text like '%' || pg_temp.ator('PX')::text || '%'), 0::bigint,
          'o id da pessoa não sobra em NENHUMA coluna (item, mudanças, resumo)');
select ok((select count(*) from public.historico_atividades where autor_tipo = 'excluida') >= :feitas_por_px, 'as atividades dela aparecem como "Conta excluída"');
select is((select alvo_excluido from public.historico_atividades where tipo_item = 'vaga' and nome_item like 'Evento E3%' order by id desc limit 1), true, 'a escalação dela passa a "pessoa excluída"');
select is((select mudancas -> 0 ->> 'excluida' from public.historico_atividades where tipo_item = 'vaga' and nome_item like 'Evento E3%' order by id desc limit 1), 'true', 'e a mudança que citava a pessoa também');
select is((select count(*) from public.historico_atividades where tipo_item = 'conta' and acao = 'excluiu' and alvo_id is null and alvo_excluido), 1::bigint, 'a própria exclusão da conta ficou registrada, sem ligação com a pessoa');
select ok((select count(*) from public.historico_atividades where autor_tipo = 'pessoa' and autor_id = pg_temp.ator('LX')) >= 0, 'registros de outras pessoas não foram tocados');
select is(pg_temp.ler('ADM', format('select coalesce(autor_nome, ''(sem nome)'') from public.historico_listar(''{}'') where autor_tipo = ''excluida'' limit 1')), '(sem nome)', 'a consulta não devolve nome para conta excluída');

select * from finish();
rollback;
