-- Massa de teste da MATRIZ DE ACESSO PÚBLICO dos informativos (feature 008, T005).
-- Incluída por `\ir fixtures/informativos_publicos.inc` DENTRO de um teste pgTAP, DEPOIS de
-- `\ir fixtures/informativos_matriz.inc` (que traz os atores, os ministérios, o relógio fixo e as
-- auxiliares `como`, `tenta` etc.). Tudo aqui vive na transação do teste e usa SÓ dados fictícios
-- (repositório público, ADR 0004 e 0010). A extensão é `.inc` para o `supabase test db` não a executar
-- como se fosse um teste.
--
-- Contrato: specs/008-pagina-publica-informativos/contracts/matriz-acesso-publico.md (§2 e §3).
--
-- O que este arquivo faz:
--   * APAGA os informativos da massa da 007 (e, em cascata, as imagens deles) para a lista pública
--     conter só os 14 recursos abaixo;
--   * cria os 14 recursos P1..P4 (devem aparecer) e R1, R2, G1, A1, V1, X1, X2, XA, D1, N1 (nunca);
--   * auxiliares em `pg_temp`: `pub` (id de cada recurso), `codigo` (o inverso), `lista_publica(ator)`,
--     `le_publico(ator, codigo)` e `bytes_imagem_publica(ator, codigo, tamanho)`.
--
-- Relógio fixo (vem da massa da 007): hoje, em São Paulo, = 2026-12-10.

delete from public.informativos;  -- como dono do banco; as imagens vão em cascata

create function pg_temp.codigos_pub() returns text[] language sql immutable as
  $$ select array['P1','P2','P3','P4','R1','R2','G1','A1','V1','X1','X2','XA','D1','N1'] $$;

-- Identificador fixo de cada recurso: pg_temp.pub('P1'). D1 e N1 têm id mas N1 nunca existe e D1 é excluído.
create function pg_temp.pub(p_codigo text) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-00000000d0'
          || lpad(array_position(pg_temp.codigos_pub(), p_codigo)::text, 2, '0'))::uuid
$$;

-- O inverso: a partir do id devolve o código (ou '?' se não for da massa).
create function pg_temp.codigo(p_id uuid) returns text language sql immutable as $$
  select coalesce((select c from unnest(pg_temp.codigos_pub()) c where pg_temp.pub(c) = p_id), '?')
$$;

-- (código, ministério, situação, fixado, público, validade, publicado em, editado em, com imagem)
insert into public.informativos
  (id, ministerio_id, titulo, texto, situacao, fixado, publico, validade, publicado_em, editado_em,
   imagem_alt, imagem_versao, criado_por)
select pg_temp.pub(v.codigo),
       case v.escopo when 'G' then null else pg_temp.mi(v.escopo) end,
       'Informativo ' || v.codigo,
       'Texto fictício do informativo ' || v.codigo || '. **Negrito** e mais texto.',
       v.situacao::public.situacao_informativo, v.fixado, v.publico, v.validade::date,
       v.publicado_em::timestamptz, v.editado_em::timestamptz,
       case when v.imagem then 'Descrição fictícia da imagem de ' || v.codigo end,
       case when v.imagem then '2026-11-30 10:00+00'::timestamptz end,
       pg_temp.ator('ADM')
  from (values
    ('P1', 'G', 'publicado', false, true,  null,         '2026-12-05 12:00+00', '2026-12-06 12:00+00', true ),
    ('P2', 'G', 'publicado', true,  true,  null,         '2026-11-20 12:00+00', null,                  false),
    ('P3', 'G', 'publicado', false, true,  '2026-12-11', '2026-12-07 12:00+00', null,                  true ),
    ('P4', 'G', 'publicado', false, true,  null,         '2026-11-30 12:00+00', null,                  true ),
    ('R1', 'G', 'rascunho',  false, true,  null,          null,                 null,                  true ),
    ('R2', 'G', 'rascunho',  false, false, null,          null,                 null,                  false),
    ('G1', 'G', 'publicado', false, false, null,         '2026-12-04 12:00+00', null,                  true ),
    ('A1', 'G', 'arquivado', false, true,  null,         '2026-11-25 12:00+00', null,                  true ),
    ('V1', 'G', 'publicado', false, true,  '2026-12-09', '2026-11-28 12:00+00', null,                  true ),
    ('X1', 'X', 'publicado', false, false, null,         '2026-12-03 12:00+00', null,                  true ),
    ('X2', 'X', 'rascunho',  false, false, null,          null,                 null,                  false),
    ('XA', 'X', 'arquivado', false, false, null,         '2026-11-15 12:00+00', null,                  true )
  ) as v (codigo, escopo, situacao, fixado, publico, validade, publicado_em, editado_em, imagem);

