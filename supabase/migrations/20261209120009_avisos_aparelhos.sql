-- Feature 015: aparelhos ativados (contratos banco-rpc.md §2). A tabela `aparelhos_aviso` é FECHADA: a pessoa só chega a ela por estas funções, e a lista que a tela
-- recebe NUNCA traz endereço de envio nem chaves (RF-047). Todas usam `auth.uid()`; nenhuma tem parâmetro "de quem".

-- Ativa (ou reativa) um aparelho. Mesmo endereço de novo: uma só linha, e a posse passa a ser de quem ativou por último (o endereço só existe no aparelho em que está).
-- Limite de cinco por pessoa, com trava por pessoa para duas ativações simultâneas não passarem do teto.
create function public.ativar_aparelho_aviso(p_endpoint text, p_p256dh text, p_auth text, p_nome text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id     uuid := auth.uid();
  v_nome   text := btrim(coalesce(p_nome, ''));
  v_linha  public.aparelhos_aviso;
begin
  if v_id is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;
  if p_endpoint is null or p_endpoint !~ '^https://' or char_length(p_endpoint) > 2000
     or coalesce(btrim(p_p256dh), '') = '' or char_length(p_p256dh) > 500
     or coalesce(btrim(p_auth), '') = '' or char_length(p_auth) > 500
     or char_length(v_nome) not between 1 and 60 then
    raise exception 'aparelho_invalido';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('aparelhos_aviso:' || v_id::text, 0));

  if (select count(*) from public.aparelhos_aviso a where a.perfil_id = v_id and a.endpoint <> p_endpoint) >= 5 then
    raise exception 'limite_aparelhos';
  end if;

  insert into public.aparelhos_aviso (perfil_id, nome, endpoint, chave_p256dh, chave_auth)
  values (v_id, v_nome, p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update
     set perfil_id = excluded.perfil_id,
         nome = excluded.nome,
         chave_p256dh = excluded.chave_p256dh,
         chave_auth = excluded.chave_auth,
         estado = 'ativo',
         ativado_em = case when public.aparelhos_aviso.perfil_id = excluded.perfil_id then public.aparelhos_aviso.ativado_em else public.agora_sp() end
  returning * into v_linha;

  return jsonb_build_object('id', v_linha.id, 'nome', v_linha.nome, 'ativado_em', v_linha.ativado_em, 'estado', v_linha.estado);
end;
$$;

-- Os aparelhos da própria pessoa: só o que a tela mostra.
create function public.listar_aparelhos_aviso()
returns table (id uuid, nome text, ativado_em timestamptz, estado text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;
  return query select a.id, a.nome, a.ativado_em, a.estado from public.aparelhos_aviso a where a.perfil_id = auth.uid() order by a.ativado_em desc, a.id;
end;
$$;

create function public.remover_aparelho_aviso(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;
  delete from public.aparelhos_aviso where id = p_id and perfil_id = auth.uid();
end;
$$;

-- Usada ao sair da conta: o aparelho em que a pessoa está deixa de receber os avisos dela.
create function public.remover_aparelho_pelo_endpoint(p_endpoint text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;
  delete from public.aparelhos_aviso where endpoint = p_endpoint and perfil_id = auth.uid();
end;
$$;

-- Uma vez por carga do app logado: confere o aparelho com a permissão do navegador. Devolve o estado: 'ativo', 'desativado' ou 'inexistente'.
-- Se o endereço estava ligado a OUTRA conta (alguém entrou com outra pessoa no mesmo aparelho e a saída não conseguiu remover), a linha é removida.
create function public.sincronizar_aparelho_aviso(p_endpoint text, p_permissao text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id    uuid := auth.uid();
  v_linha public.aparelhos_aviso;
begin
  if v_id is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;
  select * into v_linha from public.aparelhos_aviso a where a.endpoint = p_endpoint;
  if not found then
    return 'inexistente';
  end if;
  if v_linha.perfil_id <> v_id then
    delete from public.aparelhos_aviso where id = v_linha.id;
    return 'inexistente';
  end if;
  if p_permissao = 'granted' then
    update public.aparelhos_aviso set estado = 'ativo' where id = v_linha.id;
    return 'ativo';
  elsif p_permissao in ('denied', 'default') then
    update public.aparelhos_aviso set estado = 'desativado' where id = v_linha.id;
    return 'desativado';
  end if;
  return v_linha.estado;
end;
$$;

-- Aviso de teste: confere que o aparelho é DELA e ativo, limita a um teste por minuto por aparelho e devolve os dados de envio SÓ para o servidor chamador enviar.
-- Não cria aviso nem linha de entrega.
create function public.reservar_teste_aviso(p_endpoint text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id    uuid := auth.uid();
  v_linha public.aparelhos_aviso;
  v_agora timestamptz := public.agora_sp();
begin
  if v_id is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;
  select * into v_linha from public.aparelhos_aviso a where a.endpoint = p_endpoint and a.perfil_id = v_id and a.estado = 'ativo' for update;
  if not found then
    raise exception 'aparelho_nao_encontrado';
  end if;
  if v_linha.ultimo_teste_em is not null and v_linha.ultimo_teste_em > v_agora - interval '1 minute' then
    raise exception 'teste_muito_frequente';
  end if;
  update public.aparelhos_aviso set ultimo_teste_em = v_agora where id = v_linha.id;
  return jsonb_build_object('endpoint', v_linha.endpoint, 'chave_p256dh', v_linha.chave_p256dh, 'chave_auth', v_linha.chave_auth);
end;
$$;

revoke execute on function public.ativar_aparelho_aviso(text, text, text, text) from public, anon;
revoke execute on function public.listar_aparelhos_aviso() from public, anon;
revoke execute on function public.remover_aparelho_aviso(uuid) from public, anon;
revoke execute on function public.remover_aparelho_pelo_endpoint(text) from public, anon;
revoke execute on function public.sincronizar_aparelho_aviso(text, text) from public, anon;
revoke execute on function public.reservar_teste_aviso(text) from public, anon;
grant execute on function public.ativar_aparelho_aviso(text, text, text, text) to authenticated;
grant execute on function public.listar_aparelhos_aviso() to authenticated;
grant execute on function public.remover_aparelho_aviso(uuid) to authenticated;
grant execute on function public.remover_aparelho_pelo_endpoint(text) to authenticated;
grant execute on function public.sincronizar_aparelho_aviso(text, text) to authenticated;
grant execute on function public.reservar_teste_aviso(text) to authenticated;
