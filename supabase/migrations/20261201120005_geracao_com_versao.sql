-- Regras editáveis do Louvor (specs/006-regras-editaveis-louvor): a GERAÇÃO registra a versão das regras.
-- 1. `salvar_geracao` muda de assinatura (um parâmetro a mais, `p_versao_regras`): a versão antiga da função
--    é removida. Se as regras vigentes não forem as usadas para gerar, nada é gravado (`regras_desatualizadas`).
--    Janela de implantação: entre a aplicação desta migração e o deploy do app novo, gerar falha com mensagem
--    de erro, sem dado parcial (ADR 0011).
-- 2. `ler_ultima_geracao` devolve a versão das regras (número e data).
-- 3. `registrar_excecao_lider` passa a aceitar o código de qualquer limite obrigatório da vigente.
-- Erro novo: regras_desatualizadas.

drop function public.salvar_geracao(uuid, uuid, jsonb, text, boolean);

-- p_resultado = { mes, evento, horario, ministros, escalas: [{ data, vagas: [{ funcao_id, rotulo, perfil_id }] }],
--                 limitacoes: [{ data, vaga, regra, motivo, gravidade }], resumo }
create function public.salvar_geracao(
  p_ministerio uuid, p_consulta uuid, p_resultado jsonb, p_versao text, p_versao_regras uuid, p_substituir boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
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
begin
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
    insert into public.escalas (ministerio_id, evento, data, horario, observacao, situacao, criada_por)
    values (p_ministerio, v_evento, v_data, v_horario, '', 'rascunho', auth.uid())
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

  return jsonb_build_object(
    'salva', true, 'escalas_criadas', cardinality(v_ids),
    'datas_puladas', to_jsonb(v_publicadas), 'escalas', to_jsonb(v_ids));
exception
  -- Qualquer dado malformado do resultado (data, uuid, hora ou limitação inválida) vira o mesmo erro
  -- do contrato, e a função inteira é desfeita.
  when invalid_text_representation or invalid_datetime_format or datetime_field_overflow
       or not_null_violation or check_violation or foreign_key_violation then
    raise exception 'geracao_mes_invalido';
end;
$$;

create or replace function public.ler_ultima_geracao(p_ministerio uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  g public.geracoes_escala;
begin
  if auth.uid() is null or not public.eh_gestor_de(p_ministerio) then
    return null;
  end if;
  select * into g from public.geracoes_escala where ministerio_id = p_ministerio;
  if not found then
    return null;
  end if;
  return jsonb_build_object(
    'mes', g.mes, 'datas', to_jsonb(g.datas), 'evento', g.evento, 'horario', to_char(g.horario, 'HH24:MI'),
    'gerada_em', g.gerada_em,
    -- Com qual versão das regras a geração foi feita (006).
    'versao_regras', (select jsonb_build_object('numero', v.numero, 'publicada_em', v.publicada_em)
                        from public.versoes_regras v where v.id = g.versao_regras_id),
    'gerada_por_nome', (select p.nome from public.perfis p where p.id = g.gerada_por),
    'resumo', g.resumo,
    'limitacoes', coalesce((
      select jsonb_agg(jsonb_build_object(
          'data', l.data, 'vaga', l.vaga, 'regra', l.regra, 'motivo', l.motivo, 'gravidade', l.gravidade)
        order by l.data, l.ordem, l.id)
        from public.limitacoes_geracao l where l.ministerio_id = p_ministerio), '[]'::jsonb));
end;
$$;

create or replace function public.registrar_excecao_lider(p_escala uuid, p_perfil uuid, p_regra text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_escala public.escalas;
begin
  v_escala := public.exigir_gestor_escala(p_escala);
  perform public.exigir_escala_editavel(v_escala);
  perform public.exigir_ministerio_com_regras(v_escala.ministerio_id);
  -- O líder só aceita descumprir regra OBRIGATÓRIA e ATIVA da versão vigente: limite de participações (por
  -- função ou por pessoa, inclusive os que ele criou) ou "uma função por culto" (006). O código vem da regra.
  if p_regra is null or not exists (
    select 1 from public.regras_ministerio r
     where r.versao_id = public.versao_vigente_id(v_escala.ministerio_id) and r.codigo = p_regra and r.ativa
       and r.classificacao = 'obrigatoria' and r.tipo in ('limite_participacoes', 'excecao_acumulo')
  ) then
    raise exception 'regra_desconhecida';
  end if;
  if not exists (select 1 from public.vagas_escala v where v.escala_id = p_escala and v.perfil_id = p_perfil) then
    raise exception 'nao_escalado';
  end if;
  insert into public.excecoes_do_lider (ministerio_id, escala_id, perfil_id, regra, criada_por)
  values (v_escala.ministerio_id, p_escala, p_perfil, p_regra, auth.uid())
  on conflict (escala_id, perfil_id, regra) do nothing;
end;
$$;

revoke execute on function public.salvar_geracao(uuid, uuid, jsonb, text, uuid, boolean) from public, anon;
grant execute on function public.salvar_geracao(uuid, uuid, jsonb, text, uuid, boolean) to authenticated;
