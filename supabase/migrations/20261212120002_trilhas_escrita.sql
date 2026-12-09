-- Trilhas de estudo (feature 019): a ESCRITA, só por funções. Contrato: specs/019-trilhas-de-estudo/contracts/banco-rpc.md.
-- Todas usam `auth.uid()` e conferem a permissão ANTES de travar a linha. Trilha inexistente: o administrador recebe `nao_encontrado`; os demais
-- recebem `sem_permissao` (não revela quais trilhas existem). Nenhuma função recebe ou devolve id de pessoa.

-- Confere que quem chama gere o escopo da trilha, TRAVA a linha (`for update`) e a devolve.
create function public.exigir_gestor_trilha(p_id uuid)
returns public.trilhas
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ministerio uuid;
  v_trilha public.trilhas;
begin
  if auth.uid() is null then
    raise exception 'sem_permissao';
  end if;
  select ministerio_id into v_ministerio from public.trilhas where id = p_id;
  if not found then
    raise exception using message = case when public.eh_administrador_aprovado() then 'nao_encontrado' else 'sem_permissao' end;
  end if;
  if not public.pode_gerir_estudo(v_ministerio) then
    raise exception 'sem_permissao';
  end if;
  select * into v_trilha from public.trilhas where id = p_id for update;
  if not found then
    raise exception using message = case when public.eh_administrador_aprovado() then 'nao_encontrado' else 'sem_permissao' end;
  end if;
  return v_trilha;
end;
$$;
revoke execute on function public.exigir_gestor_trilha(uuid) from public, anon, authenticated;

