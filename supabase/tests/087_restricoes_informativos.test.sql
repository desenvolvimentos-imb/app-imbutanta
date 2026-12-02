-- T005: restrições de integridade das tabelas de informativos (feature 007).
-- Valem MESMO por escrita direta (aqui feita como dono do banco), pois são do próprio banco.
-- Cobre E5 (público só em geral) e E6 (escopo imutável) da matriz de permissões.
begin;
create extension if not exists pgtap with schema extensions;
select plan(25);

-- 8701 autor (aprovado, será excluído no fim); 8702 outra pessoa
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000087' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.87@exemplo.com', now(),
       jsonb_build_object('nome', 'Pessoa ' || n), 'authenticated', 'authenticated'
  from unnest(array[1, 2]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000087%';
insert into public.ministerios (id, nome, descricao) values
  ('00000000-0000-0000-0000-00000087000a', 'Teste Informativo 87 A', ''),
  ('00000000-0000-0000-0000-00000087000b', 'Teste Informativo 87 B', '');

-- Informativo base de ministério A (rascunho) e um geral (rascunho), para os testes de alteração.
insert into public.informativos (id, ministerio_id, titulo, texto, criado_por) values
  ('00000000-0000-0000-0000-00000087a001', '00000000-0000-0000-0000-00000087000a', 'Aviso do A', 'Texto do aviso.',
   '00000000-0000-0000-0000-000000008701'),
  ('00000000-0000-0000-0000-00000087a002', null, 'Aviso geral', 'Texto geral.',
   '00000000-0000-0000-0000-000000008701');

-- Público (E5) ------------------------------------------------------------------------------------
select throws_ok(
  $$insert into public.informativos (ministerio_id, titulo, texto, publico)
    values ('00000000-0000-0000-0000-00000087000a', 'Público de ministério', 'Texto.', true)$$,
  '23514', null, 'E5: "público" em informativo de ministério é recusado pela restrição');
select throws_ok(
  $$update public.informativos set publico = true where id = '00000000-0000-0000-0000-00000087a001'$$,
  '23514', null, 'E5: marcar "público" depois, em informativo de ministério, também é recusado');
select lives_ok(
  $$update public.informativos set publico = true where id = '00000000-0000-0000-0000-00000087a002'$$,
  '"público" em informativo geral é aceito (controle positivo)');

-- Escopo imutável (E6) ----------------------------------------------------------------------------
select throws_ok(
  $$update public.informativos set ministerio_id = '00000000-0000-0000-0000-00000087000b'
    where id = '00000000-0000-0000-0000-00000087a001'$$,
  'P0001', 'escopo_imutavel', 'E6: trocar o ministério de um informativo é recusado pelo gatilho');
select throws_ok(
  $$update public.informativos set ministerio_id = null where id = '00000000-0000-0000-0000-00000087a001'$$,
  'P0001', 'escopo_imutavel', 'E6: transformar um informativo de ministério em geral é recusado');
select throws_ok(
  $$update public.informativos set ministerio_id = '00000000-0000-0000-0000-00000087000a'
    where id = '00000000-0000-0000-0000-00000087a002'$$,
  'P0001', 'escopo_imutavel', 'E6: transformar um geral em informativo de ministério é recusado');
select lives_ok(
  $$update public.informativos set titulo = 'Aviso do A (editado)' where id = '00000000-0000-0000-0000-00000087a001'$$,
  'alterar outros campos continua permitido (controle positivo)');

-- Situação x data de publicação (RF-014) ---------------------------------------------------------
select throws_ok(
  $$insert into public.informativos (titulo, texto, situacao, publicado_em)
    values ('Rascunho datado', 'Texto.', 'rascunho', now())$$,
  '23514', null, 'rascunho com data de publicação é recusado');
select throws_ok(
  $$insert into public.informativos (titulo, texto, situacao)
    values ('Publicado sem data', 'Texto.', 'publicado')$$,
  '23514', null, 'publicado sem data de publicação é recusado');
select throws_ok(
  $$insert into public.informativos (titulo, texto, situacao)
    values ('Arquivado sem data', 'Texto.', 'arquivado')$$,
  '23514', null, 'arquivado sem data de publicação é recusado (nunca foi publicado)');
select lives_ok(
  $$insert into public.informativos (titulo, texto, situacao, publicado_em)
    values ('Publicado com data', 'Texto.', 'publicado', now())$$,
  'publicado com data de publicação é aceito (controle positivo)');

-- Imagem: descrição e versão andam juntas (RF-010) ------------------------------------------------
select throws_ok(
  $$insert into public.informativos (titulo, texto, imagem_alt) values ('Com alt', 'Texto.', 'Descrição')$$,
  '23514', null, 'descrição de imagem sem versão de imagem é recusada');
select throws_ok(
  $$insert into public.informativos (titulo, texto, imagem_versao) values ('Com versão', 'Texto.', now())$$,
  '23514', null, 'versão de imagem sem descrição é recusada');
select throws_ok(
  $$insert into public.informativos (titulo, texto, imagem_alt, imagem_versao)
    values ('Alt vazio', 'Texto.', '   ', now())$$,
  '23514', null, 'descrição de imagem só com espaços é recusada');

-- Título (RF-008) ---------------------------------------------------------------------------------
select throws_ok(
  $$insert into public.informativos (titulo, texto) values ('   ', 'Texto.')$$,
  '23514', null, 'título só com espaços é recusado');
select throws_ok(
  $$insert into public.informativos (titulo, texto) values (repeat('a', 121), 'Texto.')$$,
  '23514', null, 'título com 121 caracteres é recusado');
select lives_ok(
  $$insert into public.informativos (titulo, texto) values (repeat('a', 120), 'Texto.')$$,
  'título com 120 caracteres é aceito (controle positivo)');

-- Atualização automática de `atualizado_em` -------------------------------------------------------
insert into public.informativos (id, titulo, texto, atualizado_em)
values ('00000000-0000-0000-0000-00000087a003', 'Antigo', 'Texto.', '2020-01-01 00:00:00+00');
update public.informativos set titulo = 'Antigo editado' where id = '00000000-0000-0000-0000-00000087a003';
select ok(
  (select atualizado_em > '2020-01-01 00:00:00+00' from public.informativos
    where id = '00000000-0000-0000-0000-00000087a003'),
  'toda alteração atualiza "atualizado_em"');

-- Imagem: cascata, limites e assinatura -----------------------------------------------------------
update public.informativos set imagem_alt = 'Foto do aviso', imagem_versao = now()
 where id = '00000000-0000-0000-0000-00000087a001';
insert into public.imagens_informativo (informativo_id, leitura, miniatura)
values ('00000000-0000-0000-0000-00000087a001', '\xffd8ffe000104a46'::bytea, '\xffd8ffe000104a46'::bytea);
select throws_ok(
  $$insert into public.imagens_informativo (informativo_id, leitura, miniatura)
    values ('00000000-0000-0000-0000-00000087a002', '\x89504e470d0a'::bytea, '\xffd8ffe000104a46'::bytea)$$,
  '23514', null, 'imagem que não começa com a assinatura de JPEG é recusada');
select throws_ok(
  $$insert into public.imagens_informativo (informativo_id, leitura, miniatura)
    values ('00000000-0000-0000-0000-00000087a002',
            '\xffd8ff'::bytea || decode(repeat('00', 512000), 'hex'), '\xffd8ffe000104a46'::bytea)$$,
  '23514', null, 'imagem de leitura acima de 500 KB é recusada');
select throws_ok(
  $$insert into public.imagens_informativo (informativo_id, leitura, miniatura)
    values ('00000000-0000-0000-0000-00000087a002', '\xffd8ffe000104a46'::bytea,
            '\xffd8ff'::bytea || decode(repeat('00', 61440), 'hex'))$$,
  '23514', null, 'miniatura acima de 60 KB é recusada');
delete from public.informativos where id = '00000000-0000-0000-0000-00000087a001';
select is((select count(*)::int from public.imagens_informativo
            where informativo_id = '00000000-0000-0000-0000-00000087a001'), 0,
          'excluir o informativo apaga a imagem junto');

-- Ministério com informativo não pode ser apagado ------------------------------------------------
insert into public.informativos (ministerio_id, titulo, texto)
values ('00000000-0000-0000-0000-00000087000b', 'Aviso do B', 'Texto.');
select throws_ok(
  $$delete from public.ministerios where id = '00000000-0000-0000-0000-00000087000b'$$,
  '23503', null, 'ministério que tem informativo não pode ser apagado');

-- Exclusão da conta do autor (LGPD, T10) ----------------------------------------------------------
delete from auth.users where id = '00000000-0000-0000-0000-000000008701';
select is((select criado_por from public.informativos where id = '00000000-0000-0000-0000-00000087a002'), null,
          'excluir a conta do autor deixa "criado_por" nulo');
select is((select count(*)::int from public.informativos where id = '00000000-0000-0000-0000-00000087a002'), 1,
          'e o informativo permanece');

select * from finish();
rollback;
