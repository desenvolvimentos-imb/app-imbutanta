-- Informativos: arquivar, excluir e a LISTA DA GESTÃO. Contrato: specs/007-informativos-igreja-ministerios/contracts/banco-rpc.md.
-- (Voltar a publicar é `publicar_informativo`, da migração 120004.) Mesmo padrão da escrita: permissão antes
-- de tudo e antes da trava, `nao_encontrado` só para o administrador.

-- De `publicado` para `arquivado`. Rascunho, já arquivado e publicado com validade vencida (que já vale como
-- arquivado) não têm o que arquivar: `transicao_invalida`. O administrador arquiva mesmo com o ministério
-- desativado (arquivar não é publicar).
create function public.arquivar_informativo(p_id uuid)
returns public.informativos
language plpgsql
security definer
set search_path = public
as $$
declare
  v_atual public.informativos := public.exigir_gestor_informativo(p_id);
  v_resultado public.informativos;
begin
  if public.situacao_efetiva_informativo(v_atual.situacao, v_atual.validade) <> 'publicado' then
    raise exception 'transicao_invalida';
  end if;
  update public.informativos set situacao = 'arquivado' where id = v_atual.id returning * into v_resultado;
  return v_resultado;
end;
$$;

-- Apaga o informativo e, em cascata, a imagem. DEFINITIVO: a confirmação é da interface (RF-018).
create function public.excluir_informativo(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_atual public.informativos := public.exigir_gestor_informativo(p_id);
begin
  delete from public.informativos where id = v_atual.id;
end;
$$;

-- A lista da tela "Gerenciar informativos": só o que a pessoa GERE (administrador: tudo; líder: os dos
-- ministérios ativos que lidera; os demais: nenhuma linha). A situação do filtro é a EFETIVA.
create function public.listar_informativos_gestao(
  p_escopo text default 'todos',
  p_ministerio uuid default null,
  p_situacao text default null,
  p_limite integer default 20)
returns table (
  id uuid,
  ministerio_id uuid,
  ministerio_nome text,
  titulo text,
  situacao public.situacao_informativo,
  situacao_efetiva public.situacao_informativo,
  fixado boolean,
  publico boolean,
  validade date,
  publicado_em timestamptz,
  editado_em timestamptz,
  criado_em timestamptz,
  atualizado_em timestamptz,
  tem_imagem boolean)
language sql
stable
security definer
set search_path = public
as $$
  select i.id,
         i.ministerio_id,
         public.nome_do_ministerio(i.ministerio_id),
         i.titulo,
         i.situacao,
         public.situacao_efetiva_informativo(i.situacao, i.validade),
         i.fixado,
         i.publico,
         i.validade,
         i.publicado_em,
         i.editado_em,
         i.criado_em,
         i.atualizado_em,
         i.imagem_versao is not null
    from public.informativos i
   where auth.uid() is not null
     and public.pode_gerir_informativo(i.ministerio_id)
     and case p_escopo
           when 'todos' then true
           when 'geral' then i.ministerio_id is null
           when 'ministerio' then i.ministerio_id = p_ministerio
           else false end
     and (p_situacao is null
          or public.situacao_efetiva_informativo(i.situacao, i.validade)::text = p_situacao)
   order by coalesce(i.publicado_em, i.criado_em) desc, i.id
   limit greatest(1, least(coalesce(p_limite, 20), 100));
$$;

revoke execute on function public.arquivar_informativo(uuid) from public, anon;
revoke execute on function public.excluir_informativo(uuid) from public, anon;
revoke execute on function public.listar_informativos_gestao(text, uuid, text, integer) from public, anon;
grant execute on function public.arquivar_informativo(uuid) to authenticated;
grant execute on function public.excluir_informativo(uuid) to authenticated;
grant execute on function public.listar_informativos_gestao(text, uuid, text, integer) to authenticated;
