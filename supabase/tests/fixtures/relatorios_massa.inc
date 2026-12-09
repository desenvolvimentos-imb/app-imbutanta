-- Massa de teste dos RELATÓRIOS PARA A LIDERANÇA (feature 020). Incluída por `\ir fixtures/relatorios_massa.inc` DENTRO de um teste pgTAP, depois de
-- `begin;` e `create extension ... pgtap`. Vive na transação do teste (termina em `rollback`); só dados fictícios (ADR 0004).
--
-- Parte de `trilhas_massa.inc` (atores ADM LX LY LXY PX REB EXP ENT NM PY PEN REC PZ LZ; ministérios X e Y ativos, Z desativado; hoje = 2026-12-10) e
-- acrescenta, SÓ no ministério X, no período 2026-12-01 a 2026-12-31 (as contas esperadas estão nos testes 162 a 167):
--   escalas  E1 publicada 12-12 [PX conf., REB sem resposta, vaga vazia]     E2 publicada 12-05 [PX conf., LX recusou, ENT conf., PX de novo]
--            E3 publicada 12-28 [vaga vazia]   E4 cancelada 12-07   E5 rascunho 12-15   E6 publicada 11-10 [PX] (fora do período)
--            E7 publicada 12-15 sem vagas       E8 publicada 12-11 [LX conf.]
--   trocas   T1 aguardando_indicada em E1; T2 aprovado, T3 recusado_lider, T4 recusado_indicada e T6 aguardando_lider em E2 (já aconteceu: sem efeito);
--            T5 cancelado em E8; T7 aprovado criado em novembro (fora do período)
--   consultas de disponibilidade  C1 aberta (12-03), C2 encerrada (criada 11-20, encerrada 12-04), C3 encerrada em novembro, C4 aberta de outubro
--   pessoas  1 pedido de entrada pendente (NM em X)
-- Auxiliares em `pg_temp`: `esc('E1')`, `vaga('E1', 1)`, `rc(ator, ministerio, caminho)` (um campo do resumo de dezembro), e os herdados (`exec`, `ler`, `mi`, `ator`...).

\ir trilhas_massa.inc

create function pg_temp.esc(p_codigo text) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-0000000b'
          || lpad(array_position(array['E1','E2','E3','E4','E5','E6','E7','E8'], p_codigo)::text, 4, '0'))::uuid
$$;
create function pg_temp.vaga(p_escala text, p_n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-000000b1'
          || lpad(array_position(array['E1','E2','E3','E4','E5','E6','E7','E8'], p_escala)::text, 2, '0')
          || lpad(p_n::text, 2, '0'))::uuid
$$;

insert into public.funcoes_ministerio (id, ministerio_id, nome)
values ('00000000-0000-0000-0000-0000000f0001', pg_temp.mi('X'), 'Função fictícia');

insert into public.escalas (id, ministerio_id, evento, data, horario, situacao)
select pg_temp.esc(v.codigo), pg_temp.mi('X'), 'Evento ' || v.codigo, v.data::date, '19:00', v.situacao::public.situacao_escala
  from (values
    ('E1', '2026-12-12', 'publicada'), ('E2', '2026-12-05', 'publicada'), ('E3', '2026-12-28', 'publicada'), ('E4', '2026-12-07', 'cancelada'),
    ('E5', '2026-12-15', 'rascunho'),  ('E6', '2026-11-10', 'publicada'), ('E7', '2026-12-15', 'publicada'), ('E8', '2026-12-11', 'publicada')
  ) as v (codigo, data, situacao);

insert into public.vagas_escala (id, escala_id, funcao_id, perfil_id, ordem)
select pg_temp.vaga(v.escala, v.n), pg_temp.esc(v.escala), '00000000-0000-0000-0000-0000000f0001',
       case when v.ator is null then null else pg_temp.ator(v.ator) end, v.n
  from (values
    ('E1', 1, 'PX'), ('E1', 2, 'REB'), ('E1', 3, null),
    ('E2', 1, 'PX'), ('E2', 2, 'LX'), ('E2', 3, 'ENT'), ('E2', 4, 'PX'),
    ('E3', 1, null), ('E6', 1, 'PX'), ('E8', 1, 'LX')
  ) as v (escala, n, ator);

insert into public.respostas_escala (escala_id, perfil_id, resposta)
select pg_temp.esc(v.escala), pg_temp.ator(v.ator), v.resposta::public.resposta_escala
  from (values
    ('E1', 'PX', 'confirmado'),
    ('E2', 'PX', 'confirmado'), ('E2', 'LX', 'recusado'), ('E2', 'ENT', 'confirmado'),
    ('E8', 'LX', 'confirmado')
  ) as v (escala, ator, resposta);

