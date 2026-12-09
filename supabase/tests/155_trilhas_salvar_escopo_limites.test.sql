-- T009 (feature 019): CRIAR e EDITAR trilhas (matriz §1, regras T3, T4 e T7). Prova: quem gerencia cada escopo cria e edita; o estudo tem de caber no escopo
-- (igreja: só estudos da igreja; ministério X: da igreja e de X; nunca de Y); estudo NOVO tem de estar publicado; limites de passos, de trilhas por
-- escopo e de tamanhos; recusa IDÊNTICA para trilha inexistente e proibida. Controle positivo em cada negação. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(46);

\ir fixtures/trilhas_massa.inc

create function pg_temp.passos(variadic p_codigos text[]) returns text language sql as $$
  select coalesce(jsonb_agg(jsonb_build_object('estudo', pg_temp.est(c), 'observacao', null)), '[]'::jsonb)::text from unnest(p_codigos) c
$$;
create function pg_temp.salvar(p_ator text, p_id uuid, p_min uuid, p_nome text, p_passos text, p_versao integer default null, p_desc text default '')
returns text language sql as $$
  select pg_temp.exec(p_ator, format('select public.salvar_trilha(%L, %L, %L, %L, %L::jsonb, %L)::text', p_id, p_min, p_nome, p_desc, p_passos, p_versao))
$$;

select ok(pg_temp.trilhas_ok(), 'a massa de teste das trilhas existe');

-- T7: quem cria em cada escopo (controle positivo: o administrador e a líder criam) -----------------------------------------------------------------
select ok(pg_temp.salvar('ADM', null, null, 'Primeiros passos', pg_temp.passos('G2')) like 'ok:{"id": %', 'ADM cria trilha da igreja');
select is(pg_temp.salvar('LX', null, null, 'Da igreja', pg_temp.passos('G2')), 'sem_permissao', 'líder de ministério NÃO cria trilha da igreja');
select is(pg_temp.salvar('PX', null, null, 'Da igreja', pg_temp.passos('G2')), 'sem_permissao', 'participante não cria');
select is(pg_temp.salvar('PEN', null, null, 'Da igreja', pg_temp.passos('G2')), 'sem_permissao', 'pendente não cria');
select is(pg_temp.salvar('ANO', null, null, 'Da igreja', pg_temp.passos('G2')), 'negado_banco', 'visitante: sem permissão de executar');
select ok(pg_temp.salvar('LX', null, pg_temp.mi('X'), 'Trilha de X', pg_temp.passos('G2', 'X2')) like 'ok:{"id": %', 'LX cria trilha do ministério X');
select ok(pg_temp.salvar('LXY', null, pg_temp.mi('X'), 'Outra de X', pg_temp.passos('X2')) like 'ok:%', 'LXY (também líder de X) cria em X');
select is(pg_temp.salvar('LY', null, pg_temp.mi('X'), 'Invasão', pg_temp.passos('G2')), 'sem_permissao', 'líder de Y não cria em X');
select is(pg_temp.salvar('PX', null, pg_temp.mi('X'), 'Participante', pg_temp.passos('X2')), 'sem_permissao', 'participante de X não cria em X');
select ok(pg_temp.salvar('ADM', null, pg_temp.mi('Y'), 'Do admin em Y', pg_temp.passos('Y2')) like 'ok:%', 'ADM cria em qualquer ministério');
select is(pg_temp.salvar('ADM', null, gen_random_uuid(), 'Ministério fantasma', pg_temp.passos('G2')), 'sem_permissao', 'ministério que não existe: recusado');

select is((select situacao::text || versao::text from public.trilhas where nome = 'Primeiros passos'), 'rascunho1', 'a trilha nasce como rascunho, versão 1');
select is((select count(*)::int from public.passos_trilha p join public.trilhas t on t.id = p.trilha_id where t.nome = 'Trilha de X'), 2, 'os 2 passos foram gravados');

