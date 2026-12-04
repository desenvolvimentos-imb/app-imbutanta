-- T079: o acesso aos estudos ACOMPANHA as mudanças (feature 010; matriz §5, T1 a T10) e os casos E19 e do ministério
-- desativado. O MESMO estudo e a MESMA pessoa mudam de resultado depois de cada mudança, nas QUATRO origens (a tabela
-- `estudos`, a visão `estudos_leitura`, os blocos e as imagens). Mais a regressão de `desativar_ministerio`, que NÃO foi
-- reescrita: o arquivamento dos estudos é do gatilho `estudos_ao_desativar_ministerio` (a escala, a troca de turno e as
-- consultas seguem cobertas pelos testes 013, 039 e 046, que continuam valendo).
-- Relógio fixo pela massa: hoje = 2026-12-10 (São Paulo).
begin;
create extension if not exists pgtap with schema extensions;
select plan(65);

\ir fixtures/estudos_matriz.inc

select ok(pg_temp.massa_ok(), 'a massa de teste existe');

-- O que o ator vê do estudo, nas quatro origens: 'vvvv' (vê em todas) ou 'xxxx' (em nenhuma). Mistura (vxxv...) é falha.
create function pg_temp.origens(p_ator text, p_codigo text) returns text language plpgsql as $$
declare
  v text := '';
  s text;
  n bigint;
begin
  foreach s in array array['estudos', 'estudos_leitura', 'blocos_estudo', 'imagens_estudo'] loop
    perform pg_temp.como(p_ator);
    execute format('select count(*) from public.%s where %s = %L', s,
                   case when s in ('estudos', 'estudos_leitura') then 'id' else 'estudo_id' end, pg_temp.est(p_codigo)) into n;
    reset role;
    v := v || case when n > 0 then 'v' else 'x' end;
  end loop;
  return v;
end $$;

-- Os códigos dos estudos da massa que o ator vê na visão, com uma condição extra (lista principal = publicado).
create function pg_temp.codigos(p_ator text, p_onde text default 'true') returns text language plpgsql as $$
declare
  v text;
begin
  perform pg_temp.como(p_ator);
  execute format('select coalesce(string_agg(right(titulo, 2), %L order by titulo), %L) from public.estudos_leitura where id = any (pg_temp.ids_da_massa()) and (%s)',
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

create function pg_temp.situacao(p_codigo text) returns text language sql as
  $$ select situacao::text from public.estudos where id = pg_temp.est(p_codigo) $$;

-- T4: PX é PROMOVIDO a líder de X: passa a ver o rascunho e a gerir (depois volta a participante) ----------------------
select is(pg_temp.origens('PX', 'X1'), 'xxxx', 'T4 antes: PX (participante) não vê o rascunho X1');
update public.participacoes_ministerio set papel = 'lider' where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('PX');
select is(pg_temp.origens('PX', 'X1'), 'vvvv', 'T4 depois: promovido a líder, PX vê o rascunho X1 nas quatro origens');
select is(pg_temp.tenta('PX', format('select public.arquivar_estudo(%L)', pg_temp.est('X2'))), 'ok_desfazer', 'T4 depois: promovido, PX passa a gerir X2');
update public.participacoes_ministerio set papel = 'participante' where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('PX');

-- T1: PX SAI de X: deixa de ver X2 e X3 (e blocos e imagens) na hora --------------------------------------------------
select is(pg_temp.origens('PX', 'X2'), 'vvvv', 'T1 antes: PX (participante) vê X2 nas quatro origens');
select is(pg_temp.origens('PX', 'X3'), 'vvvv', 'T1 antes: PX vê o arquivado X3 nas quatro origens');
delete from public.participacoes_ministerio where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('PX');
select is(pg_temp.origens('PX', 'X2'), 'xxxx', 'T1 depois: PX saiu de X e não vê mais nada de X2 (estudo, visão, blocos e imagens)');
select is(pg_temp.origens('PX', 'X3'), 'xxxx', 'T1 depois: PX saiu de X e não vê mais nada de X3');
select is(pg_temp.origens('PX', 'G2'), 'vvvv', 'T1 depois: o estudo geral G2 continua visível');

-- T2: NM ENTRA em X: passa a ver os publicados e os arquivados; não vê o rascunho --------------------------------------
select is(pg_temp.origens('NM', 'X2'), 'xxxx', 'T2 antes: NM (de fora) não vê X2');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel, desde)
values (pg_temp.mi('X'), pg_temp.ator('NM'), 'participante', '2026-12-10 10:00+00');
select is(pg_temp.origens('NM', 'X2'), 'vvvv', 'T2 depois: NM entrou em X e vê X2 nas quatro origens');
select is(pg_temp.origens('NM', 'X3'), 'vvvv', 'T2 depois: NM vê o arquivado X3');
select is(pg_temp.origens('NM', 'X1'), 'xxxx', 'T2 depois: NM nunca vê o rascunho X1');
select is(pg_temp.codigos('NM', $$situacao = 'publicado'$$), 'G2 X2', 'T2 depois: na lista principal, NM vê G2 e X2');

