-- Massa de teste da MATRIZ DE PERMISSÕES dos informativos (feature 007, T007).
-- Incluída por `\ir fixtures/informativos_matriz.inc` DENTRO de um teste pgTAP, depois de
-- `begin;` e `create extension ... pgtap`. Tudo aqui vive na transação do teste (termina em
-- `rollback`) e usa SÓ dados fictícios (repositório público, ADR 0010).
--
-- A extensão é `.inc` (e não `.sql`) de propósito: `supabase test db` executa TODO `.sql` que
-- encontra em `supabase/tests` como se fosse um teste, e este arquivo não é um teste.
--
-- Contrato: specs/007-informativos-igreja-ministerios/contracts/matriz-permissoes.md (§1, §2, §8).
--
-- O que este arquivo cria:
--   * os 13 atores da matriz (ANO é só o papel `anon`, sem conta) + PZ e LZ (extras do ministério Z);
--   * os ministérios X e Y (ativos) e Z (desativado);
--   * os 12 informativos G1..G4, X1..X4, Y1, Y2, Z1, Z3 e as imagens dos seis marcados na §2;
--   * auxiliares em `pg_temp` (somem com a sessão): `ator`, `inf`, `mi`, `como`, `mapa`, `esperado`,
--     `tenta`, `mapa_tenta`, `esperado_tenta` e `massa_ok`.
--
-- Relógio fixo: hoje (em São Paulo) = 2026-12-10; "ontem" = 2026-12-09.

create or replace function public.agora_sp() returns timestamptz language sql stable as
  $$ select '2026-12-10 12:00:00+00'::timestamptz $$;

-- Auxiliares PUROS (sem tabela), para poderem ser chamadas também dentro de consultas que rodam
-- como `authenticated` ou `anon` ---------------------------------------------------------------
create function pg_temp.siglas() returns text[] language sql immutable as
  $$ select array['ADM','LX','LY','LXY','PX','REB','EXP','ENT','NM','PY','PEN','REC','ANO','PZ','LZ'] $$;

-- Identificador fixo de cada ator (ANO não tem conta: nulo).
create function pg_temp.ator(p_sigla text) returns uuid language sql immutable as $$
  select case when p_sigla = 'ANO' then null
         else ('00000000-0000-0000-0000-00000000a0'
               || lpad(array_position(pg_temp.siglas(), p_sigla)::text, 2, '0'))::uuid end
$$;

-- Identificador fixo de cada informativo: pg_temp.inf('X2').
create function pg_temp.inf(p_codigo text) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-00000000b0'
          || lpad(array_position(array['G1','G2','G3','G4','X1','X2','X3','X4','Y1','Y2','Z1','Z3'], p_codigo)::text, 2, '0'))::uuid
$$;

-- Os 12 identificadores da massa. Os testes filtram por eles para não se confundirem com informativos
-- que já existam no banco local (seed, testes de tela de execuções anteriores).
create function pg_temp.ids_da_massa() returns uuid[] language sql immutable as $$
  select array(select pg_temp.inf(c) from unnest(array['G1','G2','G3','G4','X1','X2','X3','X4','Y1','Y2','Z1','Z3']) as c)
$$;

-- Identificador fixo de cada ministério: pg_temp.mi('X') (X e Y ativos, Z desativado).
create function pg_temp.mi(p_codigo text) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-00000000c0'
          || lpad(array_position(array['X','Y','Z'], p_codigo)::text, 2, '0'))::uuid
$$;

-- Pessoas e contas -------------------------------------------------------------------------------
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select pg_temp.ator(s), lower(s) || '.mx@exemplo.com', now(),
       jsonb_build_object('nome', 'Ator ' || s), 'authenticated', 'authenticated'
  from unnest(array['ADM','LX','LY','LXY','PX','REB','EXP','ENT','NM','PY','PEN','REC','PZ','LZ']) as s;