-- T3: o estudo cabe no escopo --------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.salvar('ADM', null, null, 'Igreja com X2', pg_temp.passos('G2', 'X2')), 'estudo_fora_do_escopo', 'trilha da igreja NÃO aceita estudo de ministério');
select ok(pg_temp.salvar('ADM', null, null, 'Igreja só G2', pg_temp.passos('G2')) like 'ok:%', 'controle positivo: trilha da igreja aceita estudo da igreja');
select is(pg_temp.salvar('LX', null, pg_temp.mi('X'), 'X com Y2', pg_temp.passos('Y2')), 'estudo_fora_do_escopo', 'trilha de X NÃO aceita estudo de Y');
select is(pg_temp.salvar('ADM', null, pg_temp.mi('X'), 'X com Y2 (admin)', pg_temp.passos('Y2')), 'estudo_fora_do_escopo', 'nem o administrador põe estudo de Y em trilha de X');
select ok(pg_temp.salvar('LX', null, pg_temp.mi('X'), 'X com G2 e X2', pg_temp.passos('G2', 'X2')) like 'ok:%', 'trilha de X aceita estudo da igreja e de X');
select is(pg_temp.exec('LX', format('select public.salvar_trilha(null, %L, %L, %L, jsonb_build_array(jsonb_build_object(''estudo'', %L)), null)', pg_temp.mi('X'), 'Fantasma', '', gen_random_uuid())),
          'estudo_fora_do_escopo', 'estudo que não existe: o MESMO erro de estudo fora do escopo');
select is(pg_temp.salvar('LX', null, pg_temp.mi('X'), 'Com rascunho', pg_temp.passos('X1')), 'estudo_nao_publicado', 'estudo NOVO em rascunho: recusado');
select is(pg_temp.salvar('LX', null, pg_temp.mi('X'), 'Com arquivado', pg_temp.passos('X3')), 'estudo_nao_publicado', 'estudo NOVO arquivado: recusado');
select is(pg_temp.salvar('LX', pg_temp.tri('TX1'), null, 'Trilha TX1', pg_temp.passos('X1', 'X3', 'G2', 'X2'), 1), 'ok:{"id": "' || pg_temp.tri('TX1') || '", "versao": 2}',
          'estudo que JÁ era passo pode ficar mesmo em rascunho/arquivado, e a ordem muda (versão sobe para 2)');
select is((select string_agg(estudo_id::text, ',' order by posicao) from public.passos_trilha where trilha_id = pg_temp.tri('TX1')),
          pg_temp.est('X1') || ',' || pg_temp.est('X3') || ',' || pg_temp.est('G2') || ',' || pg_temp.est('X2'), 'a nova ordem foi gravada');
select throws_ok(format('insert into public.passos_trilha (trilha_id, estudo_id, posicao) values (%L, %L, 9)', pg_temp.tri('TG2'), pg_temp.est('X2')),
                 'P0001', 'estudo_fora_do_escopo', 'defesa em profundidade: o gatilho da tabela também recusa estudo fora do escopo');
select throws_ok(format('update public.trilhas set ministerio_id = %L where id = %L', pg_temp.mi('Y'), pg_temp.tri('TX2')),
                 'P0001', 'escopo_imutavel', 'o escopo da trilha não muda depois de criada');

