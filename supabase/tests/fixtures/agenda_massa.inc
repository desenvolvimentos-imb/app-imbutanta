-- Massa de teste da AGENDA DA IGREJA (feature 024). Incluída por `\ir fixtures/agenda_massa.inc` DENTRO de um teste pgTAP, depois de `begin;` e
-- `create extension ... pgtap`. Vive na transação do teste (termina em `rollback`); só dados fictícios (ADR 0004).
--
-- Parte de `conclusoes_massa.inc` (15 atores, ministérios X e Y ativos e Z desativado; hoje = 2026-12-10; `exec` e `ler`) e deixa o banco SÓ com estes eventos:
--   EV1 Igreja toda, comum, 12-20          EV2 ministério X, comum, 12-15           EV3 ministério X, SÓ LIDERANÇA, 12-16
--   EV4 Igreja toda, SÓ LIDERANÇA, 12-17   EV5 ministério Y, comum, pede presença, 12-18
--   EV6 ministério X, cancelado, 12-19     EV7 ministério X, reações desligadas, 12-21
--   EV8 ministério X, SEMANAL (quintas), 12-03 a 12-31: ocorrências 12-03 (passada), 12-10 (hoje), 12-17, 12-24 e 12-31; pede presença
-- Quem vê (contas aprovadas): todos os comuns; os SÓ LIDERANÇA só ADM e quem lidera ministério ATIVO (LX, LY, LXY). LZ lidera Z (desativado): não conta.
-- Auxiliares em `pg_temp`: `ev('EV1')`, `oc('EV1')` ou `oc('EV8', '2026-12-17')` (ids; use dentro de `format(%L, …)`, que roda antes de trocar de papel),
-- `ve(ator, 'EV1')` (quantas ocorrências a pessoa enxerga) e os herdados (`exec`, `ler`, `como`, `mi`, `ator`).

\ir conclusoes_massa.inc

delete from public.eventos;

create function pg_temp.ev(p_codigo text) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-0000000e10'
          || lpad(array_position(array['EV1','EV2','EV3','EV4','EV5','EV6','EV7','EV8'], p_codigo)::text, 2, '0'))::uuid
$$;

-- Ocorrência de um evento (a primeira, ou a da data dada). Roda como o dono do banco.
create function pg_temp.oc(p_codigo text, p_data date default null) returns uuid language sql as $$
  select id from public.ocorrencias_evento where evento_id = pg_temp.ev(p_codigo) and (p_data is null or data = p_data) order by data limit 1
$$;

insert into public.eventos (id, ministerio_id, titulo, tipo, so_lideranca, permite_reacoes, pede_presenca, repeticao, primeira_data, repete_ate, criado_por)
select pg_temp.ev(v.codigo),
       case v.escopo when 'G' then null else pg_temp.mi(v.escopo) end,
       'Evento ' || v.codigo, 'culto'::public.tipo_evento, v.lideranca, v.reacoes, v.presenca,
       v.repeticao::public.repeticao_evento, v.data::date, v.ate::date, pg_temp.ator('ADM')
  from (values
    ('EV1', 'G', false, true,  false, 'nao_repete', '2026-12-20', null),
    ('EV2', 'X', false, true,  false, 'nao_repete', '2026-12-15', null),
    ('EV3', 'X', true,  true,  false, 'nao_repete', '2026-12-16', null),
    ('EV4', 'G', true,  true,  false, 'nao_repete', '2026-12-17', null),
    ('EV5', 'Y', false, true,  true,  'nao_repete', '2026-12-18', null),
    ('EV6', 'X', false, true,  false, 'nao_repete', '2026-12-19', null),
    ('EV7', 'X', false, false, false, 'nao_repete', '2026-12-21', null),
    ('EV8', 'X', false, true,  true,  'semanal',    '2026-12-03', '2026-12-31')
  ) as v (codigo, escopo, lideranca, reacoes, presenca, repeticao, data, ate);

insert into public.ocorrencias_evento (evento_id, data, hora_inicio, hora_fim, dia_inteiro, cancelada)
select e.id, d, '19:00', '20:00', false, e.id = pg_temp.ev('EV6')
  from public.eventos e
  cross join lateral public.datas_da_serie(e.primeira_data, e.repeticao, e.repete_ate) d;

-- Quantas ocorrências do evento a pessoa enxerga pela visão da agenda ('ok:1', 'ok:0' ou o erro).
create function pg_temp.ve(p_ator text, p_codigo text) returns text language sql as $$
  select pg_temp.exec(p_ator, format('select count(*) from public.agenda_leitura where evento_id = %L', pg_temp.ev(p_codigo)))
$$;

create function pg_temp.agenda_ok() returns boolean language sql as $$
  select (select count(*) from public.eventos) = 8
     and (select count(*) from public.ocorrencias_evento) = 12
$$;

reset role;