-- Todos aprovados, menos PEN (continua pendente, mas com login válido). REC é rebaixada no fim.
update public.perfis set situacao = 'aprovado'
 where id in (select pg_temp.ator(s) from unnest(array['ADM','LX','LY','LXY','PX','REB','EXP','ENT','NM','PY','REC','PZ','LZ']) as s);
update public.perfis set papel = 'administrador' where id = pg_temp.ator('ADM');
-- Liderança de ministério vem SÓ da participação com papel líder (o papel da conta é membro).

-- Ministérios e vínculos -------------------------------------------------------------------------
insert into public.ministerios (id, nome, descricao) values
  (pg_temp.mi('X'), 'Ministério X (teste)', ''),
  (pg_temp.mi('Y'), 'Ministério Y (teste)', ''),
  (pg_temp.mi('Z'), 'Ministério Z (teste)', '');

insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel, desde) values
  (pg_temp.mi('X'), pg_temp.ator('LX'),  'lider',        '2026-11-01 10:00+00'),
  (pg_temp.mi('X'), pg_temp.ator('LXY'), 'lider',        '2026-11-01 10:00+00'),
  (pg_temp.mi('X'), pg_temp.ator('REC'), 'lider',        '2026-11-01 10:00+00'),
  (pg_temp.mi('X'), pg_temp.ator('PX'),  'participante', '2026-11-01 10:00+00'),
  (pg_temp.mi('X'), pg_temp.ator('REB'), 'participante', '2026-11-01 10:00+00'),
  -- ENT entrou DEPOIS de os informativos de X serem publicados
  (pg_temp.mi('X'), pg_temp.ator('ENT'), 'participante', '2026-12-08 10:00+00'),
  -- PEN: conta pendente com participação gravada direto (só o dono do banco consegue isso)
  (pg_temp.mi('X'), pg_temp.ator('PEN'), 'participante', '2026-11-01 10:00+00'),
  (pg_temp.mi('Y'), pg_temp.ator('LY'),  'lider',        '2026-11-01 10:00+00'),
  (pg_temp.mi('Y'), pg_temp.ator('LXY'), 'lider',        '2026-11-01 10:00+00'),
  (pg_temp.mi('Y'), pg_temp.ator('PY'),  'participante', '2026-11-01 10:00+00'),
  (pg_temp.mi('Z'), pg_temp.ator('LZ'),  'lider',        '2026-11-01 10:00+00'),
  (pg_temp.mi('Z'), pg_temp.ator('PZ'),  'participante', '2026-11-01 10:00+00');
-- EXP (ex-participante) e NM (de fora) ficam SEM linha de participação.

-- REC perde o acesso (a conta consta como líder de X, mas não está mais aprovada). Feito DEPOIS
-- de inserir a participação: X ainda tem outros líderes, então o gatilho da 002 não impede.
update public.perfis set situacao = 'acesso_removido' where id = pg_temp.ator('REC');

-- Z é desativado (como `desativar_ministerio` deixaria, sem arquivar nada: Z3 já nasce arquivado)
update public.ministerios set ativo = false, desativado_em = '2026-12-01 10:00+00' where id = pg_temp.mi('Z');

-- Informativos (matriz §2) -------------------------------------------------------------------------
-- (código, ministério, situação, fixado, validade, publicado em, com imagem)
insert into public.informativos
  (id, ministerio_id, titulo, texto, situacao, fixado, validade, publicado_em, imagem_alt, imagem_versao, criado_por)
