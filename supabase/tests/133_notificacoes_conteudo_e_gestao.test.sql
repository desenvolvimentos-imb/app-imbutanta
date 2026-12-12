-- Feature 015, T034: notificações de CONSULTA, INFORMATIVO, ESTUDO e GESTÃO criados por gatilho (contratos banco-rpc.md §3; spec, história 2, cenários 7 a 11; sabotagem 5).
-- Contas aprovadas: as 12 da massa (ADM, LX, LY, LXY, PX, REB, EXP, ENT, NM, PY, PZ e LZ) mais as do seed local; por isso o total de contas aprovadas é LIDO do banco.
-- PEN é pendente e REC está sem acesso.
-- Participantes aprovados de X: LX, LXY, PX, REB e ENT (5). Líderes aprovados de X: LX e LXY.
begin;
create extension if not exists pgtap with schema extensions;
select plan(30);

\ir fixtures/notificacoes_massa.inc

-- Informativos de teste: um geral e um de ministério, ainda em rascunho.
insert into public.informativos (id, ministerio_id, titulo, texto, situacao, criado_por) values
  ('00000000-0000-0000-0000-0000000c0101', null, 'Informativo geral (teste)', 'Texto fictício do informativo geral.', 'rascunho', pg_temp.ator('ADM')),
  ('00000000-0000-0000-0000-0000000c0102', pg_temp.mi('X'), 'Informativo de X (teste)', 'Texto fictício do informativo de X.', 'rascunho', pg_temp.ator('ADM'));

-- 1. Consulta de disponibilidade ------------------------------------------------------------------------------------------------------------------
insert into public.consultas_disponibilidade (id, ministerio_id, titulo, criada_por) values
  ('00000000-0000-0000-0000-0000000a0002', pg_temp.mi('X'), 'Consulta de fevereiro (teste)', pg_temp.ator('LX'));
select is(pg_temp.notificacoes_tipo('consulta_aberta'), 5::bigint, 'consulta aberta avisa os 5 participantes aprovados do ministério');
select is(pg_temp.notificacoes_de('PX', 'consulta_aberta'), 1::bigint, 'PX foi avisado');
select is(pg_temp.notificacoes_de('PY', 'consulta_aberta'), 0::bigint, 'participante de outro ministério não é avisado');
select is(pg_temp.notificacoes_de('PEN', 'consulta_aberta'), 0::bigint, 'conta pendente não é avisada');
select is(pg_temp.notificacoes_de('REC', 'consulta_aberta'), 0::bigint, 'conta sem acesso não é avisada');
select is((select link from public.notificacoes where perfil_id = pg_temp.ator('PX') and tipo = 'consulta_aberta'), '/disponibilidade/00000000-0000-0000-0000-0000000a0002',
          'o notificacao leva à consulta');
select is((select dados from public.notificacoes where perfil_id = pg_temp.ator('PX') and tipo = 'consulta_aberta'),
          '{"titulo":"Consulta de fevereiro (teste)","ministerio":"Ministério X (teste)"}'::jsonb, 'o notificacao guarda só o título e o ministério');
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.ator('LX'))::text, true);
insert into public.consultas_disponibilidade (id, ministerio_id, titulo, criada_por) values
  ('00000000-0000-0000-0000-0000000a0003', pg_temp.mi('X'), 'Outra consulta (teste)', pg_temp.ator('LX'));
select set_config('request.jwt.claims', '', true);
select is(pg_temp.notificacoes_de('LX', 'consulta_aberta'), 1::bigint, 'quem abriu a consulta não recebe notificacao dela (só da primeira, aberta pelo dono do banco)');
insert into public.consultas_disponibilidade (id, ministerio_id, titulo, fechada, criada_por) values
  ('00000000-0000-0000-0000-0000000a0004', pg_temp.mi('X'), 'Consulta já fechada (teste)', true, pg_temp.ator('LX'));
select is(pg_temp.notificacoes_tipo('consulta_aberta'), 9::bigint, 'consulta criada já fechada não avisa (5 da primeira e 4 da segunda, sem quem abriu)');

-- 2. Informativo geral: só na primeira publicação ------------------------------------------------------------------------------------------------
-- G1 é rascunho geral; a edição e o rascunho nunca avisam.
update public.informativos set titulo = 'Informativo G1 editado' where id = '00000000-0000-0000-0000-0000000c0101'::uuid;
select is(pg_temp.notificacoes_tipo('informativo_novo'), 0::bigint, 'editar um rascunho não avisa');
update public.informativos set situacao = 'publicado', publicado_em = '2026-12-10 12:00+00' where id = '00000000-0000-0000-0000-0000000c0101'::uuid;
select is(pg_temp.notificacoes_tipo('informativo_novo'), (select count(*) from public.perfis where situacao = 'aprovado'), 'a primeira publicação de um informativo geral avisa todas as contas aprovadas');
select is(pg_temp.notificacoes_de('PEN', 'informativo_novo'), 0::bigint, 'conta pendente não recebe');
select is(pg_temp.notificacoes_de('REC', 'informativo_novo'), 0::bigint, 'conta sem acesso não recebe');
select is(pg_temp.notificacoes_de('NM', 'informativo_novo'), 1::bigint, 'quem não participa de nenhum ministério recebe o informativo geral');
select is((select link from public.notificacoes where perfil_id = pg_temp.ator('PX') and tipo = 'informativo_novo'), '/informativos/00000000-0000-0000-0000-0000000c0101', 'o notificacao leva ao informativo');
update public.informativos set texto = 'Texto novo do G1.' where id = '00000000-0000-0000-0000-0000000c0101'::uuid;
update public.informativos set situacao = 'arquivado' where id = '00000000-0000-0000-0000-0000000c0101'::uuid;
update public.informativos set situacao = 'publicado' where id = '00000000-0000-0000-0000-0000000c0101'::uuid;
select is(pg_temp.notificacoes_tipo('informativo_novo'), (select count(*) from public.perfis where situacao = 'aprovado'), 'editar, arquivar e publicar de novo não geram novo notificacao');

