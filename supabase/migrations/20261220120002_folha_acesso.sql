create function public.eh_culto(p_ocorrencia uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.ocorrencias_evento o
    join public.eventos ev on ev.id = o.evento_id
    where o.id = p_ocorrencia and ev.tipo = 'culto'
  )
$$;

-- A vaga publicada dá acesso à folha mesmo se a pessoa recusou ou se a Agenda restringe o evento.
create function public.pode_ver_folha(p_ocorrencia uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select p.papel is not null and public.eh_culto(p_ocorrencia)
    and (p.papel = 'administrador' or exists (
      select 1
      from public.escalas e
      join public.vagas_escala v on v.escala_id = e.id
      where e.culto_ocorrencia_id = p_ocorrencia and e.situacao = 'publicada' and v.perfil_id = auth.uid()
    ))
  from (select public.papel_aprovado_atual() papel) p
$$;

revoke execute on function public.eh_culto(uuid), public.pode_ver_folha(uuid) from public, anon, authenticated, service_role;
grant execute on function public.pode_ver_folha(uuid) to authenticated;