-- Cria (p_id nulo) ou substitui o conteúdo INTEIRO da trilha (dados e passos), de forma atômica. `p_passos`: [{"estudo": uuid, "observacao": texto}] na ordem.
create function public.salvar_trilha(p_id uuid, p_ministerio uuid, p_nome text, p_descricao text, p_passos jsonb, p_versao integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trilha public.trilhas;
  v_ministerio uuid;
  v_nome text := btrim(coalesce(p_nome, ''));
  v_descricao text := btrim(coalesce(p_descricao, ''));
  v_passos jsonb := coalesce(p_passos, '[]'::jsonb);
  v_n integer;
  v_item jsonb;
  v_estudo uuid;
  v_obs text;
  v_est public.estudos;
  v_ids uuid[] := '{}';
  v_ordem integer := 0;
begin
  if auth.uid() is null then
    raise exception 'sem_permissao';
  end if;

  if p_id is null then
    v_ministerio := p_ministerio;
    if not public.pode_gerir_estudo(v_ministerio)
       or (v_ministerio is not null and not exists (select 1 from public.ministerios m where m.id = v_ministerio)) then
      raise exception 'sem_permissao';
    end if;
    -- Serializa as criações do mesmo escopo, para o limite não ser furado por duas criações simultâneas.
    perform pg_advisory_xact_lock(hashtext('trilhas:' || coalesce(v_ministerio::text, 'igreja')));
    if (select count(*) from public.trilhas t where t.ministerio_id is not distinct from v_ministerio) >= public.limite_trilhas_por_escopo() then
      raise exception 'limite_trilhas';
    end if;
  else
    v_trilha := public.exigir_gestor_trilha(p_id);
    if p_versao is distinct from v_trilha.versao then
      raise exception 'conflito_versao';
    end if;
    v_ministerio := v_trilha.ministerio_id;
  end if;

  if char_length(v_nome) not between 1 and 80 then
    raise exception 'nome_invalido';
  end if;
  if char_length(v_descricao) > 300 then
    raise exception 'descricao_longa';
  end if;
  if jsonb_typeof(v_passos) <> 'array' then
    raise exception 'passos_invalidos';
  end if;
  v_n := jsonb_array_length(v_passos);
  if v_n > public.limite_passos_trilha() then
    raise exception 'passos_demais';
  end if;
  if p_id is not null and v_trilha.situacao = 'publicado' and v_n = 0 then
    raise exception 'trilha_publicada_sem_passos';
  end if;

  for v_item in select * from jsonb_array_elements(v_passos) loop
    if not public.chaves_json_ok(v_item, array['estudo', 'observacao']) then
      raise exception 'passos_invalidos';
    end if;
    v_estudo := public.uuid_ou_nulo(v_item ->> 'estudo');
    if v_estudo is null then
      raise exception 'passos_invalidos';
    end if;
    if v_estudo = any (v_ids) then
      raise exception 'passo_repetido';
    end if;
    v_ids := v_ids || v_estudo;
    v_obs := nullif(btrim(coalesce(v_item ->> 'observacao', '')), '');
    if char_length(coalesce(v_obs, '')) > 200 then
      raise exception 'observacao_longa';
    end if;
    select * into v_est from public.estudos e where e.id = v_estudo;
    -- Inexistente e fora do escopo dão o mesmo erro: não se descobre estudos por aqui.
    if not found or (v_est.ministerio_id is not null and v_est.ministerio_id is distinct from v_ministerio) then
      raise exception 'estudo_fora_do_escopo';
    end if;
    -- Estudo NOVO no passo precisa estar publicado; o que já era passo pode ficar (para a pessoa poder reordená-lo ou retirá-lo).
    if v_est.situacao <> 'publicado'
       and not (p_id is not null and exists (select 1 from public.passos_trilha p where p.trilha_id = p_id and p.estudo_id = v_estudo)) then
      raise exception 'estudo_nao_publicado';
    end if;
  end loop;

  if p_id is null then
    insert into public.trilhas (ministerio_id, nome, descricao) values (v_ministerio, v_nome, v_descricao) returning * into v_trilha;
  else
    update public.trilhas
       set nome = v_nome, descricao = v_descricao, versao = versao + 1, atualizada_em = now()
     where id = v_trilha.id
    returning * into v_trilha;
    delete from public.passos_trilha where trilha_id = v_trilha.id;
  end if;

  for v_item in select * from jsonb_array_elements(v_passos) loop
    v_ordem := v_ordem + 1;
    insert into public.passos_trilha (trilha_id, estudo_id, posicao, observacao)
    values (v_trilha.id, (v_item ->> 'estudo')::uuid, v_ordem, nullif(btrim(coalesce(v_item ->> 'observacao', '')), ''));
  end loop;

  return jsonb_build_object('id', v_trilha.id, 'versao', v_trilha.versao);
end;
$$;

-- Publica um RASCUNHO. Confere nome, ao menos um passo e que TODOS os estudos estejam publicados; cada falha tem o seu código.
create function public.publicar_trilha(p_id uuid, p_versao integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trilha public.trilhas := public.exigir_gestor_trilha(p_id);
  v_pendentes text;
begin
  if p_versao is distinct from v_trilha.versao then
    raise exception 'conflito_versao';
  end if;
  if v_trilha.situacao <> 'rascunho' then
    raise exception 'transicao_invalida';
  end if;
  if char_length(btrim(v_trilha.nome)) = 0 then
    raise exception 'nome_invalido';
  end if;
  if not exists (select 1 from public.passos_trilha p where p.trilha_id = v_trilha.id) then
    raise exception 'sem_passos';
  end if;
  select string_agg(e.titulo, ', ' order by p.posicao) into v_pendentes
    from public.passos_trilha p join public.estudos e on e.id = p.estudo_id
   where p.trilha_id = v_trilha.id and e.situacao <> 'publicado';
  if v_pendentes is not null then
    raise exception using message = 'passo_nao_publicado', detail = v_pendentes;
  end if;
  perform public.exigir_ministerio_ativo_para_publicar(v_trilha.ministerio_id);
  update public.trilhas set situacao = 'publicado', versao = versao + 1, atualizada_em = now()
   where id = v_trilha.id returning * into v_trilha;
  return jsonb_build_object('id', v_trilha.id, 'versao', v_trilha.versao);
end;
$$;

-- De publicada para arquivada. Tira a marca "Comece por aqui". Não exclui nada.
create function public.arquivar_trilha(p_id uuid, p_versao integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trilha public.trilhas := public.exigir_gestor_trilha(p_id);
begin
  if p_versao is distinct from v_trilha.versao then
    raise exception 'conflito_versao';
  end if;
  if v_trilha.situacao <> 'publicado' then
    raise exception 'transicao_invalida';
  end if;
  update public.trilhas set situacao = 'arquivado', comece_por_aqui = false, versao = versao + 1, atualizada_em = now()
   where id = v_trilha.id returning * into v_trilha;
  return jsonb_build_object('id', v_trilha.id, 'versao', v_trilha.versao);
end;
$$;

-- De arquivada para publicada (como estava).
create function public.reativar_trilha(p_id uuid, p_versao integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trilha public.trilhas := public.exigir_gestor_trilha(p_id);
begin
  if p_versao is distinct from v_trilha.versao then
    raise exception 'conflito_versao';
  end if;
  if v_trilha.situacao <> 'arquivado' then
    raise exception 'transicao_invalida';
  end if;
  perform public.exigir_ministerio_ativo_para_publicar(v_trilha.ministerio_id);
  update public.trilhas set situacao = 'publicado', versao = versao + 1, atualizada_em = now()
   where id = v_trilha.id returning * into v_trilha;
  return jsonb_build_object('id', v_trilha.id, 'versao', v_trilha.versao);
end;
$$;

-- Exclui a trilha e os passos. NÃO exclui estudos nem conclusões (a cascata só vai de estudo para passo).
create function public.excluir_trilha(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trilha public.trilhas := public.exigir_gestor_trilha(p_id);
begin
  delete from public.trilhas where id = v_trilha.id;
end;
$$;

-- Marca ou desmarca "Comece por aqui". Só o administrador; só trilha da igreja publicada; uma só por vez (marcar outra move a marca).
-- Não soma `versao`: a marca não muda o conteúdo (e a edição de quem gerencia não deve dar conflito por causa dela).
create function public.marcar_comece_por_aqui(p_trilha uuid, p_marcar boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trilha public.trilhas;
begin
  if auth.uid() is null or not public.eh_administrador_aprovado() then
    raise exception 'sem_permissao';
  end if;
  perform pg_advisory_xact_lock(hashtext('trilhas:comece-por-aqui'));
  select * into v_trilha from public.trilhas where id = p_trilha for update;
  if not found then
    raise exception 'nao_encontrado';
  end if;
  if p_marcar then
    if v_trilha.ministerio_id is not null or v_trilha.situacao <> 'publicado' then
      raise exception 'trilha_nao_marcavel';
    end if;
    update public.trilhas set comece_por_aqui = false where comece_por_aqui and id <> v_trilha.id;
    update public.trilhas set comece_por_aqui = true where id = v_trilha.id;
  else
    update public.trilhas set comece_por_aqui = false where id = v_trilha.id;
  end if;
end;
$$;

revoke execute on function public.salvar_trilha(uuid, uuid, text, text, jsonb, integer) from public, anon;
revoke execute on function public.publicar_trilha(uuid, integer) from public, anon;
revoke execute on function public.arquivar_trilha(uuid, integer) from public, anon;
revoke execute on function public.reativar_trilha(uuid, integer) from public, anon;
revoke execute on function public.excluir_trilha(uuid) from public, anon;
revoke execute on function public.marcar_comece_por_aqui(uuid, boolean) from public, anon;
grant execute on function public.salvar_trilha(uuid, uuid, text, text, jsonb, integer) to authenticated;
grant execute on function public.publicar_trilha(uuid, integer) to authenticated;
grant execute on function public.arquivar_trilha(uuid, integer) to authenticated;
grant execute on function public.reativar_trilha(uuid, integer) to authenticated;
grant execute on function public.excluir_trilha(uuid) to authenticated;
grant execute on function public.marcar_comece_por_aqui(uuid, boolean) to authenticated;