-- 3. Informativo de ministério: só participantes -----------------------------------------------------------------------------------------------
update public.informativos set situacao = 'publicado', publicado_em = '2026-12-10 12:00+00' where id = '00000000-0000-0000-0000-0000000c0102'::uuid;
select is(pg_temp.notificacoes_tipo('informativo_novo'), (select count(*) from public.perfis where situacao = 'aprovado') + 5, 'o informativo de X avisa só os 5 participantes aprovados');
select is((select count(*) from public.notificacoes where informativo_id = '00000000-0000-0000-0000-0000000c0102'::uuid and perfil_id in (pg_temp.ator('PY'), pg_temp.ator('EXP'), pg_temp.ator('NM'))), 0::bigint,
          'quem não participa de X não é avisado do informativo de X');
select is((select ministerio_id from public.notificacoes where informativo_id = '00000000-0000-0000-0000-0000000c0102'::uuid and perfil_id = pg_temp.ator('PX')), pg_temp.mi('X'),
          'o notificacao é do ministério (some se a pessoa sair dele)');

-- 4. Estudo geral e de ministério ------------------------------------------------------------------------------------------------------------------
insert into public.estudos (id, ministerio_id, titulo, resumo, situacao, criado_por) values
  ('00000000-0000-0000-0000-0000000b0002', null, 'Estudo geral novo (teste)', 'Resumo', 'rascunho', pg_temp.ator('LX')),
  ('00000000-0000-0000-0000-0000000b0003', pg_temp.mi('X'), 'Estudo de X novo (teste)', 'Resumo', 'rascunho', pg_temp.ator('LX'));
select is(pg_temp.notificacoes_tipo('estudo_novo'), 0::bigint, 'estudo em rascunho não avisa');
update public.estudos set situacao = 'publicado', publicado_em = '2026-12-10 12:00+00' where id = '00000000-0000-0000-0000-0000000b0002';
select is(pg_temp.notificacoes_tipo('estudo_novo'), (select count(*) from public.perfis where situacao = 'aprovado'), 'o estudo geral avisa todas as contas aprovadas');
update public.estudos set situacao = 'publicado', publicado_em = '2026-12-10 12:00+00' where id = '00000000-0000-0000-0000-0000000b0003';
select is(pg_temp.notificacoes_tipo('estudo_novo'), (select count(*) from public.perfis where situacao = 'aprovado') + 5, 'o estudo de X avisa só os participantes de X');
update public.estudos set situacao = 'rascunho' where id = '00000000-0000-0000-0000-0000000b0002';
update public.estudos set situacao = 'publicado' where id = '00000000-0000-0000-0000-0000000b0002';
select is(pg_temp.notificacoes_tipo('estudo_novo'), (select count(*) from public.perfis where situacao = 'aprovado') + 5, 'despublicar e publicar de novo não gera notificacao (a data da primeira publicação é mantida)');

-- 5. Pedido de entrada em ministério -----------------------------------------------------------------------------------------------------------------
insert into public.pedidos_entrada_ministerio (id, ministerio_id, perfil_id) values
  ('00000000-0000-0000-0000-0000000e1001', pg_temp.mi('X'), pg_temp.ator('EXP'));
select is(pg_temp.notificacoes_de('LX', 'pedido_entrada'), 1::bigint, 'o pedido de entrada avisa o líder do ministério');
select is(pg_temp.notificacoes_de('LXY', 'pedido_entrada'), 1::bigint, 'e o outro líder');
select is(pg_temp.notificacoes_tipo('pedido_entrada'), 2::bigint, 'só os líderes (aprovados) do ministério são avisados');

-- 6. Conta nova: pendente, com e-mail verificado e cadastro completo -------------------------------------------------------------------------------
-- A massa já deixa PEN pronta (e-mail verificado e cadastro completo): volta para incompleta, sem notificação, e só então completa.
update public.perfis set email_verificado = false, cadastro_completo = false where id = pg_temp.ator('PEN');
select is(pg_temp.notificacoes_tipo('conta_nova'), 0::bigint, 'conta pendente sem cadastro completo não gera notificacao');
update public.perfis set email_verificado = true, cadastro_completo = true where id = pg_temp.ator('PEN');
select is(pg_temp.notificacoes_de('ADM', 'conta_nova'), 1::bigint, 'conta nova pronta para decidir avisa o administrador');
select is(pg_temp.notificacoes_tipo('conta_nova'), (select count(*) from public.perfis where papel = 'administrador' and situacao = 'aprovado'), 'só os administradores aprovados são avisados (um notificacao para cada)');
update public.perfis set nome = nome where id = pg_temp.ator('PEN');
select is(pg_temp.notificacoes_tipo('conta_nova'), (select count(*) from public.perfis where papel = 'administrador' and situacao = 'aprovado'), 'mexer na conta de novo não repete o notificacao');

select * from finish();
rollback;
