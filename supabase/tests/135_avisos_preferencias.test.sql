-- Feature 015, T039: preferências de avisos (contratos banco-rpc.md §2; RF-024 a RF-028). Padrões sem linha gravada, só a MUDANÇA é gravada, Gestão só para quem decide,
-- "No app" desligado impede o aviso (e a entrega no aparelho), ligar de novo não recria o período desligado, lembrete de escala, convite e isolamento entre pessoas.
begin;
create extension if not exists pgtap with schema extensions;
select plan(33);

\ir fixtures/avisos_massa.inc

-- Lê uma opção do retorno de `ler_preferencias_avisos()` como a pessoa indicada: 't', 'f' ou 'ausente'.
create function pg_temp.opcao(p_ator text, p_categoria text, p_canal text) returns text language plpgsql as $$
declare v jsonb; c jsonb;
begin
  perform pg_temp.como(p_ator);
  v := public.ler_preferencias_avisos();
  reset role;
  select x into c from jsonb_array_elements(v -> 'categorias') x where x ->> 'categoria' = p_categoria;
  if c is null then return 'ausente'; end if;
  return case when (c ->> p_canal)::boolean then 't' else 'f' end;
end $$;

-- 1. Padrões, sem nenhuma linha gravada -------------------------------------------------------------------------------------------------------------
select is((select count(*) from public.preferencias_aviso where perfil_id = pg_temp.ator('PX')), 0::bigint, 'PX começa sem preferência gravada');
select is(pg_temp.opcao('PX', 'escalas_trocas', 'app') || pg_temp.opcao('PX', 'escalas_trocas', 'aparelho'), 'tt', 'padrão: Escalas e trocas ligada no app e no aparelho');
select is(pg_temp.opcao('PX', 'disponibilidade', 'app') || pg_temp.opcao('PX', 'disponibilidade', 'aparelho'), 'tt', 'padrão: Disponibilidade ligada no app e no aparelho');
select is(pg_temp.opcao('PX', 'informativos', 'app') || pg_temp.opcao('PX', 'informativos', 'aparelho'), 'tf', 'padrão: Informativos ligados no app e desligados no aparelho');
select is(pg_temp.opcao('PX', 'estudos', 'app') || pg_temp.opcao('PX', 'estudos', 'aparelho'), 'tf', 'padrão: Estudos ligados no app e desligados no aparelho');
select is((select count(*) from public.preferencias_aviso where perfil_id = pg_temp.ator('PX')), 0::bigint, 'ler as preferências não grava nada');

-- 2. Gestão só para quem decide -------------------------------------------------------------------------------------------------------------------
select is(pg_temp.opcao('PX', 'gestao', 'app'), 'ausente', 'participante comum não vê a categoria Gestão');
select is(pg_temp.opcao('LX', 'gestao', 'app') || pg_temp.opcao('LX', 'gestao', 'aparelho'), 'tt', 'líder vê Gestão, ligada por padrão');
select is(pg_temp.opcao('ADM', 'gestao', 'app'), 't', 'administrador vê Gestão');
select pg_temp.como('PX');
select throws_ok($$select public.salvar_preferencia_aviso('gestao', 'app', false)$$, 'P0001', 'categoria_invalida', 'quem não decide não pode mexer em Gestão');
select throws_ok($$select public.salvar_preferencia_aviso('outra', 'app', false)$$, 'P0001', 'categoria_invalida', 'categoria desconhecida é recusada');
select throws_ok($$select public.salvar_preferencia_aviso('estudos', 'whatsapp', true)$$, 'P0001', 'categoria_invalida', 'canal desconhecido é recusado');
select throws_ok($$select public.salvar_preferencia_aviso('estudos', 'app', null)$$, 'P0001', 'categoria_invalida', 'valor nulo é recusado');

