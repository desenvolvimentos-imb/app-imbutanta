-- Feature 031: quem vê e quem organiza o culto, e as leituras. Contrato: specs/031-culto-como-centro/contracts/banco-rpc.md.
-- O acesso é decidido AQUI: quem não pode recebe nulo ou lista vazia (a tela responde "não encontrado").

-- Administrador, ou quem participa do ministério responsável (ativo), com conta aprovada.
create function public.organizo_cultos()
returns boolean language sql stable security definer set search_path = public
as $$
  select coalesce(public.papel_aprovado_atual() = 'administrador', false)
      or exists (select 1 from public.participacoes_ministerio pm
                   join public.ministerios m on m.id = pm.ministerio_id and m.ativo and m.organiza_culto
                   join public.perfis p on p.id = pm.perfil_id and p.situacao = 'aprovado'
                  where pm.perfil_id = auth.uid());
$$;

create function public.eh_culto(p_ocorrencia uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.ocorrencias_evento o join public.eventos e on e.id = o.evento_id where o.id = p_ocorrencia and e.tipo = 'culto');
$$;

create function public.culto_cancelado(p_ocorrencia uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select coalesce((select cancelada from public.ocorrencias_evento where id = p_ocorrencia), false);
$$;

-- Escalado no culto: em uma escala PUBLICADA dele e sem ter recusado.
create function public.escalado_no_culto(p_ocorrencia uuid, p_perfil uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.escalas e
      join public.vagas_escala v on v.escala_id = e.id and v.perfil_id = p_perfil
     where e.ocorrencia_id = p_ocorrencia and e.situacao = 'publicada'
       and not exists (select 1 from public.respostas_escala r where r.escala_id = e.id and r.perfil_id = p_perfil and r.resposta = 'recusado'));
$$;

-- Veem a página: organizadores, líderes das equipes (marcadas ou com escala no culto) e escalados.
create function public.pode_ver_culto(p_ocorrencia uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select coalesce(
    public.papel_aprovado_atual() is not null
    and public.eh_culto(p_ocorrencia)
    and (
      public.organizo_cultos()
      or public.escalado_no_culto(p_ocorrencia, auth.uid())
      or exists (select 1 from public.ministerios_que_lidero() l
                   join public.ministerios m on m.id = l.id
                  where m.serve_no_culto
                     or exists (select 1 from public.escalas e where e.ocorrencia_id = p_ocorrencia and e.ministerio_id = m.id and e.situacao <> 'cancelada'))
    ), false);
$$;

-- As equipes de um culto: ministérios ativos marcados ou com escala publicada nele. Interna.
create function public.equipes_do_culto(p_ocorrencia uuid)
returns table (ministerio_id uuid, nome text, escala_id uuid, situacao text)
language sql stable security definer set search_path = public
as $$
  select m.id, m.nome, e.id,
         case when e.id is not null then 'definida'
              when f.ministerio_id is not null then 'nao_serve'
              else 'indefinida' end
    from public.ministerios m
    left join public.escalas e on e.ministerio_id = m.id and e.ocorrencia_id = p_ocorrencia and e.situacao = 'publicada'
    left join public.equipes_fora_do_culto f on f.ministerio_id = m.id and f.ocorrencia_id = p_ocorrencia
   where m.ativo and (m.serve_no_culto or e.id is not null)
   order by m.nome;
$$;

create function public.ler_culto(p_ocorrencia uuid)
returns jsonb language plpgsql stable security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_o public.ocorrencias_evento;
  v_e public.eventos;
  v_equipes jsonb;
  v_chave record;
  v_anterior uuid;
  v_proximo uuid;
begin
  if v_uid is null or not public.pode_ver_culto(p_ocorrencia) then
    return null;
  end if;
  select * into v_o from public.ocorrencias_evento where id = p_ocorrencia;
  select * into v_e from public.eventos where id = v_o.evento_id;

  -- Só nomes e funções de escalas publicadas, sem quem recusou. Nada de respostas, motivos, trocas ou rascunhos (FR-005).
  select coalesce(jsonb_agg(jsonb_build_object(
           'ministerio_id', q.ministerio_id, 'nome', q.nome, 'situacao', q.situacao,
           'pessoas', coalesce((
             select jsonb_agg(jsonb_build_object('nome', x.nome, 'funcoes', x.funcoes, 'eu', x.eu) order by x.ordem, x.nome)
               from (
                 select p.nome, v.perfil_id = v_uid as eu, min(v.ordem) as ordem, jsonb_agg(f.nome order by v.ordem, v.id) as funcoes
                   from public.vagas_escala v
                   join public.perfis p on p.id = v.perfil_id
                   join public.funcoes_ministerio f on f.id = v.funcao_id
                  where v.escala_id = q.escala_id
                    and not exists (select 1 from public.respostas_escala r
                                     where r.escala_id = v.escala_id and r.perfil_id = v.perfil_id and r.resposta = 'recusado')
                  group by v.perfil_id, p.nome
               ) x), '[]'::jsonb)
         ) order by q.nome), '[]'::jsonb)
    into v_equipes
    from public.equipes_do_culto(p_ocorrencia) q;

  -- Anterior e próximo entre os cultos que ESTA pessoa pode ver.
  select o.id into v_anterior from public.ocorrencias_evento o
    join public.eventos e on e.id = o.evento_id and e.tipo = 'culto'
   where (o.data, coalesce(o.hora_inicio, '00:00'::time), o.id) < (v_o.data, coalesce(v_o.hora_inicio, '00:00'::time), v_o.id)
     and public.pode_ver_culto(o.id)
   order by o.data desc, coalesce(o.hora_inicio, '00:00'::time) desc, o.id desc limit 1;
  select o.id into v_proximo from public.ocorrencias_evento o
    join public.eventos e on e.id = o.evento_id and e.tipo = 'culto'
   where (o.data, coalesce(o.hora_inicio, '00:00'::time), o.id) > (v_o.data, coalesce(v_o.hora_inicio, '00:00'::time), v_o.id)
     and public.pode_ver_culto(o.id)
   order by o.data, coalesce(o.hora_inicio, '00:00'::time), o.id limit 1;

  return jsonb_build_object(
    'culto', jsonb_build_object(
      'ocorrencia_id', v_o.id, 'evento_id', v_e.id, 'titulo', v_e.titulo, 'tipo', v_e.tipo, 'data', v_o.data,
      'hora_inicio', v_o.hora_inicio, 'hora_fim', v_o.hora_fim, 'dia_inteiro', v_o.dia_inteiro, 'local', coalesce(v_o.local, v_e.local),
      'ministerio_nome', public.nome_do_ministerio(v_e.ministerio_id), 'descricao', v_e.descricao, 'link', v_e.link,
      'cancelada', v_o.cancelada, 'repeticao', v_e.repeticao, 'so_lideranca', v_e.so_lideranca, 'editado_em', v_e.editado_em),
    'organizo', public.organizo_cultos(),
    'equipes', v_equipes,
    'observacoes', (select observacoes from public.detalhes_culto where ocorrencia_id = p_ocorrencia),
    'anterior', v_anterior,
    'proximo', v_proximo);
end;
$$;

-- Cartão do Início: o próximo culto, não cancelado, em que a pessoa está escalada, com as funções dela.
create function public.meu_proximo_culto()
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
   where not o.cancelada and o.data >= public.hoje_sp() and public.escalado_no_culto(o.id, v_uid)
   order by o.data, coalesce(o.hora_inicio, '00:00'::time), o.id
   limit 1;
  if not found then
    return null;
  end if;
  return jsonb_build_object(
    'ocorrencia_id', v_culto.id, 'titulo', v_culto.titulo, 'data', v_culto.data, 'hora_inicio', v_culto.hora_inicio,
    'funcoes', (
      select coalesce(jsonb_agg(jsonb_build_object('ministerio', m.nome, 'funcao', f.nome) order by m.nome, v.ordem), '[]'::jsonb)
        from public.escalas e
        join public.ministerios m on m.id = e.ministerio_id
        join public.vagas_escala v on v.escala_id = e.id and v.perfil_id = v_uid
        join public.funcoes_ministerio f on f.id = v.funcao_id
       where e.ocorrencia_id = v_culto.id and e.situacao = 'publicada'
         and not exists (select 1 from public.respostas_escala r where r.escala_id = e.id and r.perfil_id = v_uid and r.resposta = 'recusado')));
end;
$$;

-- Pendências dos próximos 35 dias, só para organizadores: contagens por equipe, sem nomes nem conteúdo de rascunho (FR-024).
create function public.pendencias_cultos()
returns jsonb language plpgsql stable security definer set search_path = public
as $$
declare
  v_hoje date := public.hoje_sp();
begin
  if auth.uid() is null or not public.organizo_cultos() then
    return null;
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'ocorrencia_id', o.id, 'titulo', ev.titulo, 'data', o.data, 'hora_inicio', o.hora_inicio,
             'equipes', coalesce((
               select jsonb_agg(jsonb_build_object('ministerio_id', t.ministerio_id, 'nome', t.nome, 'sem_escala', t.sem_escala,
                                                   'vagas_vazias', t.vazias, 'sem_resposta', t.pendentes) order by t.nome)
                 from (
                   select q.ministerio_id, q.nome, q.escala_id is null as sem_escala,
                          (select count(*) from public.vagas_escala v
                            where v.escala_id = q.escala_id
                              and (v.perfil_id is null or exists (select 1 from public.respostas_escala r
                                    where r.escala_id = v.escala_id and r.perfil_id = v.perfil_id and r.resposta = 'recusado'))) as vazias,
                          (select count(distinct v.perfil_id) from public.vagas_escala v
                            where v.escala_id = q.escala_id and v.perfil_id is not null
                              and not exists (select 1 from public.respostas_escala r where r.escala_id = v.escala_id and r.perfil_id = v.perfil_id)) as pendentes
                     from public.equipes_do_culto(o.id) q
                    where q.situacao <> 'nao_serve'
                 ) t
                where t.sem_escala or t.vazias > 0 or t.pendentes > 0), '[]'::jsonb))
           order by o.data, coalesce(o.hora_inicio, '00:00'::time), o.id)
      from public.ocorrencias_evento o
      join public.eventos ev on ev.id = o.evento_id and ev.tipo = 'culto'
     where not o.cancelada and o.data between v_hoje and v_hoje + 35), '[]'::jsonb);
