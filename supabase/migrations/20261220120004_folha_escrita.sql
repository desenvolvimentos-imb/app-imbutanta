-- A ocorrência vem antes da ordem na fila de travas, inclusive na primeira gravação.
create function public.folha_travar_ordem(p_ocorrencia uuid)
returns public.ordens_culto
language plpgsql
set search_path = public
as $$
declare
  v_ordem public.ordens_culto;
begin
  perform 1 from public.ocorrencias_evento where id = p_ocorrencia for update;
  if not found or not public.eh_culto(p_ocorrencia) then
    raise exception 'culto_invalido';
  end if;
  select * into v_ordem from public.ordens_culto where ocorrencia_id = p_ocorrencia for update;
  return v_ordem;
end;
$$;

create function public.salvar_ordem_culto(p_ocorrencia uuid, p_versao integer, p_momentos jsonb)
returns integer
language plpgsql security definer
set search_path = public
as $$
declare
  v_ordem public.ordens_culto;
  v_momento public.momentos_culto;
  v_item jsonb;
  v_itens public.momentos_culto[] := '{}';
  v_posicao integer := 0;
  v_ids uuid[] := '{}';
  v_versao integer;
begin
  perform public.exigir_administrador();
  v_ordem := public.folha_travar_ordem(p_ocorrencia);
  if p_versao is distinct from coalesce(v_ordem.versao, 0) then
    raise exception 'conflito_versao';
  end if;
  if jsonb_typeof(p_momentos) is distinct from 'array' then
    raise exception 'momento_invalido';
  end if;
  if jsonb_array_length(p_momentos) > 40 then
    raise exception 'limite_momentos';
  end if;
  if v_ordem.situacao = 'publicada' and p_momentos = '[]'::jsonb then
    raise exception 'ordem_sem_momentos';
  end if;

  for v_item in select value from jsonb_array_elements(p_momentos) loop
    if jsonb_typeof(v_item) <> 'object'
      or jsonb_typeof(v_item -> 'titulo') is distinct from 'string'
      or coalesce(jsonb_typeof(v_item -> 'observacao'), 'null') not in ('null', 'string')
      or coalesce(jsonb_typeof(v_item -> 'responsavel_texto'), 'null') not in ('null', 'string')
      or coalesce(jsonb_typeof(v_item -> 'responsavel_perfil_id'), 'null') not in ('null', 'string')
      or coalesce(jsonb_typeof(v_item -> 'id'), 'null') not in ('null', 'string')
      or coalesce(jsonb_typeof(v_item -> 'duracao_minutos'), 'null') not in ('null', 'number') then
      raise exception 'momento_invalido';
    end if;
    if v_item ->> 'duracao_minutos' is not null and (v_item ->> 'duracao_minutos') !~ '^[0-9]{1,3}$' then
      raise exception 'momento_invalido';
    end if;

    v_posicao := v_posicao + 1;
    begin
      v_momento.id := (v_item ->> 'id')::uuid;
      v_momento.ocorrencia_id := p_ocorrencia;
      v_momento.posicao := v_posicao;
      v_momento.titulo := btrim(v_item ->> 'titulo');
      v_momento.duracao_minutos := (v_item ->> 'duracao_minutos')::smallint;
      v_momento.responsavel_perfil_id := (v_item ->> 'responsavel_perfil_id')::uuid;
      v_momento.responsavel_texto := btrim(v_item ->> 'responsavel_texto');
      v_momento.observacao := coalesce(v_item ->> 'observacao', '');
    exception when invalid_text_representation then
      raise exception 'momento_invalido';
    end;

    if char_length(v_momento.titulo) not between 1 and 80
      or v_momento.duracao_minutos not between 1 and 600
      or char_length(v_momento.responsavel_texto) not between 1 and 100
      or char_length(v_momento.observacao) > 600
      or num_nonnulls(v_momento.responsavel_texto, v_momento.responsavel_perfil_id) > 1 then
      raise exception 'momento_invalido';
    end if;

    -- Só a seleção nova precisa de vaga. O par momento/pessoa existente identifica a atribuição mantida.
    if v_momento.responsavel_perfil_id is not null and not exists (
      select 1 from public.momentos_culto m
      where m.id = v_momento.id and m.ocorrencia_id = p_ocorrencia
        and m.responsavel_perfil_id = v_momento.responsavel_perfil_id
    ) and not exists (
      select 1
      from public.escalas e join public.vagas_escala v on v.escala_id = e.id
      where e.culto_ocorrencia_id = p_ocorrencia and e.situacao = 'publicada'
        and v.perfil_id = v_momento.responsavel_perfil_id
    ) then
      raise exception 'responsavel_invalido';
    end if;

    if v_momento.id is null then
      v_momento.id := gen_random_uuid();
    elsif v_momento.id = any(v_ids) or not exists (
      select 1 from public.momentos_culto m where m.id = v_momento.id and m.ocorrencia_id = p_ocorrencia
    ) then
      raise exception 'momento_invalido';
    end if;

    v_ids := array_append(v_ids, v_momento.id);
    v_itens := array_append(v_itens, v_momento);
  end loop;

  v_versao := coalesce(v_ordem.versao, 0) + 1;
  if v_ordem.ocorrencia_id is null then
    insert into public.ordens_culto (ocorrencia_id, versao, criado_por)
    values (p_ocorrencia, v_versao, auth.uid());
  else
    update public.ordens_culto set versao = v_versao, atualizado_em = now()
    where ocorrencia_id = p_ocorrencia;
  end if;

  delete from public.momentos_culto where ocorrencia_id = p_ocorrencia and not (id = any(v_ids));
  insert into public.momentos_culto (id, ocorrencia_id, posicao, titulo, duracao_minutos, responsavel_perfil_id, responsavel_texto, observacao)
  select m.id, m.ocorrencia_id, m.posicao, m.titulo, m.duracao_minutos, m.responsavel_perfil_id, m.responsavel_texto, m.observacao
  from unnest(v_itens) m
  on conflict (id) do update set
    posicao = excluded.posicao, titulo = excluded.titulo, duracao_minutos = excluded.duracao_minutos,
    responsavel_perfil_id = excluded.responsavel_perfil_id, responsavel_texto = excluded.responsavel_texto,
    observacao = excluded.observacao;
  return v_versao;
