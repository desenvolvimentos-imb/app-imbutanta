-- Feature 032: quem vê, lê e grava a ordem do culto e a pregação. Quem não pode recebe nulo (a tela responde "não encontrado").

-- Quem prega ou é responsável por um momento serve no culto, mesmo sem estar numa escala: vê a página e recebe a notificação da folha.
create function public.serve_na_folha(p_ocorrencia uuid, p_perfil uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.folhas_culto f where f.ocorrencia_id = p_ocorrencia and f.pregador_id = p_perfil)
      or exists (select 1 from public.momentos_culto m where m.ocorrencia_id = p_ocorrencia and m.responsavel_id = p_perfil);
$$;

create or replace function public.pode_ver_culto(p_ocorrencia uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select coalesce(
    public.papel_aprovado_atual() is not null
    and public.eh_culto(p_ocorrencia)
    and (
      public.organizo_cultos()
      or public.escalado_no_culto(p_ocorrencia, auth.uid())
      or public.serve_na_folha(p_ocorrencia, auth.uid())
      or exists (select 1 from public.ministerios_que_lidero() l
                   join public.ministerios m on m.id = l.id
                  where m.serve_no_culto
                     or exists (select 1 from public.escalas e where e.ocorrencia_id = p_ocorrencia and e.ministerio_id = m.id and e.situacao <> 'cancelada'))
    ), false);
$$;

-- Cartão do Início: conta também quem prega ou é responsável por um momento.
create or replace function public.meu_proximo_culto()
returns jsonb language plpgsql stable security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_culto record;
begin
  if v_uid is null or public.papel_aprovado_atual() is null then
    return null;
  end if;
  select o.id, ev.titulo, o.data, o.hora_inicio into v_culto
    from public.ocorrencias_evento o
    join public.eventos ev on ev.id = o.evento_id and ev.tipo = 'culto'
   where not o.cancelada and o.data >= public.hoje_sp()
     and (public.escalado_no_culto(o.id, v_uid) or public.serve_na_folha(o.id, v_uid))
   order by o.data, coalesce(o.hora_inicio, '00:00'::time), o.id
   limit 1;
  if not found then
    return null;
  end if;
  return jsonb_build_object(
    'ocorrencia_id', v_culto.id, 'titulo', v_culto.titulo, 'data', v_culto.data, 'hora_inicio', v_culto.hora_inicio,
    'funcoes', (
      select coalesce(jsonb_agg(jsonb_build_object('ministerio', t.ministerio, 'funcao', t.funcao) order by t.grupo, t.ministerio, t.ordem), '[]'::jsonb)
        from (
          select 0 as grupo, m.nome as ministerio, f.nome as funcao, v.ordem
            from public.escalas e
            join public.ministerios m on m.id = e.ministerio_id
            join public.vagas_escala v on v.escala_id = e.id and v.perfil_id = v_uid
            join public.funcoes_ministerio f on f.id = v.funcao_id
           where e.ocorrencia_id = v_culto.id and e.situacao = 'publicada'
             and not exists (select 1 from public.respostas_escala r where r.escala_id = e.id and r.perfil_id = v_uid and r.resposta = 'recusado')
          union all
          select 1, 'Ordem do culto', 'Pregação', 0 from public.folhas_culto where ocorrencia_id = v_culto.id and pregador_id = v_uid
          union all
          select 1, 'Ordem do culto', mc.titulo, mc.ordem from public.momentos_culto mc where mc.ocorrencia_id = v_culto.id and mc.responsavel_id = v_uid
        ) t));
end;
$$;

-- Pessoas que quem organiza pode escolher. O administrador escolhe entre todas as contas aprovadas (que ele já vê em Usuários); os demais
-- organizadores, só entre quem participa das equipes do culto ou do ministério responsável e os administradores. Interna.
create function public.elegiveis_para_a_folha()
returns table (id uuid, nome text) language sql stable security definer set search_path = public
as $$
  select p.id, p.nome from public.perfis p
   where p.situacao = 'aprovado' and public.organizo_cultos()
     and (public.papel_aprovado_atual() = 'administrador'
          or p.papel = 'administrador'
          or exists (select 1 from public.participacoes_ministerio pm join public.ministerios m on m.id = pm.ministerio_id
                      where pm.perfil_id = p.id and m.ativo and (m.serve_no_culto or m.organiza_culto)));
$$;

create function public.ler_folha_culto(p_ocorrencia uuid)
returns jsonb language plpgsql stable security definer set search_path = public
as $$
declare
  v_f public.folhas_culto;
begin
  if auth.uid() is null or not public.pode_ver_culto(p_ocorrencia) then
    return null;
  end if;
  select * into v_f from public.folhas_culto where ocorrencia_id = p_ocorrencia;
  return jsonb_build_object(
    'versao', coalesce(v_f.versao, 0),
    'pregacao', jsonb_build_object(
      'pregador_id', v_f.pregador_id,
      'pregador', coalesce((select nome from public.perfis where id = v_f.pregador_id), v_f.pregador_nome, ''),
      'tema', coalesce(v_f.tema, ''), 'texto_base', coalesce(v_f.texto_base, ''), 'serie', coalesce(v_f.serie, '')),
    'momentos', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'titulo', m.titulo, 'duracao_min', m.duracao_min, 'responsavel_id', m.responsavel_id,
                                          'responsavel', coalesce(p.nome, m.responsavel_nome), 'observacao', m.observacao) order by m.ordem, m.id)
        from public.momentos_culto m left join public.perfis p on p.id = m.responsavel_id
       where m.ocorrencia_id = p_ocorrencia), '[]'::jsonb));
