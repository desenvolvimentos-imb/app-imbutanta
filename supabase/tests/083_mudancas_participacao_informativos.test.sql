-- T068: o acesso aos informativos ACOMPANHA as mudanças (feature 007; matriz §6, T1 a T10) e os casos E7 a E9
-- (ministério desativado). O MESMO informativo e a MESMA pessoa mudam de resultado depois de cada mudança.
-- Mais a regressão de `desativar_ministerio` (013, 039 e 046 seguem valendo; aqui só o que a 007 acrescenta).
-- Relógio fixo pela massa: hoje = 2026-12-10 (São Paulo).
begin;
create extension if not exists pgtap with schema extensions;
select plan(41);

\ir fixtures/informativos_matriz.inc

select ok(pg_temp.massa_ok(), 'a massa de teste existe');

-- Os códigos dos informativos da massa que o ator enxerga na visão, com uma condição extra.
create function pg_temp.codigos(p_ator text, p_onde text default 'true') returns text language plpgsql as $$
declare
  v text;
begin
  perform pg_temp.como(p_ator);
  execute format('select coalesce(string_agg(right(titulo, 2), %L order by titulo), %L) from public.informativos_leitura where id = any (pg_temp.ids_da_massa()) and (%s)',
                 ' ', '', p_onde) into v;
  reset role;
  return v;
end $$;

-- Executa UM comando como o ator e MANTÉM o efeito (dentro da transação do teste).
create function pg_temp.faz(p_ator text, p_sql text) returns void language plpgsql as $$
begin
  perform pg_temp.como(p_ator);
  execute p_sql;
  reset role;
end $$;

create function pg_temp.gestao_nula(p_ator text, p_id uuid) returns boolean language plpgsql as $$
declare v boolean;
begin
  perform pg_temp.como(p_ator);
  select public.ler_informativo_gestao(p_id) is null into v;
  reset role;
  return v;
end $$;

create function pg_temp.situacao(p_codigo text) returns text language sql as
  $$ select situacao::text from public.informativos where id = pg_temp.inf(p_codigo) $$;

-- T4: PX é PROMOVIDO a líder de X: passa a ver o rascunho e a gerir (depois volta a participante) ---------------
update public.participacoes_ministerio set papel = 'lider' where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('PX');
select is(pg_temp.codigos('PX'), 'G2 G3 G4 X1 X2 X3 X4', 'T4: promovido a líder, PX passa a ver o rascunho X1');
select is(pg_temp.tenta('PX', format('select public.arquivar_informativo(%L)', pg_temp.inf('X2'))), 'ok_desfazer', 'T4: promovido, PX passa a gerir X2');
update public.participacoes_ministerio set papel = 'participante' where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('PX');

-- T1: PX SAI de X: deixa de ver X2 e X3 na hora -------------------------------------------------------------------
select is(pg_temp.codigos('PX'), 'G2 G3 G4 X2 X3 X4', 'T1 antes: PX (participante) vê os informativos de X');
delete from public.participacoes_ministerio where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('PX');
select is(pg_temp.codigos('PX'), 'G2 G3 G4', 'T1 depois: PX saiu de X e deixou de ver X2, X3 e X4 (os gerais continuam)');

-- T2: NM ENTRA em X: passa a ver os publicados e os arquivados; não vê o rascunho ---------------------------------------
select is(pg_temp.codigos('NM'), 'G2 G3 G4', 'T2 antes: NM (de fora) só vê os gerais');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel, desde)
values (pg_temp.mi('X'), pg_temp.ator('NM'), 'participante', '2026-12-10 10:00+00');
select is(pg_temp.codigos('NM'), 'G2 G3 G4 X2 X3 X4', 'T2 depois: NM entrou em X e vê X2 (principal) e X3 e X4 (arquivados), nunca X1');
select is(pg_temp.codigos('NM', $$situacao_efetiva = 'publicado'$$), 'G2 X2', 'T2 depois: na lista principal, G2 e X2');

