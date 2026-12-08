-- Feature 014, T006: `registrar_download_meus_dados` confere entrada recente e limite por hora, e só então grava (contrato banco-rpc.md §2).
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

\ir fixtures/meus_dados_massa.inc

create function pg_temp.agora_s() returns bigint language sql as $$ select extract(epoch from now())::bigint $$;
create function pg_temp.quantos(p_ator text) returns bigint language sql as $$
  select (select count(*) from public.downloads_meus_dados where perfil_id = pg_temp.ator(p_ator))
$$;
create function pg_temp.reg(p_ator text, p_ts bigint, p_formato text default 'leitura') returns jsonb language plpgsql as $$
declare v jsonb;
begin
  perform pg_temp.como_amr(p_ator, p_ts);
  select public.registrar_download_meus_dados(p_formato) into v;
  reset role;
  return v;
end $$;

-- Entrada recente grava ---------------------------------------------------------------------------------------------------------------------
select is((pg_temp.reg('PX', pg_temp.agora_s() - 60)) ->> 'liberado', 'true', 'entrada de 1 minuto atrás: libera');
select is(pg_temp.quantos('PX'), 1::bigint, 'e grava uma linha');
select is((pg_temp.reg('PX', pg_temp.agora_s() - 60, 'estruturado')) ->> 'limite', '5', 'a resposta traz o limite (5)');

-- Entrada antiga ou sem carimbo: recusa e NÃO grava -----------------------------------------------------------------------------------------
select pg_temp.como_amr('LX', pg_temp.agora_s() - 11 * 60);
select throws_ok($q$select public.registrar_download_meus_dados('leitura')$q$, '42501', 'entrada_antiga', 'entrada de 11 minutos atrás: entrada_antiga');
select pg_temp.como_amr('LX', null);
select throws_ok($q$select public.registrar_download_meus_dados('leitura')$q$, '42501', 'entrada_antiga', 'token sem carimbo: entrada_antiga');
reset role;
select is(pg_temp.quantos('LX'), 0::bigint, 'nada foi gravado para LX');

select pg_temp.como_amr('LX', pg_temp.agora_s());
select throws_ok($q$select public.registrar_download_meus_dados('pdf')$q$, '22023', 'formato_invalido', 'formato desconhecido: formato_invalido');
reset role;

-- Limite: 5 por hora, a 6ª não grava e informa quando abre vaga ------------------------------------------------------------------------------
-- (PX já tem 2; completa 5 com horários espalhados para provar qual é o "quando")
update public.downloads_meus_dados set baixado_em = now() - interval '50 minutes' where perfil_id = pg_temp.ator('PX');
select is((pg_temp.reg('PX', pg_temp.agora_s())) ->> 'liberado', 'true', 'a 3ª passa');
select is((pg_temp.reg('PX', pg_temp.agora_s())) ->> 'liberado', 'true', 'a 4ª passa');
select is((pg_temp.reg('PX', pg_temp.agora_s())) ->> 'liberado', 'true', 'a 5ª passa');
select is(pg_temp.quantos('PX'), 5::bigint, 'PX tem 5 linhas');
select is((pg_temp.reg('PX', pg_temp.agora_s())) ->> 'liberado', 'false', 'a 6ª é recusada');
select is(pg_temp.quantos('PX'), 5::bigint, 'e não grava');
select ok(abs(extract(epoch from ((pg_temp.reg('PX', pg_temp.agora_s())) ->> 'liberado_em')::timestamptz - (now() - interval '50 minutes' + interval '1 hour'))) < 1,
          'liberado_em = o mais antigo da última hora + 1 hora');

-- Passada a hora, volta a gravar ------------------------------------------------------------------------------------------------------------
update public.downloads_meus_dados set baixado_em = now() - interval '2 hours' where perfil_id = pg_temp.ator('PX');
select is((pg_temp.reg('PX', pg_temp.agora_s())) ->> 'liberado', 'true', 'depois de 1 hora volta a liberar');

-- Histórico: mantém só as 20 mais recentes --------------------------------------------------------------------------------------------------
insert into public.downloads_meus_dados (perfil_id, formato, baixado_em)
select pg_temp.ator('ADM'), 'leitura', now() - interval '3 hours' - (g || ' minutes')::interval from generate_series(1, 25) g;
select pg_temp.reg('ADM', pg_temp.agora_s());
select is(pg_temp.quantos('ADM'), 20::bigint, 'o histórico fica com 20 linhas');

-- Sem login ---------------------------------------------------------------------------------------------------------------------------------
reset role;
select set_config('request.jwt.claims', '{"role": "authenticated"}', true);
set local role authenticated;
select throws_ok($q$select public.registrar_download_meus_dados('leitura')$q$, '28000', 'nao_autenticado', 'sem identidade: nao_autenticado');

select * from finish();
rollback;
