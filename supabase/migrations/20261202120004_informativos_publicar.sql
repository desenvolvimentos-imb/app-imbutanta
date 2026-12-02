-- Informativos: publicar e voltar a publicar. Uma função só atende os dois (de rascunho OU de arquivado
-- para publicado). Contrato: specs/007-informativos-igreja-ministerios/contracts/banco-rpc.md.

create function public.publicar_informativo(
  p_id uuid, p_nova_validade date default null, p_alterar_validade boolean default false)
returns public.informativos
language plpgsql
security definer
set search_path = public
as $$
declare
  v_atual public.informativos := public.exigir_gestor_informativo(p_id);
  v_validade date;
  v_resultado public.informativos;
begin
  -- Já vale como publicado (inclusive o publicado ainda dentro da validade): nada a fazer (E10). O publicado
  -- com validade vencida vale como arquivado e PODE voltar a ser publicado (com nova validade).
  if public.situacao_efetiva_informativo(v_atual.situacao, v_atual.validade) = 'publicado' then
    raise exception 'transicao_invalida';
  end if;
  -- Ministério desativado não publica, nem o administrador (E7, RF-019).
  perform public.exigir_ministerio_ativo_para_publicar(v_atual.ministerio_id);

  v_validade := case when coalesce(p_alterar_validade, false) then p_nova_validade else v_atual.validade end;
  if coalesce(p_alterar_validade, false) and p_nova_validade is not null and p_nova_validade < public.hoje_sp() then
    raise exception 'validade_passada';
  end if;
  -- A validade que continua vencida impede publicar: informe uma nova ou remova a validade (E11, RF-017).
  if v_validade is not null and v_validade < public.hoje_sp() then
    raise exception 'validade_vencida';
  end if;
  if v_atual.fixado then
    perform public.exigir_fixados_livres(v_atual.ministerio_id, v_atual.id);
  end if;

  -- `publicado_em` é da PRIMEIRA publicação: voltar a publicar não o muda (RF-014).
  update public.informativos
     set situacao = 'publicado',
         publicado_em = coalesce(publicado_em, public.agora_sp()),
         validade = v_validade
   where id = v_atual.id
   returning * into v_resultado;
  return v_resultado;
end;
$$;

revoke execute on function public.publicar_informativo(uuid, date, boolean) from public, anon;
grant execute on function public.publicar_informativo(uuid, date, boolean) to authenticated;
