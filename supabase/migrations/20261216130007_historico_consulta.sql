-- Feature 029: a CONSULTA ao histórico. A tabela não tem permissão para ninguém; tudo passa por estas funções, que começam por `exigir_acesso_historico`.
-- Administrador aprovado: tudo. Líder válido: só os registros do ministério que lidera (lido do banco a cada chamada: perder a liderança vale na hora).
-- Quem não pode ver recebe `sem_permissao`, o MESMO erro de um registro que não existe (RF-023). Contrato: specs/029-historico-atividades/contracts/banco-rpc.md.

create type public.historico_linha as (
  id bigint, criado_em timestamptz, autor_id uuid, autor_tipo text, autor_nome text, autor_papel text, area text, acao text, tipo_item text,
  item_id text, nome_item text, ministerio_id uuid, ministerio_nome text, alvo_nome text, tem_alvo boolean, alvo_excluido boolean,
  resumo jsonb, mudancas jsonb, aparelho text);

create function public.exigir_acesso_historico()
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'sem_permissao';
  end if;
  if public.eh_administrador_aprovado() then
    return;
  end if;
  if exists (select 1 from public.ministerios_que_lidero()) then
    return;
  end if;
  raise exception 'sem_permissao';
end;
$$;

-- As linhas (interna): aplica o alcance de quem consulta e os filtros. O `+1` do limite diz à tela se há mais.
create function public.historico__linhas(
  p_filtros jsonb, p_admin boolean, p_depois_criado timestamptz, p_depois_id bigint, p_limite integer, p_com_mudancas boolean default false)
returns setof public.historico_linha
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
  v_f jsonb := coalesce(p_filtros, '{}'::jsonb);
  v_chave text;
  v_autor text := nullif(v_f ->> 'autor', '');
  v_autor_id uuid;
  v_area text := nullif(v_f ->> 'area', '');
  v_acao text := nullif(v_f ->> 'acao', '');
  v_min uuid := nullif(v_f ->> 'ministerio', '')::uuid;
  v_de timestamptz;
  v_ate timestamptz;
  v_texto text := nullif(btrim(v_f ->> 'texto'), '');
  v_item_tipo text := nullif(v_f ->> 'item_tipo', '');
  v_item_id text := nullif(v_f ->> 'item_id', '');