-- T3: LX é REBAIXADO a participante: continua lendo, perde a gestão e os rascunhos ---------------------------------------
select is(pg_temp.codigos('LX'), 'G2 G3 G4 X1 X2 X3 X4', 'T3 antes: LX (líder) vê o rascunho X1');
update public.participacoes_ministerio set papel = 'participante' where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('LX');
select is(pg_temp.codigos('LX'), 'G2 G3 G4 X2 X3 X4', 'T3 depois: rebaixado, LX continua lendo X2, X3 e X4 mas perdeu o rascunho X1');
select ok(pg_temp.gestao_nula('LX', pg_temp.inf('X2')), 'T3 depois: LX perdeu a leitura de gestão de X2');
select is(pg_temp.tenta('LX', format('select public.arquivar_informativo(%L)', pg_temp.inf('X2'))), 'sem_permissao', 'T3 depois: LX perdeu a gestão (arquivar X2 é recusado)');

-- T5: PEN é APROVADO: passa a ver os gerais e os dos seus ministérios ----------------------------------------------------
select is(pg_temp.codigos('PEN'), '', 'T5 antes: conta pendente não vê informativo nenhum');
update public.perfis set situacao = 'aprovado' where id = pg_temp.ator('PEN');
select is(pg_temp.codigos('PEN'), 'G2 G3 G4 X2 X3 X4', 'T5 depois: aprovado, PEN vê os gerais e os de X (onde já participava)');

-- T6: PY tem o acesso REMOVIDO: deixa de ver tudo, inclusive os gerais ---------------------------------------------------
select is(pg_temp.codigos('PY'), 'G2 G3 G4 Y2', 'T6 antes: PY vê os gerais e o Y2');
update public.perfis set situacao = 'acesso_removido' where id = pg_temp.ator('PY');
select is(pg_temp.codigos('PY'), '', 'T6 depois: sem acesso, PY não vê mais nada (nem os gerais)');

-- T7: o administrador DESATIVA X: os publicados viram arquivados; rascunho e demais ficam como estão -----------------------
select is(pg_temp.codigos('ENT', $$situacao_efetiva = 'publicado'$$), 'G2 X2', 'T7 antes: ENT vê X2 na lista principal');
select pg_temp.faz('ADM', format('select public.desativar_ministerio(%L)', pg_temp.mi('X')));
select is(pg_temp.codigos('ENT', $$situacao_efetiva = 'publicado'$$), 'G2', 'T7 depois: a lista principal não tem mais X2');
select is(pg_temp.codigos('ENT', $$situacao_efetiva = 'arquivado'$$), 'G3 G4 X2 X3 X4', 'T7 depois: X2 aparece em Arquivados, onde os participantes o leem');
select is(pg_temp.situacao('X1'), 'rascunho', 'T7: o rascunho X1 continua rascunho');
select is(pg_temp.situacao('X2'), 'arquivado', 'T7: X2 ficou arquivado de fato (não só por efeito da validade)');
select is(pg_temp.situacao('Y2'), 'publicado', 'T7: informativo de outro ministério não é tocado');

-- T8: o administrador REATIVA X: nada é republicado sozinho --------------------------------------------------------------
select pg_temp.faz('ADM', format('select public.reativar_ministerio(%L)', pg_temp.mi('X')));
select ok((select ativo from public.ministerios where id = pg_temp.mi('X')), 'T8: X voltou a ser ativo');
select is(pg_temp.situacao('X2'), 'arquivado', 'T8: reativar X não republicou X2');
select is(pg_temp.codigos('ENT', $$situacao_efetiva = 'publicado'$$), 'G2', 'T8: a lista principal continua sem X2');
select pg_temp.faz('ADM', format('select public.publicar_informativo(%L)', pg_temp.inf('X2')));
select is(pg_temp.codigos('ENT', $$situacao_efetiva = 'publicado'$$), 'G2 X2', 'T8: só publicar_informativo traz X2 de volta');

