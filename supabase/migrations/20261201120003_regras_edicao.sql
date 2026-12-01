-- Regras editáveis do Louvor (specs/006-regras-editaveis-louvor): leitura do conjunto e EDIÇÃO da versão
-- em edição. Contrato: specs/006-regras-editaveis-louvor/contracts/banco-rpc.md.
--
-- O banco NÃO valida o conteúdo das regras (parâmetros de cada tipo): isso é do catálogo no app
-- (research.md, decisão 2). Aqui ficam acesso, integridade, trava e atomicidade; só se confere o formato
-- geral (objeto JSON, tamanhos). Erros (a mensagem é o código; o app traduz): sem_permissao,
-- ministerio_inativo, geracao_sem_regras, edicao_inexistente, regra_inexistente, regra_alterada,
-- regra_invalida, regra_essencial, codigo_invalido, conjunto_cheio.
-- TODA função exige gestor (líder do ministério ou administrador); as de escrita também ministério ativo
-- e travam a linha do ministério (duas escritas simultâneas acontecem uma depois da outra).

-- A versão em edição do ministério (nula se não houver). Interna.
create function public.versao_em_edicao_id(p_ministerio uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select v.id from public.versoes_regras v where v.ministerio_id = p_ministerio and v.numero is null;
$$;

-- As regras de uma versão (todas, ativas e desativadas), em ordem, como o app as lê. Interna.
create function public.regras_da_versao_json(p_versao uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'codigo', r.codigo, 'tipo', r.tipo, 'classificacao', r.classificacao, 'parametros', r.parametros,
           'ordem', r.ordem, 'ativa', r.ativa, 'essencial', r.essencial, 'observacao', r.observacao,
           'revisao', r.revisao) order by r.ordem, r.codigo), '[]'::jsonb)
    from public.regras_ministerio r where r.versao_id = p_versao;
$$;

