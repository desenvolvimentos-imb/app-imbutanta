-- Relatórios para a liderança (feature 020): a VISÃO GERAL dos ministérios, só para o administrador.
-- Uma linha por ministério ATIVO, em ordem alfabética (nunca por número). Só contagens: nada identifica pessoa, nada classifica ministério.
create function public.relatorio_visao_geral(p_de date, p_ate date)
returns table (ministerio_id uuid, nome text, vagas_preenchidas integer, vagas_total integer, respostas_pendentes integer, trocas_em_aberto integer)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public.exigir_acesso_relatorio(null);
  perform public.validar_periodo_relatorio(p_de, p_ate);
  return query
    select m.id, m.nome,
           (select count(v.perfil_id)::integer from public.vagas_escala v join public.escalas e on e.id = v.escala_id
             where e.ministerio_id = m.id and e.situacao = 'publicada' and e.data between p_de and p_ate),
           (select count(*)::integer from public.vagas_escala v join public.escalas e on e.id = v.escala_id
             where e.ministerio_id = m.id and e.situacao = 'publicada' and e.data between p_de and p_ate),
           (select count(*)::integer
              from (select distinct v.escala_id, v.perfil_id from public.vagas_escala v join public.escalas e on e.id = v.escala_id
                     where e.ministerio_id = m.id and e.situacao = 'publicada' and e.data between p_de and p_ate and v.perfil_id is not null) s
             where not exists (select 1 from public.respostas_escala r where r.escala_id = s.escala_id and r.perfil_id = s.perfil_id)),
           (select count(*)::integer
              from public.pedidos_troca t join public.escalas e on e.id = t.escala_id
             where e.ministerio_id = m.id
               and (t.criado_em at time zone 'America/Sao_Paulo')::date between p_de and p_ate
               and public.situacao_efetiva_troca(t.situacao, e) in ('aguardando_indicada', 'aguardando_lider'))
      from public.ministerios m
     where m.ativo
     order by public.normalizar_nome_ministerio(m.nome), m.id;
end;
$$;

revoke execute on function public.relatorio_visao_geral(date, date) from public, anon;
grant execute on function public.relatorio_visao_geral(date, date) to authenticated;