begin
  if jsonb_typeof(v_f) <> 'object' then
    raise exception 'filtro_invalido';
  end if;
  for v_chave in select jsonb_object_keys(v_f) loop
    if v_chave <> all (array['autor', 'area', 'acao', 'ministerio', 'de', 'ate', 'texto', 'item_tipo', 'item_id']) then
      raise exception 'filtro_invalido';
    end if;
  end loop;
  if v_autor is not null and v_autor <> 'sistema' then
    v_autor_id := v_autor::uuid;
  end if;
  if v_area is not null and v_area <> all (array['escalas', 'louvor', 'disponibilidade', 'estudos', 'quiz', 'trilhas', 'avisos', 'agenda',
       'ministerios_equipe', 'contas', 'perfil', 'notificacoes', 'relatorios', 'historico']) then
    raise exception 'filtro_invalido';
  end if;
  if v_acao is not null and v_acao <> all (array['criou', 'alterou', 'excluiu', 'publicou', 'cancelou', 'arquivou', 'aprovou', 'recusou', 'entrou', 'baixou', 'gerou', 'limpou']) then
    raise exception 'filtro_invalido';
  end if;
  if nullif(v_f ->> 'de', '') is not null then
    v_de := ((v_f ->> 'de')::date)::timestamp at time zone 'America/Sao_Paulo';
  end if;
  if nullif(v_f ->> 'ate', '') is not null then
    v_ate := (((v_f ->> 'ate')::date + 1)::timestamp) at time zone 'America/Sao_Paulo';
  end if;
  if v_texto is not null then
    v_texto := lower(extensions.unaccent(replace(replace(replace(left(v_texto, 100), '\', '\\'), '%', '\%'), '_', '\_')));
  end if;

  return query
  select h.id, h.criado_em, h.autor_id, h.autor_tipo, a.nome, h.autor_papel, h.area, h.acao, h.tipo_item, h.item_id, h.nome_item,
         h.ministerio_id, h.ministerio_nome, t.nome, (h.alvo_id is not null or h.alvo_excluido), h.alvo_excluido, h.resumo,
         case when p_com_mudancas then (
           select coalesce(jsonb_agg(
             case when e ->> 'pessoa' = 'true' then
               (e - 'antes' - 'depois') || jsonb_build_object(
                 'antes_nome', (select p.nome from public.perfis p where p.id = nullif(e ->> 'antes', '')::uuid),
                 'depois_nome', (select p.nome from public.perfis p where p.id = nullif(e ->> 'depois', '')::uuid))
             else e end order by n), '[]'::jsonb)
             from jsonb_array_elements(h.mudancas) with ordinality x(e, n)) end,
         h.aparelho
    from public.historico_atividades h
    left join public.perfis a on a.id = h.autor_id
    left join public.perfis t on t.id = h.alvo_id
   where (p_admin or h.ministerio_id in (select m.id from public.ministerios_que_lidero() m))
     and (v_autor is null or (case when v_autor = 'sistema' then h.autor_tipo = 'sistema' else h.autor_id = v_autor_id end))
     and (v_area is null or h.area = v_area)
     and (v_acao is null or h.acao = v_acao)
     and (v_min is null or h.ministerio_id = v_min)
     and (v_de is null or h.criado_em >= v_de)
     and (v_ate is null or h.criado_em < v_ate)
     and (v_texto is null or h.nome_busca like '%' || v_texto || '%' escape '\')
     and (v_item_tipo is null or h.tipo_item = v_item_tipo)
     and (v_item_id is null or h.item_id = v_item_id)
     and (p_depois_criado is null or (h.criado_em, h.id) < (p_depois_criado, p_depois_id))
   order by h.criado_em desc, h.id desc
   limit greatest(p_limite, 1);
exception
  when invalid_text_representation or invalid_datetime_format or datetime_field_overflow or numeric_value_out_of_range then
    raise exception 'filtro_invalido';
end;
$$;

-- A lista (30 por página; pede-se `limite + 1` ao banco e a tela corta o excesso para saber se há mais).
create function public.historico_listar(
  p_filtros jsonb default '{}'::jsonb, p_depois_criado timestamptz default null, p_depois_id bigint default null, p_limite integer default 30)
returns setof public.historico_linha
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public.exigir_acesso_historico();
  return query select * from public.historico__linhas(
    p_filtros, public.eh_administrador_aprovado(), p_depois_criado, p_depois_id, least(greatest(coalesce(p_limite, 30), 1), 100) + 1);
end;
$$;

-- O detalhe de UM registro, com o antes e o depois. Fora do alcance = mesma resposta de inexistente.
create function public.historico_detalhe(p_id bigint)
returns setof public.historico_linha
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public.exigir_acesso_historico();
  return query
  select h.id, h.criado_em, h.autor_id, h.autor_tipo, a.nome, h.autor_papel, h.area, h.acao, h.tipo_item, h.item_id, h.nome_item,
         h.ministerio_id, h.ministerio_nome, t.nome, (h.alvo_id is not null or h.alvo_excluido), h.alvo_excluido, h.resumo,
         (select coalesce(jsonb_agg(
            case when e ->> 'pessoa' = 'true' then
              (e - 'antes' - 'depois') || jsonb_build_object(
                'antes_nome', (select p.nome from public.perfis p where p.id = nullif(e ->> 'antes', '')::uuid),
                'depois_nome', (select p.nome from public.perfis p where p.id = nullif(e ->> 'depois', '')::uuid))
            else e end order by n), '[]'::jsonb)
            from jsonb_array_elements(h.mudancas) with ordinality x(e, n)),
         h.aparelho
    from public.historico_atividades h
    left join public.perfis a on a.id = h.autor_id
    left join public.perfis t on t.id = h.alvo_id
   where h.id = p_id
     and (public.eh_administrador_aprovado() or h.ministerio_id in (select m.id from public.ministerios_que_lidero() m));
  if not found then
    raise exception 'sem_permissao';
  end if;
end;
$$;

-- Desde quando o histórico existe (para quem consulta) e por quanto tempo se guarda.
create function public.historico_inicio()
returns table (desde timestamptz, meses_guarda integer)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public.exigir_acesso_historico();
  return query
  select min(h.criado_em), 24
    from public.historico_atividades h
   where public.eh_administrador_aprovado() or h.ministerio_id in (select m.id from public.ministerios_que_lidero() m);
end;
$$;

-- O que cada filtro pode oferecer a quem consulta (só o que está no alcance dela).
create function public.historico_opcoes()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_admin boolean;
begin
  perform public.exigir_acesso_historico();
  v_admin := public.eh_administrador_aprovado();
  return jsonb_build_object(
    'autores', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'nome', p.nome) order by p.nome)
        from public.perfis p
       where p.id in (select distinct h.autor_id from public.historico_atividades h
                       where h.autor_id is not null and (v_admin or h.ministerio_id in (select m.id from public.ministerios_que_lidero() m)))), '[]'::jsonb),
    'tem_sistema', exists (select 1 from public.historico_atividades h
                            where h.autor_tipo = 'sistema' and (v_admin or h.ministerio_id in (select m.id from public.ministerios_que_lidero() m))),
    'ministerios', coalesce(case when v_admin
      then (select jsonb_agg(jsonb_build_object('id', m.id, 'nome', m.nome) order by m.nome) from public.ministerios m)
      else (select jsonb_agg(jsonb_build_object('id', m.id, 'nome', m.nome) order by m.nome) from public.ministerios_que_lidero() m) end, '[]'::jsonb),
    'areas', coalesce((
      select jsonb_agg(a order by a) from (select distinct h.area a from public.historico_atividades h
        where v_admin or h.ministerio_id in (select m.id from public.ministerios_que_lidero() m)) x), '[]'::jsonb));
end;
$$;

-- Planilha (só administrador): até 10 000 linhas e, NA MESMA CHAMADA, o registro do download (RF-018): impossível baixar sem rastro.
create function public.historico_exportar(p_filtros jsonb default '{}'::jsonb)
returns setof public.historico_linha
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_linhas public.historico_linha[];
begin
  if auth.uid() is null or not public.eh_administrador_aprovado() then
    raise exception 'sem_permissao';
  end if;
  select array_agg(l) into v_linhas from public.historico__linhas(p_filtros, true, null, null, 10001) l;
  if coalesce(cardinality(v_linhas), 0) > 10000 then
    raise exception 'limite_excedido';
  end if;
  perform public.historico_gravar('historico', 'baixou', 'planilha_historico', null, null, null, null, '[]'::jsonb,
                                  jsonb_build_object('linhas', coalesce(cardinality(v_linhas), 0), 'filtros', coalesce(p_filtros, '{}'::jsonb)));
  return query select * from unnest(coalesce(v_linhas, '{}'::public.historico_linha[]));
end;
$$;

revoke execute on function public.exigir_acesso_historico() from public, anon, authenticated, service_role;
revoke execute on function public.historico__linhas(jsonb, boolean, timestamptz, bigint, integer, boolean) from public, anon, authenticated, service_role;
revoke execute on function public.historico_listar(jsonb, timestamptz, bigint, integer) from public, anon, authenticated, service_role;
revoke execute on function public.historico_detalhe(bigint) from public, anon, authenticated, service_role;
revoke execute on function public.historico_inicio() from public, anon, authenticated, service_role;
revoke execute on function public.historico_opcoes() from public, anon, authenticated, service_role;
revoke execute on function public.historico_exportar(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.historico_listar(jsonb, timestamptz, bigint, integer) to authenticated;
grant execute on function public.historico_detalhe(bigint) to authenticated;
grant execute on function public.historico_inicio() to authenticated;
grant execute on function public.historico_opcoes() to authenticated;
grant execute on function public.historico_exportar(jsonb) to authenticated;
