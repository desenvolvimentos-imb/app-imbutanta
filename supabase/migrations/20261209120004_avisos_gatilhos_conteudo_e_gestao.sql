-- Feature 015: gatilhos que criam avisos de DISPONIBILIDADE, INFORMATIVOS, ESTUDOS e GESTÃO (contratos banco-rpc.md §3). Mesmas regras de sempre: `criar_aviso` recusa
-- quem agiu, contas não aprovadas, "No app" desligado e chave repetida. Informativo e estudo só avisam na PRIMEIRA publicação (`publicado_em` de nulo para preenchido):
-- editar, arquivar, voltar a rascunho e publicar de novo não geram aviso, porque a data da primeira publicação é mantida.

-- Consulta aberta: avisa os participantes do ministério.
create function public.avisos_gatilho_consulta()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pessoa uuid;
  v_dados  jsonb;
begin
  if new.fechada then
    return null;
  end if;
  v_dados := jsonb_build_object('titulo', new.titulo, 'ministerio', (select m.nome from public.ministerios m where m.id = new.ministerio_id));
  for v_pessoa in select public.participantes_do_ministerio(new.ministerio_id) loop
    perform public.criar_aviso(p_perfil => v_pessoa, p_tipo => 'consulta_aberta', p_dados => v_dados, p_link => '/disponibilidade/' || new.id,
                               p_chave => 'consulta-aberta:' || new.id, p_ministerio => new.ministerio_id, p_consulta => new.id);
  end loop;
  return null;
end;
$$;

create trigger avisos_gatilho_consulta
  after insert on public.consultas_disponibilidade
  for each row execute function public.avisos_gatilho_consulta();

-- Informativo publicado pela primeira vez: geral avisa todas as contas aprovadas; de ministério, só os participantes. Rascunho nunca avisa.
create function public.avisos_gatilho_informativo()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pessoa uuid;
  v_dados  jsonb;
begin
  if not (new.situacao = 'publicado' and new.publicado_em is not null and (tg_op = 'INSERT' or old.publicado_em is null)) then
    return null;
  end if;
  v_dados := jsonb_strip_nulls(jsonb_build_object('titulo', new.titulo, 'ministerio', (select m.nome from public.ministerios m where m.id = new.ministerio_id)));
  for v_pessoa in
    select p.id from public.perfis p where new.ministerio_id is null and p.situacao = 'aprovado'
    union
    select public.participantes_do_ministerio(new.ministerio_id) where new.ministerio_id is not null
  loop
    perform public.criar_aviso(p_perfil => v_pessoa, p_tipo => 'informativo_novo', p_dados => v_dados, p_link => '/informativos/' || new.id,
                               p_chave => 'informativo-novo:' || new.id, p_ministerio => new.ministerio_id, p_informativo => new.id);
  end loop;
  return null;
end;
$$;

create trigger avisos_gatilho_informativo
  after insert or update of situacao, publicado_em on public.informativos
  for each row execute function public.avisos_gatilho_informativo();

-- Estudo: mesma regra do informativo.
create function public.avisos_gatilho_estudo()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pessoa uuid;
  v_dados  jsonb;
begin
  if not (new.situacao = 'publicado' and new.publicado_em is not null and (tg_op = 'INSERT' or old.publicado_em is null)) then
    return null;
  end if;
  v_dados := jsonb_strip_nulls(jsonb_build_object('titulo', new.titulo, 'ministerio', (select m.nome from public.ministerios m where m.id = new.ministerio_id)));
  for v_pessoa in
    select p.id from public.perfis p where new.ministerio_id is null and p.situacao = 'aprovado'
    union
    select public.participantes_do_ministerio(new.ministerio_id) where new.ministerio_id is not null
  loop
    perform public.criar_aviso(p_perfil => v_pessoa, p_tipo => 'estudo_novo', p_dados => v_dados, p_link => '/estudos/' || new.id,
                               p_chave => 'estudo-novo:' || new.id, p_ministerio => new.ministerio_id, p_estudo => new.id);
  end loop;
  return null;
end;
$$;