end;
$$;

-- Momentos de um modelo, como a tela os copia. Interna.
create function public.itens_do_modelo(p_modelo uuid)
returns jsonb language sql stable security definer set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object('titulo', titulo, 'duracao_min', duracao_min, 'observacao', observacao) order by ordem, id), '[]'::jsonb)
    from public.itens_modelo_culto where modelo_id = p_modelo;
$$;

create function public.listar_modelos_culto()
returns jsonb language sql stable security definer set search_path = public
as $$
  select case when auth.uid() is not null and public.organizo_cultos() then
    coalesce((select jsonb_agg(jsonb_build_object('id', id, 'nome', nome, 'itens', public.itens_do_modelo(id)) order by nome) from public.modelos_culto), '[]'::jsonb)
  end;
$$;

-- O que a tela de montar precisa além da folha: pessoas, modelos e os últimos cultos com ordem (sem os responsáveis, para que copiar não dê
-- acesso nem notificação a quem serviu no culto antigo).
create function public.apoio_da_folha(p_ocorrencia uuid)
returns jsonb language plpgsql stable security definer set search_path = public
as $$
declare
  v_o public.ocorrencias_evento;
begin
  if auth.uid() is null or not public.organizo_cultos() or not public.eh_culto(p_ocorrencia) then
    return null;
  end if;
  select * into v_o from public.ocorrencias_evento where id = p_ocorrencia;
  return jsonb_build_object(
    'pessoas', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'nome', nome) order by nome, id) from public.elegiveis_para_a_folha()), '[]'::jsonb),
    'modelos', public.listar_modelos_culto(),
    'anteriores', coalesce((
      select jsonb_agg(jsonb_build_object('id', t.id, 'titulo', t.titulo, 'data', t.data, 'itens', t.itens) order by t.data desc, t.id)
        from (
          select o.id, e.titulo, o.data,
                 (select jsonb_agg(jsonb_build_object('titulo', m.titulo, 'duracao_min', m.duracao_min, 'observacao', m.observacao) order by m.ordem, m.id)
                    from public.momentos_culto m where m.ocorrencia_id = o.id) as itens
            from public.ocorrencias_evento o join public.eventos e on e.id = o.evento_id and e.tipo = 'culto'
           where o.id <> p_ocorrencia and o.data <= v_o.data and exists (select 1 from public.momentos_culto m where m.ocorrencia_id = o.id)
           order by o.data desc, o.id limit 6
        ) t), '[]'::jsonb));
