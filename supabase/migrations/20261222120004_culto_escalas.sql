-- Feature 031: escalas ligadas ao culto. As funções já existentes são redefinidas a partir da versão vigente, só com os trechos marcados como 031.

-- Alertas que pedem confirmação. "Outro culto no mesmo dia" é só informação (FR-026).
create function public.alertas_pedem_ciencia(p_alertas jsonb)
returns boolean language sql immutable set search_path = ''
as $$
  select exists (select 1 from jsonb_array_elements(p_alertas) a where a ->> 'tipo' <> 'outro_culto_no_dia');
$$;
revoke execute on function public.alertas_pedem_ciencia(jsonb) from public, anon, authenticated;

-- O culto escolhido para uma escala: existe, é culto, não está cancelado, tem horário e não passou. Interna.
create function public.exigir_culto_para_escala(p_ocorrencia uuid)
returns table (data date, horario time, titulo text)
language plpgsql stable security definer set search_path = public
as $$
begin
  return query
    select o.data, o.hora_inicio, e.titulo
      from public.ocorrencias_evento o
      join public.eventos e on e.id = o.evento_id and e.tipo = 'culto'
     where o.id = p_ocorrencia and not o.cancelada and o.hora_inicio is not null and o.data >= public.hoje_sp();
  if not found then
    raise exception 'culto_invalido';
  end if;
end;
$$;
revoke execute on function public.exigir_culto_para_escala(uuid) from public, anon, authenticated;

create function public.criar_escala_de_culto(p_ministerio uuid, p_ocorrencia uuid, p_evento text default '', p_observacao text default '')
returns public.escalas language plpgsql security definer set search_path = public
as $$
declare
  v_culto record;
  v_evento text;
  v_escala public.escalas;
begin
  perform public.exigir_gestor_ministerio(p_ministerio);
  select * into v_culto from public.exigir_culto_para_escala(p_ocorrencia);
  v_evento := coalesce(nullif(btrim(p_evento), ''), v_culto.titulo);
  if char_length(btrim(v_evento)) < 2 then
    v_evento := 'Culto';
  end if;
  v_evento := public.validar_dados_escala(v_evento, v_culto.data, v_culto.horario, p_observacao);
  begin
    insert into public.escalas (ministerio_id, evento, data, horario, observacao, criada_por, ocorrencia_id)
    values (p_ministerio, v_evento, v_culto.data, v_culto.horario, coalesce(p_observacao, ''), auth.uid(), p_ocorrencia)
    returning * into v_escala;
  exception when unique_violation then
    raise exception 'culto_ja_tem_escala';
  end;
  return v_escala;
end;
$$;

-- Liga (a data e o horário passam a ser os do culto) ou, com `p_ocorrencia` nulo, desliga (ficam como estão).
create function public.ligar_escala_ao_culto(p_escala uuid, p_ocorrencia uuid)
returns public.escalas language plpgsql security definer set search_path = public
as $$
declare
  v_atual public.escalas;
  v_culto record;
  v_escala public.escalas;
begin
  v_atual := public.exigir_gestor_escala(p_escala);
  perform public.exigir_escala_editavel(v_atual);
  if p_ocorrencia is null then
    update public.escalas set ocorrencia_id = null, atualizada_em = now() where id = p_escala returning * into v_escala;
    return v_escala;
  end if;
  select * into v_culto from public.exigir_culto_para_escala(p_ocorrencia);
  begin
    update public.escalas set ocorrencia_id = p_ocorrencia, data = v_culto.data, horario = v_culto.horario, atualizada_em = now()
     where id = p_escala returning * into v_escala;
  exception when unique_violation then
    raise exception 'culto_ja_tem_escala';
  end;
  if v_atual.situacao = 'publicada' and (v_atual.data, v_atual.horario) is distinct from (v_escala.data, v_escala.horario) then
    delete from public.respostas_escala where escala_id = p_escala;
    perform public.encerrar_pedidos_pendentes(p_escala);
  end if;
  return v_escala;
end;
$$;

revoke execute on function public.criar_escala_de_culto(uuid, uuid, text, text), public.ligar_escala_ao_culto(uuid, uuid) from public, anon;
grant execute on function public.criar_escala_de_culto(uuid, uuid, text, text), public.ligar_escala_ao_culto(uuid, uuid) to authenticated;

