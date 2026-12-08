-- Feature 015: gatilhos que criam avisos de ESCALAS e TROCAS (contratos banco-rpc.md §3). Todos chamam `criar_aviso`, que recusa a pessoa que agiu, contas não
-- aprovadas, "No app" desligado e a mesma chave repetida; aqui só se decide QUEM é avisado de QUÊ. Rodam na mesma transação da ação, então a ação e o aviso
-- valem juntos ou nenhum vale. O aviso guarda só fatos mínimos (evento, data, horário); a frase é montada no app.
-- Um aviso de escala é ligado à escala (`escala_id`, com cascata) e ao ministério (some para quem sai dele); um aviso de troca é ligado ao pedido.

create function public.avisos_dados_escala(p_escala public.escalas)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select jsonb_build_object('evento', p_escala.evento, 'data', to_char(p_escala.data, 'YYYY-MM-DD'), 'horario', to_char(p_escala.horario, 'HH24:MI'));
$$;

-- Escala publicada, com data ou horário mudado, ou cancelada: avisa quem está nas vagas. Rascunho nunca avisa.
create function public.avisos_gatilho_escala()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tipo   public.tipo_aviso;
  v_chave  text;
  v_pessoa uuid;
begin
  if new.situacao = 'publicada' and old.situacao = 'rascunho' then
    v_tipo := 'escala_incluida';
    v_chave := 'escala-incluida:' || new.id;
  elsif new.situacao = 'publicada' and old.situacao = 'publicada'
        and (new.data, new.horario) is distinct from (old.data, old.horario) then
    -- A data e a hora entram na chave: salvar sem mudar nada não repete, e mudar de novo gera outro aviso.
    v_tipo := 'escala_alterada';
    v_chave := 'escala-alterada:' || new.id || ':' || new.data || 'T' || to_char(new.horario, 'HH24:MI');
  elsif new.situacao = 'cancelada' and old.situacao = 'publicada' then
    v_tipo := 'escala_cancelada';
    v_chave := 'escala-cancelada:' || new.id;
  else
    return null;
  end if;

  for v_pessoa in select public.escalados_da_escala(new.id) loop
    perform public.criar_aviso(p_perfil => v_pessoa, p_tipo => v_tipo, p_dados => public.avisos_dados_escala(new), p_link => '/minhas-escalas',
                               p_chave => v_chave, p_ministerio => new.ministerio_id, p_escala => new.id);
  end loop;
  return null;
end;
$$;

create trigger avisos_gatilho_escala
  after update of situacao, data, horario on public.escalas
  for each row execute function public.avisos_gatilho_escala();

-- Vaga de escala PUBLICADA: quem entra é avisado ("foi escalado(a)"); quem sai, da retirada, salvo quando:
--   * continua em outra vaga da mesma escala (não saiu dela);
--   * saiu do ministério (não vê mais o ministério; o aviso nasceria invisível);
--   * a saída é uma troca aprovada (D5): a função de aprovação muda a vaga ANTES de marcar o pedido como aprovado, então o pedido ainda está pendente de
--     quem sai para quem entra; o aviso de resultado da troca já informa quem pediu.
create function public.avisos_gatilho_vaga()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_escala_id uuid := case when tg_op = 'DELETE' then old.escala_id else new.escala_id end;
  v_vaga_id   uuid := case when tg_op = 'DELETE' then old.id else new.id end;
  v_antigo    uuid := case when tg_op = 'INSERT' then null else old.perfil_id end;
  v_novo      uuid := case when tg_op = 'DELETE' then null else new.perfil_id end;
  v_escala    public.escalas;
