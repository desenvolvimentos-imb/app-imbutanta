-- T034: LIMITE DE FIXADOS (feature 007): no máximo 3 informativos PUBLICADOS e fixados por escopo
-- (geral e cada ministério, separadamente). Rascunho, arquivado e vencido não contam (situação efetiva).
-- Arquivar e excluir por função só chegam na T053: aqui a vaga é liberada por atualização/exclusão direta
-- como dono do banco (os mesmos casos pelas funções se repetem em 088/089).
-- Relógio fixo pela massa: hoje = 2026-12-10 (São Paulo).
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

\ir fixtures/informativos_matriz.inc

select ok(pg_temp.massa_ok(), 'a massa de teste existe');

-- O banco local pode ter outros fixados (seed, execuções de tela): o teste começa só com os da massa.
update public.informativos set fixado = false where id <> all (pg_temp.ids_da_massa());

create function pg_temp.tenta_valendo(p_ator text, p_sql text) returns text language plpgsql as $$
declare v_msg text;
begin
  perform pg_temp.como(p_ator);
  begin
    execute p_sql;
    v_msg := 'ok';
  exception when others then
    v_msg := sqlerrm;
  end;
  reset role;
  return v_msg;
end $$;

-- Atalho: o informativo extra `codigo` (fixado ou não, publicado) de um escopo, criado como dono do banco
create function pg_temp.extra(p_id int, p_escopo text, p_situacao text, p_fixado boolean, p_validade date default null)
returns uuid language plpgsql as $$
declare v_id uuid := ('00000000-0000-0000-0000-00000000d0' || lpad(p_id::text, 2, '0'))::uuid;
begin
  insert into public.informativos (id, ministerio_id, titulo, texto, situacao, fixado, validade, publicado_em)
  values (v_id, case p_escopo when 'G' then null else pg_temp.mi(p_escopo) end, 'Extra ' || p_id, 'Texto fictício.',
          p_situacao::public.situacao_informativo, p_fixado, p_validade,
          case when p_situacao = 'rascunho' then null else '2026-12-05 12:00+00'::timestamptz end);
  return v_id;
end $$;

-- Cenário: X com 3 fixados publicados (X2 + dois extras) e um publicado não fixado (Xc) ----------------------------
select pg_temp.extra(1, 'X', 'publicado', true);   -- Xa
select pg_temp.extra(2, 'X', 'publicado', true);   -- Xb
select pg_temp.extra(3, 'X', 'publicado', false);  -- Xc

-- E12: o 4º no escopo ---------------------------------------------------------------------------------------------------
select is(pg_temp.tenta('LX', format('select public.editar_informativo(%L, ''Extra 3'', ''Texto fictício.'', true, false, null)', ('00000000-0000-0000-0000-00000000d003')::uuid)),
          'limite_fixados', 'E12: fixar o 4º publicado em X (por editar): limite_fixados');
-- Rascunho fixado NÃO conta: fixar o rascunho X1 passa; mas PUBLICAR o 4º fixado não
select is(pg_temp.tenta('LX', format('select public.editar_informativo(%L, ''Informativo X1'', ''Texto'', true, false, null)', pg_temp.inf('X1'))),
          'ok_desfazer', 'rascunho fixado não conta: fixar o rascunho X1 passa mesmo com X cheio');
update public.informativos set fixado = true where id = pg_temp.inf('X1');
select is(pg_temp.tenta('LX', format('select public.publicar_informativo(%L)', pg_temp.inf('X1'))),
          'limite_fixados', 'E12: publicar rascunho fixado como o 4º: limite_fixados');
update public.informativos set fixado = false where id = pg_temp.inf('X1');
-- Voltar a publicar um arquivado fixado como o 4º
update public.informativos set fixado = true where id = pg_temp.inf('X3');
select is(pg_temp.tenta('LX', format('select public.publicar_informativo(%L)', pg_temp.inf('X3'))),
          'limite_fixados', 'E12: voltar a publicar arquivado fixado como o 4º: limite_fixados');
update public.informativos set fixado = false where id = pg_temp.inf('X3');