create trigger avisos_gatilho_estudo
  after insert or update of situacao, publicado_em on public.estudos
  for each row execute function public.avisos_gatilho_estudo();

-- Pedido de entrada pendente: avisa os líderes do ministério (só líderes; o administrador é avisado de contas novas). O aviso traz o ministério, NUNCA quem pediu.
-- Só avisa se quem pediu já aparece na fila de decisão (mesma regra de `listar_pedidos_pendentes`): conta aprovada, ou pendente com e-mail verificado e cadastro
-- completo. Os pedidos de uma conta que ainda não chegou lá são avisados quando ela chegar (gatilho de `perfis`).
create function public.avisar_pedido_entrada(p_pedido uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pedido public.pedidos_entrada_ministerio;
  v_lider  uuid;
  v_nome   text;
begin
  select * into v_pedido from public.pedidos_entrada_ministerio where id = p_pedido;
  if not found or v_pedido.situacao <> 'pendente' then
    return;
  end if;
  if not exists (select 1 from public.perfis p where p.id = v_pedido.perfil_id
                    and (p.situacao = 'aprovado' or (p.situacao = 'pendente' and p.email_verificado and p.cadastro_completo))) then
    return;
  end if;
  select m.nome into v_nome from public.ministerios m where m.id = v_pedido.ministerio_id;
  for v_lider in select public.lideres_do_ministerio(v_pedido.ministerio_id) loop
    if v_lider <> v_pedido.perfil_id then
      perform public.criar_aviso(p_perfil => v_lider, p_tipo => 'pedido_entrada', p_dados => jsonb_strip_nulls(jsonb_build_object('ministerio', v_nome)),
                                 p_link => '/aprovacoes', p_chave => 'pedido-entrada:' || v_pedido.id, p_pedido_entrada => v_pedido.id);
    end if;
  end loop;
end;
$$;

create function public.avisos_gatilho_pedido_entrada()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.avisar_pedido_entrada(new.id);
  return null;
end;
$$;

create trigger avisos_gatilho_pedido_entrada
  after insert on public.pedidos_entrada_ministerio
  for each row execute function public.avisos_gatilho_pedido_entrada();

-- Conta nova para aprovar: pendente, com e-mail verificado e cadastro completo (mesma regra da fila). Avisa os administradores UMA vez, quando a conta chega
-- nesse ponto, e avisa também os líderes dos pedidos de entrada que ela já tinha feito.
create function public.avisos_gatilho_conta_nova()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin  uuid;
  v_pedido uuid;
begin
  if not (new.situacao = 'pendente' and new.email_verificado and new.cadastro_completo) then
    return null;
  end if;
  if tg_op = 'UPDATE' and old.situacao = 'pendente' and old.email_verificado and old.cadastro_completo then
    return null;
  end if;
  for v_admin in select public.administradores_aprovados() loop
    perform public.criar_aviso(p_perfil => v_admin, p_tipo => 'conta_nova', p_dados => '{}'::jsonb, p_link => '/aprovacoes', p_chave => 'conta-nova:' || new.id);
  end loop;
  for v_pedido in select pe.id from public.pedidos_entrada_ministerio pe where pe.perfil_id = new.id and pe.situacao = 'pendente' loop
    perform public.avisar_pedido_entrada(v_pedido);
  end loop;
  return null;
end;
$$;

create trigger avisos_gatilho_conta_nova
  after insert or update of situacao, email_verificado, cadastro_completo on public.perfis
  for each row execute function public.avisos_gatilho_conta_nova();

revoke execute on function public.avisos_gatilho_consulta() from public, anon, authenticated;
revoke execute on function public.avisos_gatilho_informativo() from public, anon, authenticated;
revoke execute on function public.avisos_gatilho_estudo() from public, anon, authenticated;
revoke execute on function public.avisar_pedido_entrada(uuid) from public, anon, authenticated;
revoke execute on function public.avisos_gatilho_pedido_entrada() from public, anon, authenticated;
revoke execute on function public.avisos_gatilho_conta_nova() from public, anon, authenticated;
