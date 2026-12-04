-- Estudos: as demais mudanças de ESTADO (despublicar, arquivar, desarquivar) e EXCLUIR. `publicar_estudo` está na 004.
-- Contrato: specs/010-estudos-texto-video-fotos/contracts/banco-rpc.md (Estados). Todas passam por `exigir_gestor_estudo`:
-- permissão antes de tudo e antes da trava, `nao_encontrado` só para o administrador. Nenhuma mexe em `editado_em` (só a
-- atualização de conteúdo mexe) e nenhuma apaga `publicado_em` (a data da primeira publicação é mantida).
-- As funções que devolvem a linha a devolvem SEM `criado_por` (a autoria não sai do banco para ninguém).

-- De `publicado` para `rascunho`. Mantém `publicado_em`.
create function public.despublicar_estudo(p_id uuid)
returns public.estudos
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estudo public.estudos := public.exigir_gestor_estudo(p_id);
begin
  if v_estudo.situacao <> 'publicado' then
    raise exception 'transicao_invalida';
  end if;
  update public.estudos set situacao = 'rascunho' where id = v_estudo.id returning * into v_estudo;
  v_estudo.criado_por := null;
  return v_estudo;
end;
$$;

-- De `publicado` para `arquivado`. O administrador arquiva mesmo com o ministério desativado (arquivar não é publicar).
create function public.arquivar_estudo(p_id uuid)
returns public.estudos
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estudo public.estudos := public.exigir_gestor_estudo(p_id);
begin
  if v_estudo.situacao <> 'publicado' then
    raise exception 'transicao_invalida';
  end if;
  update public.estudos set situacao = 'arquivado' where id = v_estudo.id returning * into v_estudo;
  v_estudo.criado_por := null;
  return v_estudo;
end;
$$;

-- De `arquivado` para `publicado`. Volta a publicar, então exige ministério ativo. Mantém `publicado_em`.
create function public.desarquivar_estudo(p_id uuid)
returns public.estudos
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estudo public.estudos := public.exigir_gestor_estudo(p_id);
begin
  if v_estudo.situacao <> 'arquivado' then
    raise exception 'transicao_invalida';
  end if;
  perform public.exigir_ministerio_ativo_para_publicar(v_estudo.ministerio_id);
  update public.estudos set situacao = 'publicado' where id = v_estudo.id returning * into v_estudo;
  v_estudo.criado_por := null;
  return v_estudo;
end;
$$;

-- Apaga o estudo e, em cascata, blocos, capa, fotos e pré-visualizações. DEFINITIVO: a confirmação é da interface.
create function public.excluir_estudo(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estudo public.estudos := public.exigir_gestor_estudo(p_id);
begin
  delete from public.estudos where id = v_estudo.id;
end;
$$;

revoke execute on function public.despublicar_estudo(uuid) from public, anon;
revoke execute on function public.arquivar_estudo(uuid) from public, anon;
revoke execute on function public.desarquivar_estudo(uuid) from public, anon;
revoke execute on function public.excluir_estudo(uuid) from public, anon;
grant execute on function public.despublicar_estudo(uuid) to authenticated;
grant execute on function public.arquivar_estudo(uuid) to authenticated;
grant execute on function public.desarquivar_estudo(uuid) to authenticated;
grant execute on function public.excluir_estudo(uuid) to authenticated;