end;
$$;

-- Garante a linha da folha, trava e confere a versão que a tela viu. Interna: quem chama já conferiu a permissão.
create function public.travar_folha(p_ocorrencia uuid)
returns public.folhas_culto language plpgsql security definer set search_path = public
as $$
declare
  v_f public.folhas_culto;
begin
  insert into public.folhas_culto (ocorrencia_id) values (p_ocorrencia) on conflict do nothing;
  select * into v_f from public.folhas_culto where ocorrencia_id = p_ocorrencia for update;
  return v_f;
end;
$$;

-- Substitui a pregação e a ordem inteiras, de uma vez. Momento que já existia mantém o id (as músicas apontam para ele).
create function public.salvar_folha_culto(p_ocorrencia uuid, p_versao integer, p_pregacao jsonb, p_momentos jsonb)
returns integer language plpgsql security definer set search_path = public
as $$
declare
  v_f public.folhas_culto;
  v_pregador uuid;
  v_ids uuid[];
begin
  if auth.uid() is null or not public.organizo_cultos() or not public.eh_culto(p_ocorrencia) then
    raise exception 'sem_permissao';
  end if;
  if jsonb_typeof(p_momentos) is distinct from 'array' or jsonb_typeof(p_pregacao) is distinct from 'object' or jsonb_array_length(p_momentos) > 40 then
    raise exception 'dados_invalidos';
  end if;
  v_f := public.travar_folha(p_ocorrencia);
  if v_f.versao is distinct from p_versao then
    raise exception 'folha_mudou';
  end if;

  v_pregador := nullif(p_pregacao ->> 'pregador_id', '')::uuid;
  -- Pessoa nova precisa ser elegível; quem já estava nesta folha pode continuar.
  if exists (
    select 1 from (select v_pregador as id union select nullif(x ->> 'responsavel_id', '')::uuid from jsonb_array_elements(p_momentos) x) t
     where t.id is not null and not public.serve_na_folha(p_ocorrencia, t.id)
       and not exists (select 1 from public.elegiveis_para_a_folha() e where e.id = t.id)
  ) then
    raise exception 'pessoa_invalida';
  end if;

  begin
    update public.folhas_culto set
      pregador_id = v_pregador,
      pregador_nome = case when v_pregador is null then btrim(coalesce(p_pregacao ->> 'pregador_nome', '')) else '' end,
      tema = btrim(coalesce(p_pregacao ->> 'tema', '')), texto_base = btrim(coalesce(p_pregacao ->> 'texto_base', '')),
      serie = btrim(coalesce(p_pregacao ->> 'serie', '')), versao = versao + 1, alterada_em = clock_timestamp()
     where ocorrencia_id = p_ocorrencia;

    select coalesce(array_agg(m.id), '{}') into v_ids
      from public.momentos_culto m
     where m.ocorrencia_id = p_ocorrencia and m.id::text in (select x ->> 'id' from jsonb_array_elements(p_momentos) x);
    delete from public.momentos_culto where ocorrencia_id = p_ocorrencia and id <> all (v_ids);

    with novos as (
      select nullif(x ->> 'id', '') as id, n::integer as ordem, btrim(coalesce(x ->> 'titulo', '')) as titulo, (x ->> 'duracao_min')::integer as duracao,
             nullif(x ->> 'responsavel_id', '')::uuid as responsavel, btrim(coalesce(x ->> 'responsavel_nome', '')) as nome, btrim(coalesce(x ->> 'observacao', '')) as observacao
        from jsonb_array_elements(p_momentos) with ordinality t (x, n)
    ), mudados as (
      update public.momentos_culto m
         set ordem = v.ordem, titulo = v.titulo, duracao_min = v.duracao, responsavel_id = v.responsavel,
             responsavel_nome = case when v.responsavel is null then v.nome else '' end, observacao = v.observacao
        from novos v
       where m.ocorrencia_id = p_ocorrencia and m.id::text = v.id
         and (m.ordem, m.titulo, m.duracao_min, m.responsavel_id, m.responsavel_nome, m.observacao)
             is distinct from (v.ordem, v.titulo, v.duracao, v.responsavel, case when v.responsavel is null then v.nome else '' end, v.observacao)
    )
    insert into public.momentos_culto (ocorrencia_id, ordem, titulo, duracao_min, responsavel_id, responsavel_nome, observacao)
    select p_ocorrencia, v.ordem, v.titulo, v.duracao, v.responsavel, case when v.responsavel is null then v.nome else '' end, v.observacao
      from novos v
     where v.id is null or v.id <> all (select unnest(v_ids)::text);
  exception when check_violation or invalid_text_representation or numeric_value_out_of_range then
    raise exception 'dados_invalidos';
  end;
  return v_f.versao + 1;
