-- T030: casos especiais da escrita (feature 007): E11 (publicar com validade vencida), E14 (texto com
-- conteúdo executável por chamada direta), E15 (imagem inválida), E16 (quem só LÊ não grava imagem).
-- Relógio fixo pela massa: hoje = 2026-12-10 (São Paulo).
begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

\ir fixtures/informativos_matriz.inc

select ok(pg_temp.massa_ok(), 'a massa de teste existe');

create function pg_temp.png() returns bytea language sql immutable as
  $$ select '\x89504e470d0a1a0a'::bytea || decode(repeat('00', 100), 'hex') $$;
create function pg_temp.jpeg(n int) returns bytea language sql immutable as
  $$ select '\xffd8ff'::bytea || decode(repeat('00', n - 3), 'hex') $$;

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

-- E11: publicar um informativo cuja validade já venceu -------------------------------------------------------------
-- G4 está "publicado" no banco com validade de ontem (vale como arquivado).
select is(pg_temp.tenta_valendo('ADM', format('select public.publicar_informativo(%L)', pg_temp.inf('G4'))),
          'validade_vencida', 'E11: voltar a publicar com a validade vencida e sem nova validade: validade_vencida');
select is(pg_temp.tenta_valendo('ADM', format('select public.publicar_informativo(%L, ''2026-12-01'', true)', pg_temp.inf('G4'))),
          'validade_passada', 'E11: nova validade anterior a hoje: validade_passada');
select is(pg_temp.tenta('ADM', format('select public.publicar_informativo(%L, ''2026-12-31'', true)', pg_temp.inf('G4'))),
          'ok_desfazer', 'E11: com uma nova validade válida, volta a publicar');
select is(pg_temp.tenta('ADM', format('select public.publicar_informativo(%L, null, true)', pg_temp.inf('G4'))),
          'ok_desfazer', 'E11: removendo a validade, volta a publicar');
-- Arquivado sem validade volta a publicar sem pedir nada
select is(pg_temp.tenta('LX', format('select public.publicar_informativo(%L)', pg_temp.inf('X3'))),
          'ok_desfazer', 'arquivado sem validade: volta a publicar sem pedir nada');
-- O publicado ainda dentro da validade (ou sem validade) já vale como publicado
select is(pg_temp.tenta_valendo('LX', format('select public.publicar_informativo(%L)', pg_temp.inf('X2'))),
          'transicao_invalida', 'já publicado: transicao_invalida');

-- Voltar a publicar NÃO muda a data da primeira publicação (RF-014)
select pg_temp.como('ADM');
select public.publicar_informativo(pg_temp.inf('G4'), '2026-12-31', true);
reset role;
select is((select publicado_em from public.informativos where id = pg_temp.inf('G4')), '2026-11-25 12:00:00+00'::timestamptz,
          'voltar a publicar mantém o publicado_em da primeira vez');
select is((select validade from public.informativos where id = pg_temp.inf('G4')), '2026-12-31'::date, 'e grava a nova validade');

-- E14: conteúdo executável por chamada direta às funções -----------------------------------------------------------
select is(pg_temp.tenta_valendo('LX', format('select public.criar_informativo(%L, ''T'', ''<script>alert(1)</script>'', false, false, null)', pg_temp.mi('X'))),
          'texto_invalido', 'E14: criar com <script>: texto_invalido');
select is(pg_temp.tenta_valendo('LX', format('select public.criar_informativo(%L, ''T'', ''<img src=x onerror=alert(1)>'', false, false, null)', pg_temp.mi('X'))),
          'texto_invalido', 'E14: criar com <img onerror>: texto_invalido');
select is(pg_temp.tenta_valendo('LX', format('select public.criar_informativo(%L, ''T'', ''[x](javascript:alert(1))'', false, false, null)', pg_temp.mi('X'))),
          'texto_invalido', 'E14: criar com link javascript:: texto_invalido');
select is(pg_temp.tenta_valendo('LX', format('select public.editar_informativo(%L, ''T'', ''<script>alert(1)</script>'', false, false, null)', pg_temp.inf('X1'))),
          'texto_invalido', 'E14: editar com <script>: texto_invalido');
select is(pg_temp.tenta_valendo('LX', format('select public.editar_informativo(%L, ''T'', ''<img src=x onerror=alert(1)>'', false, false, null)', pg_temp.inf('X1'))),
          'texto_invalido', 'E14: editar com <img onerror>: texto_invalido');
select is(pg_temp.tenta_valendo('LX', format('select public.editar_informativo(%L, ''T'', ''[x](javascript:alert(1))'', false, false, null)', pg_temp.inf('X1'))),
          'texto_invalido', 'E14: editar com link javascript:: texto_invalido');

-- E15: imagem que não é JPEG, grande demais ou sem descrição ----------------------------------------------------------
select is(pg_temp.tenta_valendo('LX', format('select public.salvar_imagem_informativo(%L, ''D'', pg_temp.png(), pg_temp.png())', pg_temp.inf('X1'))),
          'imagem_invalida', 'E15: PNG disfarçado: imagem_invalida');
select is(pg_temp.tenta_valendo('LX', format('select public.salvar_imagem_informativo(%L, ''D'', pg_temp.jpeg(600000), pg_temp.jpeg(100))', pg_temp.inf('X1'))),
          'imagem_invalida', 'E15: leitura maior que 500 KB: imagem_invalida');
select is(pg_temp.tenta_valendo('LX', format('select public.salvar_imagem_informativo(%L, '''', pg_temp.jpeg(100), pg_temp.jpeg(100))', pg_temp.inf('X1'))),
          'descricao_obrigatoria', 'E15: sem descrição: descricao_obrigatoria');

-- E16: PX só LÊ X2; não grava imagem nem edita ----------------------------------------------------------------------------
select is(pg_temp.tenta_valendo('PX', format('select public.salvar_imagem_informativo(%L, ''D'', pg_temp.jpeg(100), pg_temp.jpeg(100))', pg_temp.inf('X2'))),
          'sem_permissao', 'E16: participante que só lê não salva imagem: sem_permissao');
select is(pg_temp.tenta_valendo('PX', format('select public.remover_imagem_informativo(%L)', pg_temp.inf('X2'))),
          'sem_permissao', 'E16: nem remove: sem_permissao');
select is(pg_temp.tenta_valendo('PX', format('select public.editar_informativo(%L, ''T'', ''T'', false, false, null)', pg_temp.inf('X2'))),
          'sem_permissao', 'E16: nem edita: sem_permissao');
select is((select imagem_alt from public.informativos where id = pg_temp.inf('X2')), 'Descrição fictícia da imagem de X2',
          'E16: a imagem de X2 continua intacta');

select * from finish();
rollback;
