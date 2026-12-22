-- Feature 031: consultas de disponibilidade por culto (FR-021 a FR-023). A data ligada a um culto leva a data e um rótulo "19h00 · Culto", que as telas já mostram.

create function public.rotulo_do_culto(p_hora time, p_titulo text, p_cancelado boolean)
returns text language sql immutable set search_path = ''
as $$
  select left(concat_ws(' · ', case when p_cancelado then 'Cancelado' end, to_char(p_hora, 'HH24"h"MI'), p_titulo), 40);
$$;
revoke execute on function public.rotulo_do_culto(time, text, boolean) from public, anon, authenticated;

-- Mesma função de antes (datas avulsas) que também aceita {"ocorrencia_id": "..."}: aí a data e o rótulo vêm do culto.
create or replace function public.inserir_datas_consulta(p_consulta uuid, p_ministerio uuid, p_datas jsonb)
returns setof public.datas_consulta
language plpgsql security definer set search_path = public
as $$
declare
  v_item jsonb;
  v_data date;
  v_rotulo text;
  v_culto uuid;
  v_titulo text;
  v_nova public.datas_consulta;
begin
  -- Duas consultas do mesmo ministério gravadas ao mesmo tempo não podem criar "avulsa" e "culto" no mesmo dia.
  perform pg_advisory_xact_lock(hashtextextended('datas_consulta:' || p_ministerio, 0));
  for v_item in select * from jsonb_array_elements(p_datas) loop
    if jsonb_typeof(v_item) <> 'object' then
      raise exception 'consulta_invalida';
    end if;
    v_culto := null;
    if nullif(v_item ->> 'ocorrencia_id', '') is not null then
      begin
        v_culto := (v_item ->> 'ocorrencia_id')::uuid;
      exception when others then
        raise exception 'consulta_invalida';
      end;
      select o.data, public.rotulo_do_culto(o.hora_inicio, e.titulo, false) into v_data, v_rotulo
        from public.ocorrencias_evento o join public.eventos e on e.id = o.evento_id and e.tipo = 'culto'
       where o.id = v_culto and not o.cancelada;
      if not found then
        raise exception 'culto_invalido';
      end if;
    else
      if jsonb_typeof(v_item -> 'data') is distinct from 'string' then
        raise exception 'consulta_invalida';
      end if;
      begin
        v_data := (v_item ->> 'data')::date;
      exception when others then
        raise exception 'consulta_invalida';
      end;
      v_rotulo := btrim(coalesce(v_item ->> 'rotulo', ''));
      if char_length(v_rotulo) > 40 then
        raise exception 'consulta_invalida';
      end if;
    end if;
    if v_data < public.hoje_sp() then
      raise exception 'data_passada';
    end if;

    -- A mesma data avulsa, o mesmo culto, ou avulsa e culto no mesmo dia: duplicada.
    select c.titulo into v_titulo
      from public.datas_consulta d join public.consultas_disponibilidade c on c.id = d.consulta_id
     where d.ministerio_id = p_ministerio
       and (d.ocorrencia_id = v_culto or (d.data = v_data and (v_culto is null or not d.de_culto)))
     limit 1;
    if found then
      raise exception using message = 'data_duplicada', detail = coalesce(v_titulo, '');
    end if;

    begin
      insert into public.datas_consulta (consulta_id, ministerio_id, data, rotulo, ocorrencia_id, de_culto)
      values (p_consulta, p_ministerio, v_data, coalesce(v_rotulo, ''), v_culto, v_culto is not null)
      returning * into v_nova;
    exception when unique_violation then
      raise exception using message = 'data_duplicada', detail = '';
    end;
    return next v_nova;
  end loop;
end;
$$;

-- O culto mudou (data, horário, cancelamento ou título): a data da consulta acompanha. Data nova = respostas descartadas (eram sobre outro dia).
create function public.atualizar_datas_de_culto(p_ocorrencia uuid)
returns void language plpgsql security definer set search_path = public
as $$
declare
  v_culto record;
  v_data record;
begin
  select o.data, public.rotulo_do_culto(o.hora_inicio, e.titulo, o.cancelada) as rotulo into v_culto
    from public.ocorrencias_evento o join public.eventos e on e.id = o.evento_id
   where o.id = p_ocorrencia;
  for v_data in select * from public.datas_consulta d where d.ocorrencia_id = p_ocorrencia and d.data >= public.hoje_sp() for update loop
    if v_data.data <> v_culto.data then
      delete from public.respostas_disponibilidade where data_id = v_data.id;
    end if;
    update public.datas_consulta set data = v_culto.data, rotulo = v_culto.rotulo
     where id = v_data.id and (data, rotulo) is distinct from (v_culto.data, v_culto.rotulo);
  end loop;
end;
$$;

create function public.culto_mudou_nas_consultas()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if tg_table_name = 'eventos' then
    perform public.atualizar_datas_de_culto(o.id) from public.ocorrencias_evento o where o.evento_id = new.id;
  else
    perform public.atualizar_datas_de_culto(new.id);
  end if;
  return null;
