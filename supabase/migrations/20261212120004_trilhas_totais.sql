-- Totais de conclusão de uma TRILHA para quem a gerencia (feature 019, RF-025 a RF-028). Sem nomes, sem datas, sem ids, sem lista.
-- Mesmo desenho e mesmo limiar de `totais_conclusao_estudo` (017): com poucas pessoas com acesso devolve SÓ {"suficiente": false}, para que ninguém
-- seja identificado por dedução. Como o escopo da trilha garante que todo passo é legível por quem a lê, o conjunto de passos disponíveis é o MESMO
-- para todas as pessoas com acesso (os passos publicados): "concluiu" = tem conclusão em todos eles (e há ao menos um).
create function public.totais_conclusao_trilha(p_trilha uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ministerio uuid;
  v_situacao public.situacao_trilha;
  v_passos uuid[];
  v_n integer;
  v_com_acesso integer;
  v_concluiram integer;
begin
  if auth.uid() is null then
    raise exception 'sem_permissao';
  end if;
  select t.ministerio_id, t.situacao into v_ministerio, v_situacao from public.trilhas t where t.id = p_trilha;
  if not found then
    raise exception using message = case when public.eh_administrador_aprovado() then 'nao_encontrado' else 'sem_permissao' end;
  end if;
  if not public.pode_gerir_estudo(v_ministerio) then
    raise exception 'sem_permissao';
  end if;
  -- Trilha arquivada ou em rascunho não entra em totais.
  if v_situacao <> 'publicado' then
    return jsonb_build_object('indisponivel', true);
  end if;

  select coalesce(array_agg(p.estudo_id), '{}') into v_passos
    from public.passos_trilha p join public.estudos e on e.id = p.estudo_id
   where p.trilha_id = p_trilha and e.situacao = 'publicado';
  v_n := coalesce(array_length(v_passos, 1), 0);

  select count(*),
         count(*) filter (where v_n > 0 and (select count(*) from public.conclusoes_estudo c
                                              where c.pessoa_id = pf.id and c.estudo_id = any (v_passos)) = v_n)
    into v_com_acesso, v_concluiram
    from public.perfis pf
   where pf.situacao = 'aprovado'
     and (v_ministerio is null
          or pf.papel = 'administrador'
          or exists (select 1 from public.participacoes_ministerio pm where pm.ministerio_id = v_ministerio and pm.perfil_id = pf.id));

  if v_com_acesso < public.limiar_totais_conclusao() then
    return jsonb_build_object('suficiente', false);
  end if;
  return jsonb_build_object('suficiente', true, 'concluiram', v_concluiram, 'com_acesso', v_com_acesso);
end;
$$;

revoke execute on function public.totais_conclusao_trilha(uuid) from public, anon;
grant execute on function public.totais_conclusao_trilha(uuid) to authenticated;
