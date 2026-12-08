-- Massa de teste de "MEUS DADOS" (feature 014). Incluída por `\ir fixtures/meus_dados_massa.inc` DENTRO de um teste pgTAP, depois de `begin;` e
-- `create extension ... pgtap`. Vive na transação do teste (termina em `rollback`) e usa SÓ dados fictícios (repositório público, ADR 0004).
-- Extensão `.inc` para o `supabase test db` não a executar como teste.
--
-- Parte da massa da 013 (atores ADM, LX, LY, LXY, PX, REB, EXP, ENT, NM, PY, PEN, REC, PZ, LZ; ministérios X, Y, Z) e dá a PX e a LX dados em
-- TODOS os locais que entram na cópia:
--   * PX: vaga na escala E1 (função "Voz", ministério X), resposta de escala, pedido de TROCA com LX (PX pediu; LX foi indicado), resposta de
--     disponibilidade PREENCHIDA PELO LÍDER LX, observação de disponibilidade, tentativa de quiz e pedido de entrada no ministério Y;
--   * LX: informativo, estudo e quiz criados por ele; vaga na escala E1 (a que PX pede para trocar não é a dele).
-- Auxiliares em `pg_temp`: `como_amr` (age como o ator com carimbo de entrada), `md` (meus_dados como o ator) e `massa_md_ok`.

\ir perfil_matriz.inc

insert into public.funcoes_ministerio (id, ministerio_id, nome) values
  ('00000000-0000-0000-0000-0000000d0001', pg_temp.mi('X'), 'Voz');

insert into public.escalas (id, ministerio_id, evento, data, horario, situacao) values
  ('00000000-0000-0000-0000-0000000e0001', pg_temp.mi('X'), 'Culto de teste', '2026-12-20', '19:00', 'publicada');

insert into public.vagas_escala (id, escala_id, funcao_id, rotulo, perfil_id, ordem) values
  ('00000000-0000-0000-0000-0000000f0001', '00000000-0000-0000-0000-0000000e0001', '00000000-0000-0000-0000-0000000d0001', 'Voz 1', pg_temp.ator('PX'), 0),
  ('00000000-0000-0000-0000-0000000f0002', '00000000-0000-0000-0000-0000000e0001', '00000000-0000-0000-0000-0000000d0001', 'Voz 2', pg_temp.ator('LX'), 1);

insert into public.respostas_escala (escala_id, perfil_id, resposta, motivo) values
  ('00000000-0000-0000-0000-0000000e0001', pg_temp.ator('PX'), 'confirmado', 'Estarei lá');

insert into public.pedidos_troca (vaga_id, escala_id, solicitante_id, indicada_id, situacao) values
  ('00000000-0000-0000-0000-0000000f0001', '00000000-0000-0000-0000-0000000e0001', pg_temp.ator('PX'), pg_temp.ator('LX'), 'aguardando_indicada');

insert into public.pedidos_entrada_ministerio (ministerio_id, perfil_id, situacao) values
  (pg_temp.mi('Y'), pg_temp.ator('PX'), 'pendente');

insert into public.consultas_disponibilidade (id, ministerio_id, titulo, criada_por) values
  ('00000000-0000-0000-0000-0000000a0001', pg_temp.mi('X'), 'Consulta de janeiro (teste)', pg_temp.ator('LX'));
insert into public.datas_consulta (id, consulta_id, ministerio_id, data) values
  ('00000000-0000-0000-0000-0000000a1001', '00000000-0000-0000-0000-0000000a0001', pg_temp.mi('X'), '2027-01-10');
insert into public.respostas_disponibilidade (data_id, perfil_id, resposta, preenchida_por) values
  ('00000000-0000-0000-0000-0000000a1001', pg_temp.ator('PX'), 'disponivel', pg_temp.ator('LX'));
insert into public.observacoes_disponibilidade (consulta_id, perfil_id, texto) values
  ('00000000-0000-0000-0000-0000000a0001', pg_temp.ator('PX'), 'Viajo no fim do mês');

insert into public.estudos (id, ministerio_id, titulo, resumo, situacao, publicado_em, criado_por) values
  ('00000000-0000-0000-0000-0000000b0001', null, 'Estudo do Lucas (teste)', 'Resumo', 'publicado', '2026-11-20 10:00+00', pg_temp.ator('LX'));
insert into public.quizzes (id, estudo_id, situacao, criado_por) values
  ('00000000-0000-0000-0000-0000000b1001', '00000000-0000-0000-0000-0000000b0001', 'rascunho', pg_temp.ator('LX'));
insert into public.tentativas_quiz (id, quiz_id, pessoa_id, versao, acertos, total) values
  ('00000000-0000-0000-0000-0000000b2001', '00000000-0000-0000-0000-0000000b1001', pg_temp.ator('PX'), gen_random_uuid(), 3, 5);
insert into public.informativos (id, ministerio_id, titulo, texto, situacao, publicado_em, criado_por) values
  ('00000000-0000-0000-0000-0000000c0001', null, 'Aviso do Lucas (teste)', 'Texto do aviso', 'publicado', '2026-11-21 10:00+00', pg_temp.ator('LX'));

-- Passa a agir COMO o ator, com o carimbo de entrada (`amr`) de `p_ts` (segundos desde 1970); nulo = token sem `amr`.
create function pg_temp.como_amr(p_ator text, p_ts bigint) returns void language plpgsql as $$
begin
  reset role;
  perform set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.ator(p_ator), 'role', 'authenticated',
      'amr', case when p_ts is null then '[]'::json else json_build_array(json_build_object('method', 'password', 'timestamp', p_ts)) end)::text, true);
  set local role authenticated;
end $$;

-- `meus_dados()` como o ator (ou nulo, se a chamada falhar).
create function pg_temp.md(p_ator text) returns jsonb language plpgsql as $$
declare v jsonb;
begin
  perform pg_temp.como(p_ator);
  select public.meus_dados() into v;
  reset role;
  return v;
exception when others then
  reset role;
  return null;
end $$;

create function pg_temp.massa_md_ok() returns boolean language sql as $$
  select (select count(*) from public.pedidos_troca) >= 1 and (select count(*) from public.tentativas_quiz) >= 1
$$;

reset role;