-- T3: LX é REBAIXADO a participante: continua lendo, perde a gestão e os rascunhos ------------------------------------
select is(pg_temp.origens('LX', 'X1'), 'vvvv', 'T3 antes: LX (líder) vê o rascunho X1');
update public.participacoes_ministerio set papel = 'participante' where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('LX');
select is(pg_temp.origens('LX', 'X1'), 'xxxx', 'T3 depois: rebaixado, LX perdeu o rascunho X1');
select is(pg_temp.origens('LX', 'X2'), 'vvvv', 'T3 depois: LX continua lendo X2');
select is(pg_temp.tenta('LX', format('select public.arquivar_estudo(%L)', pg_temp.est('X2'))), 'sem_permissao', 'T3 depois: LX perdeu a gestão (arquivar X2 é recusado)');
select is((select gerenciavel from (select pg_temp.como('LX')) c, public.estudos_leitura where id = pg_temp.est('X2')), false, 'T3 depois: a visão marca X2 como não gerenciável para LX');
reset role;

-- T5: PEN é APROVADO: passa a ler os gerais e os dos seus ministérios --------------------------------------------------
select is(pg_temp.origens('PEN', 'G2'), 'xxxx', 'T5 antes: conta pendente não vê estudo nenhum');
update public.perfis set situacao = 'aprovado' where id = pg_temp.ator('PEN');
select is(pg_temp.origens('PEN', 'G2'), 'vvvv', 'T5 depois: aprovado, PEN lê G2');
select is(pg_temp.origens('PEN', 'G3'), 'vvvx', 'T5 depois: aprovado, PEN lê o arquivado G3 (que não tem imagens)');
select is(pg_temp.origens('PEN', 'X2'), 'vvvv', 'T5 depois: PEN lê X2 (já participava de X)');

-- T6: REC volta a ser APROVADO: volta a ler e a gerir X (a participação como líder estava gravada) ----------------------
select is(pg_temp.origens('REC', 'X2'), 'xxxx', 'T6 antes: sem acesso, REC não vê X2');
select is(pg_temp.tenta('REC', format('select public.arquivar_estudo(%L)', pg_temp.est('X2'))), 'sem_permissao', 'T6 antes: sem acesso, REC não gere');
update public.perfis set situacao = 'aprovado' where id = pg_temp.ator('REC');
select is(pg_temp.origens('REC', 'X2'), 'vvvv', 'T6 depois: aprovada de novo, REC lê X2');
select is(pg_temp.origens('REC', 'X1'), 'vvvv', 'T6 depois: REC (líder de X) vê o rascunho X1');
select is(pg_temp.tenta('REC', format('select public.arquivar_estudo(%L)', pg_temp.est('X2'))), 'ok_desfazer', 'T6 depois: REC volta a gerir X2');