end;
$$;
create trigger culto_mudou_nas_consultas
  after update of data, hora_inicio, cancelada on public.ocorrencias_evento
  for each row when ((old.data, old.hora_inicio, old.cancelada) is distinct from (new.data, new.hora_inicio, new.cancelada))
  execute function public.culto_mudou_nas_consultas();
create trigger culto_mudou_de_titulo
  after update of titulo on public.eventos
  for each row when (old.titulo is distinct from new.titulo and new.tipo = 'culto')
  execute function public.culto_mudou_nas_consultas();

revoke execute on function public.atualizar_datas_de_culto(uuid), public.culto_mudou_nas_consultas() from public, anon, authenticated;

-- A resposta que vale para uma escala: a do culto dela; sem culto, a da data (se só houver uma).
drop function public.situacao_disponibilidade(uuid, date, uuid);
create function public.situacao_disponibilidade(p_ministerio uuid, p_data date, p_perfil uuid, p_ocorrencia uuid default null)
returns text language sql stable security definer set search_path = public
as $$
  select case when r.resposta is null then 'sem_resposta' else r.resposta::text end
    from public.datas_consulta d
    left join public.respostas_disponibilidade r on r.data_id = d.id and r.perfil_id = p_perfil
   where d.ministerio_id = p_ministerio
     and (d.ocorrencia_id = p_ocorrencia
          or (d.data = p_data
              and (not d.de_culto
                   or (p_ocorrencia is null
                       and (select count(*) from public.datas_consulta x where x.ministerio_id = p_ministerio and x.data = p_data) = 1))))
   order by d.de_culto desc
   limit 1;
$$;
revoke execute on function public.situacao_disponibilidade(uuid, date, uuid, uuid) from public, anon, authenticated;

create or replace function public.disponibilidade_da_escala(p_escala uuid)
returns table (perfil_id uuid, resposta text)
language plpgsql stable security definer set search_path = public
as $$
#variable_conflict use_column
declare
  v_escala public.escalas;
begin
  if auth.uid() is null then
    return;
  end if;
  select * into v_escala from public.escalas where id = p_escala;
  if not found or not public.eh_gestor_de(v_escala.ministerio_id) then
    return;
  end if;
  return query
    select q.id, q.resposta
      from (
        select p.id, public.situacao_disponibilidade(v_escala.ministerio_id, v_escala.data, p.id, v_escala.ocorrencia_id) as resposta
          from public.participacoes_ministerio pm
          join public.perfis p on p.id = pm.perfil_id and p.situacao = 'aprovado'
         where pm.ministerio_id = v_escala.ministerio_id
      ) q
     where q.resposta is not null;
end;
$$;

-- ---- Leitura do Louvor: versão vigente, com uma data por dia (031) ----

CREATE OR REPLACE FUNCTION public.ler_dados_louvor(p_ministerio uuid, p_mes date)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_inicio date := date_trunc('month', p_mes::timestamp)::date;
  v_fim date := (date_trunc('month', p_mes::timestamp) + interval '1 month')::date;
  v_ministerio public.ministerios;
  v_versao uuid;