select pg_temp.inf(v.codigo),
       case v.escopo when 'G' then null else pg_temp.mi(v.escopo) end,
       'Informativo ' || v.codigo,
       'Texto fictício do informativo ' || v.codigo || '.',
       v.situacao::public.situacao_informativo, v.fixado, v.validade::date, v.publicado_em::timestamptz,
       case when v.imagem then 'Descrição fictícia da imagem de ' || v.codigo end,
       case when v.imagem then '2026-11-30 10:00+00'::timestamptz end,
       pg_temp.ator('ADM')
  from (values
    ('G1', 'G', 'rascunho',  false, null,         null,                true ),
    ('G2', 'G', 'publicado', true,  null,         '2026-12-08 15:00+00', true ),
    ('G3', 'G', 'arquivado', false, null,         '2026-11-20 12:00+00', false),
    ('G4', 'G', 'publicado', false, '2026-12-09', '2026-11-25 12:00+00', false),
    ('X1', 'X', 'rascunho',  false, null,         null,                true ),
    ('X2', 'X', 'publicado', true,  null,         '2026-12-01 12:00+00', true ),
    ('X3', 'X', 'arquivado', false, null,         '2026-11-15 12:00+00', true ),
    ('X4', 'X', 'publicado', false, '2026-12-09', '2026-11-28 12:00+00', false),
    ('Y1', 'Y', 'rascunho',  false, null,         null,                false),
    ('Y2', 'Y', 'publicado', false, null,         '2026-12-06 12:00+00', true ),
    ('Z1', 'Z', 'rascunho',  false, null,         null,                false),
    ('Z3', 'Z', 'arquivado', false, null,         '2026-11-10 12:00+00', false)
  ) as v (codigo, escopo, situacao, fixado, validade, publicado_em, imagem);

-- JPEG mínimo válido (assinatura + marcador de fim), igual para todas as imagens da massa.
insert into public.imagens_informativo (informativo_id, leitura, miniatura)
select id, '\xffd8ffe000104a46494600010100000100010000ffd9'::bytea, '\xffd8ffe000104a46494600010100000100010000ffd9'::bytea
  from public.informativos
 where imagem_versao is not null and id = any (pg_temp.ids_da_massa());

-- Auxiliares de teste (somem com a sessão) ----------------------------------------------------------

-- Passa a agir COMO o ator: grava o `sub` do JWT, troca o papel do banco e CONFERE que a troca valeu
-- (armadilha 1 da §8: testar como dono do banco ignora a RLS e "tudo passa"). Pode ser chamada de
-- qualquer papel: começa voltando ao dono.
create function pg_temp.como(p_ator text) returns void language plpgsql as $$
declare
  v_id uuid := pg_temp.ator(p_ator);
  v_uid uuid;
begin
  if array_position(pg_temp.siglas(), p_ator) is null then
    raise exception 'como(%): ator desconhecido', p_ator;
  end if;
  reset role;
  if p_ator = 'ANO' then
    perform set_config('request.jwt.claims', '{"role": "anon"}', true);
    set local role anon;
  else
    perform set_config('request.jwt.claims',
                       json_build_object('sub', v_id, 'role', 'authenticated')::text, true);
    set local role authenticated;
  end if;
  v_uid := auth.uid();
  if p_ator = 'ANO' then
    if current_user <> 'anon' or v_uid is not null then
      raise exception 'como(%): papel anon não aplicado (current_user=%)', p_ator, current_user;
    end if;
  elsif current_user <> 'authenticated' or v_uid is distinct from v_id then
    raise exception 'como(%): identidade não aplicada (current_user=%, uid=%)', p_ator, current_user, v_uid;
  end if;
end $$;

-- Para cada ator, roda a consulta (que devolve UM número) e anota v (>0) ou x (0 ou sem permissão).
-- Erro que não seja "permission denied" aparece como E(código): erro de digitação do teste não
-- pode virar um falso "x". Devolve algo como 'ADM:v LX:x ...' para comparar com `esperado`.
create function pg_temp.mapa(p_consulta text, p_atores text[] default (pg_temp.siglas())[1:13])
returns text language plpgsql as $$
declare
  v_ator text;
  v_n bigint;
  v_r text := '';
