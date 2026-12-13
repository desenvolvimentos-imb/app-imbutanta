-- Feature 015, T058: aparelhos ativados (contratos banco-rpc.md §2; RF-029 a RF-034, RF-047). Limite de cinco, posse do endereço, sincronização, teste frequente,
-- e a lista que NUNCA traz endereço de envio nem chaves.
begin;
create extension if not exists pgtap with schema extensions;
select plan(32);

\ir fixtures/notificacoes_massa.inc

create function pg_temp.url(p_n int) returns text language sql as $$ select 'https://push.teste.local/aparelho-' || p_n $$;
create function pg_temp.aparelhos_de(p_ator text) returns bigint language sql as $$ select count(*) from public.aparelhos_notificacao where perfil_id = pg_temp.ator(p_ator) $$;

-- 1. Ativar --------------------------------------------------------------------------------------------------------------------------------------------
select pg_temp.como('PX');
select is((public.ativar_aparelho_notificacao(pg_temp.url(1), 'chave-p256dh-1', 'chave-auth-1', 'iPhone, Safari')) ->> 'nome', 'iPhone, Safari', 'ativar devolve o aparelho com o nome');
select is((select array_agg(k order by k) from jsonb_object_keys(public.ativar_aparelho_notificacao(pg_temp.url(2), 'chave-p256dh-2', 'chave-auth-2', 'Chrome no Windows')) k),
          array['ativado_em', 'estado', 'id', 'nome'], 'e devolve só id, nome, ativado_em e estado (nunca endereço nem chaves)');
reset role;
select is(pg_temp.aparelhos_de('PX'), 2::bigint, 'PX tem 2 aparelhos');
select is((select estado from public.aparelhos_notificacao where endpoint = pg_temp.url(1)), 'ativo', 'o aparelho nasce ativo');
select pg_temp.como('PX');
-- Mesmo endereço de novo: aparece uma vez e atualiza o nome.
select public.ativar_aparelho_notificacao(pg_temp.url(1), 'chave-p256dh-1b', 'chave-auth-1b', 'iPhone, Safari (novo)');
reset role;
select is(pg_temp.aparelhos_de('PX'), 2::bigint, 'ativar o mesmo endereço de novo não cria outro aparelho');
select is((select nome from public.aparelhos_notificacao where endpoint = pg_temp.url(1)), 'iPhone, Safari (novo)', 'e atualiza o nome');

-- 2. Limite de cinco --------------------------------------------------------------------------------------------------------------------------------
select pg_temp.como('PX');
select public.ativar_aparelho_notificacao(pg_temp.url(3), 'p', 'a', 'Aparelho 3');
select public.ativar_aparelho_notificacao(pg_temp.url(4), 'p', 'a', 'Aparelho 4');
select public.ativar_aparelho_notificacao(pg_temp.url(5), 'p', 'a', 'Aparelho 5');
select throws_ok($$select public.ativar_aparelho_notificacao('https://push.teste.local/aparelho-6', 'p', 'a', 'Aparelho 6')$$, 'P0001', 'limite_aparelhos', 'o sexto aparelho é recusado');
select lives_ok($$select public.ativar_aparelho_notificacao('https://push.teste.local/aparelho-5', 'p2', 'a2', 'Aparelho 5')$$, 'mas reativar um dos cinco continua valendo');
reset role;
select is(pg_temp.aparelhos_de('PX'), 5::bigint, 'PX continua com 5');

-- 3. Validação -------------------------------------------------------------------------------------------------------------------------------------------
select pg_temp.como('LX');
select throws_ok($$select public.ativar_aparelho_notificacao('http://push.teste.local/x', 'p', 'a', 'Aparelho')$$, 'P0001', 'aparelho_invalido', 'endereço que não é https é recusado');
select throws_ok($$select public.ativar_aparelho_notificacao('https://push.teste.local/x', 'p', 'a', '   ')$$, 'P0001', 'aparelho_invalido', 'nome vazio é recusado');
select throws_ok(format($$select public.ativar_aparelho_notificacao('https://push.teste.local/x', 'p', 'a', %L)$$, repeat('n', 61)), 'P0001', 'aparelho_invalido', 'nome com mais de 60 caracteres é recusado');
select throws_ok($$select public.ativar_aparelho_notificacao('https://push.teste.local/x', '', 'a', 'Aparelho')$$, 'P0001', 'aparelho_invalido', 'chave vazia é recusada');
select throws_ok($$select public.ativar_aparelho_notificacao(null, 'p', 'a', 'Aparelho')$$, 'P0001', 'aparelho_invalido', 'endereço nulo é recusado');