-- T4: limites ------------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.salvar('ADM', null, null, '', pg_temp.passos('G2')), 'nome_invalido', 'nome vazio');
select is(pg_temp.salvar('ADM', null, null, '    ', pg_temp.passos('G2')), 'nome_invalido', 'nome só com espaços');
select is(pg_temp.salvar('ADM', null, null, repeat('a', 81), pg_temp.passos('G2')), 'nome_invalido', 'nome com 81 caracteres');
select ok(pg_temp.salvar('ADM', null, null, repeat('a', 80), pg_temp.passos('G2')) like 'ok:%', 'nome com 80 caracteres passa');
select is(pg_temp.salvar('ADM', null, null, 'Descrição longa', pg_temp.passos('G2'), null, repeat('d', 301)), 'descricao_longa', 'descrição com 301 caracteres');
select is(pg_temp.exec('ADM', format('select public.salvar_trilha(null, null, %L, %L, jsonb_build_array(jsonb_build_object(''estudo'', %L, ''observacao'', %L)), null)', 'Obs', '', pg_temp.est('G2'), repeat('o', 201))),
          'observacao_longa', 'observação com 201 caracteres');
select is(pg_temp.exec('ADM', format('select public.salvar_trilha(null, null, %L, %L, (select jsonb_agg(jsonb_build_object(''estudo'', gen_random_uuid())) from generate_series(1, 31)), null)', 'Muitos', '')),
          'passos_demais', 'mais de 30 passos');
select is(pg_temp.salvar('ADM', null, null, 'Repetido', pg_temp.passos('G2', 'G2')), 'passo_repetido', 'o mesmo estudo duas vezes na trilha');
select is(pg_temp.salvar('ADM', null, null, 'Forma', '{"estudo": 1}'), 'passos_invalidos', 'passos que não são uma lista');
select is(pg_temp.salvar('ADM', null, null, 'Forma', '[{"estudo": "nao-e-uuid"}]'), 'passos_invalidos', 'passo com id que não é uuid');
select is(pg_temp.salvar('ADM', null, null, 'Forma', '[{"estudo": null}]'), 'passos_invalidos', 'passo sem estudo');
select is(pg_temp.salvar('ADM', null, null, 'Forma', format('[{"estudo": "%s", "extra": 1}]', pg_temp.est('G2'))), 'passos_invalidos', 'chave extra no passo');

-- Limite de trilhas por escopo: a igreja já tem várias; completa até 20 pelo dono do banco e a 21ª é recusada, em Y ainda cabe ------------------------
reset role;
insert into public.trilhas (nome) select 'Enchimento ' || g from generate_series(1, 20 - (select count(*)::int from public.trilhas where ministerio_id is null)) g;
select is((select count(*)::int from public.trilhas where ministerio_id is null), 20, 'a igreja chegou a 20 trilhas');
select is(pg_temp.salvar('ADM', null, null, 'Vigésima primeira', pg_temp.passos('G2')), 'limite_trilhas', 'a 21ª trilha da igreja é recusada, com o limite');
select ok(pg_temp.salvar('LY', null, pg_temp.mi('Y'), 'Y ainda cabe', pg_temp.passos('Y2')) like 'ok:%', 'o limite é por escopo: Y ainda aceita');

-- Publicada não fica sem passos; recusa idêntica para inexistente e proibida ----------------------------------------------------------------------------
select is(pg_temp.salvar('ADM', pg_temp.tri('TG1'), null, 'Trilha TG1', '[]', 1), 'trilha_publicada_sem_passos', 'trilha publicada não pode ficar sem passos');
select ok(pg_temp.salvar('ADM', pg_temp.tri('TG2'), null, 'Rascunho vazio', '[]', 1) like 'ok:%', 'rascunho pode ficar sem passos enquanto se monta');
select is(pg_temp.salvar('LY', pg_temp.tri('TX1'), null, 'Invasão', pg_temp.passos('G2'), 2), 'sem_permissao', 'líder de Y editando trilha de X');
select is(pg_temp.salvar('LY', gen_random_uuid(), null, 'Fantasma', pg_temp.passos('G2'), 1), 'sem_permissao', 'trilha que não existe: o MESMO erro para quem não gerencia');
select is(pg_temp.salvar('ADM', gen_random_uuid(), null, 'Fantasma', pg_temp.passos('G2'), 1), 'nao_encontrado', 'o administrador é avisado de que não existe');

select * from finish();
rollback;