end;
$$;

-- Cria (sem id) ou substitui um modelo inteiro.
create function public.salvar_modelo_culto(p_id uuid, p_nome text, p_itens jsonb)
returns uuid language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid := p_id;
begin
  if auth.uid() is null or not public.organizo_cultos() then
    raise exception 'sem_permissao';
  end if;
  if jsonb_typeof(p_itens) is distinct from 'array' or jsonb_array_length(p_itens) not between 1 and 40 then
    raise exception 'dados_invalidos';
  end if;
  if v_id is null and (select count(*) from public.modelos_culto) >= 30 then
    raise exception 'limite_modelos';
  end if;
  begin
    if v_id is null then
      insert into public.modelos_culto (nome) values (btrim(coalesce(p_nome, ''))) returning id into v_id;
    else
      update public.modelos_culto set nome = btrim(coalesce(p_nome, '')) where id = v_id;
      if not found then
        raise exception 'modelo_nao_encontrado';
      end if;
      delete from public.itens_modelo_culto where modelo_id = v_id;
    end if;
    insert into public.itens_modelo_culto (modelo_id, ordem, titulo, duracao_min, observacao)
    select v_id, n, btrim(coalesce(x ->> 'titulo', '')), (x ->> 'duracao_min')::integer, btrim(coalesce(x ->> 'observacao', ''))
      from jsonb_array_elements(p_itens) with ordinality t (x, n);
  exception
    when unique_violation then raise exception 'modelo_duplicado';
    when check_violation or invalid_text_representation or numeric_value_out_of_range then raise exception 'dados_invalidos';
  end;
  return v_id;
end;
$$;

create function public.excluir_modelo_culto(p_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null or not public.organizo_cultos() then
    raise exception 'sem_permissao';
  end if;
  delete from public.modelos_culto where id = p_id;
end;
$$;

revoke execute on function public.serve_na_folha(uuid, uuid), public.elegiveis_para_a_folha(), public.ler_folha_culto(uuid), public.itens_do_modelo(uuid),
  public.listar_modelos_culto(), public.apoio_da_folha(uuid), public.travar_folha(uuid), public.salvar_folha_culto(uuid, integer, jsonb, jsonb),
  public.salvar_modelo_culto(uuid, text, jsonb), public.excluir_modelo_culto(uuid) from public, anon, authenticated;
grant execute on function public.ler_folha_culto(uuid), public.listar_modelos_culto(), public.apoio_da_folha(uuid),
  public.salvar_folha_culto(uuid, integer, jsonb, jsonb), public.salvar_modelo_culto(uuid, text, jsonb), public.excluir_modelo_culto(uuid) to authenticated;
