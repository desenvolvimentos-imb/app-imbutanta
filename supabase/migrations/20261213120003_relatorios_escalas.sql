-- Relatórios para a liderança (feature 020): o RESUMO de um ministério e a lista de PENDÊNCIAS dos próximos 14 dias.
-- Só leitura, só números agregados: nenhuma pessoa, nenhum motivo de recusa. Contrato: specs/020-relatorios-lideranca/contracts/banco-rpc.md.
-- Percentual sem base (divisão por zero) vira nulo; a tela mostra "nada neste período" em vez de "0%".

create function public.percentual_relatorio(p_parte bigint, p_total bigint)
returns integer
language sql
immutable
set search_path = public
as $$
  select case when p_total > 0 then round(100.0 * p_parte / p_total)::integer end;
$$;
revoke execute on function public.percentual_relatorio(bigint, bigint) from public, anon, authenticated;

create function public.relatorio_resumo(p_ministerio uuid, p_de date, p_ate date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_publicadas integer; v_canceladas integer; v_rascunho integer;
  v_vagas_total integer; v_vagas_preenchidas integer;
  v_confirmadas integer; v_pendentes integer; v_recusadas integer; v_escalados integer;
  v_feitos integer; v_resolvidos integer; v_recusados integer; v_abertos integer;
  v_ativos integer; v_pedidos integer; v_entradas integer; v_saidas integer;
begin
  perform public.exigir_acesso_relatorio(p_ministerio);
  if p_ministerio is null then
    raise exception 'nao_encontrado';
  end if;
  perform public.validar_periodo_relatorio(p_de, p_ate);

  select count(*) filter (where e.situacao = 'publicada'),
         count(*) filter (where e.situacao = 'cancelada'),
         count(*) filter (where e.situacao = 'rascunho')
    into v_publicadas, v_canceladas, v_rascunho
    from public.escalas e
   where e.ministerio_id = p_ministerio and e.data between p_de and p_ate;

  -- Só escalas publicadas entram em vagas e respostas.
  select count(*), count(v.perfil_id)
    into v_vagas_total, v_vagas_preenchidas
    from public.vagas_escala v
    join public.escalas e on e.id = v.escala_id
   where e.ministerio_id = p_ministerio and e.situacao = 'publicada' and e.data between p_de and p_ate;

  -- Uma pessoa em duas vagas da mesma escala conta UMA vez por escala. Pendente = escalada sem resposta.
  select count(*) filter (where r.resposta = 'confirmado'),
         count(*) filter (where r.resposta is null),
         count(*) filter (where r.resposta = 'recusado'),
         count(*)
    into v_confirmadas, v_pendentes, v_recusadas, v_escalados
    from (select distinct v.escala_id, v.perfil_id
            from public.vagas_escala v
            join public.escalas e on e.id = v.escala_id
           where e.ministerio_id = p_ministerio and e.situacao = 'publicada' and e.data between p_de and p_ate
             and v.perfil_id is not null) s
    left join public.respostas_escala r on r.escala_id = s.escala_id and r.perfil_id = s.perfil_id;

  -- Pedidos feitos no período (dia de São Paulo). O estado é o de agora; o que perdeu o efeito (evento iniciado, escala cancelada) não conta como aberto.
  select count(*),
         count(*) filter (where x.situacao = 'aprovado'),
         count(*) filter (where x.situacao in ('recusado_indicada', 'recusado_lider')),
         count(*) filter (where x.situacao in ('aguardando_indicada', 'aguardando_lider'))
    into v_feitos, v_resolvidos, v_recusados, v_abertos
    from (select public.situacao_efetiva_troca(t.situacao, e) as situacao
            from public.pedidos_troca t
            join public.escalas e on e.id = t.escala_id
           where e.ministerio_id = p_ministerio
             and (t.criado_em at time zone 'America/Sao_Paulo')::date between p_de and p_ate) x;

  select count(*) into v_ativos
    from public.participacoes_ministerio pm
    join public.perfis p on p.id = pm.perfil_id and p.situacao = 'aprovado'
   where pm.ministerio_id = p_ministerio;
  select count(*) into v_pedidos
    from public.pedidos_entrada_ministerio pe
   where pe.ministerio_id = p_ministerio and pe.situacao = 'pendente';
  select count(*) into v_entradas
    from public.participacoes_ministerio pm
   where pm.ministerio_id = p_ministerio
     and (pm.desde at time zone 'America/Sao_Paulo')::date between p_de and p_ate;
  select count(*) into v_saidas
    from public.saidas_ministerio s
   where s.ministerio_id = p_ministerio and s.saiu_em between p_de and p_ate;

  return jsonb_build_object(
    'escalas', jsonb_build_object('publicadas', v_publicadas, 'canceladas', v_canceladas, 'rascunho', v_rascunho),
    'vagas', jsonb_build_object('total', v_vagas_total, 'preenchidas', v_vagas_preenchidas,
                                'sem_pessoa', v_vagas_total - v_vagas_preenchidas,
                                'percentual', public.percentual_relatorio(v_vagas_preenchidas, v_vagas_total)),
    'respostas', jsonb_build_object('confirmadas', v_confirmadas, 'pendentes', v_pendentes, 'recusadas', v_recusadas,
                                    'confirmadas_pct', public.percentual_relatorio(v_confirmadas, v_escalados),
                                    'pendentes_pct', public.percentual_relatorio(v_pendentes, v_escalados),
                                    'recusadas_pct', public.percentual_relatorio(v_recusadas, v_escalados)),
    'trocas', jsonb_build_object('feitos', v_feitos, 'resolvidos', v_resolvidos, 'em_aberto', v_abertos, 'recusados', v_recusados),
    'pessoas', jsonb_build_object('ativos', v_ativos, 'pedidos_pendentes', v_pedidos, 'entradas', v_entradas, 'saidas', v_saidas)
  );
end;
$$;

-- Escalas publicadas de hoje até daqui a 14 dias que ainda têm vaga sem pessoa ou alguém sem responder (não depende do período escolhido).
create function public.relatorio_pendencias(p_ministerio uuid)
returns table (escala_id uuid, ministerio_id uuid, data date, horario time, evento text, vagas_sem_pessoa integer, respostas_pendentes integer)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public.exigir_acesso_relatorio(p_ministerio);
  if p_ministerio is null then
    raise exception 'nao_encontrado';
  end if;
  return query
    select x.id, x.ministerio_id, x.data, x.horario, x.evento, x.sem_pessoa, x.pendentes
      from (select e.id, e.ministerio_id, e.data, e.horario, e.evento,
                   (select count(*)::integer from public.vagas_escala v where v.escala_id = e.id and v.perfil_id is null) as sem_pessoa,
                   (select count(*)::integer
                      from (select distinct v.perfil_id from public.vagas_escala v where v.escala_id = e.id and v.perfil_id is not null) q
                     where not exists (select 1 from public.respostas_escala r where r.escala_id = e.id and r.perfil_id = q.perfil_id)) as pendentes
              from public.escalas e
             where e.ministerio_id = p_ministerio and e.situacao = 'publicada'
               and e.data between public.hoje_sp() and public.hoje_sp() + 14) x
     where x.sem_pessoa > 0 or x.pendentes > 0
     order by x.data, x.horario, x.id
     limit 100;
end;
$$;

revoke execute on function public.relatorio_resumo(uuid, date, date) from public, anon;
grant execute on function public.relatorio_resumo(uuid, date, date) to authenticated;
revoke execute on function public.relatorio_pendencias(uuid) from public, anon;
grant execute on function public.relatorio_pendencias(uuid) to authenticated;