-- 4. Lista: nunca endereço nem chaves ---------------------------------------------------------------------------------------------------------------------
select pg_temp.como('PX');
select is((select count(*) from public.listar_aparelhos_notificacao()), 5::bigint, 'a lista de PX tem os 5 aparelhos dele');
select ok((select to_jsonb(l)::text !~* 'endpoint|push\.teste\.local|chave|p256dh|auth' from (select * from public.listar_aparelhos_notificacao() limit 1) l), 'a lista não traz endereço de envio nem chaves');
select pg_temp.como('LX');
select is((select count(*) from public.listar_aparelhos_notificacao()), 0::bigint, 'LX não vê aparelhos de PX');

-- 5. Posse do endereço: ativar um endereço que era de outra pessoa passa a posse ---------------------------------------------------------------------------
select public.ativar_aparelho_notificacao(pg_temp.url(1), 'p', 'a', 'Aparelho do LX');
reset role;
select is((select perfil_id from public.aparelhos_notificacao where endpoint = pg_temp.url(1)), pg_temp.ator('LX'), 'o endereço passa a ser de quem ativou por último');
select is(pg_temp.aparelhos_de('PX'), 4::bigint, 'e PX perde esse aparelho');

-- 6. Remover só o próprio ---------------------------------------------------------------------------------------------------------------------------------
select set_config('teste.aparelho_lx', (select id::text from public.aparelhos_notificacao where endpoint = pg_temp.url(1)), true);
select pg_temp.como('PX');
select public.remover_aparelho_notificacao(current_setting('teste.aparelho_lx')::uuid);
reset role;
select is((select count(*) from public.aparelhos_notificacao where endpoint = pg_temp.url(1)), 1::bigint, 'PX não remove o aparelho de LX');
select pg_temp.como('PX');
select public.remover_aparelho_pelo_endpoint(pg_temp.url(2));
select public.remover_aparelho_pelo_endpoint(pg_temp.url(1));
reset role;
select is(pg_temp.aparelhos_de('PX'), 3::bigint, 'remover pelo endereço tira só o aparelho dele (o de LX fica)');
select is((select count(*) from public.aparelhos_notificacao where endpoint = pg_temp.url(1)), 1::bigint, 'o aparelho de LX continua');

-- 7. Sincronizar -----------------------------------------------------------------------------------------------------------------------------------------
select pg_temp.como('PX');
select is(public.sincronizar_aparelho_notificacao(pg_temp.url(3), 'denied'), 'desativado', 'permissão negada marca o aparelho como desativado');
select is(public.sincronizar_aparelho_notificacao(pg_temp.url(3), 'granted'), 'ativo', 'permissão devolvida reativa');
select is(public.sincronizar_aparelho_notificacao('https://push.teste.local/nao-existe', 'granted'), 'inexistente', 'endereço desconhecido: inexistente');
select is(public.sincronizar_aparelho_notificacao(pg_temp.url(1), 'granted'), 'inexistente', 'endereço que é de OUTRA conta: inexistente');
reset role;
select is((select count(*) from public.aparelhos_notificacao where endpoint = pg_temp.url(1)), 0::bigint, 'e a linha da outra conta é removida (quem sabe o endereço está no aparelho)');

-- 8. Notificação de teste ---------------------------------------------------------------------------------------------------------------------------------------
select pg_temp.como('PX');
select is((public.reservar_teste_notificacao(pg_temp.url(4))) ->> 'endpoint', pg_temp.url(4), 'o teste devolve o endereço do aparelho dela, para o servidor enviar');
select throws_ok($$select public.reservar_teste_notificacao('https://push.teste.local/aparelho-4')$$, 'P0001', 'teste_muito_frequente', 'o segundo teste em menos de um minuto é recusado');
select throws_ok($$select public.reservar_teste_notificacao('https://push.teste.local/aparelho-1')$$, 'P0001', 'aparelho_nao_encontrado', 'aparelho que não é dela é recusado');
reset role;
select is((select count(*) from public.notificacoes), 0::bigint, 'o teste não cria notificacao');

-- 9. Acesso -----------------------------------------------------------------------------------------------------------------------------------------------
select pg_temp.como('ANO');
select throws_ok($$select public.listar_aparelhos_notificacao()$$, '42501', null, 'visitante não executa as funções de aparelho');

select * from finish();
rollback;