end;
$$;

create function public.salvar_observacoes_culto(p_ocorrencia uuid, p_texto text)
returns void language plpgsql security definer set search_path = public
as $$
declare
  v_texto text := btrim(coalesce(p_texto, ''));
begin
  if auth.uid() is null or not public.organizo_cultos() or not public.eh_culto(p_ocorrencia) then
    raise exception 'sem_permissao';
  end if;
  if char_length(v_texto) > 1000 then
    raise exception 'dados_invalidos';
  end if;
  if v_texto = '' then
    delete from public.detalhes_culto where ocorrencia_id = p_ocorrencia;
  else
    insert into public.detalhes_culto (ocorrencia_id, observacoes) values (p_ocorrencia, v_texto)
    on conflict (ocorrencia_id) do update set observacoes = excluded.observacoes, atualizado_em = now();
  end if;
end;
$$;

create function public.marcar_equipe_no_culto(p_ocorrencia uuid, p_ministerio uuid, p_serve boolean)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null or not public.organizo_cultos() or not public.eh_culto(p_ocorrencia) then
    raise exception 'sem_permissao';
  end if;
  if p_serve is null or not exists (select 1 from public.ministerios m where m.id = p_ministerio and m.ativo) then
    raise exception 'dados_invalidos';
  end if;
  if p_serve then
    delete from public.equipes_fora_do_culto where ocorrencia_id = p_ocorrencia and ministerio_id = p_ministerio;
  else
    if exists (select 1 from public.escalas e where e.ocorrencia_id = p_ocorrencia and e.ministerio_id = p_ministerio and e.situacao = 'publicada') then
      raise exception 'equipe_com_escala';
    end if;
    insert into public.equipes_fora_do_culto (ocorrencia_id, ministerio_id) values (p_ocorrencia, p_ministerio) on conflict do nothing;
  end if;
