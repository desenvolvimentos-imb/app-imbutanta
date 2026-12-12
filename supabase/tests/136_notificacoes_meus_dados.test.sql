-- Feature 015, T048: "Meus dados" traz notificações, preferências e aparelhos da PRÓPRIA pessoa, sem endereço de envio nem chaves, e excluir a conta apaga tudo.
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

\ir fixtures/notificacoes_massa.inc

insert into public.notificacoes (id, perfil_id, categoria, tipo, dados, link, chave, lido_em, resolvido_em) values
  ('00000000-0000-0000-0000-0000000bb001', pg_temp.ator('PX'), 'informativos', 'informativo_novo', '{"titulo": "Retiro de março"}', '/informativos', 'md:1', now(), null),
  ('00000000-0000-0000-0000-0000000bb002', pg_temp.ator('PX'), 'escalas_trocas', 'escala_incluida', '{"evento": "Culto"}', '/minhas-escalas', 'md:2', null, now()),
  ('00000000-0000-0000-0000-0000000bb003', pg_temp.ator('LX'), 'informativos', 'informativo_novo', '{"titulo": "Só do LX"}', '/informativos', 'md:3', null, null);
insert into public.preferencias_notificacao (perfil_id, categoria, canal, ligado) values (pg_temp.ator('PX'), 'estudos', 'app', false);
insert into public.configuracoes_notificacao (perfil_id, lembrete_escala) values (pg_temp.ator('PX'), 'vespera');
insert into public.aparelhos_notificacao (perfil_id, nome, endpoint, chave_p256dh, chave_auth) values
  (pg_temp.ator('PX'), 'iPhone, Safari', 'https://push.teste.local/segredo-endpoint-px', 'CHAVE-P256DH-PX', 'CHAVE-AUTH-PX'),
  (pg_temp.ator('LX'), 'Chrome no Windows', 'https://push.teste.local/segredo-endpoint-lx', 'CHAVE-P256DH-LX', 'CHAVE-AUTH-LX');
insert into public.entregas_notificacao (notificacao_id, canal, enviar_apos) values ('00000000-0000-0000-0000-0000000bb001', 'aparelho', now());

-- Cada pessoa recebe os PRÓPRIOS dados ------------------------------------------------------------------------------------------------------
select is(jsonb_array_length(pg_temp.md('PX') #> '{notificacoes,notificacoes}'), 2, 'PX recebe os 2 notificacoes dele');
select is(jsonb_array_length(pg_temp.md('LX') #> '{notificacoes,notificacoes}'), 1, 'LX recebe só o notificacao dele');
select is(jsonb_array_length(pg_temp.md('ADM') #> '{notificacoes,notificacoes}'), 0, 'o administrador não recebe notificacoes de outras pessoas');
select ok((pg_temp.md('PX') #> '{notificacoes,notificacoes,0}') ?& array['categoria', 'tipo', 'dados', 'criado_em', 'lido_em', 'resolvido_em'], 'o notificacao traz categoria, tipo, dados e as datas');
select is(pg_temp.md('PX') #>> '{preferencias_notificacoes,lembrete_escala}', 'vespera', 'PX recebe a escolha do lembrete');
select is(jsonb_array_length(pg_temp.md('PX') #> '{preferencias_notificacoes,preferencias}'), 1, 'PX recebe a preferência que mudou');
select is(jsonb_array_length(pg_temp.md('LX') #> '{preferencias_notificacoes,preferencias}'), 0, 'LX não recebe preferências de PX');

-- Aparelhos: nome, data e situação, NUNCA endereço nem chaves --------------------------------------------------------------------------------
select is(jsonb_array_length(pg_temp.md('PX') #> '{aparelhos_notificacoes,aparelhos}'), 1, 'PX recebe o aparelho dele');
select is(pg_temp.md('PX') #>> '{aparelhos_notificacoes,aparelhos,0,nome}', 'iPhone, Safari', 'com o nome');
select ok((pg_temp.md('PX') #> '{aparelhos_notificacoes,aparelhos,0}') ?& array['nome', 'ativado_em', 'estado'], 'a data e a situação do aparelho também');
select is(jsonb_array_length(pg_temp.md('ADM') #> '{aparelhos_notificacoes,aparelhos}'), 0, 'o administrador não recebe aparelhos de outras pessoas');

-- Varredura do texto inteiro ----------------------------------------------------------------------------------------------------------------
select ok(pg_temp.md('PX')::text !~* 'segredo-endpoint|push\.teste\.local|CHAVE-P256DH|CHAVE-AUTH|chave_auth|endpoint', 'a resposta de PX não tem endereço de envio nem chaves');
select ok(pg_temp.md('PX')::text !~ 'Só do LX|segredo-endpoint-lx|Chrome no Windows', 'a resposta de PX não tem nada de LX');
select ok(pg_temp.md('PX')::text !~* 'entrega|enviar_apos', 'e nada do controle de envio');

-- Excluir a conta apaga tudo ----------------------------------------------------------------------------------------------------------------
delete from auth.users where id = pg_temp.ator('PX');
select is((select count(*) from public.notificacoes where perfil_id = pg_temp.ator('PX'))
        + (select count(*) from public.preferencias_notificacao where perfil_id = pg_temp.ator('PX'))
        + (select count(*) from public.configuracoes_notificacao where perfil_id = pg_temp.ator('PX'))
        + (select count(*) from public.aparelhos_notificacao where perfil_id = pg_temp.ator('PX')), 0::bigint, 'excluir a conta apaga notificacoes, preferências, configurações e aparelhos');
select is((select count(*) from public.entregas_notificacao where notificacao_id = '00000000-0000-0000-0000-0000000bb001'), 0::bigint, 'e as entregas pendentes');

select * from finish();
rollback;