-- T7: o administrador DESATIVA X: os publicados viram arquivados; rascunho e demais ficam como estão -------------------
select is(pg_temp.codigos('ENT', $$situacao = 'publicado'$$), 'G2 X2', 'T7 antes: ENT vê X2 na lista principal');
select pg_temp.faz('ADM', format('select public.desativar_ministerio(%L)', pg_temp.mi('X')));
select is(pg_temp.codigos('ENT', $$situacao = 'publicado'$$), 'G2', 'T7 depois: a lista principal não tem mais X2');
select is(pg_temp.codigos('ENT', $$situacao = 'arquivado'$$), 'G3 X2 X3', 'T7 depois: X2 aparece em Arquivados, onde os participantes o leem');
select is(pg_temp.origens('ENT', 'X2'), 'vvvv', 'T7 depois: ENT continua lendo X2 (arquivado), nas quatro origens');
select is(pg_temp.situacao('X1'), 'rascunho', 'T7: o rascunho X1 continua rascunho');
select is(pg_temp.situacao('X2'), 'arquivado', 'T7: X2 ficou arquivado');
select is(pg_temp.situacao('X3'), 'arquivado', 'T7: X3 continua arquivado');
select is(pg_temp.situacao('Y2'), 'publicado', 'T7: estudo de outro ministério não é tocado');
select is(pg_temp.situacao('G2'), 'publicado', 'T7: estudo geral não é tocado');
select is(pg_temp.tenta('ADM', format('select public.publicar_estudo(%L)', pg_temp.est('X1'))), 'ministerio_inativo', 'T7: publicar rascunho de X desativado dá ministerio_inativo');
select is(pg_temp.tenta('ADM', format('select public.desarquivar_estudo(%L)', pg_temp.est('X2'))), 'ministerio_inativo', 'T7: desarquivar em X desativado dá ministerio_inativo');

-- T8: o administrador REATIVA X: nada é republicado sozinho -----------------------------------------------------------
select pg_temp.faz('ADM', format('select public.reativar_ministerio(%L)', pg_temp.mi('X')));
select ok((select ativo from public.ministerios where id = pg_temp.mi('X')), 'T8: X voltou a ser ativo');
select is(pg_temp.situacao('X2'), 'arquivado', 'T8: reativar X não republicou X2');
select is(pg_temp.codigos('ENT', $$situacao = 'publicado'$$), 'G2', 'T8: a lista principal continua sem X2');
select pg_temp.faz('ADM', format('select public.desarquivar_estudo(%L)', pg_temp.est('X2')));
select is(pg_temp.codigos('ENT', $$situacao = 'publicado'$$), 'G2 X2', 'T8: só desarquivar_estudo traz X2 de volta');

-- O gatilho vale também para uma desativação feita direto na tabela (não só pela função) ------------------------------
update public.ministerios set ativo = false, desativado_em = '2026-12-10 10:00+00' where id = pg_temp.mi('X');
select is(pg_temp.situacao('X2'), 'arquivado', 'gatilho: desativar direto na tabela também arquiva o publicado');
select is(pg_temp.situacao('X1'), 'rascunho', 'gatilho: o rascunho continua rascunho');
update public.ministerios set ativo = true, desativado_em = null where id = pg_temp.mi('X');
select is(pg_temp.situacao('X2'), 'arquivado', 'gatilho: reativar direto na tabela não republica nada');
select pg_temp.faz('ADM', format('select public.desarquivar_estudo(%L)', pg_temp.est('X2')));

-- T9: o ADM DESPUBLICA G2: ninguém além do ADM lê G2; as imagens também somem para os leitores --------------------------
select is(pg_temp.origens('PY', 'G2'), 'vvvv', 'T9 antes: PY lê G2 nas quatro origens');
select pg_temp.faz('ADM', format('select public.despublicar_estudo(%L)', pg_temp.est('G2')));
select is(pg_temp.origens('PY', 'G2'), 'xxxx', 'T9 depois: PY não vê mais nada de G2 (nem blocos nem imagens)');
select is(pg_temp.origens('LX', 'G2'), 'xxxx', 'T9 depois: líder de ministério também não vê o rascunho geral');
select is(pg_temp.origens('ADM', 'G2'), 'vvvv', 'T9 depois: o ADM continua vendo G2');

-- T10: o ADM EXCLUI X2: estudo, blocos, capa, fotos e pré-visualização deixam de existir ---------------------------------
select is((select count(*) from public.blocos_estudo where estudo_id = pg_temp.est('X2'))::text || '/'
        || (select count(*) from public.imagens_estudo where estudo_id = pg_temp.est('X2'))::text, '3/2', 'T10 antes: X2 tem 3 blocos e 2 imagens (prévia do vídeo e foto)');