end;
$$;

create function public.ler_configuracao_culto()
returns jsonb language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or public.papel_aprovado_atual() is distinct from 'administrador' then
    return null;
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nome', nome, 'serve', serve_no_culto, 'organiza', organiza_culto) order by nome), '[]'::jsonb)
            from public.ministerios where ativo);
end;
$$;

create function public.configurar_culto(p_equipes uuid[], p_responsavel uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null or public.papel_aprovado_atual() is distinct from 'administrador' then
    raise exception 'sem_permissao';
  end if;
  if p_responsavel is not null and not exists (select 1 from public.ministerios where id = p_responsavel and ativo) then
    raise exception 'dados_invalidos';
  end if;
  update public.ministerios set serve_no_culto = (id = any (coalesce(p_equipes, '{}')))
   where ativo and serve_no_culto is distinct from (id = any (coalesce(p_equipes, '{}')));
  -- Primeiro tira o responsável antigo, depois põe o novo (o índice único não admite dois nem por um instante).
  update public.ministerios set organiza_culto = false where organiza_culto and id is distinct from p_responsavel;
  update public.ministerios set organiza_culto = true where id = p_responsavel and not organiza_culto;
end;
$$;

-- Cultos que um líder pode escolher: de hoje em diante, não cancelados.
create function public.cultos_para_escala()
returns table (ocorrencia_id uuid, titulo text, data date, hora_inicio time)
language sql stable security definer set search_path = public
as $$
  select o.id, e.titulo, o.data, o.hora_inicio
    from public.ocorrencias_evento o
    join public.eventos e on e.id = o.evento_id and e.tipo = 'culto'
   where not o.cancelada and o.data >= public.hoje_sp()
     and (coalesce(public.papel_aprovado_atual() = 'administrador', false) or exists (select 1 from public.ministerios_que_lidero()))
   order by o.data, coalesce(o.hora_inicio, '00:00'::time), o.id
   limit 120;
$$;

-- O culto de cada escala que a pessoa pode ler (para mostrar "Culto cancelado" e o caminho até a página).
create function public.cultos_das_escalas(p_escalas uuid[])
returns table (escala_id uuid, ocorrencia_id uuid, titulo text, cancelado boolean, pode_ver boolean)
language sql stable security definer set search_path = public
as $$
  select es.id, o.id, ev.titulo, o.cancelada, public.pode_ver_culto(o.id)
    from public.escalas es
    join public.ocorrencias_evento o on o.id = es.ocorrencia_id
    join public.eventos ev on ev.id = o.evento_id
   where es.id = any (p_escalas)
     and public.papel_aprovado_atual() is not null
     and (public.eh_gestor_de(es.ministerio_id)
          or (es.situacao = 'publicada' and public.eh_participante_de(es.ministerio_id))
          or exists (select 1 from public.vagas_escala v where v.escala_id = es.id and v.perfil_id = auth.uid()));
$$;

-- Quantas escalas perderiam o culto se o evento fosse excluído (aviso antes de confirmar).
create function public.contar_escalas_do_evento(p_evento uuid)
returns integer language sql stable security definer set search_path = public
as $$
  select case when exists (select 1 from public.eventos e where e.id = p_evento and public.pode_gerir_evento(e.ministerio_id))
    then (select count(*)::integer from public.escalas es join public.ocorrencias_evento o on o.id = es.ocorrencia_id where o.evento_id = p_evento)
    else 0 end;
$$;

revoke execute on function public.organizo_cultos(), public.eh_culto(uuid), public.culto_cancelado(uuid), public.escalado_no_culto(uuid, uuid),
  public.pode_ver_culto(uuid), public.equipes_do_culto(uuid), public.ler_culto(uuid), public.meu_proximo_culto(), public.pendencias_cultos(),
  public.salvar_observacoes_culto(uuid, text), public.marcar_equipe_no_culto(uuid, uuid, boolean), public.ler_configuracao_culto(),
  public.configurar_culto(uuid[], uuid), public.cultos_para_escala(), public.cultos_das_escalas(uuid[]), public.contar_escalas_do_evento(uuid)
  from public, anon, authenticated;
grant execute on function public.organizo_cultos(), public.pode_ver_culto(uuid), public.ler_culto(uuid), public.meu_proximo_culto(), public.pendencias_cultos(),
  public.salvar_observacoes_culto(uuid, text), public.marcar_equipe_no_culto(uuid, uuid, boolean), public.ler_configuracao_culto(),
  public.configurar_culto(uuid[], uuid), public.cultos_para_escala(), public.cultos_das_escalas(uuid[]), public.contar_escalas_do_evento(uuid)
  to authenticated;
