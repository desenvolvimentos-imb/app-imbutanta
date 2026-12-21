-- Monta uma resposta com campos explícitos. O bloco de edição é o único com identificadores de pessoas.
create function public.ler_folha_culto(p_ocorrencia uuid)
returns jsonb
language plpgsql stable security definer
set search_path = public
as $$
declare
  v_admin boolean;
  v_pessoa uuid := auth.uid();
  v_folha jsonb;
begin
  if not public.pode_ver_folha(p_ocorrencia) then
    return null;
  end if;
  v_admin := public.papel_aprovado_atual() = 'administrador';

  with escalas_publicadas as (
    select e.id, e.ministerio_id, mi.nome as ministerio, e.evento, e.data, e.horario
    from public.escalas e
    join public.ministerios mi on mi.id = e.ministerio_id
    where e.culto_ocorrencia_id = p_ocorrencia and e.situacao = 'publicada'
  ), pessoas_escaladas as (
    select distinct p.id, p.nome
    from escalas_publicadas e
    join public.vagas_escala v on v.escala_id = e.id
    join public.perfis p on p.id = v.perfil_id
  ), momentos as (
    select m.*, p.nome as nome_pessoa
    from public.momentos_culto m
    left join public.perfis p on p.id = m.responsavel_perfil_id
    where m.ocorrencia_id = p_ocorrencia
  )
  select jsonb_build_object(
    'culto', jsonb_build_object(
      'ocorrencia_id', o.id, 'titulo', ev.titulo, 'data', o.data, 'hora_inicio', o.hora_inicio,
      'hora_fim', o.hora_fim, 'dia_inteiro', o.dia_inteiro, 'local', coalesce(o.local, ev.local),
      'cancelada', o.cancelada, 'ministerio_nome', me.nome
    ),
    'papel', case when v_admin then 'administrador' else 'escalada' end,
    'escalas', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', e.id, 'ministerio_id', e.ministerio_id, 'ministerio', e.ministerio, 'evento', e.evento,
        'data', e.data, 'horario', e.horario,
        'divergente', e.data <> o.data or (not o.dia_inteiro and e.horario <> o.hora_inicio),
        'vagas', coalesce((
          select jsonb_agg(jsonb_build_object(
            'funcao', f.nome, 'rotulo', v.rotulo,
            'pessoa', case when p.id is not null then jsonb_build_object('nome', p.nome) end,
            'em_aberto', v.perfil_id is null, 'minha', v.perfil_id is not distinct from v_pessoa
          ) order by v.ordem, v.id)
          from public.vagas_escala v
          join public.funcoes_ministerio f on f.id = v.funcao_id
          left join public.perfis p on p.id = v.perfil_id
          where v.escala_id = e.id
        ), '[]'::jsonb)
      ) order by e.horario, e.ministerio, e.evento, e.id)
      from escalas_publicadas e
    ), '[]'::jsonb),
    'ordem', case when oc.situacao = 'publicada' or (v_admin and oc.ocorrencia_id is not null) then
      jsonb_build_object(
        'situacao', oc.situacao,
        'momentos', coalesce((
          select jsonb_agg(jsonb_build_object(
            'posicao', m.posicao, 'titulo', m.titulo, 'duracao_minutos', m.duracao_minutos, 'observacao', m.observacao,
            'responsavel', case
              when m.responsavel_perfil_id is not null then jsonb_build_object('tipo', 'pessoa', 'nome', m.nome_pessoa)
              when m.responsavel_texto is not null then jsonb_build_object('tipo', 'texto', 'nome', m.responsavel_texto)
            end,
            'meu', m.responsavel_perfil_id is not distinct from v_pessoa
          ) order by m.posicao)
          from momentos m
        ), '[]'::jsonb)
      )
    end,
    'ordem_publicada', coalesce(oc.situacao = 'publicada', false),
    'edicao', case when v_admin then jsonb_build_object(
      'versao', coalesce(oc.versao, 0),
      'momentos_ids', coalesce((select jsonb_agg(m.id order by m.posicao) from momentos m), '[]'::jsonb),
      'pessoas', coalesce((select jsonb_agg(to_jsonb(p) order by p.nome, p.id) from pessoas_escaladas p), '[]'::jsonb),
      'responsaveis', coalesce((
        select jsonb_agg(jsonb_build_object(
          'posicao', m.posicao, 'perfil_id', m.responsavel_perfil_id,
          'escalada', exists (select 1 from pessoas_escaladas p where p.id = m.responsavel_perfil_id)
        ) order by m.posicao)
        from momentos m
        where m.responsavel_perfil_id is not null
      ), '[]'::jsonb)
    ) end
  )
  into v_folha
  from public.ocorrencias_evento o
  join public.eventos ev on ev.id = o.evento_id
  left join public.ministerios me on me.id = ev.ministerio_id
  left join public.ordens_culto oc on oc.ocorrencia_id = o.id
  where o.id = p_ocorrencia;

  return v_folha;