select pg_temp.faz('ADM', format('select public.excluir_estudo(%L)', pg_temp.est('X2')));
select is((select count(*) from public.estudos where id = pg_temp.est('X2'))::text || '/'
        || (select count(*) from public.blocos_estudo where estudo_id = pg_temp.est('X2'))::text || '/'
        || (select count(*) from public.imagens_estudo where estudo_id = pg_temp.est('X2'))::text, '0/0/0', 'T10 depois: estudo, blocos e imagens de X2 deixaram de existir');

-- E19: a conta do AUTOR é excluída: o estudo permanece, com autor nulo -------------------------------------------------
update public.estudos set criado_por = pg_temp.ator('PZ') where id = pg_temp.est('X3');
delete from auth.users where id = pg_temp.ator('PZ');
select is((select count(*) filter (where criado_por is null) from public.estudos where id = pg_temp.est('X3')), 1::bigint,
          'E19: excluída a conta do autor, o estudo permanece e criado_por fica nulo');

-- Ministério desativado (Z): o administrador não publica, mas edita, arquiva e exclui; o líder de Z não faz nada ---------
insert into public.estudos (id, ministerio_id, titulo, resumo, situacao, publicado_em, criado_por)
values ('00000000-0000-0000-0000-0000000000ff', pg_temp.mi('Z'), 'Estudo Z2', 'Resumo fictício.', 'publicado', '2026-12-05 12:00+00', pg_temp.ator('ADM'));
select is(pg_temp.tenta('ADM', format('select public.publicar_estudo(%L)', pg_temp.est('Z1'))), 'ministerio_inativo',
          'Z: publicar o rascunho de um ministério desativado dá ministerio_inativo (o administrador também)');
select is(pg_temp.tenta('ADM', 'select public.arquivar_estudo(''00000000-0000-0000-0000-0000000000ff'')'), 'ok_desfazer', 'Z: o administrador arquiva em ministério desativado');
select is(pg_temp.tenta('ADM', format('select public.excluir_estudo(%L)', pg_temp.est('Z3'))), 'ok_desfazer', 'Z: o administrador exclui em ministério desativado');
select is(pg_temp.tenta('LZ', 'select public.arquivar_estudo(''00000000-0000-0000-0000-0000000000ff'')'), 'sem_permissao', 'Z: o líder de Z não gere nada em Z desativado');
select is(pg_temp.tenta('LZ', format('select public.excluir_estudo(%L)', pg_temp.est('Z3'))), 'sem_permissao', 'Z: o líder de Z não exclui em Z desativado');

-- Regressão de desativar_ministerio (013, 039 e 046 seguem valendo) ------------------------------------------------------
insert into public.informativos (id, ministerio_id, titulo, texto, situacao, publicado_em, criado_por)
values ('00000000-0000-0000-0000-00000000b0fe', pg_temp.mi('Y'), 'Informativo Y9', 'Texto fictício.', 'publicado', '2026-12-05 12:00+00', pg_temp.ator('ADM'));
select is(pg_temp.tenta('LY', format('select public.desativar_ministerio(%L)', pg_temp.mi('Y'))), 'sem_permissao', 'desativar_ministerio: quem não é administrador continua recusado');
select pg_temp.faz('ADM', format('select public.desativar_ministerio(%L)', pg_temp.mi('Y')));
select ok(not (select ativo from public.ministerios where id = pg_temp.mi('Y')), 'desativar_ministerio: Y ficou desativado');
select is(pg_temp.situacao('Y2'), 'arquivado', 'desativar_ministerio: o estudo publicado de Y foi arquivado');
select is(pg_temp.situacao('Y1'), 'rascunho', 'desativar_ministerio: o rascunho de Y continua rascunho');
select is((select situacao::text from public.informativos where id = '00000000-0000-0000-0000-00000000b0fe'), 'arquivado',
          'desativar_ministerio: o informativo publicado de Y continua sendo arquivado');
select is(pg_temp.tenta('ADM', format('select public.desativar_ministerio(%L)', pg_temp.mi('Y'))), 'ok_desfazer', 'desativar_ministerio: é idempotente');
select is(pg_temp.tenta('ADM', 'select public.desativar_ministerio(''00000000-0000-0000-0000-0000000000ee'')'), 'nao_encontrado',
          'desativar_ministerio: ministério inexistente continua dando nao_encontrado');

select * from finish();
rollback;