-- O culto mudou de data ou horário: as escalas ligadas acompanham (FR-016). A notificação sai do gatilho das escalas (015), e, como na edição manual,
-- as respostas voltam a "pendente" e os pedidos de troca perdem efeito. Escala de data já passada não muda.
create function public.culto_mudou_quando()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  v_escala public.escalas;
begin
  for v_escala in
    select * from public.escalas e
     where e.ocorrencia_id = new.id and e.situacao <> 'cancelada' and e.data >= public.hoje_sp()
       and (e.data, e.horario) is distinct from (new.data, coalesce(new.hora_inicio, e.horario))
     order by e.id for update
  loop
    update public.escalas set data = new.data, horario = coalesce(new.hora_inicio, horario), atualizada_em = now() where id = v_escala.id;
    if v_escala.situacao = 'publicada' then
      delete from public.respostas_escala where escala_id = v_escala.id;
      perform public.encerrar_pedidos_pendentes(v_escala.id);
    end if;
  end loop;
  return null;
end;
$$;
create trigger culto_mudou_quando
  after update of data, hora_inicio on public.ocorrencias_evento
  for each row when ((old.data, old.hora_inicio) is distinct from (new.data, new.hora_inicio))
  execute function public.culto_mudou_quando();

-- Culto cancelado: avisa quem está nas escalas publicadas (menos quem recusou). Nada é apagado (FR-017).
create function public.culto_foi_cancelado()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  v_escala public.escalas;
  v_pessoa uuid;
begin
  if not public.eh_culto(new.id) or new.data < public.hoje_sp() then
    return null;
  end if;
  for v_escala in select * from public.escalas e where e.ocorrencia_id = new.id and e.situacao = 'publicada' loop
    for v_pessoa in select public.escalados_da_escala(v_escala.id) loop
      continue when exists (select 1 from public.respostas_escala r where r.escala_id = v_escala.id and r.perfil_id = v_pessoa and r.resposta = 'recusado');
      perform public.criar_notificacao(p_perfil => v_pessoa, p_tipo => 'culto_cancelado', p_dados => public.notificacoes_dados_escala(v_escala),
                                       p_link => '/minhas-escalas',
                                       p_chave => 'culto-cancelado:' || v_escala.id || ':' || floor(extract(epoch from clock_timestamp()) * 1000000)::bigint,
                                       p_ministerio => v_escala.ministerio_id, p_escala => v_escala.id);
    end loop;
  end loop;
  return null;
end;
$$;
create trigger culto_foi_cancelado
  after update of cancelada on public.ocorrencias_evento
  for each row when (new.cancelada and not old.cancelada)
  execute function public.culto_foi_cancelado();

-- Evento que deixa de ser culto: as escalas e as datas de consulta ficam sem culto, como na exclusão.
create function public.evento_deixou_de_ser_culto()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  update public.escalas set ocorrencia_id = null
   where ocorrencia_id in (select id from public.ocorrencias_evento where evento_id = new.id);
  update public.datas_consulta set ocorrencia_id = null
   where ocorrencia_id in (select id from public.ocorrencias_evento where evento_id = new.id);
  return null;
end;
$$;
create trigger evento_deixou_de_ser_culto
  after update of tipo on public.eventos
  for each row when (old.tipo = 'culto' and new.tipo <> 'culto')
  execute function public.evento_deixou_de_ser_culto();

revoke execute on function public.culto_mudou_quando(), public.culto_foi_cancelado(), public.evento_deixou_de_ser_culto() from public, anon, authenticated;


-- ---- Funções vigentes, com os ajustes da 031 ----

CREATE OR REPLACE FUNCTION public.editar_escala(p_escala uuid, p_evento text, p_data date, p_horario time without time zone, p_observacao text)
 RETURNS escalas
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_atual public.escalas;
  v_evento text;
  v_escala public.escalas;