-- Escopos independentes ---------------------------------------------------------------------------------------------------
-- (X cheio) não impede Y nem o geral
select is(pg_temp.tenta('LXY', format('select public.editar_informativo(%L, ''Informativo Y2'', %L, true, false, null)', pg_temp.inf('Y2'),
                                       (select texto from public.informativos where id = pg_temp.inf('Y2')))),
          'ok_desfazer', 'E12: X cheio não impede fixar em Y');
select pg_temp.extra(4, 'G', 'publicado', false);  -- Gc
select is(pg_temp.tenta('ADM', format('select public.editar_informativo(%L, ''Extra 4'', ''Texto fictício.'', true, false, null)', '00000000-0000-0000-0000-00000000d004'::uuid)),
          'ok_desfazer', 'E12: X cheio não impede fixar no geral');

-- Geral cheio (G2 + dois) não impede X (com vaga)
select pg_temp.extra(5, 'G', 'publicado', true);
select pg_temp.extra(6, 'G', 'publicado', true);
select is(pg_temp.tenta('ADM', format('select public.editar_informativo(%L, ''Extra 4'', ''Texto fictício.'', true, false, null)', '00000000-0000-0000-0000-00000000d004'::uuid)),
          'limite_fixados', 'geral cheio: o 4º fixado no geral: limite_fixados');
-- (libera uma vaga em X por exclusão direta e fixa Xc, estando o geral cheio)
delete from public.informativos where id = '00000000-0000-0000-0000-00000000d002'::uuid;
select is(pg_temp.tenta('LX', format('select public.editar_informativo(%L, ''Extra 3'', ''Texto fictício.'', true, false, null)', '00000000-0000-0000-0000-00000000d003'::uuid)),
          'ok_desfazer', 'E13: excluir um fixado libera a vaga; e o geral cheio não impede X');
select pg_temp.extra(2, 'X', 'publicado', true);   -- recoloca Xb: X volta a ter 3

-- E13: arquivar libera a vaga ------------------------------------------------------------------------------------------------
update public.informativos set situacao = 'arquivado' where id = '00000000-0000-0000-0000-00000000d002'::uuid;
select is(pg_temp.tenta('LX', format('select public.editar_informativo(%L, ''Extra 3'', ''Texto fictício.'', true, false, null)', '00000000-0000-0000-0000-00000000d003'::uuid)),
          'ok_desfazer', 'E13: arquivar um fixado libera a vaga');
update public.informativos set situacao = 'publicado' where id = '00000000-0000-0000-0000-00000000d002'::uuid;
select is(pg_temp.tenta('LX', format('select public.editar_informativo(%L, ''Extra 3'', ''Texto fictício.'', true, false, null)', '00000000-0000-0000-0000-00000000d003'::uuid)),
          'limite_fixados', 'X volta a ficar cheio');

-- E13: vencer libera a vaga (relógio) ----------------------------------------------------------------------------------------------
update public.informativos set validade = '2026-12-10' where id = '00000000-0000-0000-0000-00000000d002'::uuid;
select is(pg_temp.tenta('LX', format('select public.editar_informativo(%L, ''Extra 3'', ''Texto fictício.'', true, false, null)', '00000000-0000-0000-0000-00000000d003'::uuid)),
          'limite_fixados', 'validade de hoje: o fixado ainda ocupa a vaga');
create or replace function public.agora_sp() returns timestamptz language sql stable as
  $$ select '2026-12-11 12:00:00+00'::timestamptz $$;
select is(pg_temp.tenta('LX', format('select public.editar_informativo(%L, ''Extra 3'', ''Texto fictício.'', true, false, null)', '00000000-0000-0000-0000-00000000d003'::uuid)),
          'ok_desfazer', 'E13: no dia seguinte à validade, o fixado vencido libera a vaga');
create or replace function public.agora_sp() returns timestamptz language sql stable as
  $$ select '2026-12-10 12:00:00+00'::timestamptz $$;
update public.informativos set validade = null where id = '00000000-0000-0000-0000-00000000d002'::uuid;

