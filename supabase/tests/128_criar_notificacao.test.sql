-- Feature 015, T007: `criar_notificacao` (único caminho de criação), padrões de preferência e janela de silêncio (contratos banco-rpc.md §1; sabotagens 2, 3, 4 e 9).
begin;
create extension if not exists pgtap with schema extensions;
select plan(37);

\ir fixtures/notificacoes_massa.inc

-- 1. Criação e deduplicação ---------------------------------------------------------------------------------------------------------------
select isnt(public.criar_notificacao(p_perfil => pg_temp.ator('PX'), p_tipo => 'escala_incluida', p_dados => '{"evento":"Culto"}'::jsonb,
                               p_link => '/minhas-escalas', p_chave => 'k1', p_ministerio => pg_temp.mi('X')),
            null, 'cria o notificacao para uma pessoa aprovada');
select is(pg_temp.notificacoes_de('PX'), 1::bigint, 'o notificacao existe');
select is((select categoria::text from public.notificacoes where perfil_id = pg_temp.ator('PX')), 'escalas_trocas', 'a categoria vem do tipo');
select is(public.criar_notificacao(p_perfil => pg_temp.ator('PX'), p_tipo => 'escala_incluida', p_dados => '{}'::jsonb, p_link => '/minhas-escalas', p_chave => 'k1'),
          null, 'a mesma chave não cria de novo');
select is(pg_temp.notificacoes_de('PX'), 1::bigint, 'continua um só notificacao');

-- 2. Quem agiu não recebe -------------------------------------------------------------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.ator('PX'))::text, true);
select is(public.criar_notificacao(p_perfil => pg_temp.ator('PX'), p_tipo => 'escala_cancelada', p_dados => '{}'::jsonb, p_link => '/minhas-escalas', p_chave => 'k2'),
          null, 'quem realizou a ação não recebe notificacao dela mesma');
select isnt(public.criar_notificacao(p_perfil => pg_temp.ator('LX'), p_tipo => 'escala_cancelada', p_dados => '{}'::jsonb, p_link => '/minhas-escalas', p_chave => 'k2'),
            null, 'outra pessoa recebe o notificacao da mesma ação');
select set_config('request.jwt.claims', '', true);

-- 3. Só conta aprovada ----------------------------------------------------------------------------------------------------------------------
select is(public.criar_notificacao(p_perfil => pg_temp.ator('PEN'), p_tipo => 'informativo_novo', p_dados => '{}'::jsonb, p_link => '/informativos', p_chave => 'k3'),
          null, 'conta pendente não recebe');
select is(public.criar_notificacao(p_perfil => pg_temp.ator('REC'), p_tipo => 'informativo_novo', p_dados => '{}'::jsonb, p_link => '/informativos', p_chave => 'k3'),
          null, 'conta sem acesso não recebe');
update public.perfis set situacao = 'recusado' where id = pg_temp.ator('PZ');
select is(public.criar_notificacao(p_perfil => pg_temp.ator('PZ'), p_tipo => 'informativo_novo', p_dados => '{}'::jsonb, p_link => '/informativos', p_chave => 'k3'),
          null, 'conta recusada não recebe');

-- 4. "No app" desligado impede a notificação -----------------------------------------------------------------------------------------------------
insert into public.preferencias_notificacao (perfil_id, categoria, canal, ligado) values (pg_temp.ator('PY'), 'escalas_trocas', 'app', false);
select is(public.criar_notificacao(p_perfil => pg_temp.ator('PY'), p_tipo => 'escala_incluida', p_dados => '{}'::jsonb, p_link => '/minhas-escalas', p_chave => 'k4'),
          null, 'com "No app" desligado na categoria, nenhum notificacao é criado');

-- 5. Entrega no aparelho só quando "No aparelho" está ligado -----------------------------------------------------------------------------
select is((select count(*) from public.entregas_notificacao e join public.notificacoes a on a.id = e.notificacao_id where a.perfil_id = pg_temp.ator('PX') and a.chave = 'k1'), 1::bigint,
          'Escalas e trocas: o padrão liga o aparelho e cria a entrega');
select isnt(public.criar_notificacao(p_perfil => pg_temp.ator('PX'), p_tipo => 'informativo_novo', p_dados => '{}'::jsonb, p_link => '/informativos', p_chave => 'k5'),
            null, 'cria o notificacao de informativo');
select is((select count(*) from public.entregas_notificacao e join public.notificacoes a on a.id = e.notificacao_id where a.chave = 'k5'), 0::bigint,
          'Informativos: o padrão desliga o aparelho, então não há entrega');
insert into public.preferencias_notificacao (perfil_id, categoria, canal, ligado) values (pg_temp.ator('LX'), 'escalas_trocas', 'aparelho', false);
select isnt(public.criar_notificacao(p_perfil => pg_temp.ator('LX'), p_tipo => 'escala_cancelada', p_dados => '{}'::jsonb, p_link => '/minhas-escalas', p_chave => 'k6'),
            null, 'cria o notificacao mesmo com o aparelho desligado');
select is((select count(*) from public.entregas_notificacao e join public.notificacoes a on a.id = e.notificacao_id where a.chave = 'k6'), 0::bigint,
          'aparelho desligado na categoria: sem entrega');