begin
  reset role;
  foreach v_ator in array p_atores loop
    perform pg_temp.como(v_ator);
    begin
      execute p_consulta into v_n;
      v_r := v_r || v_ator || ':' || case when coalesce(v_n, 0) > 0 then 'v' else 'x' end || ' ';
    exception when others then
      v_r := v_r || v_ator || ':' || case when sqlstate = '42501' then 'x' else 'E(' || sqlstate || ')' end || ' ';
    end;
    reset role;
  end loop;
  return btrim(v_r);
end $$;

-- A linha esperada do mapa: quem está na lista é v, os demais são x.
create function pg_temp.esperado(p_lista text, p_atores text[] default (pg_temp.siglas())[1:13])
returns text language sql immutable as $$
  select string_agg(a || ':' || case when a = any (string_to_array(p_lista, ' ')) then 'v' else 'x' end, ' ' order by o)
    from unnest(p_atores) with ordinality as t (a, o)
$$;

-- Roda UM comando como o ator, num sub-bloco que SEMPRE desfaz. Devolve 'ok_desfazer' se o comando
-- teria dado certo ou o texto do erro (sem_permissao, limite_fixados, ...). "permission denied" do
-- banco vira 'negado_banco', para o visitante (ANO) ter um texto estável.
create function pg_temp.tenta(p_ator text, p_comando text) returns text language plpgsql as $$
declare
  v_msg text;
  v_estado text;
begin
  perform pg_temp.como(p_ator);
  begin
    execute p_comando;
    raise exception 'ok_desfazer';
  exception when others then
    v_msg := sqlerrm;
    v_estado := sqlstate;
  end;
  reset role;
  return case when v_estado = '42501' or v_msg like 'permission denied%' then 'negado_banco' else v_msg end;
end $$;

-- O mapa da escrita: 'ADM:ok_desfazer LX:sem_permissao ...' (o comando roda uma vez por ator).
create function pg_temp.mapa_tenta(p_comando text, p_atores text[] default (pg_temp.siglas())[1:13])
returns text language plpgsql as $$
declare
  v_ator text;
  v_r text := '';
begin
  reset role;
  foreach v_ator in array p_atores loop
    v_r := v_r || v_ator || ':' || pg_temp.tenta(v_ator, p_comando) || ' ';
  end loop;
  return btrim(v_r);
end $$;

-- A linha esperada: quem está na lista conclui (ok_desfazer); ANO leva 'negado_banco'; os demais
-- levam o erro informado (normalmente sem_permissao).
create function pg_temp.esperado_tenta(p_lista text, p_erro text default 'sem_permissao',
                                       p_atores text[] default (pg_temp.siglas())[1:13])
returns text language sql immutable as $$
  select string_agg(a || ':' || case when a = any (string_to_array(p_lista, ' ')) then 'ok_desfazer'
                                     when a = 'ANO' then 'negado_banco'
                                     else p_erro end, ' ' order by o)
    from unnest(p_atores) with ordinality as t (a, o)
$$;

-- Confere (como dono do banco) que a massa existe: sem isso, um "x" poderia ser só massa ausente.
create function pg_temp.massa_ok() returns boolean language sql as $$
  select (select count(*) from public.informativos where id = any (pg_temp.ids_da_massa())) = 12
     and (select count(*) from public.imagens_informativo where informativo_id = any (pg_temp.ids_da_massa())) = 6
     and (select count(*) from public.perfis where id in (select pg_temp.ator(s) from unnest(pg_temp.siglas()) s where s <> 'ANO')) = 14
     and (select situacao::text from public.perfis where id = pg_temp.ator('PEN')) = 'pendente'
     and (select situacao::text from public.perfis where id = pg_temp.ator('REC')) = 'acesso_removido'
     and (select count(*) from public.participacoes_ministerio where perfil_id = pg_temp.ator('EXP')) = 0
     and not (select ativo from public.ministerios where id = pg_temp.mi('Z'))
$$;

reset role;
