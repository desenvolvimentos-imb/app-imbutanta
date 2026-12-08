-- Feature 015: lembretes (escala e prazo de consulta) e limpeza de avisos antigos. Funções INTERNAS: só o agendador (e o dono do banco) executam.
-- Os parâmetros de data existem para testar com datas fixas.

-- Lembretes, só entre 8h e 9h59 de São Paulo (RF-017 a RF-021). Uma vez por pessoa e evento: a chave leva a data e a hora da escala, então salvar sem mudar a data
-- não repete e mudar a data gera lembrete novo para a nova data. `criar_aviso` já recusa conta sem acesso, "No app" desligado e chave repetida. Devolve quantos criou.
create function public.gerar_lembretes(p_agora timestamptz default now())
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_local timestamp := p_agora at time zone 'America/Sao_Paulo';
  v_hoje  date := v_local::date;
  v_hora  integer := extract(hour from v_local);
  v_total integer := 0;
  v_id    uuid;
  r       record;
begin
  if v_hora < 8 or v_hora >= 10 then
    return 0;
  end if;

  -- Véspera, para quem está na escala publicada, ainda participa do ministério, não recusou e escolheu esse lembrete.
  for r in
    select e as escala, v.perfil_id
      from public.escalas e
      join (select distinct escala_id, perfil_id from public.vagas_escala where perfil_id is not null) v on v.escala_id = e.id
     where e.situacao = 'publicada' and e.data = v_hoje + 1
       and exists (select 1 from public.participacoes_ministerio pm where pm.ministerio_id = e.ministerio_id and pm.perfil_id = v.perfil_id)
       and not exists (select 1 from public.respostas_escala re where re.escala_id = e.id and re.perfil_id = v.perfil_id and re.resposta = 'recusado')
       and coalesce((select c.lembrete_escala from public.configuracoes_aviso c where c.perfil_id = v.perfil_id), 'ambos') in ('vespera', 'ambos')
  loop
    v_id := public.criar_aviso(p_perfil => r.perfil_id, p_tipo => 'lembrete_escala_vespera', p_dados => public.avisos_dados_escala(r.escala), p_link => '/minhas-escalas',
                               p_chave => 'lembrete-vespera:' || (r.escala).id || ':' || (r.escala).data || 'T' || to_char((r.escala).horario, 'HH24:MI'),
                               p_ministerio => (r.escala).ministerio_id, p_escala => (r.escala).id);
    if v_id is not null then v_total := v_total + 1; end if;
  end loop;

  -- Três dias antes, só para quem ainda não respondeu.
  for r in
    select e as escala, v.perfil_id
      from public.escalas e
      join (select distinct escala_id, perfil_id from public.vagas_escala where perfil_id is not null) v on v.escala_id = e.id
     where e.situacao = 'publicada' and e.data = v_hoje + 3
       and exists (select 1 from public.participacoes_ministerio pm where pm.ministerio_id = e.ministerio_id and pm.perfil_id = v.perfil_id)
       and not exists (select 1 from public.respostas_escala re where re.escala_id = e.id and re.perfil_id = v.perfil_id)
       and coalesce((select c.lembrete_escala from public.configuracoes_aviso c where c.perfil_id = v.perfil_id), 'ambos') in ('tres_dias', 'ambos')
  loop
    v_id := public.criar_aviso(p_perfil => r.perfil_id, p_tipo => 'lembrete_escala_resposta', p_dados => public.avisos_dados_escala(r.escala), p_link => '/minhas-escalas',
                               p_chave => 'lembrete-resposta:' || (r.escala).id || ':' || (r.escala).data || 'T' || to_char((r.escala).horario, 'HH24:MI'),
                               p_ministerio => (r.escala).ministerio_id, p_escala => (r.escala).id);
    if v_id is not null then v_total := v_total + 1; end if;
  end loop;

  -- Consulta aberta com prazo: dois dias antes, só para participantes que não responderam a nenhuma data.
  for r in
    select c.id as consulta, c.titulo, c.prazo, c.ministerio_id, p.perfil_id
      from public.consultas_disponibilidade c
      cross join lateral public.participantes_do_ministerio(c.ministerio_id) as p(perfil_id)
     where not c.fechada and c.prazo = v_hoje + 2
       and not exists (select 1 from public.respostas_disponibilidade rd join public.datas_consulta dc on dc.id = rd.data_id
                        where dc.consulta_id = c.id and rd.perfil_id = p.perfil_id)
  loop
    v_id := public.criar_aviso(p_perfil => r.perfil_id, p_tipo => 'lembrete_consulta_prazo',
                               p_dados => jsonb_build_object('titulo', r.titulo, 'ministerio', (select m.nome from public.ministerios m where m.id = r.ministerio_id)),
                               p_link => '/disponibilidade/' || r.consulta, p_chave => 'lembrete-prazo:' || r.consulta || ':' || r.prazo,
                               p_ministerio => r.ministerio_id, p_consulta => r.consulta);
    if v_id is not null then v_total := v_total + 1; end if;
  end loop;

  return v_total;
end;
$$;

-- Retenção (RF-043): avisos com mais de 90 dias saem (as entregas vão junto, por cascata); entregas já enviadas há mais de 7 dias também. Devolve quantos avisos apagou.
create function public.limpar_avisos_antigos(p_agora timestamptz default now())
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_apagados integer;
begin
  delete from public.avisos where criado_em < p_agora - interval '90 days';
  get diagnostics v_apagados = row_count;
  delete from public.entregas_aviso where enviada_em is not null and enviada_em < p_agora - interval '7 days';
  return v_apagados;
end;
$$;

revoke execute on function public.gerar_lembretes(timestamptz) from public, anon, authenticated;
revoke execute on function public.limpar_avisos_antigos(timestamptz) from public, anon, authenticated;
