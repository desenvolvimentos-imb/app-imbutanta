-- Geração de escalas do Louvor: cadastros de apoio (specs/005-geracao-escalas-louvor, RF-001 a RF-005).
-- Sexo, grupos familiares, dependências entre pessoas e exceções de acúmulo. Contrato:
-- specs/005-geracao-escalas-louvor/contracts/banco-rpc.md
--
-- Erros levantados (a mensagem é o código; o app traduz para português):
--   sem_permissao, nao_encontrado, ministerio_inativo, geracao_sem_regras, sexo_invalido,
--   grupo_invalido, pessoa_em_outro_grupo (detail = nome do grupo), dependencia_invalida,
--   dependencia_mutua, excecao_invalida.
-- TODA função exige gestor do ministério (líder ou administrador) e ministério com regras de geração.
-- As escritas exigem também ministério ativo (via `exigir_gestor_ministerio`). Quem não é gestor
-- recebe `sem_permissao` nas escritas e `null` nas leituras, sem revelar nada.

-- Grava, corrige ou remove (p_sexo nulo) o sexo de um participante ATIVO do ministério (RF-001).
-- Remover o dado atende ao pedido do titular (LGPD).
create function public.definir_sexo(p_ministerio uuid, p_perfil uuid, p_sexo public.sexo_pessoa)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.exigir_gestor_ministerio(p_ministerio);
  perform public.exigir_ministerio_com_regras(p_ministerio);
  if not public.eh_participante_aprovado(p_ministerio, p_perfil) then
    raise exception 'sexo_invalido';
  end if;
  if p_sexo is null then
    delete from public.sexos_participantes where ministerio_id = p_ministerio and perfil_id = p_perfil;
  else
    insert into public.sexos_participantes (ministerio_id, perfil_id, sexo, atualizado_por, atualizado_em)
    values (p_ministerio, p_perfil, p_sexo, auth.uid(), now())
    on conflict (ministerio_id, perfil_id)
    do update set sexo = excluded.sexo, atualizado_por = excluded.atualizado_por, atualizado_em = excluded.atualizado_em;
  end if;
end;
$$;

-- Tudo o que a tela de cadastros precisa, numa chamada. Só participantes ATIVOS e vínculos de quem
-- é ativo: quem saiu do ministério fica oculto (e volta a valer se retornar, RF-005).
create function public.listar_dados_apoio(p_ministerio uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.eh_gestor_de(p_ministerio) then
    return null;
  end if;
  perform public.exigir_ministerio_com_regras(p_ministerio);

  return jsonb_build_object(
    'funcoes', coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'nome', f.nome) order by f.nome, f.id)
        from public.funcoes_ministerio f
       where f.ministerio_id = p_ministerio and f.ativa), '[]'::jsonb),
    'participantes', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', p.id, 'nome', p.nome, 'sexo', s.sexo,
          'aptidoes', coalesce((
            select jsonb_agg(jsonb_build_object('funcao_id', f.id, 'funcao', f.nome, 'tipo', a.tipo) order by f.nome, f.id)
              from public.aptidoes a
              join public.funcoes_ministerio f on f.id = a.funcao_id and f.ativa
             where a.perfil_id = p.id and f.ministerio_id = p_ministerio), '[]'::jsonb))
        order by p.nome, p.id)
        from public.participacoes_ministerio pm
        join public.perfis p on p.id = pm.perfil_id and p.situacao = 'aprovado'
        left join public.sexos_participantes s on s.ministerio_id = p_ministerio and s.perfil_id = p.id
       where pm.ministerio_id = p_ministerio), '[]'::jsonb),
    'grupos', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', g.id, 'nome', g.nome,
          'integrantes', coalesce((
            select jsonb_agg(ig.perfil_id order by p2.nome, p2.id)
              from public.integrantes_grupo ig
              join public.perfis p2 on p2.id = ig.perfil_id and p2.situacao = 'aprovado'
             where ig.grupo_id = g.id
               and public.eh_participante_aprovado(p_ministerio, ig.perfil_id)), '[]'::jsonb))
        order by public.normalizar_nome_grupo(g.nome), g.id)
        from public.grupos_familiares g
       where g.ministerio_id = p_ministerio), '[]'::jsonb),
    'dependencias', coalesce((
      select jsonb_agg(jsonb_build_object('dependente_id', d.dependente_id, 'requerida_id', d.requerida_id)
                       order by d.dependente_id, d.requerida_id)
        from public.dependencias_pessoas d
       where d.ministerio_id = p_ministerio
         and public.eh_participante_aprovado(p_ministerio, d.dependente_id)
         and public.eh_participante_aprovado(p_ministerio, d.requerida_id)), '[]'::jsonb),
    'excecoes', coalesce((
      select jsonb_agg(jsonb_build_object('id', e.id, 'perfil_id', e.perfil_id, 'funcao_a', e.funcao_a, 'funcao_b', e.funcao_b)
                       order by e.perfil_id, e.funcao_a, e.funcao_b)
        from public.excecoes_acumulo e
       where e.ministerio_id = p_ministerio
         and public.eh_participante_aprovado(p_ministerio, e.perfil_id)), '[]'::jsonb)
  );