-- 6. Padrões de preferência (RF-024) ----------------------------------------------------------------------------------------------------------
select is(public.preferencia_efetiva(pg_temp.ator('ENT'), 'estudos', 'app'), true, 'padrão: Estudos no app ligado');
select is(public.preferencia_efetiva(pg_temp.ator('ENT'), 'estudos', 'aparelho'), false, 'padrão: Estudos no aparelho desligado');
select is(public.preferencia_efetiva(pg_temp.ator('ENT'), 'informativos', 'aparelho'), false, 'padrão: Informativos no aparelho desligado');
select is(public.preferencia_efetiva(pg_temp.ator('ENT'), 'escalas_trocas', 'aparelho'), true, 'padrão: Escalas e trocas no aparelho ligado');
select is(public.preferencia_efetiva(pg_temp.ator('ENT'), 'disponibilidade', 'aparelho'), true, 'padrão: Disponibilidade no aparelho ligada');
select is(public.preferencia_efetiva(pg_temp.ator('ENT'), 'gestao', 'aparelho'), true, 'padrão: Gestão no aparelho ligada');

-- 7. Janela de silêncio (22h às 7h, em São Paulo) ---------------------------------------------------------------------------------------------
select is(public.entrega_apos_de('2026-12-10 21:59:00-03'), '2026-12-10 21:59:00-03'::timestamptz, '21h59: entrega na hora');
select is(public.entrega_apos_de('2026-12-10 22:00:00-03'), '2026-12-11 07:00:00-03'::timestamptz, '22h00: entrega às 7h do dia seguinte');
select is(public.entrega_apos_de('2026-12-10 23:30:00-03'), '2026-12-11 07:00:00-03'::timestamptz, '23h30: entrega às 7h do dia seguinte');
select is(public.entrega_apos_de('2026-12-10 00:10:00-03'), '2026-12-10 07:00:00-03'::timestamptz, '00h10: entrega às 7h do mesmo dia');
select is(public.entrega_apos_de('2026-12-10 06:59:00-03'), '2026-12-10 07:00:00-03'::timestamptz, '06h59: entrega às 7h');
select is(public.entrega_apos_de('2026-12-10 07:00:00-03'), '2026-12-10 07:00:00-03'::timestamptz, '07h00: entrega na hora');

-- 8. A entrega criada às 23h30 só vale a partir das 7h ----------------------------------------------------------------------------------------
create or replace function public.agora_sp() returns timestamptz language sql stable as $$ select '2026-12-10 23:30:00-03'::timestamptz $$;
select public.criar_notificacao(p_perfil => pg_temp.ator('ENT'), p_tipo => 'escala_incluida', p_dados => '{}'::jsonb, p_link => '/minhas-escalas', p_chave => 'k7');
select is((select e.enviar_apos from public.entregas_notificacao e join public.notificacoes a on a.id = e.notificacao_id where a.chave = 'k7'),
          '2026-12-11 07:00:00-03'::timestamptz, 'notificacao criado às 23h30 só sai às 7h; o notificacao no app já existe');

-- 9. Ninguém de fora executa as funções internas ---------------------------------------------------------------------------------------------
select pg_temp.como('PX');
select throws_ok($$select public.criar_notificacao(p_perfil => pg_temp.ator('PX'), p_tipo => 'escala_incluida', p_dados => '{}'::jsonb, p_link => '/x', p_chave => 'z')$$,
                 '42501', null, 'authenticated não executa criar_notificacao');
select throws_ok($$select public.entrega_apos_de(now())$$, '42501', null, 'authenticated não executa entrega_apos_de');
reset role;

-- 10. Categoria de cada tipo ----------------------------------------------------------------------------------------------------------------
select is(public.categoria_do_tipo('escala_incluida')::text || ' ' || public.categoria_do_tipo('troca_pedida')::text || ' ' || public.categoria_do_tipo('lembrete_escala_vespera')::text,
          'escalas_trocas escalas_trocas escalas_trocas', 'escalas, trocas e lembretes de escala: Escalas e trocas');
select is(public.categoria_do_tipo('consulta_aberta')::text || ' ' || public.categoria_do_tipo('lembrete_consulta_prazo')::text,
          'disponibilidade disponibilidade', 'consulta e lembrete de prazo: Disponibilidade');
select is(public.categoria_do_tipo('informativo_novo')::text, 'informativos', 'informativo novo: Informativos');
select is(public.categoria_do_tipo('estudo_novo')::text, 'estudos', 'estudo novo: Estudos');

-- 11. Dados e link inválidos são recusados pelo banco ---------------------------------------------------------------------------------------
-- (`reset role` não limpa a identidade do token: sem isto, PX seria "quem agiu" e a função devolveria nulo antes de inserir)
select set_config('request.jwt.claims', '', true);
select throws_ok($$select public.criar_notificacao(p_perfil => pg_temp.ator('PX'), p_tipo => 'escala_incluida', p_dados => '{"nome":"Fulana"}'::jsonb, p_link => '/x', p_chave => 'bad1')$$,
                 '23514', null, 'dados com campo que não é permitido (por exemplo, nome de pessoa) são recusados');
select throws_ok($$select public.criar_notificacao(p_perfil => pg_temp.ator('PX'), p_tipo => 'escala_incluida', p_dados => '{}'::jsonb, p_link => 'http://outro.site', p_chave => 'bad2')$$,
                 '23514', null, 'link que não é caminho interno é recusado');

select * from finish();
rollback;
