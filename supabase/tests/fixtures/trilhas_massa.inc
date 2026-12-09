-- Massa de teste das TRILHAS DE ESTUDO (feature 019). Incluída por `\ir fixtures/trilhas_massa.inc` DENTRO de um teste pgTAP, depois de `begin;` e
-- `create extension ... pgtap`. Vive na transação do teste (termina em `rollback`); só dados fictícios (ADR 0004).
--
-- Parte de `conclusoes_massa.inc` (que parte de `estudos_matriz.inc`: 15 atores, ministérios X, Y e Z, 10 estudos; hoje = 2026-12-10) e cria 6 trilhas:
--   TG1 igreja publicada [G2]            TG2 igreja rascunho [G2]           TG3 igreja arquivada [G2]
--   TX1 ministério X publicada [G2, X2, X3 (arquivado), X1 (rascunho)]       TX2 ministério X rascunho [X2]
--   TY1 ministério Y publicada [Y2]
-- Conclusões herdadas: ADM em G2; PX em X2, G2 e X3; LX em X2; NM em G2; EXP em X2.
-- Quem pode LER (publicadas): TG1 todas as contas aprovadas; TX1 ADM, LX, LXY, PX, REB, ENT; TY1 ADM, LY, LXY, PY. Rascunho/arquivada: só quem gerencia.
-- Auxiliares em `pg_temp`: `tri('TX1')` (id da trilha), e os de `conclusoes_massa.inc` (`exec`, `ler`, `como`, `tenta`...).

\ir conclusoes_massa.inc

create function pg_temp.tri(p_codigo text) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-00000000e0'
          || lpad(array_position(array['TG1','TG2','TG3','TX1','TX2','TY1'], p_codigo)::text, 2, '0'))::uuid
$$;

insert into public.trilhas (id, ministerio_id, nome, descricao, situacao)
select pg_temp.tri(v.codigo),
       case v.escopo when 'G' then null else pg_temp.mi(v.escopo) end,
       'Trilha ' || v.codigo, 'Descrição fictícia da trilha ' || v.codigo || '.', v.situacao::public.situacao_trilha
  from (values
    ('TG1', 'G', 'publicado'), ('TG2', 'G', 'rascunho'), ('TG3', 'G', 'arquivado'),
    ('TX1', 'X', 'publicado'), ('TX2', 'X', 'rascunho'), ('TY1', 'Y', 'publicado')
  ) as v (codigo, escopo, situacao);

insert into public.passos_trilha (trilha_id, estudo_id, posicao, observacao)
select pg_temp.tri(v.trilha), pg_temp.est(v.estudo), v.pos, v.obs
  from (values
    ('TG1', 'G2', 1, null), ('TG2', 'G2', 1, null), ('TG3', 'G2', 1, null),
    ('TX1', 'G2', 1, 'leia antes do encontro de sábado'), ('TX1', 'X2', 2, null), ('TX1', 'X3', 3, null), ('TX1', 'X1', 4, null),
    ('TX2', 'X2', 1, null), ('TY1', 'Y2', 1, null)
  ) as v (trilha, estudo, pos, obs);

create function pg_temp.trilhas_ok() returns boolean language sql as $$
  select pg_temp.conc_ok()
     and (select count(*) from public.trilhas) = 6
     and (select count(*) from public.passos_trilha) = 9
$$;

reset role;