insert into public.pedidos_troca (vaga_id, escala_id, solicitante_id, indicada_id, situacao, criado_em)
select pg_temp.vaga(v.escala, v.n), pg_temp.esc(v.escala), pg_temp.ator(v.de), pg_temp.ator(v.para), v.situacao::public.situacao_troca, v.criado::timestamptz
  from (values
    ('E1', 1, 'PX',  'LX',  'aguardando_indicada', '2026-12-03 12:00+00'),
    ('E2', 2, 'LX',  'PX',  'aprovado',            '2026-12-02 12:00+00'),
    ('E2', 3, 'ENT', 'REB', 'recusado_lider',      '2026-12-02 13:00+00'),
    ('E2', 4, 'PX',  'REB', 'recusado_indicada',   '2026-12-02 14:00+00'),
    ('E8', 1, 'LX',  'PX',  'cancelado',           '2026-12-09 12:00+00'),
    ('E2', 1, 'PX',  'REB', 'aguardando_lider',    '2026-12-04 12:00+00'),
    ('E6', 1, 'PX',  'LX',  'aprovado',            '2026-11-20 12:00+00')
  ) as v (escala, n, de, para, situacao, criado);

-- Disponibilidade: C1 aberta (PX e ENT responderam; EXP NÃO é participante: não conta), C2 encerrada (os 5 participantes aprovados responderam).
insert into public.consultas_disponibilidade (id, ministerio_id, titulo, fechada, criada_em, atualizada_em)
values ('00000000-0000-0000-0000-0000000d0001', pg_temp.mi('X'), 'Consulta C1', false, '2026-12-03 12:00+00', '2026-12-03 12:00+00'),
       ('00000000-0000-0000-0000-0000000d0002', pg_temp.mi('X'), 'Consulta C2', true,  '2026-11-20 12:00+00', '2026-12-04 12:00+00'),
       ('00000000-0000-0000-0000-0000000d0003', pg_temp.mi('X'), 'Consulta C3', true,  '2026-11-01 12:00+00', '2026-11-02 12:00+00'),
       ('00000000-0000-0000-0000-0000000d0004', pg_temp.mi('X'), 'Consulta C4', false, '2026-10-01 12:00+00', '2026-10-01 12:00+00');
insert into public.datas_consulta (id, consulta_id, ministerio_id, data)
values ('00000000-0000-0000-0000-0000000d1001', '00000000-0000-0000-0000-0000000d0001', pg_temp.mi('X'), '2026-12-20'),
       ('00000000-0000-0000-0000-0000000d1002', '00000000-0000-0000-0000-0000000d0001', pg_temp.mi('X'), '2026-12-21'),
       ('00000000-0000-0000-0000-0000000d1003', '00000000-0000-0000-0000-0000000d0002', pg_temp.mi('X'), '2026-12-06'),
       ('00000000-0000-0000-0000-0000000d1004', '00000000-0000-0000-0000-0000000d0003', pg_temp.mi('X'), '2026-11-05'),
       ('00000000-0000-0000-0000-0000000d1005', '00000000-0000-0000-0000-0000000d0004', pg_temp.mi('X'), '2026-10-10');
insert into public.respostas_disponibilidade (data_id, perfil_id, resposta)
select v.data::uuid, pg_temp.ator(v.ator), 'disponivel'
  from (values
    ('00000000-0000-0000-0000-0000000d1001', 'PX'), ('00000000-0000-0000-0000-0000000d1002', 'PX'), ('00000000-0000-0000-0000-0000000d1001', 'ENT'),
    ('00000000-0000-0000-0000-0000000d1001', 'EXP'),
    ('00000000-0000-0000-0000-0000000d1003', 'PX'), ('00000000-0000-0000-0000-0000000d1003', 'LX'), ('00000000-0000-0000-0000-0000000d1003', 'REB'),
    ('00000000-0000-0000-0000-0000000d1003', 'ENT'), ('00000000-0000-0000-0000-0000000d1003', 'LXY')
  ) as v (data, ator);

insert into public.pedidos_entrada_ministerio (ministerio_id, perfil_id, situacao) values (pg_temp.mi('X'), pg_temp.ator('NM'), 'pendente');

-- Um campo do resumo de dezembro (caminho no formato '{vagas,total}').
create function pg_temp.rc(p_ator text, p_min text, p_caminho text) returns text language sql as $$
  select pg_temp.ler(p_ator, format('select public.relatorio_resumo(%L, %L, %L) #>> %L', pg_temp.mi(p_min), '2026-12-01', '2026-12-31', p_caminho))
$$;

create function pg_temp.relatorios_ok() returns boolean language sql as $$
  select pg_temp.trilhas_ok()
     and (select count(*) from public.escalas where ministerio_id = pg_temp.mi('X')) = 8
$$;

reset role;
