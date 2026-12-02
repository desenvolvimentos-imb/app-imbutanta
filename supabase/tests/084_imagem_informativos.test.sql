-- T031: IMAGEM do informativo (feature 007): salvar, substituir, remover, limites e "editado em".
-- Relógio fixo pela massa: hoje = 2026-12-10 (São Paulo), 12:00 UTC.
begin;
create extension if not exists pgtap with schema extensions;
select plan(28);

\ir fixtures/informativos_matriz.inc

select ok(pg_temp.massa_ok(), 'a massa de teste existe');

-- JPEG de teste com N bytes (assinatura FF D8 FF + zeros). `pg_temp.png()` tem a assinatura de PNG.
create function pg_temp.jpeg(n int) returns bytea language sql immutable as
  $$ select '\xffd8ff'::bytea || decode(repeat('00', n - 3), 'hex') $$;
create function pg_temp.png() returns bytea language sql immutable as
  $$ select '\x89504e470d0a1a0a'::bytea || decode(repeat('00', 100), 'hex') $$;

create function pg_temp.exec(p_ator text, p_sql text) returns jsonb language plpgsql as $$
declare v jsonb;
begin
  perform pg_temp.como(p_ator);
  execute p_sql into v;
  reset role;
  return v;
end $$;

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

-- Salvar CRIA a imagem (Y1 não tem) -------------------------------------------------------------------------------
select is((select count(*) from public.imagens_informativo where informativo_id = pg_temp.inf('Y1')), 0::bigint, 'Y1 começa sem imagem');
select pg_temp.exec('LY', format('select to_jsonb(public.salvar_imagem_informativo(%L, ''Descrição nova'', pg_temp.jpeg(2000), pg_temp.jpeg(500)))', pg_temp.inf('Y1')));
select is((select count(*) from public.imagens_informativo where informativo_id = pg_temp.inf('Y1')), 1::bigint, 'salvar cria a linha da imagem');
select is((select imagem_alt from public.informativos where id = pg_temp.inf('Y1')), 'Descrição nova', 'salvar grava a descrição');
select isnt((select imagem_versao from public.informativos where id = pg_temp.inf('Y1')), null, 'salvar grava a versão');
select is((select octet_length(leitura) from public.imagens_informativo where informativo_id = pg_temp.inf('Y1')), 2000, 'a leitura foi guardada');

-- Salvar SUBSTITUI na mesma linha (X1 já tem) -----------------------------------------------------------------------
create temp table antes as
  select imagem_versao as versao from public.informativos where id = pg_temp.inf('X1');
grant select on antes to public;
select pg_temp.exec('LX', format('select to_jsonb(public.salvar_imagem_informativo(%L, ''Outra descrição'', pg_temp.jpeg(3000), pg_temp.jpeg(600)))', pg_temp.inf('X1')));
select is((select count(*) from public.imagens_informativo where informativo_id = pg_temp.inf('X1')), 1::bigint, 'substituir mantém UMA linha');
select is((select octet_length(leitura) from public.imagens_informativo where informativo_id = pg_temp.inf('X1')), 3000, 'substituir troca a imagem');
select isnt((select imagem_versao from public.informativos where id = pg_temp.inf('X1')), (select versao from antes), 'substituir muda a versão (o endereço da imagem muda)');

-- Descrição: 1 a 200 caracteres ----------------------------------------------------------------------------------------
select is(pg_temp.tenta_valendo('LX', format('select public.salvar_imagem_informativo(%L, ''   '', pg_temp.jpeg(100), pg_temp.jpeg(100))', pg_temp.inf('X1'))),
          'descricao_obrigatoria', 'descrição só com espaços: descricao_obrigatoria');
select is(pg_temp.tenta_valendo('LX', format('select public.salvar_imagem_informativo(%L, %L, pg_temp.jpeg(100), pg_temp.jpeg(100))', pg_temp.inf('X1'), repeat('a', 201))),
          'descricao_obrigatoria', 'descrição com 201 caracteres: descricao_obrigatoria');
select is(pg_temp.tenta_valendo('LX', format('select public.salvar_imagem_informativo(%L, %L, pg_temp.jpeg(100), pg_temp.jpeg(100))', pg_temp.inf('X1'), repeat('a', 200))),
          'ok', 'descrição com 200 caracteres: aceita');

-- Só JPEG (assinatura) e os tamanhos máximos ------------------------------------------------------------------------------
select is(pg_temp.tenta_valendo('LX', format('select public.salvar_imagem_informativo(%L, ''D'', pg_temp.png(), pg_temp.jpeg(100))', pg_temp.inf('X1'))),
          'imagem_invalida', 'leitura em PNG: imagem_invalida');
