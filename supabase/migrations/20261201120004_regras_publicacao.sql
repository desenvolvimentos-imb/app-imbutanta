-- Regras editáveis do Louvor (specs/006-regras-editaveis-louvor): PUBLICAÇÃO, histórico e restauração.
-- Contrato: specs/006-regras-editaveis-louvor/contracts/banco-rpc.md. Erros (a mensagem é o código):
-- sem_permissao, ministerio_inativo, geracao_sem_regras, edicao_inexistente, versao_editada,
-- nota_invalida, versao_inexistente. Toda função exige gestor e as de escrita travam o ministério.

-- Publica a versão em edição: ela recebe o número seguinte e passa a ser a vigente; a anterior continua
-- guardada. `p_revisao_validada` é a revisão da edição que o app validou: se mudou depois, recusa.
-- Se a vigente mudou desde que a edição nasceu ("a base mudou"), devolve `base_mudou` SEM publicar, até
-- o líder confirmar (`p_confirmar_base_mudada`) depois de rever as diferenças. Atômica (uma transação).
create function public.publicar_edicao(
  p_ministerio uuid, p_revisao_validada integer, p_nota text, p_confirmar_base_mudada boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_edicao public.versoes_regras;
  v_vigente_numero integer;
  v_novo integer;
begin
  perform public.exigir_gestor_ministerio(p_ministerio);
  perform public.exigir_ministerio_com_regras(p_ministerio);
  perform 1 from public.ministerios where id = p_ministerio for update;

  select * into v_edicao from public.versoes_regras where ministerio_id = p_ministerio and numero is null;
  if not found then
    raise exception 'edicao_inexistente';
  end if;
  if char_length(coalesce(p_nota, '')) > 300 then
    raise exception 'nota_invalida';
  end if;
  if v_edicao.revisao is distinct from p_revisao_validada then
    raise exception 'versao_editada';
  end if;

  select numero into v_vigente_numero from public.versoes_regras where id = public.versao_vigente_id(p_ministerio);
  if v_edicao.base_numero is distinct from v_vigente_numero and not coalesce(p_confirmar_base_mudada, false) then
    return jsonb_build_object('publicada', false, 'base_mudou', true,
                              'base_numero', v_edicao.base_numero, 'vigente_numero', v_vigente_numero);
  end if;

  select coalesce(max(numero), 0) + 1 into v_novo from public.versoes_regras where ministerio_id = p_ministerio;
  update public.versoes_regras
     set numero = v_novo, publicada_em = now(), publicada_por = auth.uid(), nota = nullif(btrim(coalesce(p_nota, '')), '')
   where id = v_edicao.id;
  return jsonb_build_object('publicada', true, 'numero', v_novo);
end;
$$;

-- Versões publicadas, da mais recente para a mais antiga. Não gestor recebe null.
create function public.ler_historico_regras(p_ministerio uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.eh_gestor_de(p_ministerio) then
    return null;
  end if;
  perform public.exigir_ministerio_com_regras(p_ministerio);
  return coalesce((
    select jsonb_agg(jsonb_build_object(
        'numero', v.numero, 'publicada_em', v.publicada_em,
        'publicada_por_nome', (select p.nome from public.perfis p where p.id = v.publicada_por), 'nota', v.nota)
      order by v.numero desc)
      from public.versoes_regras v where v.ministerio_id = p_ministerio and v.numero is not null), '[]'::jsonb);
end;
$$;

-- Uma versão publicada com as regras e a anterior (número imediatamente menor), para mostrar "o que mudou".
create function public.ler_versao_regras(p_ministerio uuid, p_numero integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_versao public.versoes_regras;
  v_anterior public.versoes_regras;
begin
  if auth.uid() is null or not public.eh_gestor_de(p_ministerio) then
    return null;
  end if;
  perform public.exigir_ministerio_com_regras(p_ministerio);
  select * into v_versao from public.versoes_regras where ministerio_id = p_ministerio and numero = p_numero;
  if not found then
    raise exception 'versao_inexistente';
  end if;
  select * into v_anterior from public.versoes_regras
   where ministerio_id = p_ministerio and numero is not null and numero < p_numero order by numero desc limit 1;
  return jsonb_build_object(
    'versao', jsonb_build_object(
        'numero', v_versao.numero, 'publicada_em', v_versao.publicada_em,
        'publicada_por_nome', (select p.nome from public.perfis p where p.id = v_versao.publicada_por), 'nota', v_versao.nota,
        'regras', public.regras_da_versao_json(v_versao.id)),
    'anterior', case when v_anterior.id is null then null else jsonb_build_object(
        'numero', v_anterior.numero, 'publicada_em', v_anterior.publicada_em,
        'publicada_por_nome', (select p.nome from public.perfis p where p.id = v_anterior.publicada_por), 'nota', v_anterior.nota,
        'regras', public.regras_da_versao_json(v_anterior.id)) end);
end;
$$;

-- Restaurar uma versão antiga: cria (ou, com confirmação, SUBSTITUI) a versão em edição igual a ela, para
-- testar e publicar de novo. NÃO altera a vigente nem reescreve o histórico.
create function public.restaurar_versao(p_ministerio uuid, p_numero integer, p_confirmar_substituir boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_origem uuid;
  v_edicao uuid;
  v_vigente_numero integer;
  v_revisao integer;
begin
  perform public.exigir_gestor_ministerio(p_ministerio);
  perform public.exigir_ministerio_com_regras(p_ministerio);
  perform 1 from public.ministerios where id = p_ministerio for update;

  select id into v_origem from public.versoes_regras where ministerio_id = p_ministerio and numero = p_numero;
  if v_origem is null then
    raise exception 'versao_inexistente';
  end if;
  v_edicao := public.versao_em_edicao_id(p_ministerio);
  if v_edicao is not null and not coalesce(p_confirmar_substituir, false) then
    return jsonb_build_object('substituida', false, 'confirmacao_necessaria', true);
  end if;
  select numero into v_vigente_numero from public.versoes_regras where id = public.versao_vigente_id(p_ministerio);

  if v_edicao is null then
    insert into public.versoes_regras (ministerio_id, base_numero, criada_por)
    values (p_ministerio, v_vigente_numero, auth.uid()) returning id into v_edicao;
    v_revisao := 1;
  else
    delete from public.regras_ministerio where versao_id = v_edicao;
    update public.versoes_regras set base_numero = v_vigente_numero, criada_por = auth.uid(), criada_em = now(), revisao = revisao + 1
     where id = v_edicao returning revisao into v_revisao;
  end if;
  perform public.copiar_regras_para_versao(v_origem, v_edicao);
  return jsonb_build_object('substituida', true, 'revisao', v_revisao);
end;
$$;

revoke execute on function public.publicar_edicao(uuid, integer, text, boolean) from public, anon;
revoke execute on function public.ler_historico_regras(uuid) from public, anon;
revoke execute on function public.ler_versao_regras(uuid, integer) from public, anon;
revoke execute on function public.restaurar_versao(uuid, integer, boolean) from public, anon;
grant execute on function public.publicar_edicao(uuid, integer, text, boolean) to authenticated;
grant execute on function public.ler_historico_regras(uuid) to authenticated;
grant execute on function public.ler_versao_regras(uuid, integer) to authenticated;
grant execute on function public.restaurar_versao(uuid, integer, boolean) to authenticated;
