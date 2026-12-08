-- Massa de teste de SEXO E TELEFONE (feature 013, T007). Incluída por `\ir fixtures/perfil_matriz.inc` DENTRO de um teste pgTAP,
-- depois de `begin;` e `create extension ... pgtap`. Tudo vive na transação do teste (termina em `rollback`) e usa SÓ dados fictícios
-- (repositório público, ADR 0004). Extensão `.inc` para o `supabase test db` não a executar como teste.
--
-- Contrato: specs/013-cadastro-completo-perfil/contracts/matriz-permissoes.md (§1).
-- Reaproveita os atores e os ministérios de `estudos_matriz.inc` (ADM, LX, LY, LXY, PX, REB, EXP, ENT, NM, PY, PEN, REC, ANO, PZ, LZ) e dá a
-- TODOS os que têm conta sexo e telefone fictícios e a confirmação de idade. Lembretes da massa:
--   * PEN é pendente (com participação em X gravada direto); REC é "acesso_removido" (consta como líder de X); EXP e NM não têm participação;
--   * X e Y ativos, Z desativado (LZ e PZ).
--
-- Telefones: +55 11 95673-0NNN (NN = posição do ator), exceto PX, que tem um número português fictício (+351 912 345 678) para o caso internacional.
-- Auxiliares em `pg_temp`: `dados`, `contatos` e `massa_perfil_ok`.

\ir estudos_matriz.inc

insert into public.dados_pessoais (perfil_id, sexo, telefone_e164, telefone_pais, maioridade_confirmada_em)
select pg_temp.ator(s),
       case when array_position(pg_temp.siglas(), s) % 2 = 0 then 'feminino'::public.sexo_pessoa else 'masculino'::public.sexo_pessoa end,
       case when s = 'PX' then '+351912345678' else '+5511956730' || lpad(array_position(pg_temp.siglas(), s)::text, 3, '0') end,
       case when s = 'PX' then 'PT' else 'BR' end,
       '2026-11-01 10:00+00'
  from unnest(array['ADM','LX','LY','LXY','PX','REB','EXP','ENT','NM','PY','PEN','REC','PZ','LZ']) as s;

-- Os dados de um ator, lidos como o PRÓPRIO ator (pela função `ver_meus_dados`).
create function pg_temp.dados(p_ator text) returns jsonb language plpgsql as $$
declare v jsonb;
begin
  perform pg_temp.como(p_ator);
  select public.ver_meus_dados() into v;
  reset role;
  return v;
exception when others then
  reset role;
  return null;
end $$;

-- Quantas linhas `listar_contatos_ministerio` devolve de um ministério (X, Y ou Z) a um ator, ou 'sem_permissao'/'negado_banco'.
create function pg_temp.contatos(p_ator text, p_min text) returns text language plpgsql as $$
declare v bigint;
begin
  perform pg_temp.como(p_ator);
  select count(*) into v from public.listar_contatos_ministerio(pg_temp.mi(p_min));
  reset role;
  return v::text;
exception when others then
  reset role;
  return case when sqlstate = '42501' then 'negado_banco' else sqlerrm end;
end $$;

create function pg_temp.massa_perfil_ok() returns boolean language sql as $$
  select (select count(*) from public.dados_pessoais where perfil_id in (select pg_temp.ator(s) from unnest(pg_temp.siglas()) s where s <> 'ANO')) = 14
$$;

reset role;