-- E7, E8: ministério DESATIVADO (Z): o administrador não publica, mas edita, arquiva e exclui --------------------------------
insert into public.informativos (id, ministerio_id, titulo, texto, situacao, publicado_em, criado_por)
values ('00000000-0000-0000-0000-00000000b0ff', pg_temp.mi('Z'), 'Informativo Z2', 'Texto fictício.', 'publicado',
        '2026-12-05 12:00+00', pg_temp.ator('ADM'));
select is(pg_temp.tenta('ADM', format('select public.publicar_informativo(%L)', pg_temp.inf('Z1'))), 'ministerio_inativo',
          'E7: publicar rascunho em ministério desativado: ministerio_inativo');
select is(pg_temp.tenta('ADM', format('select public.publicar_informativo(%L)', pg_temp.inf('Z3'))), 'ministerio_inativo',
          'E7: voltar a publicar arquivado em ministério desativado: ministerio_inativo');
select is(pg_temp.tenta('ADM', format('select public.editar_informativo(%L, ''Z1 editado'', ''Texto'', false, false, null)', pg_temp.inf('Z1'))),
          'ok_desfazer', 'E8: o administrador edita em ministério desativado');
select is(pg_temp.tenta('ADM', 'select public.arquivar_informativo(''00000000-0000-0000-0000-00000000b0ff'')'),
          'ok_desfazer', 'E8: o administrador arquiva em ministério desativado');
select is(pg_temp.tenta('ADM', format('select public.excluir_informativo(%L)', pg_temp.inf('Z3'))),
          'ok_desfazer', 'E8: o administrador exclui em ministério desativado');

-- E9: o líder de Z (ministério desativado) não consegue nada em Z ------------------------------------------------------------
select is(pg_temp.tenta('LZ', format('select public.editar_informativo(%L, ''Z1 editado'', ''Texto'', false, false, null)', pg_temp.inf('Z1'))),
          'sem_permissao', 'E9: líder de Z não edita em Z desativado');
select is(pg_temp.tenta('LZ', format('select public.excluir_informativo(%L)', pg_temp.inf('Z3'))),
          'sem_permissao', 'E9: líder de Z não exclui em Z desativado');
select is(pg_temp.tenta('LZ', format('select public.criar_informativo(%L, ''T'', ''T'', false, false, null)', pg_temp.mi('Z'))),
          'sem_permissao', 'E9: líder de Z não cria em Z desativado');

-- T10: a conta do AUTOR é excluída: o informativo permanece, com autor nulo ------------------------------------------------------
update public.informativos set criado_por = pg_temp.ator('PZ') where id = pg_temp.inf('X2');
delete from auth.users where id = pg_temp.ator('PZ');
select is((select count(*) filter (where criado_por is null) from public.informativos where id = pg_temp.inf('X2')), 1::bigint,
          'T10: excluída a conta do autor, o informativo permanece e criado_por fica nulo');

-- Regressão de desativar_ministerio (013, 039 e 046 seguem valendo) ----------------------------------------------------------------
select is(pg_temp.tenta('LY', format('select public.desativar_ministerio(%L)', pg_temp.mi('Y'))), 'sem_permissao',
          'desativar_ministerio: quem não é administrador continua recusado');
select pg_temp.faz('ADM', format('select public.desativar_ministerio(%L)', pg_temp.mi('Y')));
select ok(not (select ativo from public.ministerios where id = pg_temp.mi('Y')), 'desativar_ministerio: Y ficou desativado');
select is(pg_temp.situacao('Y2'), 'arquivado', 'desativar_ministerio: o publicado de Y foi arquivado');
select is(pg_temp.situacao('Y1'), 'rascunho', 'desativar_ministerio: o rascunho de Y continua rascunho');
select is(pg_temp.tenta('ADM', format('select public.desativar_ministerio(%L)', pg_temp.mi('Y'))), 'ok_desfazer',
          'desativar_ministerio: é idempotente (desativar de novo não dá erro)');
select is(pg_temp.tenta('ADM', 'select public.desativar_ministerio(''00000000-0000-0000-0000-0000000000ee'')'), 'nao_encontrado',
          'desativar_ministerio: ministério inexistente continua dando nao_encontrado');

select * from finish();
rollback;