begin
  if v_antigo is not distinct from v_novo then
    return null;
  end if;
  -- Escala que não existe mais (exclusão em cascata) ou que não está publicada: nada a avisar.
  select * into v_escala from public.escalas where id = v_escala_id;
  if not found or v_escala.situacao <> 'publicada' then
    return null;
  end if;

  if v_novo is not null then
    perform public.criar_aviso(p_perfil => v_novo, p_tipo => 'escala_incluida', p_dados => public.avisos_dados_escala(v_escala), p_link => '/minhas-escalas',
                               p_chave => 'escala-incluida:' || v_escala.id, p_ministerio => v_escala.ministerio_id, p_escala => v_escala.id);
  end if;

  if v_antigo is not null
     and not exists (select 1 from public.vagas_escala v where v.escala_id = v_escala.id and v.perfil_id = v_antigo and v.id <> v_vaga_id)
     and exists (select 1 from public.participacoes_ministerio pm where pm.ministerio_id = v_escala.ministerio_id and pm.perfil_id = v_antigo)
     and not exists (select 1 from public.pedidos_troca t
                      where t.vaga_id = v_vaga_id and t.situacao in ('aguardando_indicada', 'aguardando_lider')
                        and t.solicitante_id = v_antigo and t.indicada_id is not distinct from v_novo) then
    -- A pessoa pode sair da mesma escala mais de uma vez (e voltar): a chave inclui o instante.
    perform public.criar_aviso(p_perfil => v_antigo, p_tipo => 'escala_retirada', p_dados => public.avisos_dados_escala(v_escala), p_link => '/minhas-escalas',
                               p_chave => 'escala-retirada:' || v_escala.id || ':' || v_vaga_id || ':' || floor(extract(epoch from clock_timestamp()) * 1000000)::bigint,
                               p_ministerio => v_escala.ministerio_id, p_escala => v_escala.id);
  end if;
  return null;
end;
$$;

create trigger avisos_gatilho_vaga
  after insert or delete or update of perfil_id on public.vagas_escala
  for each row execute function public.avisos_gatilho_vaga();

-- Pedido de troca: o pedido avisa a indicada; o aceite avisa quem pediu (resultado) e quem decide (líderes do ministério e administradores);
-- aprovação ou recusa avisam quem pediu. Cancelado e sem efeito não avisam.
create function public.avisos_gatilho_pedido_troca()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_escala public.escalas;
  v_dados  jsonb;
  v_pessoa uuid;
begin
  if tg_op = 'UPDATE' and new.situacao is not distinct from old.situacao then
    return null;
  end if;
  select * into v_escala from public.escalas where id = new.escala_id;
  if not found then
    return null;
  end if;
  v_dados := public.avisos_dados_escala(v_escala);

  if tg_op = 'INSERT' then
    if new.situacao = 'aguardando_indicada' then
      perform public.criar_aviso(p_perfil => new.indicada_id, p_tipo => 'troca_pedida', p_dados => v_dados, p_link => '/pedidos-de-troca',
                                 p_chave => 'troca-pedida:' || new.id, p_ministerio => v_escala.ministerio_id, p_pedido_troca => new.id);
    end if;
    return null;
  end if;

  if new.situacao = 'aguardando_lider' then
    perform public.criar_aviso(p_perfil => new.solicitante_id, p_tipo => 'troca_resultado', p_dados => v_dados, p_link => '/pedidos-de-troca',
                               p_chave => 'troca-resultado:' || new.id || ':aceita', p_ministerio => v_escala.ministerio_id, p_pedido_troca => new.id);
    -- Quem decide não precisa participar do ministério (o administrador vê o aviso de qualquer jeito): sem escopo de ministério.
    for v_pessoa in select public.gestores_do_ministerio(v_escala.ministerio_id) loop
      perform public.criar_aviso(p_perfil => v_pessoa, p_tipo => 'troca_para_aprovar', p_dados => v_dados, p_link => '/pedidos-de-troca',
                                 p_chave => 'troca-aprovar:' || new.id, p_pedido_troca => new.id);
    end loop;
  elsif new.situacao in ('aprovado', 'recusado_indicada', 'recusado_lider') then
    perform public.criar_aviso(p_perfil => new.solicitante_id, p_tipo => 'troca_resultado', p_dados => v_dados, p_link => '/pedidos-de-troca',
                               p_chave => 'troca-resultado:' || new.id || ':' || new.situacao, p_ministerio => v_escala.ministerio_id, p_pedido_troca => new.id);
  end if;
  return null;
end;
$$;

create trigger avisos_gatilho_pedido_troca
  after insert or update of situacao on public.pedidos_troca
  for each row execute function public.avisos_gatilho_pedido_troca();

revoke execute on function public.avisos_dados_escala(public.escalas) from public, anon, authenticated;
revoke execute on function public.avisos_gatilho_escala() from public, anon, authenticated;
revoke execute on function public.avisos_gatilho_vaga() from public, anon, authenticated;
revoke execute on function public.avisos_gatilho_pedido_troca() from public, anon, authenticated;