-- Fixado vencido não conta -----------------------------------------------------------------------------------------------------------
update public.informativos set fixado = true where id = pg_temp.inf('X4');   -- X4: publicado, validade de ontem
select is(pg_temp.tenta('LX', format('select public.editar_informativo(%L, ''Extra 3'', ''Texto fictício.'', true, false, null)', '00000000-0000-0000-0000-00000000d003'::uuid)),
          'limite_fixados', 'um fixado VENCIDO a mais não muda a conta: X continua cheio com 3 válidos');
update public.informativos set fixado = false where id = pg_temp.inf('X4');

-- Desafixar sempre funciona; editar um fixado sem mexer no fixado também --------------------------------------------------------------
select is(pg_temp.tenta('LX', format('select public.editar_informativo(%L, ''Extra 1'', ''Texto fictício.'', false, false, null)', '00000000-0000-0000-0000-00000000d001'::uuid)),
          'ok_desfazer', 'desafixar com o escopo cheio funciona');
select is(pg_temp.tenta('LX', format('select public.editar_informativo(%L, ''Título novo'', ''Texto fictício.'', true, false, null)', '00000000-0000-0000-0000-00000000d001'::uuid)),
          'ok_desfazer', 'editar um fixado sem mexer no fixado, com o escopo cheio, funciona (não conta contra si mesmo)');

-- Voltar de validade vencida para uma validade nova, ESTANDO fixado e o escopo cheio: ocuparia a vaga -----------------------------------
update public.informativos set fixado = true, validade = '2026-12-09' where id = '00000000-0000-0000-0000-00000000d003'::uuid;   -- Xc: fixado, vencido
select is(pg_temp.tenta('LX', format('select public.editar_informativo(%L, ''Extra 3'', ''Texto fictício.'', true, false, ''2026-12-31'')', '00000000-0000-0000-0000-00000000d003'::uuid)),
          'limite_fixados', 'dar nova validade a um fixado vencido o faria ocupar a 4ª vaga: limite_fixados');
update public.informativos set fixado = false, validade = null where id = '00000000-0000-0000-0000-00000000d003'::uuid;

-- Conta por escopo: o geral tem exatamente 3 (G2 + dois extras) ---------------------------------------------------------------------------------
select is((select count(*) from public.informativos where ministerio_id is null and fixado
             and public.situacao_efetiva_informativo(situacao, validade) = 'publicado'), 3::bigint, 'o geral tem 3 fixados válidos');
select is((select count(*) from public.informativos where ministerio_id = pg_temp.mi('X') and fixado
             and public.situacao_efetiva_informativo(situacao, validade) = 'publicado'), 3::bigint, 'X tem 3 fixados válidos');

-- E13 de novo, agora PELAS FUNÇÕES de arquivar e excluir (T053) ---------------------------------------------------------------------------
select is(pg_temp.tenta('LX', format('select public.editar_informativo(%L, ''Extra 3'', ''Texto fictício.'', true, false, null)', '00000000-0000-0000-0000-00000000d003'::uuid)),
          'limite_fixados', 'X está cheio antes de arquivar pela função');
select is(pg_temp.tenta_valendo('LX', format('select public.arquivar_informativo(%L)', '00000000-0000-0000-0000-00000000d001'::uuid)), 'ok', 'LX arquiva um fixado pela função');
select is(pg_temp.tenta('LX', format('select public.editar_informativo(%L, ''Extra 3'', ''Texto fictício.'', true, false, null)', '00000000-0000-0000-0000-00000000d003'::uuid)),
          'ok_desfazer', 'E13: arquivar pela função libera a vaga');
select pg_temp.extra(7, 'X', 'publicado', true);   -- X volta a ter 3 fixados válidos
select is(pg_temp.tenta_valendo('LX', format('select public.excluir_informativo(%L)', '00000000-0000-0000-0000-00000000d002'::uuid)), 'ok', 'LX exclui um fixado pela função');
select is(pg_temp.tenta('LX', format('select public.editar_informativo(%L, ''Extra 3'', ''Texto fictício.'', true, false, null)', '00000000-0000-0000-0000-00000000d003'::uuid)),
          'ok_desfazer', 'E13: excluir pela função libera a vaga');

select * from finish();
rollback;