begin
  v_atual := public.exigir_gestor_escala(p_escala);
  perform public.exigir_escala_editavel(v_atual);
  -- 031: ligada a um culto, a data e o horário são os do culto.
  if v_atual.ocorrencia_id is not null then
    p_data := v_atual.data;
    p_horario := v_atual.horario;
  end if;
  v_evento := public.validar_dados_escala(p_evento, p_data, p_horario, p_observacao);
  if p_data < public.hoje_sp() then
    raise exception 'data_passada';
  end if;

  update public.escalas
     set evento = v_evento, data = p_data, horario = p_horario,
         observacao = coalesce(p_observacao, ''), atualizada_em = now()
   where id = p_escala
  returning * into v_escala;

  if v_atual.situacao = 'publicada' and (v_atual.data <> p_data or v_atual.horario <> p_horario) then
    delete from public.respostas_escala where escala_id = p_escala;
    perform public.encerrar_pedidos_pendentes(p_escala);
  end if;
  return v_escala;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.alertas_para_vaga(p_escala uuid, p_perfil uuid, p_funcao uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_escala public.escalas;
  v_alertas jsonb := '[]'::jsonb;
  v_outra record;
  v_funcao text;
  v_ja_na_escala boolean;
  v_disponibilidade text;
begin
  select * into v_escala from public.escalas where id = p_escala;

  v_ja_na_escala := exists (
    select 1 from public.vagas_escala v where v.escala_id = p_escala and v.perfil_id = p_perfil
  );

  if not v_ja_na_escala then
    for v_outra in
      select distinct m.nome as ministerio, e.evento, e.horario
        from public.escalas e
        join public.ministerios m on m.id = e.ministerio_id
        join public.vagas_escala v on v.escala_id = e.id and v.perfil_id = p_perfil
        join public.respostas_escala r on r.escala_id = e.id and r.perfil_id = p_perfil and r.resposta = 'confirmado'
       where e.ministerio_id <> v_escala.ministerio_id
         and e.data = v_escala.data
         and e.situacao = 'publicada'
         -- 031: entre duas escalas de culto, os alertas abaixo (mesmo culto ou outro culto) é que valem.
         and (v_escala.ocorrencia_id is null or e.ocorrencia_id is null)
       order by e.horario, m.nome, e.evento
    loop
      v_alertas := v_alertas || jsonb_build_array(jsonb_build_object(
        'tipo', 'outro_ministerio',
        'ministerio', v_outra.ministerio,
        'evento', v_outra.evento,
        'horario', to_char(v_outra.horario, 'HH24:MI')
      ));
    end loop;
  end if;

  if not v_ja_na_escala and v_escala.ocorrencia_id is not null then
    for v_outra in
      select distinct m.nome as ministerio, e.evento, e.horario, e.ocorrencia_id = v_escala.ocorrencia_id as mesmo_culto
        from public.escalas e
        join public.ministerios m on m.id = e.ministerio_id
        join public.vagas_escala v on v.escala_id = e.id and v.perfil_id = p_perfil
       where e.id <> p_escala
         and e.data = v_escala.data
         and e.ocorrencia_id is not null
         and (e.ocorrencia_id <> v_escala.ocorrencia_id or e.ministerio_id <> v_escala.ministerio_id)
         and e.situacao = 'publicada'
         and not exists (select 1 from public.respostas_escala r where r.escala_id = e.id and r.perfil_id = p_perfil and r.resposta = 'recusado')
       order by e.horario, m.nome, e.evento
    loop
      v_alertas := v_alertas || jsonb_build_array(jsonb_build_object(
        'tipo', case when v_outra.mesmo_culto then 'outra_equipe_no_culto' else 'outro_culto_no_dia' end,
        'ministerio', v_outra.ministerio,
        'evento', v_outra.evento,
        'horario', to_char(v_outra.horario, 'HH24:MI')
      ));
    end loop;
  end if;

  if not exists (
    select 1 from public.aptidoes a where a.funcao_id = p_funcao and a.perfil_id = p_perfil
  ) then
    select nome into v_funcao from public.funcoes_ministerio where id = p_funcao;
    v_alertas := v_alertas || jsonb_build_array(jsonb_build_object('tipo', 'sem_aptidao', 'funcao', v_funcao));
  end if;

  if not v_ja_na_escala then
    v_disponibilidade := public.situacao_disponibilidade(v_escala.ministerio_id, v_escala.data, p_perfil, v_escala.ocorrencia_id);
    if v_disponibilidade in ('indisponivel', 'sem_resposta') then
      v_alertas := v_alertas || jsonb_build_array(jsonb_build_object(
        'tipo', 'sem_disponibilidade', 'resposta', v_disponibilidade));
    end if;
  end if;

  return v_alertas;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.salvar_vaga(p_escala uuid, p_vaga uuid, p_funcao uuid, p_rotulo text, p_perfil uuid, p_ciente boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_escala public.escalas;
  v_antiga public.vagas_escala;
  v_vaga public.vagas_escala;
  v_rotulo text := btrim(coalesce(p_rotulo, ''));
  v_funcao uuid;
  v_mudou_funcao boolean;
  v_mudou_pessoa boolean;
  v_alertas jsonb := '[]'::jsonb;
begin
  v_escala := public.exigir_gestor_escala(p_escala);
  perform public.exigir_escala_editavel(v_escala);

  if char_length(v_rotulo) > 40 then
    raise exception 'evento_invalido';
  end if;

  if p_vaga is null then
    if (select count(*) from public.vagas_escala where escala_id = p_escala) >= 50 then
      raise exception 'limite_vagas';
    end if;
    v_funcao := p_funcao;
    v_mudou_funcao := true;
    v_mudou_pessoa := p_perfil is not null;
  else
    select * into v_antiga from public.vagas_escala where id = p_vaga and escala_id = p_escala for update;
    if not found then
      raise exception 'nao_encontrado';
    end if;
    v_funcao := coalesce(p_funcao, v_antiga.funcao_id);
    v_mudou_funcao := v_funcao <> v_antiga.funcao_id;
    v_mudou_pessoa := p_perfil is distinct from v_antiga.perfil_id;
  end if;

  -- Vaga nova (ou troca de função) só com função ATIVA deste ministério (FR-003). Uma vaga que já
  -- existe com função depois desativada continua editável, desde que a função não mude.
  if v_mudou_funcao and not exists (
    select 1 from public.funcoes_ministerio f
     where f.id = v_funcao and f.ministerio_id = v_escala.ministerio_id and f.ativa
  ) then
    raise exception 'funcao_invalida';
  end if;

  -- Só participantes do ministério, com conta aprovada, podem ser escalados (FR-009).
  if v_mudou_pessoa and p_perfil is not null and not exists (
    select 1
      from public.participacoes_ministerio pm
      join public.perfis p on p.id = pm.perfil_id and p.situacao = 'aprovado'
     where pm.ministerio_id = v_escala.ministerio_id and pm.perfil_id = p_perfil
  ) then
    raise exception 'nao_participante';
  end if;

  if p_perfil is not null and (v_mudou_pessoa or v_mudou_funcao) then
    v_alertas := public.alertas_para_vaga(p_escala, p_perfil, v_funcao);
    if public.alertas_pedem_ciencia(v_alertas) and not coalesce(p_ciente, false) then
      return jsonb_build_object('salvo', false, 'alertas', v_alertas);
    end if;
  end if;

  if p_vaga is null then
    insert into public.vagas_escala (escala_id, funcao_id, rotulo, perfil_id, ordem)
    values (
      p_escala, v_funcao, v_rotulo, p_perfil,
      coalesce((select max(ordem) from public.vagas_escala where escala_id = p_escala), 0) + 1
    )
    returning * into v_vaga;
  else
    update public.vagas_escala
       set funcao_id = v_funcao, rotulo = v_rotulo, perfil_id = p_perfil
     where id = p_vaga
    returning * into v_vaga;

    if v_mudou_pessoa then
      perform public.encerrar_pedidos_pendentes(p_escala, p_vaga);
      if v_antiga.perfil_id is not null then
        perform public.soltar_pessoa_da_escala(p_escala, v_antiga.perfil_id);
      end if;
    end if;
  end if;

  update public.escalas set atualizada_em = now() where id = p_escala;
  return jsonb_build_object('salvo', true, 'alertas', v_alertas, 'vaga', to_jsonb(v_vaga));
end;
$function$
;

CREATE OR REPLACE FUNCTION public.decidir_troca_lider(p_pedido uuid, p_aprova boolean, p_ciente boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_pedido public.pedidos_troca;
  v_escala public.escalas;
  v_vaga public.vagas_escala;
  v_alertas jsonb := '[]'::jsonb;
begin
  if auth.uid() is null then
    raise exception 'sem_permissao';
  end if;
  if p_aprova is null then
    raise exception 'transicao_invalida';
  end if;

  select * into v_pedido from public.pedidos_troca where id = p_pedido;
  if not found then
    raise exception using message =
      case when coalesce(public.papel_aprovado_atual() = 'administrador', false)
           then 'nao_encontrado' else 'sem_permissao' end;
  end if;

  -- Confere que é gestor do ministério (antes da trava) e trava a escala.
  v_escala := public.exigir_gestor_escala(v_pedido.escala_id);
  select * into v_pedido from public.pedidos_troca where id = p_pedido for update;
  if v_pedido.situacao <> 'aguardando_lider' then
    raise exception 'conflito_troca';
  end if;
  perform public.exigir_escala_aberta_para_troca(v_escala);

  if not p_aprova then
    update public.pedidos_troca
       set situacao = 'recusado_lider', decidido_por = auth.uid(), decidido_em = now()
     where id = p_pedido returning * into v_pedido;
    return jsonb_build_object('decidido', true, 'alertas', v_alertas, 'pedido', to_jsonb(v_pedido));
  end if;

  select * into v_vaga from public.vagas_escala where id = v_pedido.vaga_id for update;
  if not found or v_vaga.perfil_id is distinct from v_pedido.solicitante_id then
    raise exception 'conflito_troca';  -- a vaga mudou: o pedido deveria ter perdido efeito
  end if;
  if not public.eh_participante_aprovado(v_escala.ministerio_id, v_pedido.indicada_id) then
    raise exception 'troca_invalida';
  end if;
  if exists (select 1 from public.vagas_escala v where v.escala_id = v_escala.id and v.perfil_id = v_pedido.indicada_id) then
    raise exception 'ja_escalada';
  end if;

  v_alertas := public.alertas_para_vaga(v_escala.id, v_pedido.indicada_id, v_vaga.funcao_id);
  if public.alertas_pedem_ciencia(v_alertas) and not coalesce(p_ciente, false) then
    return jsonb_build_object('decidido', false, 'alertas', v_alertas);
  end if;

  -- A troca em si (tudo na mesma transação).
  update public.vagas_escala set perfil_id = v_pedido.indicada_id where id = v_vaga.id;

  insert into public.respostas_escala (escala_id, perfil_id, resposta, motivo)
  values (v_escala.id, v_pedido.indicada_id, 'confirmado', '')
  on conflict (escala_id, perfil_id)
  do update set resposta = 'confirmado', motivo = '', respondida_em = now();

  perform public.soltar_pessoa_da_escala(v_escala.id, v_pedido.solicitante_id);

  update public.pedidos_troca
     set situacao = 'aprovado', decidido_por = auth.uid(), decidido_em = now()
   where id = p_pedido returning * into v_pedido;

  -- Outros pedidos pendentes que dependiam de a indicada ainda não estar escalada perdem efeito.
  update public.pedidos_troca
     set situacao = 'sem_efeito', decidido_em = now()
   where escala_id = v_escala.id
     and id <> p_pedido
     and situacao in ('aguardando_indicada', 'aguardando_lider')
     and (indicada_id = v_pedido.indicada_id or vaga_id = v_vaga.id);

  update public.escalas set atualizada_em = now() where id = v_escala.id;
  return jsonb_build_object('decidido', true, 'alertas', v_alertas, 'pedido', to_jsonb(v_pedido));
end;
$function$
;

CREATE OR REPLACE FUNCTION public.contar_pendencias_escala()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_sem_resposta integer := 0;
  v_recebidas integer := 0;
  v_a_aprovar integer := 0;
begin
  if v_uid is not null and public.papel_aprovado_atual() is not null then
    select count(*)::integer into v_sem_resposta
      from public.escalas e
     where e.situacao = 'publicada'
       and public.agora_sp() < public.inicio_da_escala(e.data, e.horario)
       and not public.culto_cancelado(e.ocorrencia_id)
       and exists (select 1 from public.vagas_escala v where v.escala_id = e.id and v.perfil_id = v_uid)
       and not exists (select 1 from public.respostas_escala r where r.escala_id = e.id and r.perfil_id = v_uid);

    select count(*) filter (where t.situacao = 'aguardando_indicada' and t.indicada_id = v_uid),
           count(*) filter (where t.situacao = 'aguardando_lider' and public.eh_gestor_de(e.ministerio_id))
      into v_recebidas, v_a_aprovar
      from public.pedidos_troca t
      join public.escalas e on e.id = t.escala_id
     where t.situacao in ('aguardando_indicada', 'aguardando_lider')
       and e.situacao = 'publicada'
       and public.agora_sp() < public.inicio_da_escala(e.data, e.horario);
  end if;
  return jsonb_build_object('sem_resposta', v_sem_resposta, 'trocas_recebidas', v_recebidas, 'trocas_para_aprovar', v_a_aprovar);
end;
$function$
;

CREATE OR REPLACE FUNCTION public.gerar_lembretes(p_agora timestamp with time zone DEFAULT now())
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_local timestamp := p_agora at time zone 'America/Sao_Paulo';
  v_hoje  date := v_local::date;
  v_hora  integer := extract(hour from v_local);
  v_total integer := 0;
  v_id    uuid;
  r       record;
begin
  if v_hora < 8 or v_hora >= 10 then
    return 0;
  end if;

  -- Véspera, para quem está na escala publicada, ainda participa do ministério, não recusou e escolheu esse lembrete.
  for r in
    select e as escala, v.perfil_id
      from public.escalas e
      join (select distinct escala_id, perfil_id from public.vagas_escala where perfil_id is not null) v on v.escala_id = e.id
     where e.situacao = 'publicada' and e.data = v_hoje + 1 and not public.culto_cancelado(e.ocorrencia_id)
       and exists (select 1 from public.participacoes_ministerio pm where pm.ministerio_id = e.ministerio_id and pm.perfil_id = v.perfil_id)
       and not exists (select 1 from public.respostas_escala re where re.escala_id = e.id and re.perfil_id = v.perfil_id and re.resposta = 'recusado')
       and coalesce((select c.lembrete_escala from public.configuracoes_notificacao c where c.perfil_id = v.perfil_id), 'ambos') in ('vespera', 'ambos')
  loop
    v_id := public.criar_notificacao(p_perfil => r.perfil_id, p_tipo => 'lembrete_escala_vespera', p_dados => public.notificacoes_dados_escala(r.escala), p_link => '/minhas-escalas',
                               p_chave => 'lembrete-vespera:' || (r.escala).id || ':' || (r.escala).data || 'T' || to_char((r.escala).horario, 'HH24:MI'),
                               p_ministerio => (r.escala).ministerio_id, p_escala => (r.escala).id);
    if v_id is not null then v_total := v_total + 1; end if;
  end loop;

  -- Três dias antes, só para quem ainda não respondeu.
  for r in
    select e as escala, v.perfil_id
      from public.escalas e
      join (select distinct escala_id, perfil_id from public.vagas_escala where perfil_id is not null) v on v.escala_id = e.id
     where e.situacao = 'publicada' and e.data = v_hoje + 3 and not public.culto_cancelado(e.ocorrencia_id)
       and exists (select 1 from public.participacoes_ministerio pm where pm.ministerio_id = e.ministerio_id and pm.perfil_id = v.perfil_id)
       and not exists (select 1 from public.respostas_escala re where re.escala_id = e.id and re.perfil_id = v.perfil_id)
       and coalesce((select c.lembrete_escala from public.configuracoes_notificacao c where c.perfil_id = v.perfil_id), 'ambos') in ('tres_dias', 'ambos')
  loop
    v_id := public.criar_notificacao(p_perfil => r.perfil_id, p_tipo => 'lembrete_escala_resposta', p_dados => public.notificacoes_dados_escala(r.escala), p_link => '/minhas-escalas',
                               p_chave => 'lembrete-resposta:' || (r.escala).id || ':' || (r.escala).data || 'T' || to_char((r.escala).horario, 'HH24:MI'),
                               p_ministerio => (r.escala).ministerio_id, p_escala => (r.escala).id);
    if v_id is not null then v_total := v_total + 1; end if;
  end loop;

  -- Consulta aberta com prazo: dois dias antes, só para participantes que não responderam a nenhuma data.
  for r in
    select c.id as consulta, c.titulo, c.prazo, c.ministerio_id, p.perfil_id
      from public.consultas_disponibilidade c
      cross join lateral public.participantes_do_ministerio(c.ministerio_id) as p(perfil_id)
     where not c.fechada and c.prazo = v_hoje + 2
       and not exists (select 1 from public.respostas_disponibilidade rd join public.datas_consulta dc on dc.id = rd.data_id
                        where dc.consulta_id = c.id and rd.perfil_id = p.perfil_id)
  loop
    v_id := public.criar_notificacao(p_perfil => r.perfil_id, p_tipo => 'lembrete_consulta_prazo',
                               p_dados => jsonb_build_object('titulo', r.titulo, 'ministerio', (select m.nome from public.ministerios m where m.id = r.ministerio_id)),
                               p_link => '/disponibilidade/' || r.consulta, p_chave => 'lembrete-prazo:' || r.consulta || ':' || r.prazo,
                               p_ministerio => r.ministerio_id, p_consulta => r.consulta);
    if v_id is not null then v_total := v_total + 1; end if;
  end loop;

  return v_total;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.salvar_geracao(p_ministerio uuid, p_consulta uuid, p_resultado jsonb, p_versao text, p_versao_regras uuid, p_substituir boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_inicio date;
  v_fim date;
  v_evento text;
  v_horario time;
  v_escala jsonb;
  v_vaga jsonb;
  v_data date;
  v_datas date[] := '{}';
  v_publicadas date[] := '{}';
  v_com_rascunho date[] := '{}';
  v_criar date[] := '{}';
  v_ids uuid[] := '{}';
  v_nova uuid;
  v_ordem integer;
  v_pessoa uuid;
  v_funcao uuid;
  v_limitacao jsonb;
  v_i integer := 0;
  v_cultos uuid[];
  v_culto uuid;
  v_hora_culto time;
  v_varios date[] := '{}';
begin
  -- Histórico (029): a geração inteira vira UM registro; nada é registrado linha a linha (escalas, vagas, limitações).
  perform public.historico_lote_iniciar('geracao');
  perform public.exigir_gestor_ministerio(p_ministerio);
  perform public.exigir_ministerio_com_regras(p_ministerio);
  -- Trava o ministério: duas gerações simultâneas acontecem uma depois da outra, nunca misturadas.
  perform 1 from public.ministerios where id = p_ministerio for update;

  -- As regras vigentes ainda são as que o app usou para gerar? Se alguém publicou uma versão enquanto o
  -- líder gerava, gravar registraria a versão NOVA para escalas feitas com a ANTIGA: nada é gravado.
  if p_versao_regras is distinct from public.versao_vigente_id(p_ministerio) then
    raise exception 'regras_desatualizadas';
  end if;

  if p_resultado is null or jsonb_typeof(p_resultado -> 'escalas') <> 'array'
     or coalesce(p_resultado ->> 'mes', '') = '' then
    raise exception 'geracao_mes_invalido';
  end if;
  v_inicio := date_trunc('month', (p_resultado ->> 'mes')::date::timestamp)::date;
  v_fim := (date_trunc('month', v_inicio::timestamp) + interval '1 month')::date;

  -- O retrato lido pelo motor ainda é o atual? Se alguma escala do mês mudou, nada é gravado.
  if p_versao is distinct from public.versao_das_escalas_do_mes(p_ministerio, v_inicio) then
    raise exception 'geracao_dados_desatualizados';
  end if;

  v_evento := public.validar_dados_escala(p_resultado ->> 'evento', v_inicio, (p_resultado ->> 'horario')::time, '');
  v_horario := (p_resultado ->> 'horario')::time;

  -- Validação de cada escala do resultado
  for v_escala in select * from jsonb_array_elements(p_resultado -> 'escalas') loop
    v_data := (v_escala ->> 'data')::date;
    if v_data < public.hoje_sp() or v_data < v_inicio or v_data >= v_fim or v_data = any (v_datas)
       or not exists (
         select 1 from public.datas_consulta d
          where d.consulta_id = p_consulta and d.ministerio_id = p_ministerio and d.data = v_data)
       or jsonb_typeof(v_escala -> 'vagas') <> 'array' or jsonb_array_length(v_escala -> 'vagas') > 50 then
      raise exception 'geracao_mes_invalido';
    end if;
    v_datas := v_datas || v_data;
    for v_vaga in select * from jsonb_array_elements(v_escala -> 'vagas') loop
      v_funcao := (v_vaga ->> 'funcao_id')::uuid;
      v_pessoa := nullif(v_vaga ->> 'perfil_id', '')::uuid;
      if not exists (select 1 from public.funcoes_ministerio f where f.id = v_funcao and f.ministerio_id = p_ministerio and f.ativa)
         or (v_pessoa is not null and not public.eh_participante_aprovado(p_ministerio, v_pessoa)) then
        raise exception 'geracao_mes_invalido';
      end if;
    end loop;
  end loop;

  -- Separa as datas: publicada (puladas), com rascunho (precisa de confirmação) e livres
  foreach v_data in array v_datas loop
    if exists (select 1 from public.escalas e where e.ministerio_id = p_ministerio and e.data = v_data and e.situacao = 'publicada') then
      v_publicadas := v_publicadas || v_data;
    else
      v_criar := v_criar || v_data;
      if exists (select 1 from public.escalas e where e.ministerio_id = p_ministerio and e.data = v_data and e.situacao = 'rascunho') then
        v_com_rascunho := v_com_rascunho || v_data;
      end if;
    end if;
  end loop;

  if cardinality(v_com_rascunho) > 0 and not coalesce(p_substituir, false) then
    return jsonb_build_object(
      'salva', false, 'confirmacao_necessaria', true,
      'datas_com_rascunho', to_jsonb(v_com_rascunho), 'datas_publicadas', to_jsonb(v_publicadas));
  end if;

  -- Rascunho nunca foi visto por participantes, não tem respostas nem pedidos de troca: é apagado
  -- (e não cancelado) para não deixar lixo no histórico do mês.
  delete from public.escalas e
   where e.ministerio_id = p_ministerio and e.situacao = 'rascunho' and e.data = any (v_com_rascunho);

  for v_escala in select * from jsonb_array_elements(p_resultado -> 'escalas') loop
    v_data := (v_escala ->> 'data')::date;
    continue when not (v_data = any (v_criar));
    -- 031: um só culto no dia → a escala nasce ligada, com o horário dele; mais de um → o líder escolhe depois.
    select array_agg(o.id) into v_cultos
      from public.ocorrencias_evento o
      join public.eventos ev on ev.id = o.evento_id and ev.tipo = 'culto'
     where o.data = v_data and not o.cancelada and o.hora_inicio is not null;
    v_culto := null;
    v_hora_culto := null;
    if cardinality(v_cultos) = 1 then
      v_culto := v_cultos[1];
      select hora_inicio into v_hora_culto from public.ocorrencias_evento where id = v_culto;
    elsif cardinality(v_cultos) > 1 then
      v_varios := v_varios || v_data;
    end if;
    insert into public.escalas (ministerio_id, evento, data, horario, observacao, situacao, criada_por, ocorrencia_id)
    values (p_ministerio, v_evento, v_data, coalesce(v_hora_culto, v_horario), '', 'rascunho', auth.uid(), v_culto)
    returning id into v_nova;
    v_ids := v_ids || v_nova;
    v_ordem := 0;
    for v_vaga in select * from jsonb_array_elements(v_escala -> 'vagas') loop
      v_ordem := v_ordem + 1;
      insert into public.vagas_escala (escala_id, funcao_id, rotulo, perfil_id, ordem)
      values (v_nova, (v_vaga ->> 'funcao_id')::uuid, coalesce(v_vaga ->> 'rotulo', ''),
              nullif(v_vaga ->> 'perfil_id', '')::uuid, v_ordem);
    end loop;
  end loop;

  -- Só a última geração é guardada: a anterior e as limitações dela saem (cascata).
  delete from public.geracoes_escala where ministerio_id = p_ministerio;
  insert into public.geracoes_escala (ministerio_id, consulta_id, mes, datas, evento, horario, ministros, resumo, gerada_por, versao_regras_id)
  values (p_ministerio, p_consulta, v_inicio, v_criar, v_evento, v_horario,
          coalesce(p_resultado -> 'ministros', '[]'::jsonb), coalesce(p_resultado -> 'resumo', '{}'::jsonb), auth.uid(), p_versao_regras);

  for v_limitacao in select * from jsonb_array_elements(coalesce(p_resultado -> 'limitacoes', '[]'::jsonb)) loop
    v_i := v_i + 1;
    insert into public.limitacoes_geracao (ministerio_id, data, vaga, regra, motivo, gravidade, ordem)
    values (p_ministerio, (v_limitacao ->> 'data')::date, nullif(v_limitacao ->> 'vaga', ''), nullif(v_limitacao ->> 'regra', ''),
            v_limitacao ->> 'motivo', coalesce(v_limitacao ->> 'gravidade', 'limitacao'), v_i);
  end loop;

  perform public.historico_lote_resumir(
    'louvor', 'gerou', 'geracao', p_ministerio::text, to_char(v_inicio, 'MM/YYYY'), p_ministerio,
    jsonb_build_object(
      'mes', v_inicio, 'escalas', cardinality(v_ids),
      'vagas', (select coalesce(sum(jsonb_array_length(e -> 'vagas')), 0) from jsonb_array_elements(p_resultado -> 'escalas') e
                 where (e ->> 'data')::date = any (v_criar)),
      'puladas', cardinality(v_publicadas)));

  return jsonb_build_object(
    'salva', true, 'escalas_criadas', cardinality(v_ids),
    'datas_puladas', to_jsonb(v_publicadas), 'escalas', to_jsonb(v_ids),
    'datas_com_varios_cultos', to_jsonb(v_varios));
exception
  -- Qualquer dado malformado do resultado (data, uuid, hora ou limitação inválida) vira o mesmo erro
  -- do contrato, e a função inteira é desfeita.
  when invalid_text_representation or invalid_datetime_format or datetime_field_overflow
       or not_null_violation or check_violation or foreign_key_violation then
    raise exception 'geracao_mes_invalido';
end;
$function$
;