end;
$$;

create function public.publicar_ordem_culto(p_ocorrencia uuid, p_versao integer, p_publicar boolean)
returns integer
language plpgsql security definer
set search_path = public
as $$
declare
  v_ordem public.ordens_culto;
  v_situacao public.situacao_ordem_culto;
begin
  perform public.exigir_administrador();
  v_ordem := public.folha_travar_ordem(p_ocorrencia);
  if v_ordem.ocorrencia_id is null then
    raise exception 'nao_encontrado';
  end if;
  if p_versao is distinct from v_ordem.versao then
    raise exception 'conflito_versao';
  end if;
  if p_publicar is null then
    raise exception 'momento_invalido';
  end if;
  v_situacao := case when p_publicar then 'publicada' else 'em_edicao' end;
  if v_ordem.situacao = v_situacao then
    return v_ordem.versao;
  end if;
  if p_publicar and not exists (select 1 from public.momentos_culto where ocorrencia_id = p_ocorrencia) then
    raise exception 'ordem_sem_momentos';
  end if;
  update public.ordens_culto
  set situacao = v_situacao, publicada_em = case when p_publicar then now() end,
      versao = versao + 1, atualizado_em = now()
  where ocorrencia_id = p_ocorrencia
  returning versao into v_ordem.versao;
  return v_ordem.versao;
end;
$$;

create function public.copiar_ordem_culto(p_destino uuid, p_origem uuid, p_versao_destino integer, p_substituir boolean default false)
returns integer
language plpgsql security definer
set search_path = public
as $$
declare
  v_ordem public.ordens_culto;
  v_momentos public.momentos_culto[];
  v_substituiu boolean;
  v_versao integer;