-- 3. Só a mudança é gravada ----------------------------------------------------------------------------------------------------------------------------
select public.salvar_preferencia_aviso('informativos', 'aparelho', true);
reset role;
select is((select count(*) from public.preferencias_aviso where perfil_id = pg_temp.ator('PX')), 1::bigint, 'ligar o que estava desligado por padrão grava uma linha');
select is(pg_temp.opcao('PX', 'informativos', 'aparelho'), 't', 'a mudança aparece na leitura');
select pg_temp.como('PX');
select public.salvar_preferencia_aviso('informativos', 'aparelho', false);
reset role;
select is((select count(*) from public.preferencias_aviso where perfil_id = pg_temp.ator('PX')), 0::bigint, 'voltar ao padrão apaga a linha (nada é guardado além do que a pessoa mudou)');

-- 4. "No app" desligado impede o aviso; os antigos ficam; ligar de novo não recria o período --------------------------------------------------------------
-- Como dono do banco e SEM pessoa agindo (se PX fosse quem agiu, nunca receberia aviso).
select set_config('request.jwt.claims', '', true);
select isnt(public.criar_aviso(p_perfil => pg_temp.ator('PX'), p_tipo => 'escala_incluida', p_dados => '{}'::jsonb, p_link => '/minhas-escalas', p_chave => 'pref:1'), null, 'com o app ligado, o aviso é criado');
select pg_temp.como('PX');
select public.salvar_preferencia_aviso('escalas_trocas', 'app', false);
reset role;
select set_config('request.jwt.claims', '', true);
select is(public.criar_aviso(p_perfil => pg_temp.ator('PX'), p_tipo => 'escala_cancelada', p_dados => '{}'::jsonb, p_link => '/minhas-escalas', p_chave => 'pref:2'), null, 'com o app desligado, nenhum aviso novo');
select is(pg_temp.avisos_de('PX'), 1::bigint, 'o aviso que já existia continua na lista');
select is(pg_temp.opcao('PX', 'escalas_trocas', 'aparelho'), 'f', '"No aparelho" aparece desligado enquanto "No app" está desligado');
select pg_temp.como('PX');
select public.salvar_preferencia_aviso('escalas_trocas', 'app', true);
reset role;
select is(pg_temp.avisos_de('PX'), 1::bigint, 'ligar de novo não recria os avisos do período desligado');
select is(pg_temp.opcao('PX', 'escalas_trocas', 'aparelho'), 't', 'o "No aparelho" volta como estava quando "No app" volta');

-- 5. Lembrete de escala -------------------------------------------------------------------------------------------------------------------------------
select pg_temp.como('PX');
select is((public.ler_preferencias_avisos() ->> 'lembrete_escala'), 'ambos', 'padrão do lembrete: os dois');
select public.salvar_lembrete_escala('vespera');
select is((public.ler_preferencias_avisos() ->> 'lembrete_escala'), 'vespera', 'a escolha é gravada');
select throws_ok($$select public.salvar_lembrete_escala('quinze_dias')$$, 'P0001', 'valor_invalido', 'valor fora da lista é recusado');
select throws_ok($$select public.salvar_lembrete_escala(null)$$, 'P0001', 'valor_invalido', 'valor nulo é recusado');

-- 6. Convite para ativar avisos no aparelho -------------------------------------------------------------------------------------------------------------
select is((public.ler_preferencias_avisos() -> 'convite' ->> 'recusado')::boolean, false, 'o convite começa não recusado');
select public.dispensar_convite_avisos(false);
select isnt((public.ler_preferencias_avisos() -> 'convite' ->> 'dispensado_em'), null, '"Agora não" grava a data');
select public.dispensar_convite_avisos(true);
select is((public.ler_preferencias_avisos() -> 'convite' ->> 'recusado')::boolean, true, '"Não quero" encerra o convite');

-- 7. Cada pessoa lê só as suas; sem login e visitante ----------------------------------------------------------------------------------------------------
select pg_temp.como('LX');
select is((public.ler_preferencias_avisos() ->> 'lembrete_escala'), 'ambos', 'a escolha de PX não aparece para LX');
select is((select count(*) from public.configuracoes_aviso), 0::bigint, 'LX não lê as configurações de PX (nem pela tabela)');
reset role;
select set_config('request.jwt.claims', '{"role": "authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.ler_preferencias_avisos()$$, '28000', null, 'sem login: erro');
select pg_temp.como('ANO');
select throws_ok($$select public.ler_preferencias_avisos()$$, '42501', null, 'visitante não executa');

select * from finish();
rollback;
