-- 037 (ADR 0049): o mês do Louvor numa tela só.
--   1. Só escala de culto conta no mês: ensaio não soma participação, não faz a data ser pulada e não é apagado ao montar.
--   2. O mês inteiro numa leitura (`escalas_do_mes`), para quem gere e para quem participa.
--   3. Publicar o mês de uma vez.
--   4. Regra que vale ao salvar, com o histórico das versões preservado.

-- Escala de culto: ligada a um culto da agenda ou, sem ligação, com nome de culto ou vaga de ministro. "Ensaio" nunca é culto.
create or replace function public.escala_e_de_culto(p_escala uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select e.ocorrencia_id is not null
      or (e.evento !~* 'ensaio'
          and (e.evento ~* 'culto'
               or exists (select 1 from public.vagas_escala v join public.funcoes_ministerio f on f.id = v.funcao_id
                           where v.escala_id = e.id and lower(f.nome) = 'ministro de louvor')))
    from public.escalas e where e.id = p_escala;
$$;
revoke all on function public.escala_e_de_culto(uuid) from public, anon, authenticated;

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
          'id', e.id, 'data', e.data, 'situacao', e.situacao, 'de_culto', public.escala_e_de_culto(e.id),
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
$function$;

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
    if exists (select 1 from public.escalas e where e.ministerio_id = p_ministerio and e.data = v_data and e.situacao = 'publicada' and public.escala_e_de_culto(e.id)) then
      v_publicadas := v_publicadas || v_data;
    else
      v_criar := v_criar || v_data;
      if exists (select 1 from public.escalas e where e.ministerio_id = p_ministerio and e.data = v_data and e.situacao = 'rascunho' and public.escala_e_de_culto(e.id)) then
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
   where e.ministerio_id = p_ministerio and e.situacao = 'rascunho' and e.data = any (v_com_rascunho) and public.escala_e_de_culto(e.id);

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
$function$;

-- As escalas do mês com as vagas. Quem gere vê também os rascunhos, as recusas e os cultos ainda sem escala; quem participa, só as publicadas.
create or replace function public.escalas_do_mes(p_ministerio uuid, p_mes date)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare
  v_inicio date := date_trunc('month', p_mes::timestamp)::date;
  v_fim date := (date_trunc('month', p_mes::timestamp) + interval '1 month')::date;
  v_m public.ministerios;
  v_gere boolean;
begin
  if auth.uid() is null or public.papel_aprovado_atual() is null then
    return null;
  end if;
  select * into v_m from public.ministerios where id = p_ministerio;
  v_gere := public.eh_gestor_de(p_ministerio);
  if v_m.id is null or not (v_gere or (v_m.ativo and public.eh_participante_de(p_ministerio))) then
    return null;
  end if;
  return jsonb_build_object(
    'tem_geracao', exists (select 1 from public.versoes_regras r where r.ministerio_id = p_ministerio),
    'escalas', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', e.id, 'evento', e.evento, 'data', e.data, 'horario', to_char(e.horario, 'HH24:MI'), 'situacao', e.situacao,
               'de_culto', public.escala_e_de_culto(e.id), 'ocorrencia_id', e.ocorrencia_id,
               'culto_cancelado', coalesce((select o.cancelada from public.ocorrencias_evento o where o.id = e.ocorrencia_id), false),
               've_folha', e.ocorrencia_id is not null and public.pode_ver_culto(e.ocorrencia_id),
               'vagas', coalesce((
                 select jsonb_agg(jsonb_build_object(
                          'id', v.id, 'funcao_id', v.funcao_id, 'funcao', f.nome, 'rotulo', v.rotulo,
                          'pessoa_id', v.perfil_id, 'pessoa', p.nome,
                          'recusou', v_gere and e.situacao = 'publicada' and v.perfil_id is not null and exists (
                            select 1 from public.respostas_escala r
                             where r.escala_id = e.id and r.perfil_id = v.perfil_id and r.resposta = 'recusado'))
                        order by v.ordem, v.id)
                   from public.vagas_escala v
                   join public.funcoes_ministerio f on f.id = v.funcao_id
                   left join public.perfis p on p.id = v.perfil_id
                  where v.escala_id = e.id), '[]'::jsonb),
               'musicas', case when v_m.cuida_das_musicas and e.ocorrencia_id is not null then jsonb_build_object(
                 'quantas', (select count(*) from public.musicas_culto mc where mc.ocorrencia_id = e.ocorrencia_id),
                 'edito', public.escolho_musicas(e.ocorrencia_id)) end)
             order by e.data, e.horario, e.id)
        from public.escalas e
       where e.ministerio_id = p_ministerio and e.data >= v_inicio and e.data < v_fim
         and (e.situacao = 'publicada' or (v_gere and e.situacao = 'rascunho'))), '[]'::jsonb),
    'cultos_sem_escala', case when v_gere and v_m.serve_no_culto then coalesce((
      select jsonb_agg(jsonb_build_object('ocorrencia_id', o.id, 'titulo', ev.titulo, 'data', o.data, 'tem_horario', o.hora_inicio is not null)
                       order by o.data, o.hora_inicio, o.id)
        from public.ocorrencias_evento o
        join public.eventos ev on ev.id = o.evento_id and ev.tipo = 'culto'
       where o.data >= greatest(v_inicio, public.hoje_sp()) and o.data < v_fim and not o.cancelada
         and not exists (select 1 from public.equipes_fora_do_culto x where x.ocorrencia_id = o.id and x.ministerio_id = p_ministerio)
         and not exists (select 1 from public.escalas e where e.ministerio_id = p_ministerio and e.situacao <> 'cancelada'
                           and (e.ocorrencia_id = o.id or (e.data = o.data and public.escala_e_de_culto(e.id))))), '[]'::jsonb) else '[]'::jsonb end);
