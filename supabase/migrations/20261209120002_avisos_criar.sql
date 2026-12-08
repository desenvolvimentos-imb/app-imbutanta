-- Feature 015: criação de avisos. `criar_aviso` é o ÚNICO caminho de criação (usado pelos gatilhos e pelo agendador); ninguém de fora a executa.
-- Contrato: specs/015-notificacoes-avisos/contracts/banco-rpc.md §1.

-- Categoria de cada tipo de aviso (data-model.md).
create function public.categoria_do_tipo(p_tipo public.tipo_aviso)
returns public.categoria_aviso
language sql
immutable
set search_path = public
as $$
  select case p_tipo
    when 'consulta_aberta' then 'disponibilidade'
    when 'lembrete_consulta_prazo' then 'disponibilidade'
    when 'informativo_novo' then 'informativos'
    when 'estudo_novo' then 'estudos'
    when 'pedido_entrada' then 'gestao'
    when 'conta_nova' then 'gestao'
    else 'escalas_trocas'
  end::public.categoria_aviso;
$$;

-- A preferência da pessoa para uma categoria e um canal: o que ela gravou ou, se nunca mexeu, o padrão (RF-024):
-- "No app" ligado em tudo; "No aparelho" ligado em Escalas e trocas, Disponibilidade e Gestão e desligado em Informativos e Estudos.
-- O espelho em TypeScript (src/lib/avisos/tipos.ts) é conferido por tests/integration/avisos-padroes.test.ts.
create function public.preferencia_efetiva(p_perfil uuid, p_categoria public.categoria_aviso, p_canal public.canal_aviso)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select pa.ligado from public.preferencias_aviso pa
      where pa.perfil_id = p_perfil and pa.categoria = p_categoria and pa.canal = p_canal),
    case p_canal
      when 'app' then true
      else p_categoria in ('escalas_trocas', 'disponibilidade', 'gestao')
    end);
$$;

-- Silêncio das 22h às 7h (São Paulo): o aviso no aparelho criado nessa janela só sai às 7h; fora dela sai na hora. O aviso no app não passa por aqui.
create function public.entrega_apos_de(p_instante timestamptz)
returns timestamptz
language plpgsql
immutable
set search_path = public
as $$
declare
  v_local timestamp := p_instante at time zone 'America/Sao_Paulo';
  v_hora  integer := extract(hour from v_local);
begin
  if v_hora >= 22 then
    return (date_trunc('day', v_local) + interval '1 day 7 hours') at time zone 'America/Sao_Paulo';
  elsif v_hora < 7 then
    return (date_trunc('day', v_local) + interval '7 hours') at time zone 'America/Sao_Paulo';
  end if;
  return p_instante;
end;
$$;

