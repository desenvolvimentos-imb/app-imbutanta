-- Feature 024 (agenda da igreja): reagir e confirmar presença. Só por estas funções (a tabela não tem escrita direta). Quem não vê o evento recebe o mesmo
-- erro de um evento que não existe (`sem_permissao`). RETIRAR a própria reação ou resposta é sempre permitido a quem vê o evento (direito de apagar o dado).

-- `p_emoji` nulo retira. Devolve os totais da ocorrência (mesmo formato de `reacoes_da_ocorrencia`).
create function public.reagir(p_ocorrencia uuid, p_emoji public.emoji_reacao)
returns table (emoji public.emoji_reacao, total integer, minha boolean, nomes text[])
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ev  public.eventos;
  v_oc  public.ocorrencias_evento;
begin
  if auth.uid() is null then
    raise exception 'sem_permissao';
  end if;
  select o.* into v_oc from public.ocorrencias_evento o where o.id = p_ocorrencia;
  select e.* into v_ev from public.eventos e where e.id = v_oc.evento_id;
  if v_ev.id is null or not public.pode_ver_evento(v_ev.ministerio_id, v_ev.so_lideranca) then
    raise exception 'sem_permissao';
  end if;

  if p_emoji is null then
    delete from public.reacoes_evento where ocorrencia_id = p_ocorrencia and perfil_id = auth.uid();
  else
    if not v_ev.permite_reacoes then
      raise exception 'reacoes_desligadas';
    end if;
    if v_oc.cancelada then
      raise exception 'evento_cancelado';
    end if;
    insert into public.reacoes_evento (ocorrencia_id, perfil_id, emoji)
    values (p_ocorrencia, auth.uid(), p_emoji)
    on conflict (ocorrencia_id, perfil_id) do update set emoji = excluded.emoji, criado_em = now();
  end if;
  return query select * from public.reacoes_da_ocorrencia(p_ocorrencia);
end;
$$;

-- `p_resposta` nula retira. Só em evento que pede presença, não cancelado e até o dia da ocorrência (em Brasília).
create function public.confirmar_presenca(p_ocorrencia uuid, p_resposta public.resposta_presenca)
returns table (resposta public.resposta_presenca, total integer, minha boolean, nomes text[])
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ev  public.eventos;
  v_oc  public.ocorrencias_evento;
begin
  if auth.uid() is null then
    raise exception 'sem_permissao';
  end if;
  select o.* into v_oc from public.ocorrencias_evento o where o.id = p_ocorrencia;
  select e.* into v_ev from public.eventos e where e.id = v_oc.evento_id;
  if v_ev.id is null or not public.pode_ver_evento(v_ev.ministerio_id, v_ev.so_lideranca) then
    raise exception 'sem_permissao';
  end if;

  if p_resposta is null then
    delete from public.presencas_evento where ocorrencia_id = p_ocorrencia and perfil_id = auth.uid();
  else
    if not v_ev.pede_presenca then
      raise exception 'presenca_nao_pedida';
    end if;
    if v_oc.cancelada then
      raise exception 'evento_cancelado';
    end if;
    if v_oc.data < public.hoje_sp() then
      raise exception 'ocorrencia_passada';
    end if;
    insert into public.presencas_evento (ocorrencia_id, perfil_id, resposta)
    values (p_ocorrencia, auth.uid(), p_resposta)
    on conflict (ocorrencia_id, perfil_id) do update set resposta = excluded.resposta, criado_em = now();
  end if;
  return query select * from public.presencas_da_ocorrencia(p_ocorrencia);
end;
$$;

revoke execute on function public.reagir(uuid, public.emoji_reacao) from public, anon;
revoke execute on function public.confirmar_presenca(uuid, public.resposta_presenca) from public, anon;
grant execute on function public.reagir(uuid, public.emoji_reacao) to authenticated;
grant execute on function public.confirmar_presenca(uuid, public.resposta_presenca) to authenticated;