-- D1 existiu e foi excluído: o id é de um informativo que já não existe (a imagem vai em cascata).
insert into public.informativos (id, titulo, texto, situacao, publico, publicado_em, imagem_alt, imagem_versao)
values (pg_temp.pub('D1'), 'Informativo D1', 'Texto fictício do informativo D1.', 'publicado', true,
        '2026-12-02 12:00+00', 'Descrição fictícia da imagem de D1', '2026-11-30 10:00+00');
insert into public.imagens_informativo (informativo_id, leitura, miniatura)
values (pg_temp.pub('D1'), '\xffd8ffe000104a46494600010100000100010000ffd9', '\xffd8ffe000104a46494600010100000100010000ffd9');
delete from public.informativos where id = pg_temp.pub('D1');
-- N1 nunca existiu: nada a criar.

-- Imagens (JPEG mínimo válido). A leitura é MAIOR que a miniatura, para os testes distinguirem os tamanhos.
insert into public.imagens_informativo (informativo_id, leitura, miniatura)
select id,
       '\xffd8ffe000104a46494600010100000100010000'::bytea || '\x00010203040506070809'::bytea || '\xffd9'::bytea,
       '\xffd8ffe000104a46494600010100000100010000ffd9'::bytea
  from public.informativos
 where imagem_versao is not null;

-- Auxiliares de teste -------------------------------------------------------------------------------

-- Os códigos que a LISTA PÚBLICA devolve ao ator, na ordem recebida: 'P2 P3 P1 P4'. Roda com o papel e o
-- JWT do ator (nunca como dono do banco). Ids fora da massa aparecem como '?'.
create function pg_temp.lista_publica(p_ator text) returns text language plpgsql as $$
declare v_r text;
begin
  perform pg_temp.como(p_ator);
  select string_agg(pg_temp.codigo(l.id), ' ' order by l.ord) into v_r
    from public.listar_informativos_publicos(101) with ordinality as l (id, titulo, trecho, publicado_em, imagem_alt, imagem_versao, ord);
  reset role;
  return coalesce(v_r, '');
end $$;

-- 'v' se `ler_informativo_publico` devolve a linha do recurso ao ator; 'x' se devolve zero linhas.
create function pg_temp.le_publico(p_ator text, p_codigo text) returns text language plpgsql as $$
declare v_n bigint;
begin
  perform pg_temp.como(p_ator);
  select count(*) into v_n from public.ler_informativo_publico(pg_temp.pub(p_codigo));
  reset role;
  return case when v_n > 0 then 'v' else 'x' end;
end $$;

-- Os bytes da imagem pública (ou nulo), pedidos como o ator.
create function pg_temp.bytes_imagem_publica(p_ator text, p_codigo text, p_tamanho text) returns bytea language plpgsql as $$
declare v_b bytea;
begin
  perform pg_temp.como(p_ator);
  select public.ler_imagem_informativo_publica(pg_temp.pub(p_codigo), p_tamanho)::bytea into v_b;
  reset role;
  return v_b;
end $$;

-- A massa existe (como dono do banco): sem isso, um "x" poderia ser só massa ausente.
create function pg_temp.massa_publica_ok() returns boolean language sql as $$
  select (select count(*) from public.informativos) = 12                       -- 14 recursos - D1 (excluído) - N1 (nunca existiu)
     and (select count(*) from public.informativos where id = pg_temp.pub('D1')) = 0
     and (select count(*) from public.informativos where id = pg_temp.pub('N1')) = 0
     and (select count(*) from public.imagens_informativo) = 9                 -- P1 P3 P4 R1 G1 A1 V1 X1 XA
$$;

reset role;