begin
  perform public.exigir_administrador();
  if p_destino is not distinct from p_origem then
    raise exception 'culto_invalido';
  end if;
  v_ordem := public.folha_travar_ordem(p_destino);
  if p_versao_destino is distinct from coalesce(v_ordem.versao, 0) then
    raise exception 'conflito_versao';
  end if;
  if not public.eh_culto(p_origem) then
    raise exception 'culto_invalido';
  end if;

  -- A origem é lida num único retrato e nunca participa das travas do destino.
  select array_agg(row(gen_random_uuid(), p_destino, m.posicao, m.titulo, m.duracao_minutos, null,
                      coalesce(p.nome, m.responsavel_texto), m.observacao)::public.momentos_culto order by m.posicao)
  into v_momentos
  from public.momentos_culto m
  left join public.perfis p on p.id = m.responsavel_perfil_id
  where m.ocorrencia_id = p_origem;
  if v_momentos is null then
    raise exception 'ordem_origem_vazia';
  end if;

  v_substituiu := exists (select 1 from public.momentos_culto where ocorrencia_id = p_destino);
  if v_substituiu and p_substituir is distinct from true then
    raise exception 'ordem_ja_existe';
  end if;
  v_versao := coalesce(v_ordem.versao, 0) + 1;

  perform public.historico_lote_iniciar('copia_ordem');
  if v_ordem.ocorrencia_id is null then
    insert into public.ordens_culto (ocorrencia_id, versao, criado_por)
    values (p_destino, v_versao, auth.uid());
  else
    update public.ordens_culto
    set versao = v_versao, situacao = 'em_edicao', publicada_em = null, atualizado_em = now()
    where ocorrencia_id = p_destino;
    delete from public.momentos_culto where ocorrencia_id = p_destino;
  end if;
  insert into public.momentos_culto
  select m.* from unnest(v_momentos) m;

  perform public.folha_historico_copia(p_destino, p_origem, cardinality(v_momentos), v_ordem.ocorrencia_id is not null, v_substituiu);
  return v_versao;
end;
$$;

create function public.ligar_escala_culto(p_escala uuid, p_ocorrencia uuid)
returns public.escalas
language plpgsql security definer
set search_path = public
as $$
declare
  v_escala public.escalas;
  v_anterior uuid;
  v_cancelado boolean;
begin
  v_escala := public.exigir_gestor_escala(p_escala);
  perform public.exigir_escala_editavel(v_escala);
  v_anterior := v_escala.culto_ocorrencia_id;

  if v_anterior is not distinct from p_ocorrencia then
    return v_escala;
  end if;
  if p_ocorrencia is not null then
    select cancelada into v_cancelado from public.ocorrencias_evento where id = p_ocorrencia for share;
    if not found or not public.eh_culto(p_ocorrencia) then
      raise exception 'culto_invalido';
    end if;
    if v_cancelado then
      raise exception 'culto_cancelado';
    end if;
  end if;

  update public.escalas set culto_ocorrencia_id = p_ocorrencia where id = p_escala
  returning * into v_escala;
  perform public.folha_historico_ligacao(v_escala, v_anterior);
  return v_escala;
end;
$$;

revoke execute on function public.folha_travar_ordem(uuid),
  public.salvar_ordem_culto(uuid, integer, jsonb), public.publicar_ordem_culto(uuid, integer, boolean),
  public.copiar_ordem_culto(uuid, uuid, integer, boolean), public.ligar_escala_culto(uuid, uuid)
from public, anon, authenticated, service_role;
grant execute on function public.salvar_ordem_culto(uuid, integer, jsonb), public.publicar_ordem_culto(uuid, integer, boolean)
to authenticated;
-- Copiar e ligar ganham execução na migração que completa suas chamadas ao histórico.