select is(pg_temp.tenta_valendo('LX', format('select public.salvar_imagem_informativo(%L, ''D'', pg_temp.jpeg(100), pg_temp.png())', pg_temp.inf('X1'))),
          'imagem_invalida', 'miniatura em PNG: imagem_invalida');
select is(pg_temp.tenta_valendo('LX', format('select public.salvar_imagem_informativo(%L, ''D'', pg_temp.jpeg(512001), pg_temp.jpeg(100))', pg_temp.inf('X1'))),
          'imagem_invalida', 'leitura com 500 KB + 1 byte: imagem_invalida');
select is(pg_temp.tenta_valendo('LX', format('select public.salvar_imagem_informativo(%L, ''D'', pg_temp.jpeg(512000), pg_temp.jpeg(100))', pg_temp.inf('X1'))),
          'ok', 'leitura com exatamente 500 KB: aceita');
select is(pg_temp.tenta_valendo('LX', format('select public.salvar_imagem_informativo(%L, ''D'', pg_temp.jpeg(100), pg_temp.jpeg(61441))', pg_temp.inf('X1'))),
          'imagem_invalida', 'miniatura com 60 KB + 1 byte: imagem_invalida');
select is(pg_temp.tenta_valendo('LX', format('select public.salvar_imagem_informativo(%L, ''D'', pg_temp.jpeg(100), pg_temp.jpeg(61440))', pg_temp.inf('X1'))),
          'ok', 'miniatura com exatamente 60 KB: aceita');
select is(pg_temp.tenta_valendo('LX', format('select public.salvar_imagem_informativo(%L, ''D'', null, pg_temp.jpeg(100))', pg_temp.inf('X1'))),
          'imagem_invalida', 'leitura nula: imagem_invalida');

-- "Editado em": só em informativo já PUBLICADO ----------------------------------------------------------------------------
select is((select editado_em from public.informativos where id = pg_temp.inf('X1')), null, 'rascunho: salvar imagem NÃO preenche editado_em');
create or replace function public.agora_sp() returns timestamptz language sql stable as
  $$ select '2026-12-11 09:00:00+00'::timestamptz $$;
select pg_temp.exec('LX', format('select to_jsonb(public.salvar_imagem_informativo(%L, ''Foto nova'', pg_temp.jpeg(100), pg_temp.jpeg(100)))', pg_temp.inf('X2')));
select is((select editado_em from public.informativos where id = pg_temp.inf('X2')), '2026-12-11 09:00:00+00'::timestamptz,
          'publicado: salvar imagem preenche editado_em');

-- Remover: apaga a linha, a descrição e a versão -----------------------------------------------------------------------------
update public.informativos set editado_em = null where id = pg_temp.inf('X2');
select pg_temp.exec('LX', format('select to_jsonb(public.remover_imagem_informativo(%L))', pg_temp.inf('X2')));
select is((select count(*) from public.imagens_informativo where informativo_id = pg_temp.inf('X2')), 0::bigint, 'remover apaga a linha da imagem');
select is((select imagem_alt || '|' || coalesce(imagem_versao::text, 'nulo') from public.informativos where id = pg_temp.inf('X2')) is null, true,
          'remover zera a descrição e a versão');
select is((select editado_em from public.informativos where id = pg_temp.inf('X2')), '2026-12-11 09:00:00+00'::timestamptz,
          'publicado: remover a imagem preenche editado_em');

-- Remover sem imagem: não faz nada nem dá erro (G3 está arquivado e sem imagem)
update public.informativos set editado_em = null where id = pg_temp.inf('G3');
select is(pg_temp.tenta_valendo('ADM', format('select public.remover_imagem_informativo(%L)', pg_temp.inf('G3'))), 'ok', 'remover sem imagem: não dá erro');
select is((select editado_em from public.informativos where id = pg_temp.inf('G3')), null, 'remover sem imagem: não conta como edição');

-- Excluir o informativo apaga a imagem (cascata) ------------------------------------------------------------------------------
select is((select count(*) from public.imagens_informativo where informativo_id = pg_temp.inf('X3')), 1::bigint, 'X3 tem imagem antes de ser excluído');
delete from public.informativos where id = pg_temp.inf('X3');
select is((select count(*) from public.imagens_informativo where informativo_id = pg_temp.inf('X3')), 0::bigint, 'excluir o informativo apaga a imagem');

select * from finish();
rollback;