-- A versão vigente e a versão em edição (ou null), numa chamada. Não gestor recebe null.
create function public.ler_conjunto_regras(p_ministerio uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_vigente uuid;
  v_edicao uuid;
begin
  if auth.uid() is null or not public.eh_gestor_de(p_ministerio) then
    return null;
  end if;
  perform public.exigir_ministerio_com_regras(p_ministerio);
  v_vigente := public.versao_vigente_id(p_ministerio);
  v_edicao := public.versao_em_edicao_id(p_ministerio);
  return jsonb_build_object(
    'vigente', (
      select jsonb_build_object(
          'id', v.id, 'numero', v.numero, 'publicada_em', v.publicada_em,
          'publicada_por_nome', (select p.nome from public.perfis p where p.id = v.publicada_por),
          'nota', v.nota, 'regras', public.regras_da_versao_json(v.id))
        from public.versoes_regras v where v.id = v_vigente),
    'edicao', case when v_edicao is null then null else (
      select jsonb_build_object(
          'id', v.id, 'base_numero', v.base_numero, 'revisao', v.revisao, 'criada_em', v.criada_em,
          'criada_por_nome', (select p.nome from public.perfis p where p.id = v.criada_por),
          'regras', public.regras_da_versao_json(v.id))
        from public.versoes_regras v where v.id = v_edicao) end
  );
end;
$$;

-- Começa a edição: cópia da vigente. Se já existe, devolve a existente (nunca cria uma segunda).
create function public.criar_edicao(p_ministerio uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_edicao uuid;
  v_vigente uuid;
  v_numero integer;
begin
  perform public.exigir_gestor_ministerio(p_ministerio);
  perform public.exigir_ministerio_com_regras(p_ministerio);
  perform 1 from public.ministerios where id = p_ministerio for update;

  v_edicao := public.versao_em_edicao_id(p_ministerio);
  if v_edicao is not null then
    return jsonb_build_object('criada', false, 'id', v_edicao, 'revisao', (select revisao from public.versoes_regras where id = v_edicao));
  end if;
  v_vigente := public.versao_vigente_id(p_ministerio);
  select numero into v_numero from public.versoes_regras where id = v_vigente;
  insert into public.versoes_regras (ministerio_id, base_numero, criada_por)
  values (p_ministerio, v_numero, auth.uid()) returning id into v_edicao;
  perform public.copiar_regras_para_versao(v_vigente, v_edicao);
  return jsonb_build_object('criada', true, 'id', v_edicao, 'revisao', 1);
end;
$$;

-- Descarta a versão em edição (e as regras dela). A vigente e o histórico não mudam.
create function public.descartar_edicao(p_ministerio uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_edicao uuid;
begin
  perform public.exigir_gestor_ministerio(p_ministerio);
  perform public.exigir_ministerio_com_regras(p_ministerio);
  perform 1 from public.ministerios where id = p_ministerio for update;
  v_edicao := public.versao_em_edicao_id(p_ministerio);
  if v_edicao is null then
    raise exception 'edicao_inexistente';
  end if;
  delete from public.regras_ministerio where versao_id = v_edicao;
  delete from public.versoes_regras where id = v_edicao;
end;
$$;

-- Atualiza uma regra da versão em edição. `p_revisao_regra` é a revisão que a tela mostrava: se a regra
-- já mudou, recusa (edição simultânea). O app já validou o conteúdo no catálogo.
create function public.salvar_regra_edicao(
  p_ministerio uuid, p_codigo text, p_classificacao public.classificacao_regra, p_parametros jsonb,
  p_ativa boolean, p_observacao text, p_revisao_regra integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_edicao uuid;
  v_regra public.regras_ministerio;
  v_versao integer;
begin
  perform public.exigir_gestor_ministerio(p_ministerio);
  perform public.exigir_ministerio_com_regras(p_ministerio);
  perform 1 from public.ministerios where id = p_ministerio for update;
  v_edicao := public.versao_em_edicao_id(p_ministerio);
  if v_edicao is null then
    raise exception 'edicao_inexistente';
  end if;
  select * into v_regra from public.regras_ministerio where versao_id = v_edicao and codigo = p_codigo;
  if not found then
    raise exception 'regra_inexistente';
  end if;
  if v_regra.revisao is distinct from p_revisao_regra then
    raise exception 'regra_alterada';
  end if;
  if p_classificacao is null or p_ativa is null or p_parametros is null or jsonb_typeof(p_parametros) <> 'object'
     or char_length(coalesce(p_observacao, '')) > 500 then
    raise exception 'regra_invalida';
  end if;
  if v_regra.essencial and not p_ativa then
    raise exception 'regra_essencial';
  end if;
  update public.regras_ministerio
     set classificacao = p_classificacao, parametros = p_parametros, ativa = p_ativa,
         observacao = nullif(btrim(coalesce(p_observacao, '')), ''), revisao = revisao + 1
   where id = v_regra.id;
  update public.versoes_regras set revisao = revisao + 1 where id = v_edicao returning revisao into v_versao;
  return jsonb_build_object('revisao_regra', v_regra.revisao + 1, 'revisao_versao', v_versao);
end;
$$;

-- Cria uma regra NA EDIÇÃO com código `<prefixo>_N`, o menor N nunca usado em NENHUMA versão do ministério
-- (o código liga a regra à sua história e aparece em limitações e exceções: não se reaproveita).
create function public.criar_regra_edicao(
  p_ministerio uuid, p_tipo public.tipo_regra, p_prefixo_codigo text, p_classificacao public.classificacao_regra,
  p_parametros jsonb, p_observacao text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_edicao uuid;
  v_n integer;
  v_codigo text;
  v_ordem integer;
begin
  perform public.exigir_gestor_ministerio(p_ministerio);
  perform public.exigir_ministerio_com_regras(p_ministerio);
  perform 1 from public.ministerios where id = p_ministerio for update;
  v_edicao := public.versao_em_edicao_id(p_ministerio);
  if v_edicao is null then
    raise exception 'edicao_inexistente';
  end if;
  if p_tipo is null or p_classificacao is null or p_parametros is null or jsonb_typeof(p_parametros) <> 'object'
     or char_length(coalesce(p_observacao, '')) > 500 then
    raise exception 'regra_invalida';
  end if;
  if p_prefixo_codigo is null or p_prefixo_codigo !~ '^[a-z][a-z0-9_]{0,50}$' then
    raise exception 'codigo_invalido';
  end if;
  if (select count(*) from public.regras_ministerio where versao_id = v_edicao) >= 60 then
    raise exception 'conjunto_cheio';
  end if;
  select n into v_n from generate_series(1, 1000) as n
   where not exists (select 1 from public.regras_ministerio r
                      where r.ministerio_id = p_ministerio and r.codigo = p_prefixo_codigo || '_' || n)
   order by n limit 1;
  if v_n is null then
    raise exception 'codigo_invalido';
  end if;
  v_codigo := p_prefixo_codigo || '_' || v_n;
  select coalesce(max(ordem), 0) + 1 into v_ordem from public.regras_ministerio where versao_id = v_edicao;
  insert into public.regras_ministerio (ministerio_id, versao_id, codigo, tipo, classificacao, parametros, ordem, observacao)
  values (p_ministerio, v_edicao, v_codigo, p_tipo, p_classificacao, p_parametros, v_ordem, nullif(btrim(coalesce(p_observacao, '')), ''));
  update public.versoes_regras set revisao = revisao + 1 where id = v_edicao;
  return jsonb_build_object('codigo', v_codigo, 'revisao_regra', 1);
end;
$$;

-- Cria (ou, com confirmação, SUBSTITUI) a versão em edição pelas regras de `p_regras` (importação de
-- arquivo; a restauração de versão usa a mesma troca). Atômica: tudo ou nada. NUNCA altera a vigente.
-- A flag `essencial` é herdada POR CÓDIGO da vigente; um código essencial que chega desativado ou ausente
-- é recusado (regra_essencial). Cada regra: codigo, tipo, classificacao, parametros, ordem, ativa, observacao.
create function public.substituir_edicao(p_ministerio uuid, p_regras jsonb, p_confirmar_substituir boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_edicao uuid;
  v_vigente uuid;
  v_numero integer;
  v_item jsonb;
  v_essencial boolean;
  v_revisao integer;
begin
  perform public.exigir_gestor_ministerio(p_ministerio);
  perform public.exigir_ministerio_com_regras(p_ministerio);
  perform 1 from public.ministerios where id = p_ministerio for update;
  if p_regras is null or jsonb_typeof(p_regras) <> 'array' or jsonb_array_length(p_regras) = 0 or jsonb_array_length(p_regras) > 60 then
    raise exception 'regra_invalida';
  end if;

  v_edicao := public.versao_em_edicao_id(p_ministerio);
  if v_edicao is not null and not coalesce(p_confirmar_substituir, false) then
    return jsonb_build_object('substituida', false, 'confirmacao_necessaria', true);
  end if;
  v_vigente := public.versao_vigente_id(p_ministerio);
  select numero into v_numero from public.versoes_regras where id = v_vigente;

  -- Toda regra essencial da vigente precisa chegar, e ativa.
  if exists (
    select 1 from public.regras_ministerio r
     where r.versao_id = v_vigente and r.essencial
       and not exists (select 1 from jsonb_array_elements(p_regras) e
                        where e ->> 'codigo' = r.codigo and coalesce((e ->> 'ativa')::boolean, false))
  ) then
    raise exception 'regra_essencial';
  end if;

  if v_edicao is null then
    insert into public.versoes_regras (ministerio_id, base_numero, criada_por)
    values (p_ministerio, v_numero, auth.uid()) returning id into v_edicao;
    v_revisao := 1;
  else
    delete from public.regras_ministerio where versao_id = v_edicao;
    update public.versoes_regras set base_numero = v_numero, criada_por = auth.uid(), criada_em = now(), revisao = revisao + 1
     where id = v_edicao returning revisao into v_revisao;
  end if;

  for v_item in select * from jsonb_array_elements(p_regras) loop
    select coalesce(bool_or(r.essencial), false) into v_essencial
      from public.regras_ministerio r where r.versao_id = v_vigente and r.codigo = v_item ->> 'codigo';
    begin
      insert into public.regras_ministerio
        (ministerio_id, versao_id, codigo, tipo, classificacao, parametros, ordem, ativa, observacao, essencial)
      values (
        p_ministerio, v_edicao, v_item ->> 'codigo', (v_item ->> 'tipo')::public.tipo_regra,
        (v_item ->> 'classificacao')::public.classificacao_regra, v_item -> 'parametros',
        coalesce((v_item ->> 'ordem')::integer, 0), coalesce((v_item ->> 'ativa')::boolean, true),
        nullif(btrim(coalesce(v_item ->> 'observacao', '')), ''), v_essencial);
    exception when invalid_text_representation or not_null_violation or check_violation or unique_violation then
      raise exception 'regra_invalida';
    end;
  end loop;
  return jsonb_build_object('substituida', true, 'revisao', v_revisao);
end;
$$;

revoke execute on function public.versao_em_edicao_id(uuid) from public, anon, authenticated;
revoke execute on function public.regras_da_versao_json(uuid) from public, anon, authenticated;
revoke execute on function public.ler_conjunto_regras(uuid) from public, anon;
revoke execute on function public.criar_edicao(uuid) from public, anon;
revoke execute on function public.descartar_edicao(uuid) from public, anon;
revoke execute on function public.salvar_regra_edicao(uuid, text, public.classificacao_regra, jsonb, boolean, text, integer) from public, anon;
revoke execute on function public.criar_regra_edicao(uuid, public.tipo_regra, text, public.classificacao_regra, jsonb, text) from public, anon;
revoke execute on function public.substituir_edicao(uuid, jsonb, boolean) from public, anon;
grant execute on function public.ler_conjunto_regras(uuid) to authenticated;
grant execute on function public.criar_edicao(uuid) to authenticated;
grant execute on function public.descartar_edicao(uuid) to authenticated;
grant execute on function public.salvar_regra_edicao(uuid, text, public.classificacao_regra, jsonb, boolean, text, integer) to authenticated;
grant execute on function public.criar_regra_edicao(uuid, public.tipo_regra, text, public.classificacao_regra, jsonb, text) to authenticated;
grant execute on function public.substituir_edicao(uuid, jsonb, boolean) to authenticated;