end;
$$;

-- Cria (p_grupo nulo) ou altera um grupo familiar (RF-002): nome de 2 a 60 caracteres e pelo menos
-- DOIS integrantes ativos do ministério; cada pessoa em no máximo um grupo. Ao editar, só saem os
-- integrantes ativos que não vieram na lista (quem saiu do ministério continua gravado, oculto).
-- Tudo ou nada: qualquer erro desfaz a função inteira.
create function public.salvar_grupo_familiar(p_ministerio uuid, p_grupo uuid, p_nome text, p_integrantes uuid[])
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nome text := btrim(coalesce(p_nome, ''));
  v_ids uuid[];
  v_grupo uuid;
  v_pessoa uuid;
  v_outro text;
begin
  perform public.exigir_gestor_ministerio(p_ministerio);
  perform public.exigir_ministerio_com_regras(p_ministerio);

  select coalesce(array_agg(distinct x), '{}'::uuid[]) into v_ids from unnest(coalesce(p_integrantes, '{}'::uuid[])) as x;
  if char_length(v_nome) not between 2 and 60 or cardinality(v_ids) < 2 then
    raise exception 'grupo_invalido';
  end if;
  if exists (select 1 from unnest(v_ids) as x where not public.eh_participante_aprovado(p_ministerio, x)) then
    raise exception 'grupo_invalido';
  end if;

  if p_grupo is null then
    begin
      insert into public.grupos_familiares (ministerio_id, nome) values (p_ministerio, v_nome) returning id into v_grupo;
    exception when unique_violation then
      raise exception 'grupo_invalido';
    end;
  else
    select id into v_grupo from public.grupos_familiares
     where id = p_grupo and ministerio_id = p_ministerio for update;
    if not found then
      raise exception 'nao_encontrado';
    end if;
    begin
      update public.grupos_familiares set nome = v_nome where id = v_grupo;
    exception when unique_violation then
      raise exception 'grupo_invalido';
    end;
  end if;

  -- Cada pessoa em um grupo só: o nome do grupo onde já está vai no `detail` da mensagem.
  foreach v_pessoa in array v_ids loop
    select g.nome into v_outro
      from public.integrantes_grupo ig
      join public.grupos_familiares g on g.id = ig.grupo_id
     where ig.ministerio_id = p_ministerio and ig.perfil_id = v_pessoa and ig.grupo_id <> v_grupo;
    if found then
      raise exception using message = 'pessoa_em_outro_grupo', detail = v_outro;
    end if;
  end loop;

  begin
    delete from public.integrantes_grupo ig
     where ig.grupo_id = v_grupo
       and not (ig.perfil_id = any (v_ids))
       and public.eh_participante_aprovado(p_ministerio, ig.perfil_id);
    insert into public.integrantes_grupo (grupo_id, ministerio_id, perfil_id)
    select v_grupo, p_ministerio, x from unnest(v_ids) as x
    on conflict (grupo_id, perfil_id) do nothing;
  exception when unique_violation then
    -- Corrida: outra pessoa pôs o mesmo integrante em outro grupo no mesmo instante.
    raise exception 'pessoa_em_outro_grupo';
  end;
  return v_grupo;
end;
$$;