begin
  if auth.uid() is null or not public.eh_gestor_de(p_ministerio) then
    return null;
  end if;
  perform public.exigir_ministerio_com_regras(p_ministerio);
  select * into v_ministerio from public.ministerios where id = p_ministerio;
  v_versao := public.versao_vigente_id(p_ministerio);

  return jsonb_build_object(
    'ministerio', jsonb_build_object('id', v_ministerio.id, 'nome', v_ministerio.nome, 'ativo', v_ministerio.ativo),
    'mes', v_inicio,
    'hoje', public.hoje_sp(),
    'regras', coalesce((
      select jsonb_agg(jsonb_build_object('codigo', r.codigo, 'tipo', r.tipo, 'classificacao', r.classificacao, 'parametros', r.parametros)
                       order by r.ordem, r.codigo)
        from public.regras_ministerio r where r.versao_id = v_versao and r.ativa), '[]'::jsonb),
    -- Qual versão das regras gerou o retrato: a geração a registra e recusa gravar se ela mudou (006).
    'versao_regras', (
      select jsonb_build_object('id', v.id, 'numero', v.numero, 'publicada_em', v.publicada_em)
        from public.versoes_regras v where v.id = v_versao),
    -- Todas as funções (inclusive as desativadas): vagas e aptidões antigas ainda citam o nome delas.
    'funcoes', coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'nome', f.nome, 'ativa', f.ativa) order by f.nome, f.id)
        from public.funcoes_ministerio f where f.ministerio_id = p_ministerio), '[]'::jsonb),
    'pessoas', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', p.id, 'nome', p.nome, 'sexo', s.sexo,
          'aptidoes', coalesce((
            select jsonb_agg(jsonb_build_object('funcao_id', a.funcao_id, 'tipo', a.tipo) order by a.funcao_id)
              from public.aptidoes a
              join public.funcoes_ministerio f on f.id = a.funcao_id and f.ministerio_id = p_ministerio
             where a.perfil_id = p.id), '[]'::jsonb))
        order by p.nome, p.id)
        from public.participacoes_ministerio pm
        join public.perfis p on p.id = pm.perfil_id and p.situacao = 'aprovado'
        left join public.dados_pessoais s on s.perfil_id = p.id
       where pm.ministerio_id = p_ministerio), '[]'::jsonb),
    'grupos', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', g.id, 'nome', g.nome,
          'integrantes', coalesce((
            select jsonb_agg(ig.perfil_id order by ig.perfil_id)
              from public.integrantes_grupo ig
             where ig.grupo_id = g.id and public.eh_participante_aprovado(p_ministerio, ig.perfil_id)), '[]'::jsonb))
        order by g.id)
        from public.grupos_familiares g where g.ministerio_id = p_ministerio), '[]'::jsonb),
    'dependencias', coalesce((
      select jsonb_agg(jsonb_build_object('dependente_id', d.dependente_id, 'requerida_id', d.requerida_id)
                       order by d.dependente_id, d.requerida_id)
        from public.dependencias_pessoas d
       where d.ministerio_id = p_ministerio
         and public.eh_participante_aprovado(p_ministerio, d.dependente_id)
         and public.eh_participante_aprovado(p_ministerio, d.requerida_id)), '[]'::jsonb),
    'excecoes', coalesce((
      select jsonb_agg(jsonb_build_object('pessoa_id', e.perfil_id, 'funcao_a', e.funcao_a, 'funcao_b', e.funcao_b)
                       order by e.perfil_id, e.funcao_a, e.funcao_b)
        from public.excecoes_acumulo e
       where e.ministerio_id = p_ministerio and public.eh_participante_aprovado(p_ministerio, e.perfil_id)), '[]'::jsonb),
    'restricoes_mes', coalesce((
      select jsonb_agg(jsonb_build_object(
          'tipo', r.tipo, 'pessoa_id', r.perfil_id, 'funcao_id', r.funcao_id, 'datas', to_jsonb(r.datas),
          'limite_preferido', r.limite_preferido, 'limite_maximo', r.limite_maximo)
        order by r.tipo, r.perfil_id, r.id)
        from public.restricoes_mes r where r.ministerio_id = p_ministerio and r.mes = v_inicio), '[]'::jsonb),
    -- Escalas do mês NÃO canceladas, com as vagas na ordem em que foram montadas.
    'escalas', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', e.id, 'data', e.data, 'situacao', e.situacao,
          'vagas', coalesce((
            select jsonb_agg(jsonb_build_object('id', v.id, 'funcao_id', v.funcao_id, 'rotulo', v.rotulo, 'pessoa_id', v.perfil_id)
                             order by v.ordem, v.id)
              from public.vagas_escala v where v.escala_id = e.id), '[]'::jsonb))
        order by e.data, e.id)
        from public.escalas e
       where e.ministerio_id = p_ministerio and e.situacao <> 'cancelada' and e.data >= v_inicio and e.data < v_fim), '[]'::jsonb),
    -- Todas as consultas com datas no mês; resposta = ausência de linha significa "sem resposta".
    'consultas', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', c.id, 'titulo', c.titulo, 'aberta', public.consulta_esta_aberta(c),
          'datas', (
            select jsonb_agg(jsonb_build_object(
                'data', d.data,
                'respostas', coalesce((
                  select jsonb_object_agg(r.perfil_id, r.resposta)
                    from public.respostas_disponibilidade r
                   where r.data_id = d.id and public.eh_participante_aprovado(p_ministerio, r.perfil_id)), '{}'::jsonb))
              order by d.data)
              from (select distinct on (x.data) x.id, x.data from public.datas_consulta x
                     where x.consulta_id = c.id and x.data >= v_inicio and x.data < v_fim order by x.data, x.rotulo, x.id) d))
        order by c.criada_em, c.id)
        from public.consultas_disponibilidade c
       where c.ministerio_id = p_ministerio
         and exists (select 1 from public.datas_consulta d where d.consulta_id = c.id and d.data >= v_inicio and d.data < v_fim)), '[]'::jsonb),
    'excecoes_do_lider', coalesce((
      select jsonb_agg(jsonb_build_object('escala_id', x.escala_id, 'pessoa_id', x.perfil_id, 'regra', x.regra)
                       order by x.escala_id, x.perfil_id, x.regra)
        from public.excecoes_do_lider x
        join public.escalas e on e.id = x.escala_id
       where x.ministerio_id = p_ministerio and e.data >= v_inicio and e.data < v_fim and e.situacao <> 'cancelada'), '[]'::jsonb),
    -- Para pré-preencher o formulário ao gerar de novo o MESMO mês (não vale para outros meses).
    'ultima_geracao', (
      select jsonb_build_object('mes', g.mes, 'ministros', g.ministros, 'evento', g.evento, 'horario', to_char(g.horario, 'HH24:MI'))
        from public.geracoes_escala g where g.ministerio_id = p_ministerio and g.mes = v_inicio),
    'versao', public.versao_das_escalas_do_mes(p_ministerio, v_inicio)
  );
end;
$function$
;
