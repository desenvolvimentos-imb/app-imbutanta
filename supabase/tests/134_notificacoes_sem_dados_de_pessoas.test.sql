-- Feature 015, T035: as notificações criadas por gatilho não carregam dados de pessoas (RF-045; sabotagem 6). Provoca um acontecimento de cada tipo e varre `dados` e `link`
-- atrás de nome, e-mail, sexo, telefone e identificador de qualquer pessoa. O limite de tamanho e as chaves permitidas são conferidos pela própria tabela.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

\ir fixtures/notificacoes_massa.inc

-- Informativos de teste: um geral e um de ministério, ainda em rascunho.
insert into public.informativos (id, ministerio_id, titulo, texto, situacao, criado_por) values
  ('00000000-0000-0000-0000-0000000c0101', null, 'Informativo geral (teste)', 'Texto fictício do informativo geral.', 'rascunho', pg_temp.ator('ADM')),
  ('00000000-0000-0000-0000-0000000c0102', pg_temp.mi('X'), 'Informativo de X (teste)', 'Texto fictício do informativo de X.', 'rascunho', pg_temp.ator('ADM'));

-- Um acontecimento de cada situação (como dono do banco, sem pessoa agindo).
insert into public.escalas (id, ministerio_id, evento, data, horario, situacao) values
  ('00000000-0000-0000-0000-0000000e0006', pg_temp.mi('X'), 'Culto de teste (varredura)', '2026-12-23', '19:00', 'rascunho');
insert into public.vagas_escala (id, escala_id, funcao_id, rotulo, perfil_id, ordem) values
  ('00000000-0000-0000-0000-0000000f0061', '00000000-0000-0000-0000-0000000e0006', '00000000-0000-0000-0000-0000000d0001', 'Voz 1', pg_temp.ator('PX'), 0),
  ('00000000-0000-0000-0000-0000000f0062', '00000000-0000-0000-0000-0000000e0006', '00000000-0000-0000-0000-0000000d0001', 'Voz 2', pg_temp.ator('REB'), 1);
update public.escalas set situacao = 'publicada' where id = '00000000-0000-0000-0000-0000000e0006';
update public.escalas set horario = '20:00' where id = '00000000-0000-0000-0000-0000000e0006';
insert into public.pedidos_troca (id, vaga_id, escala_id, solicitante_id, indicada_id, situacao) values
  ('00000000-0000-0000-0000-0000000d1006', '00000000-0000-0000-0000-0000000f0061', '00000000-0000-0000-0000-0000000e0006', pg_temp.ator('PX'), pg_temp.ator('ENT'), 'aguardando_indicada');
update public.pedidos_troca set situacao = 'aguardando_lider' where id = '00000000-0000-0000-0000-0000000d1006';
update public.pedidos_troca set situacao = 'recusado_lider' where id = '00000000-0000-0000-0000-0000000d1006';
update public.vagas_escala set perfil_id = null where id = '00000000-0000-0000-0000-0000000f0062';
update public.escalas set situacao = 'cancelada' where id = '00000000-0000-0000-0000-0000000e0006';
insert into public.consultas_disponibilidade (id, ministerio_id, titulo, criada_por) values
  ('00000000-0000-0000-0000-0000000a0006', pg_temp.mi('X'), 'Consulta de teste (varredura)', pg_temp.ator('LX'));
update public.informativos set situacao = 'publicado', publicado_em = '2026-12-10 12:00+00' where id = '00000000-0000-0000-0000-0000000c0102'::uuid;
update public.informativos set situacao = 'publicado', publicado_em = '2026-12-10 12:00+00' where id = '00000000-0000-0000-0000-0000000c0101'::uuid;
insert into public.estudos (id, ministerio_id, titulo, resumo, situacao, publicado_em, criado_por) values
  ('00000000-0000-0000-0000-0000000b0006', null, 'Estudo de teste (varredura)', 'Resumo', 'publicado', '2026-12-10 12:00+00', pg_temp.ator('LX'));
insert into public.pedidos_entrada_ministerio (id, ministerio_id, perfil_id) values
  ('00000000-0000-0000-0000-0000000e1006', pg_temp.mi('X'), pg_temp.ator('EXP'));
update public.perfis set email_verificado = false, cadastro_completo = false where id = pg_temp.ator('PEN');
update public.perfis set email_verificado = true, cadastro_completo = true where id = pg_temp.ator('PEN');

-- Os tipos criados por gatilho aparecem (a varredura não pode ser vazia).
select is((select count(distinct tipo) from public.notificacoes), 12::bigint,
          'a varredura cobre os 12 tipos criados por gatilho (todos, menos os três lembretes)');
select cmp_ok((select count(*) from public.notificacoes), '>', 30::bigint, 'há notificacoes suficientes para a varredura valer');

-- Nome, e-mail, sexo e telefone de qualquer pessoa. Os nomes da massa são "Ator XX"; os e-mails, "xx.mx@exemplo.com"; os telefones começam em +551195673.
select is((select count(*) from public.notificacoes a where a.dados::text ~* 'ator [a-z]{2,3}' or a.link ~* 'ator'), 0::bigint, 'nenhum notificacao contém o nome de uma pessoa');
select is((select count(*) from public.notificacoes a where a.dados::text ~* '@|exemplo\.com'), 0::bigint, 'nenhum notificacao contém e-mail');
select is((select count(*) from public.notificacoes a where a.dados::text ~* '(masculino|feminino|sexo)'), 0::bigint, 'nenhum notificacao contém sexo');
select is((select count(*) from public.notificacoes a where a.dados::text ~ '\+?55119|\+351|9[0-9]{4}-?[0-9]{4}'), 0::bigint, 'nenhum notificacao contém telefone');
-- Identificador de pessoa: o link só pode ter o id do CONTEÚDO (consulta, informativo, estudo), nunca o de um perfil.
select is((select count(*) from public.notificacoes a where exists (select 1 from public.perfis p where a.link like '%' || p.id::text || '%' or a.dados::text like '%' || p.id::text || '%')),
          0::bigint, 'nenhum notificacao contém o identificador de uma pessoa');
-- A notificação de pedido de entrada traz o ministério, nunca quem pediu.
select is((select dados from public.notificacoes where tipo = 'pedido_entrada' and perfil_id = pg_temp.ator('LX') limit 1), '{"ministerio":"Ministério X (teste)"}'::jsonb,
          'o notificacao de pedido de entrada traz só o ministério');

select * from finish();
rollback;