end;
$$;
revoke all on function public.escalas_do_mes(uuid, date) from public, anon;
grant execute on function public.escalas_do_mes(uuid, date) to authenticated;

-- Publica de uma vez os rascunhos de culto do mês, de hoje em diante. Tudo ou nada; devolve quantas publicou.
create or replace function public.publicar_mes(p_ministerio uuid, p_mes date)
returns integer language plpgsql security definer set search_path to 'public' as $$
declare
  v_inicio date := date_trunc('month', p_mes::timestamp)::date;
  v_id uuid;
  v_n integer := 0;
begin
  perform public.exigir_gestor_ministerio(p_ministerio);
  for v_id in
    select e.id from public.escalas e
     where e.ministerio_id = p_ministerio and e.situacao = 'rascunho' and public.escala_e_de_culto(e.id)
       and e.data >= greatest(v_inicio, public.hoje_sp()) and e.data < (v_inicio + interval '1 month')::date
     order by e.data, e.horario, e.id
  loop
    perform public.publicar_escala(v_id);
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$$;
revoke all on function public.publicar_mes(uuid, date) from public, anon;
grant execute on function public.publicar_mes(uuid, date) to authenticated;

-- Muda (ou cria, com `p_codigo` nulo) uma regra e já a põe para valer: cada salvamento vira uma versão do histórico. `p_numero` é a versão que
-- estava na tela; se outra pessoa salvou antes, nada muda. Uma edição antiga que tenha ficado aberta é descartada: ela nunca valeu.
create or replace function public.aplicar_regra(
  p_ministerio uuid, p_numero integer, p_codigo text, p_tipo public.tipo_regra, p_prefixo_codigo text,
  p_classificacao public.classificacao_regra, p_parametros jsonb, p_ativa boolean)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare
  v_edicao uuid;
begin
  perform public.exigir_gestor_ministerio(p_ministerio);
  perform public.exigir_ministerio_com_regras(p_ministerio);
  perform 1 from public.ministerios where id = p_ministerio for update;
  if p_numero is distinct from (select numero from public.versoes_regras where id = public.versao_vigente_id(p_ministerio)) then
    raise exception 'versao_editada';
  end if;
  if public.versao_em_edicao_id(p_ministerio) is not null then
    perform public.descartar_edicao(p_ministerio);
  end if;
  perform public.criar_edicao(p_ministerio);
  v_edicao := public.versao_em_edicao_id(p_ministerio);
  if p_codigo is null then
    perform public.criar_regra_edicao(p_ministerio, p_tipo, p_prefixo_codigo, p_classificacao, p_parametros, null);
  else
    perform public.salvar_regra_edicao(p_ministerio, p_codigo, p_classificacao, p_parametros, p_ativa,
      (select observacao from public.regras_ministerio where versao_id = v_edicao and codigo = p_codigo),
      (select revisao from public.regras_ministerio where versao_id = v_edicao and codigo = p_codigo));
  end if;
  return public.publicar_edicao(p_ministerio, (select revisao from public.versoes_regras where id = v_edicao), null, false);
end;
$$;
revoke all on function public.aplicar_regra(uuid, integer, text, public.tipo_regra, text, public.classificacao_regra, jsonb, boolean) from public, anon;
grant execute on function public.aplicar_regra(uuid, integer, text, public.tipo_regra, text, public.classificacao_regra, jsonb, boolean) to authenticated;

-- Volta a valer uma versão anterior, como uma versão nova (o histórico nunca é reescrito).
create or replace function public.voltar_regras(p_ministerio uuid, p_numero integer)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
begin
  perform public.restaurar_versao(p_ministerio, p_numero, true);
  return public.publicar_edicao(
    p_ministerio, (select revisao from public.versoes_regras where id = public.versao_em_edicao_id(p_ministerio)), 'Volta à versão ' || p_numero, true);
end;
$$;
revoke all on function public.voltar_regras(uuid, integer) from public, anon;
grant execute on function public.voltar_regras(uuid, integer) to authenticated;