create function public.remover_grupo_familiar(p_grupo uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ministerio uuid;
begin
  if auth.uid() is null then
    raise exception 'sem_permissao';
  end if;
  select ministerio_id into v_ministerio from public.grupos_familiares where id = p_grupo;
  if not found then
    raise exception using message =
      case when coalesce(public.papel_aprovado_atual() = 'administrador', false) then 'nao_encontrado' else 'sem_permissao' end;
  end if;
  perform public.exigir_gestor_ministerio(v_ministerio);
  perform public.exigir_ministerio_com_regras(v_ministerio);
  delete from public.grupos_familiares where id = p_grupo;
end;
$$;

-- "A só pode ser escalada quando B também estiver escalada no mesmo culto" (RF-003). Idempotente.
-- A mesma pessoa, ou alguém fora do ministério, é recusado; a dependência mútua também.
create function public.salvar_dependencia(p_ministerio uuid, p_dependente uuid, p_requerida uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.exigir_gestor_ministerio(p_ministerio);
  perform public.exigir_ministerio_com_regras(p_ministerio);
  if p_dependente is null or p_requerida is null or p_dependente = p_requerida
     or not public.eh_participante_aprovado(p_ministerio, p_dependente)
     or not public.eh_participante_aprovado(p_ministerio, p_requerida) then
    raise exception 'dependencia_invalida';
  end if;
  if exists (
    select 1 from public.dependencias_pessoas
     where ministerio_id = p_ministerio and dependente_id = p_requerida and requerida_id = p_dependente
  ) then
    raise exception 'dependencia_mutua';
  end if;
  insert into public.dependencias_pessoas (ministerio_id, dependente_id, requerida_id)
  values (p_ministerio, p_dependente, p_requerida)
  on conflict do nothing;
end;
$$;

create function public.remover_dependencia(p_ministerio uuid, p_dependente uuid, p_requerida uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.exigir_gestor_ministerio(p_ministerio);
  perform public.exigir_ministerio_com_regras(p_ministerio);
  delete from public.dependencias_pessoas
   where ministerio_id = p_ministerio and dependente_id = p_dependente and requerida_id = p_requerida;
end;
$$;

-- Pessoa autorizada a exercer DUAS funções no mesmo culto (RF-004). O par é guardado em ordem
-- canônica (A, B) = (B, A) e o cadastro é idempotente. Exige função ativa do ministério e aptidão
-- da pessoa nas duas.
create function public.salvar_excecao_acumulo(p_ministerio uuid, p_perfil uuid, p_funcao_a uuid, p_funcao_b uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_a uuid;
  v_b uuid;
  v_id uuid;
begin
  perform public.exigir_gestor_ministerio(p_ministerio);
  perform public.exigir_ministerio_com_regras(p_ministerio);
  if p_funcao_a is null or p_funcao_b is null or p_funcao_a = p_funcao_b
     or not public.eh_participante_aprovado(p_ministerio, p_perfil) then
    raise exception 'excecao_invalida';
  end if;
  v_a := least(p_funcao_a, p_funcao_b);
  v_b := greatest(p_funcao_a, p_funcao_b);
  if (select count(*) from public.funcoes_ministerio f
       where f.id in (v_a, v_b) and f.ministerio_id = p_ministerio and f.ativa) <> 2
     or (select count(*) from public.aptidoes a where a.perfil_id = p_perfil and a.funcao_id in (v_a, v_b)) <> 2 then
    raise exception 'excecao_invalida';
  end if;
  insert into public.excecoes_acumulo (ministerio_id, perfil_id, funcao_a, funcao_b)
  values (p_ministerio, p_perfil, v_a, v_b)
  on conflict (perfil_id, funcao_a, funcao_b) do nothing;
  select id into v_id from public.excecoes_acumulo where perfil_id = p_perfil and funcao_a = v_a and funcao_b = v_b;
  return v_id;
end;
$$;

create function public.remover_excecao_acumulo(p_excecao uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ministerio uuid;
begin
  if auth.uid() is null then
    raise exception 'sem_permissao';
  end if;
  select ministerio_id into v_ministerio from public.excecoes_acumulo where id = p_excecao;
  if not found then
    raise exception using message =
      case when coalesce(public.papel_aprovado_atual() = 'administrador', false) then 'nao_encontrado' else 'sem_permissao' end;
  end if;
  perform public.exigir_gestor_ministerio(v_ministerio);
  perform public.exigir_ministerio_com_regras(v_ministerio);
  delete from public.excecoes_acumulo where id = p_excecao;
end;
$$;

revoke execute on function public.definir_sexo(uuid, uuid, public.sexo_pessoa) from public, anon;
revoke execute on function public.listar_dados_apoio(uuid) from public, anon;
revoke execute on function public.salvar_grupo_familiar(uuid, uuid, text, uuid[]) from public, anon;
revoke execute on function public.remover_grupo_familiar(uuid) from public, anon;
revoke execute on function public.salvar_dependencia(uuid, uuid, uuid) from public, anon;
revoke execute on function public.remover_dependencia(uuid, uuid, uuid) from public, anon;
revoke execute on function public.salvar_excecao_acumulo(uuid, uuid, uuid, uuid) from public, anon;
revoke execute on function public.remover_excecao_acumulo(uuid) from public, anon;
grant execute on function public.definir_sexo(uuid, uuid, public.sexo_pessoa) to authenticated;
grant execute on function public.listar_dados_apoio(uuid) to authenticated;
grant execute on function public.salvar_grupo_familiar(uuid, uuid, text, uuid[]) to authenticated;
grant execute on function public.remover_grupo_familiar(uuid) to authenticated;
grant execute on function public.salvar_dependencia(uuid, uuid, uuid) to authenticated;
grant execute on function public.remover_dependencia(uuid, uuid, uuid) to authenticated;
grant execute on function public.salvar_excecao_acumulo(uuid, uuid, uuid, uuid) to authenticated;
grant execute on function public.remover_excecao_acumulo(uuid) to authenticated;
