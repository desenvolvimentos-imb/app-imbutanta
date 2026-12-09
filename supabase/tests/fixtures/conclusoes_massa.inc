-- Massa de teste da CONCLUSÃO dos estudos (feature 017). Incluída por `\ir fixtures/conclusoes_massa.inc` DENTRO de um teste pgTAP, depois de
-- `begin;` e `create extension ... pgtap`. Vive na transação do teste (termina em `rollback`); só dados fictícios (ADR 0004).
--
-- Parte de `estudos_matriz.inc` (15 atores, ministérios X, Y e Z, 10 estudos; hoje = 2026-12-10) e:
--   * deixa o banco SÓ com a massa: apaga estudos que não são dela e tira o acesso de contas que não são dela, para as contagens de
--     "pode ler" e de "com acesso" dependerem apenas do que está escrito aqui (o dono do banco pode; tudo é desfeito no rollback);
--   * cria 7 conclusões: ADM em G2; PX em X2, G2 e X3 (arquivado); LX em X2; NM em G2; EXP em X2 (EXP NÃO participa mais de X: conclusão guardada);
--   * auxiliares em `pg_temp`: `exec` (roda como o ator e devolve 'ok:<valor>' ou o erro), `ler` (um valor como o ator) e `conc_ok`.
--
-- Quem pode ler o quê na massa (publicados): G2 todas as contas aprovadas; X2 ADM, LX, LXY, PX, REB, ENT; Y2 ADM, LY, LXY, PY.
-- Contas aprovadas: ADM LX LY LXY PX REB EXP ENT NM PY PZ LZ (PEN pendente, REC com acesso removido).

\ir estudos_matriz.inc

delete from public.estudos where id <> all (pg_temp.ids_da_massa());
-- Sem gatilhos só neste comando: contas do banco local que lideram outros ministérios travariam (proteção do último líder).
set local session_replication_role = replica;
update public.perfis set situacao = 'acesso_removido'
 where id <> all (select pg_temp.ator(s) from unnest(pg_temp.siglas()) s where s <> 'ANO') and situacao = 'aprovado';
set local session_replication_role = origin;

insert into public.conclusoes_estudo (estudo_id, pessoa_id, concluido_em)
select pg_temp.est(v.estudo), pg_temp.ator(v.ator), v.em::timestamptz
  from (values
    ('G2', 'ADM', '2026-12-09 10:00+00'),
    ('X2', 'PX',  '2026-12-09 11:00+00'),
    ('G2', 'PX',  '2026-12-09 12:00+00'),
    ('X2', 'LX',  '2026-12-09 13:00+00'),
    ('G2', 'NM',  '2026-12-09 14:00+00'),
    ('X2', 'EXP', '2026-12-09 15:00+00'),
    ('X3', 'PX',  '2026-12-09 16:00+00')
  ) as v (estudo, ator, em);

-- Roda o comando (que devolve UM valor) como o ator: 'ok:<valor>' ou a mensagem do erro ('negado_banco' para "permission denied").
create function pg_temp.exec(p_ator text, p_sql text) returns text language plpgsql as $$
declare
  v text;
begin
  perform pg_temp.como(p_ator);
  begin
    execute p_sql into v;
    v := 'ok:' || coalesce(v, '');
  exception when others then
    v := case when sqlstate = '42501' then 'negado_banco' else sqlerrm end;
  end;
  reset role;
  return v;
end $$;

-- O valor (sem o prefixo) ou o erro.
create function pg_temp.ler(p_ator text, p_sql text) returns text language sql as $$
  select regexp_replace(pg_temp.exec(p_ator, p_sql), '^ok:', '')
$$;

create function pg_temp.conc_ok() returns boolean language sql as $$
  select pg_temp.massa_ok()
     and (select count(*) from public.conclusoes_estudo) = 7
     and (select count(*) from public.estudos) = 10
$$;

reset role;
