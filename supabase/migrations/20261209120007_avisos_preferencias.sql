-- Feature 015: preferências de avisos (contratos banco-rpc.md §2; RF-024 a RF-028). A pessoa escolhe, por categoria, se quer o aviso no app e no aparelho, e como quer
-- o lembrete de escala. Só a MUDANÇA é gravada (ausência de linha = padrão de `preferencia_efetiva`), então ligar de novo nunca recria avisos do período desligado.
-- Todas usam `auth.uid()`; nenhuma recebe "de quem". Erros (a mensagem é o código; o app traduz): nao_autenticado (28000), categoria_invalida, valor_invalido.

-- Quem decide (recebe avisos de Gestão): administrador aprovado ou líder de ministério ativo (a mesma regra da navegação, `decide` em TypeScript).
create function public.pessoa_decide(p_perfil uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.perfis p where p.id = p_perfil and p.situacao = 'aprovado' and p.papel = 'administrador')
      or exists (select 1
                   from public.participacoes_ministerio pm
                   join public.ministerios m on m.id = pm.ministerio_id and m.ativo
                   join public.perfis p on p.id = pm.perfil_id and p.situacao = 'aprovado'
                  where pm.perfil_id = p_perfil and pm.papel = 'lider');
$$;

-- Tudo o que a tela "Preferências de avisos" precisa, em uma chamada. Só as categorias que cabem à pessoa; "No aparelho" aparece desligado quando "No app" está
-- desligado (o aviso nem é criado), mas a escolha gravada volta quando "No app" volta.
create function public.ler_preferencias_avisos()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_id      uuid := auth.uid();
  v_decide  boolean;
  v_config  public.configuracoes_aviso;
begin
  if v_id is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;
  v_decide := public.pessoa_decide(v_id);
  select * into v_config from public.configuracoes_aviso where perfil_id = v_id;

  return jsonb_build_object(
    'categorias', (
      select jsonb_agg(jsonb_build_object(
               'categoria', c,
               'app', public.preferencia_efetiva(v_id, c, 'app'),
               'aparelho', public.preferencia_efetiva(v_id, c, 'app') and public.preferencia_efetiva(v_id, c, 'aparelho'))
             order by array_position(enum_range(null::public.categoria_aviso), c))
        from unnest(enum_range(null::public.categoria_aviso)) c
       where c <> 'gestao' or v_decide),
    'lembrete_escala', coalesce(v_config.lembrete_escala, 'ambos'),
    'tem_aparelho', exists (select 1 from public.aparelhos_aviso a where a.perfil_id = v_id and a.estado = 'ativo'),
    'convite', jsonb_build_object('recusado', coalesce(v_config.convite_recusado, false), 'dispensado_em', v_config.convite_dispensado_em));
end;
$$;

-- Liga ou desliga uma categoria em um canal. Gestão só para quem decide. Devolve as preferências atualizadas.
create function public.salvar_preferencia_aviso(p_categoria text, p_canal text, p_ligado boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id        uuid := auth.uid();
  v_categoria public.categoria_aviso;
  v_canal     public.canal_aviso;
  v_padrao    boolean;
begin
  if v_id is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;
  if p_ligado is null then
    raise exception 'categoria_invalida';
  end if;
  begin
    v_categoria := p_categoria::public.categoria_aviso;
    v_canal := p_canal::public.canal_aviso;
  exception when invalid_text_representation then
    raise exception 'categoria_invalida';
  end;
  if v_categoria = 'gestao' and not public.pessoa_decide(v_id) then
    raise exception 'categoria_invalida';
  end if;

  -- O padrão é o que `preferencia_efetiva` devolve para quem nunca mexeu (sem linha).
  delete from public.preferencias_aviso where perfil_id = v_id and categoria = v_categoria and canal = v_canal;
  v_padrao := public.preferencia_efetiva(v_id, v_categoria, v_canal);
  if p_ligado is distinct from v_padrao then
    insert into public.preferencias_aviso (perfil_id, categoria, canal, ligado) values (v_id, v_categoria, v_canal, p_ligado);
  end if;
  return public.ler_preferencias_avisos();
end;
$$;

-- Escolha do lembrete de escala: na véspera, três dias antes (se ainda não respondeu) ou os dois. O padrão (os dois) não grava linha.
create function public.salvar_lembrete_escala(p_valor text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid := auth.uid();
begin
  if v_id is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;
  if p_valor is null or p_valor not in ('vespera', 'tres_dias', 'ambos') then
    raise exception 'valor_invalido';
  end if;
  if p_valor = 'ambos' and not exists (select 1 from public.configuracoes_aviso where perfil_id = v_id) then
    return;
  end if;
  insert into public.configuracoes_aviso (perfil_id, lembrete_escala) values (v_id, p_valor)
  on conflict (perfil_id) do update set lembrete_escala = excluded.lembrete_escala;
end;
$$;

-- Convite da tela inicial: "Agora não" (volta em 30 dias) ou "Não quero" (encerra).
create function public.dispensar_convite_avisos(p_recusar boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid := auth.uid();
begin
  if v_id is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;
  if coalesce(p_recusar, false) then
    insert into public.configuracoes_aviso (perfil_id, convite_recusado) values (v_id, true)
    on conflict (perfil_id) do update set convite_recusado = true;
  else
    insert into public.configuracoes_aviso (perfil_id, convite_dispensado_em) values (v_id, public.agora_sp())
    on conflict (perfil_id) do update set convite_dispensado_em = excluded.convite_dispensado_em;
  end if;
end;
$$;

revoke execute on function public.pessoa_decide(uuid) from public, anon, authenticated;
revoke execute on function public.ler_preferencias_avisos() from public, anon;
revoke execute on function public.salvar_preferencia_aviso(text, text, boolean) from public, anon;
revoke execute on function public.salvar_lembrete_escala(text) from public, anon;
revoke execute on function public.dispensar_convite_avisos(boolean) from public, anon;
grant execute on function public.ler_preferencias_avisos() to authenticated;
grant execute on function public.salvar_preferencia_aviso(text, text, boolean) to authenticated;
grant execute on function public.salvar_lembrete_escala(text) to authenticated;
grant execute on function public.dispensar_convite_avisos(boolean) to authenticated;