-- Cria UM aviso. Devolve o id, ou nulo quando não deve haver aviso:
--   * a pessoa é quem realizou a ação (`auth.uid()`): nunca recebe aviso dela mesma (RF-014);
--   * a conta não está aprovada (RF-015);
--   * "No app" da categoria está desligado (RF-026);
--   * a chave já existe (RF-016: o mesmo acontecimento nunca gera dois avisos).
-- Se "No aparelho" está ligado, cria também a linha de entrega com a hora a partir da qual pode sair.
create function public.criar_aviso(
  p_perfil          uuid,
  p_tipo            public.tipo_aviso,
  p_dados           jsonb,
  p_link            text,
  p_chave           text,
  p_ministerio      uuid default null,
  p_escala          uuid default null,
  p_consulta        uuid default null,
  p_informativo     uuid default null,
  p_estudo          uuid default null,
  p_pedido_troca    uuid default null,
  p_pedido_entrada  uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_categoria public.categoria_aviso := public.categoria_do_tipo(p_tipo);
  v_agora     timestamptz := public.agora_sp();
  v_id        uuid;
begin
  if p_perfil is null or p_perfil is not distinct from auth.uid() then
    return null;
  end if;
  if not exists (select 1 from public.perfis p where p.id = p_perfil and p.situacao = 'aprovado') then
    return null;
  end if;
  if not public.preferencia_efetiva(p_perfil, v_categoria, 'app') then
    return null;
  end if;

  -- A pessoa (ou o ministério) pode ser excluída no mesmo instante, depois da conferência acima: nesse caso não há mais a quem avisar. Um aviso que não pode ser criado
  -- nunca derruba o acontecimento que o originou (publicar um informativo, por exemplo).
  begin
    insert into public.avisos (perfil_id, categoria, tipo, dados, link, ministerio_id, escala_id, consulta_id, informativo_id, estudo_id,
                               pedido_troca_id, pedido_entrada_id, chave, criado_em)
    values (p_perfil, v_categoria, p_tipo, coalesce(p_dados, '{}'::jsonb), p_link, p_ministerio, p_escala, p_consulta, p_informativo, p_estudo,
            p_pedido_troca, p_pedido_entrada, p_chave, v_agora)
    on conflict (perfil_id, chave) do nothing
    returning id into v_id;

    if v_id is not null and public.preferencia_efetiva(p_perfil, v_categoria, 'aparelho') then
      insert into public.entregas_aviso (aviso_id, canal, enviar_apos)
      values (v_id, 'aparelho', public.entrega_apos_de(v_agora));
    end if;
  exception when foreign_key_violation then
    return null;
  end;
  return v_id;
end;
$$;

-- Destinatários por situação: sempre só contas aprovadas, lidas no momento da chamada.
-- Participantes (qualquer papel) de um ministério.
create function public.participantes_do_ministerio(p_ministerio uuid)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select pm.perfil_id
    from public.participacoes_ministerio pm
    join public.perfis p on p.id = pm.perfil_id and p.situacao = 'aprovado'
   where pm.ministerio_id = p_ministerio;
$$;

-- Líderes válidos de um ministério ativo (mesma regra de `eh_lider_de`, para outra pessoa que não quem está logada).
create function public.lideres_do_ministerio(p_ministerio uuid)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select pm.perfil_id
    from public.participacoes_ministerio pm
    join public.ministerios m on m.id = pm.ministerio_id and m.ativo
    join public.perfis p on p.id = pm.perfil_id and p.situacao = 'aprovado'
   where pm.ministerio_id = p_ministerio and pm.papel = 'lider';
$$;

create function public.administradores_aprovados()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.id from public.perfis p where p.situacao = 'aprovado' and p.papel = 'administrador';
$$;

-- Quem decide trocas de um ministério: líderes válidos e administradores aprovados (sem repetir).
create function public.gestores_do_ministerio(p_ministerio uuid)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select public.lideres_do_ministerio(p_ministerio)
  union
  select public.administradores_aprovados();
$$;

-- Pessoas que ocupam uma vaga em uma escala.
create function public.escalados_da_escala(p_escala uuid)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select distinct v.perfil_id from public.vagas_escala v where v.escala_id = p_escala and v.perfil_id is not null;
$$;

-- Funções internas: ninguém de fora as executa (gatilhos e agendador rodam como dono do banco).
revoke execute on function public.categoria_do_tipo(public.tipo_aviso) from public, anon, authenticated;
revoke execute on function public.preferencia_efetiva(uuid, public.categoria_aviso, public.canal_aviso) from public, anon, authenticated;
revoke execute on function public.entrega_apos_de(timestamptz) from public, anon, authenticated;
revoke execute on function public.criar_aviso(uuid, public.tipo_aviso, jsonb, text, text, uuid, uuid, uuid, uuid, uuid, uuid, uuid) from public, anon, authenticated;
revoke execute on function public.participantes_do_ministerio(uuid) from public, anon, authenticated;
revoke execute on function public.lideres_do_ministerio(uuid) from public, anon, authenticated;
revoke execute on function public.administradores_aprovados() from public, anon, authenticated;
revoke execute on function public.gestores_do_ministerio(uuid) from public, anon, authenticated;
revoke execute on function public.escalados_da_escala(uuid) from public, anon, authenticated;
