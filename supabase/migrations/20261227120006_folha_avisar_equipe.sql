-- Feature 034: "Avisar a equipe" e o que falta na folha. A folha aparece na hora para quem serve; notificar é decisão de quem organiza.

alter table public.folhas_culto add column avisada_em timestamptz;
select public.historico_cobrir('folhas_culto', '{"area":"agenda","tipo":"culto","id":"ocorrencia_id","acao_fixa":"alterou","ocultas":["pregador_nome"],"pessoas":["pregador_id"],
  "ignorar":["versao","versao_musicas","alterada_em"],"via":{"tabela":"ocorrencias_evento","fk":"ocorrencia_id","pk":"id","nome":"Culto de {data}"}}');

-- Há algo escrito na folha (ordem, pregação ou músicas)? Interna.
create function public.folha_tem_conteudo(p_ocorrencia uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.momentos_culto where ocorrencia_id = p_ocorrencia)
      or exists (select 1 from public.musicas_culto where ocorrencia_id = p_ocorrencia)
      or exists (select 1 from public.folhas_culto where ocorrencia_id = p_ocorrencia and (pregador_id is not null or pregador_nome || tema || texto_base || serie <> ''));
$$;

-- 'vazia', 'nova' (nunca avisada), 'mudou' (mudou depois do último aviso), 'avisada' ou 'encerrada' (culto passado ou cancelado). Nulo para quem não organiza.
create function public.situacao_do_aviso(p_ocorrencia uuid)
returns jsonb language plpgsql stable security definer set search_path = public
as $$
declare
  v_o public.ocorrencias_evento;
  v_f public.folhas_culto;
begin
  if auth.uid() is null or not public.organizo_cultos() or not public.eh_culto(p_ocorrencia) then
    return null;
  end if;
  select * into v_o from public.ocorrencias_evento where id = p_ocorrencia;
  select * into v_f from public.folhas_culto where ocorrencia_id = p_ocorrencia;
  return jsonb_build_object('avisada_em', v_f.avisada_em, 'situacao', case
    when v_o.cancelada or v_o.data < public.hoje_sp() then 'encerrada'
    when not public.folha_tem_conteudo(p_ocorrencia) then 'vazia'
    when v_f.avisada_em is null then 'nova'
    when v_f.alterada_em > v_f.avisada_em then 'mudou'
    else 'avisada' end);
end;
$$;

-- Notifica quem serve: escalados sem recusa, quem prega e os responsáveis pelos momentos. Devolve quantas pessoas foram notificadas (quem toca no
-- botão não recebe, nem quem desligou a categoria).
create function public.avisar_equipe_culto(p_ocorrencia uuid)
returns integer language plpgsql security definer set search_path = public
as $$
declare
  v_situacao text;
  v_culto record;
  v_pessoa uuid;
  v_total integer := 0;
  v_marca text := floor(extract(epoch from clock_timestamp()) * 1000000)::bigint::text;
begin
  if auth.uid() is null or not public.organizo_cultos() or not public.eh_culto(p_ocorrencia) then
    raise exception 'sem_permissao';
  end if;
  perform 1 from public.folhas_culto where ocorrencia_id = p_ocorrencia for update; -- dois toques ao mesmo tempo avisam uma vez só
  v_situacao := public.situacao_do_aviso(p_ocorrencia) ->> 'situacao';
  if v_situacao = 'encerrada' then raise exception 'culto_encerrado'; end if;
  if v_situacao = 'vazia' then raise exception 'folha_vazia'; end if;
  if v_situacao = 'avisada' then raise exception 'equipe_ja_avisada'; end if;

  select e.titulo, o.data, o.hora_inicio into v_culto from public.ocorrencias_evento o join public.eventos e on e.id = o.evento_id where o.id = p_ocorrencia;
  for v_pessoa in
    select distinct v.perfil_id from public.escalas e join public.vagas_escala v on v.escala_id = e.id
     where e.ocorrencia_id = p_ocorrencia and v.perfil_id is not null and public.escalado_no_culto(p_ocorrencia, v.perfil_id)
    union
    select pregador_id from public.folhas_culto where ocorrencia_id = p_ocorrencia and pregador_id is not null
    union
    select responsavel_id from public.momentos_culto where ocorrencia_id = p_ocorrencia and responsavel_id is not null
  loop
    if public.criar_notificacao(p_perfil => v_pessoa, p_tipo => (case v_situacao when 'nova' then 'folha_pronta' else 'folha_mudou' end)::public.tipo_notificacao,
         p_dados => jsonb_strip_nulls(jsonb_build_object('evento', v_culto.titulo, 'data', to_char(v_culto.data, 'YYYY-MM-DD'), 'horario', to_char(v_culto.hora_inicio, 'HH24:MI'))),
         p_link => '/cultos/' || p_ocorrencia, p_chave => 'folha:' || p_ocorrencia || ':' || v_marca) is not null then
      v_total := v_total + 1;
    end if;
  end loop;
  -- Sem ninguém para receber (ainda sem escala publicada), a folha continua "nova": dá para avisar depois.
  if v_total > 0 then
    update public.folhas_culto set avisada_em = clock_timestamp() where ocorrencia_id = p_ocorrencia;
  end if;
  return v_total;
end;
$$;

-- As observações para a equipe também fazem parte da folha: mudá-las conta como mudança a avisar.
create function public.observacoes_mudam_a_folha()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  update public.folhas_culto set alterada_em = clock_timestamp() where ocorrencia_id = case when tg_op = 'DELETE' then old.ocorrencia_id else new.ocorrencia_id end;
  return null;
end;
$$;
create trigger observacoes_mudam_a_folha after insert or update of observacoes or delete on public.detalhes_culto
  for each row execute function public.observacoes_mudam_a_folha();

-- Pendências dos próximos cultos: agora também o que falta na folha, e quantas equipes o culto tem (sem nenhuma, a tela não pode dizer "sem pendências").
create or replace function public.pendencias_cultos()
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
             'total_equipes', (select count(*) from public.equipes_do_culto(o.id)),
             'sem_ordem', not exists (select 1 from public.momentos_culto m where m.ocorrencia_id = o.id),
             'sem_pregador', not exists (select 1 from public.folhas_culto f where f.ocorrencia_id = o.id and (f.pregador_id is not null or f.pregador_nome <> '')),
             'sem_musicas', not exists (select 1 from public.musicas_culto m where m.ocorrencia_id = o.id),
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

revoke execute on function public.folha_tem_conteudo(uuid), public.situacao_do_aviso(uuid), public.avisar_equipe_culto(uuid), public.observacoes_mudam_a_folha()
  from public, anon, authenticated;
grant execute on function public.situacao_do_aviso(uuid), public.avisar_equipe_culto(uuid) to authenticated;