end;
$$;

create function public.culto_da_escala(p_escala uuid)
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select jsonb_build_object(
    'ocorrencia_id', o.id, 'titulo', ev.titulo, 'data', o.data, 'hora_inicio', o.hora_inicio,
    'dia_inteiro', o.dia_inteiro, 'cancelado', o.cancelada,
    'divergente', e.data <> o.data or (not o.dia_inteiro and e.horario <> o.hora_inicio),
    'pode_ver_folha', public.pode_ver_folha(o.id)
  )
  from public.escalas e
  join public.ocorrencias_evento o on o.id = e.culto_ocorrencia_id
  join public.eventos ev on ev.id = o.evento_id
  where e.id = p_escala and ev.tipo = 'culto'
    and public.papel_aprovado_atual() is not null
    and public.ler_escala(e.id) is not null
$$;

create function public.divergencias_do_ministerio(p_ministerio uuid)
returns table (escala_id uuid, ocorrencia_id uuid, culto_cancelado boolean, divergente boolean)
language sql stable security definer
set search_path = public
as $$
  select e.id, o.id, o.cancelada, d.divergente
  from public.escalas e
  join public.ocorrencias_evento o on o.id = e.culto_ocorrencia_id
  join public.eventos ev on ev.id = o.evento_id
  cross join lateral (select e.data <> o.data or (not o.dia_inteiro and e.horario <> o.hora_inicio) as divergente) d
  where e.ministerio_id = p_ministerio and public.eh_gestor_de(p_ministerio)
    and ev.tipo = 'culto' and e.situacao <> 'cancelada' and e.data >= public.hoje_sp()
    and (o.cancelada or d.divergente)
  order by e.data, e.horario, e.id
$$;

create function public.cultos_das_minhas_escalas()
returns table (escala_id uuid, ocorrencia_id uuid, culto_cancelado boolean, divergente boolean)
language sql stable security definer
set search_path = public
as $$
  select e.id, o.id, o.cancelada, e.data <> o.data or (not o.dia_inteiro and e.horario <> o.hora_inicio)
  from public.escalas e
  join public.ocorrencias_evento o on o.id = e.culto_ocorrencia_id
  join public.eventos ev on ev.id = o.evento_id
  where e.situacao = 'publicada' and ev.tipo = 'culto' and public.papel_aprovado_atual() is not null
    and exists (select 1 from public.vagas_escala v where v.escala_id = e.id and v.perfil_id = auth.uid())
  order by e.data, e.horario, e.id
$$;

create function public.listar_cultos_para_escala(p_ministerio uuid)
returns table (ocorrencia_id uuid, titulo text, data date, hora_inicio time, dia_inteiro boolean)
language sql stable security definer
set search_path = public
as $$
  select o.id, ev.titulo, o.data, o.hora_inicio, o.dia_inteiro
  from public.ocorrencias_evento o
  join public.eventos ev on ev.id = o.evento_id
  where public.eh_gestor_de(p_ministerio) and ev.tipo = 'culto' and not o.cancelada
    and o.data between public.hoje_sp() and public.hoje_sp() + 90
  order by o.data, o.hora_inicio, o.id
  limit 30
$$;

create function public.listar_ordens_para_copiar()
returns table (ocorrencia_id uuid, titulo text, data date, momentos integer, situacao public.situacao_ordem_culto)
language sql stable security definer
set search_path = public
as $$
  select o.id, ev.titulo, o.data, count(m.id)::integer, oc.situacao
  from public.ordens_culto oc
  join public.ocorrencias_evento o on o.id = oc.ocorrencia_id
  join public.eventos ev on ev.id = o.evento_id
  join public.momentos_culto m on m.ocorrencia_id = oc.ocorrencia_id
  where public.papel_aprovado_atual() = 'administrador' and ev.tipo = 'culto'
  group by o.id, ev.id, oc.situacao
  order by o.data desc, o.hora_inicio desc, o.id
  limit 20
$$;

revoke execute on function public.ler_folha_culto(uuid), public.culto_da_escala(uuid),
  public.divergencias_do_ministerio(uuid), public.cultos_das_minhas_escalas(),
  public.listar_cultos_para_escala(uuid), public.listar_ordens_para_copiar()
from public, anon, authenticated, service_role;
grant execute on function public.ler_folha_culto(uuid), public.culto_da_escala(uuid),
  public.divergencias_do_ministerio(uuid), public.cultos_das_minhas_escalas(),
  public.listar_cultos_para_escala(uuid), public.listar_ordens_para_copiar()
to authenticated;
