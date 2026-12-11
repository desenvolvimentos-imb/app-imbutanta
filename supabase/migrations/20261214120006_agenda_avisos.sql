-- Feature 024 (agenda da igreja): avisos da agenda (categoria "Agenda" da 015) e lembrete na véspera.
-- Por padrão NINGUÉM é avisado: só quando quem gerencia marca "Avisar a igreja" (`p_avisar`). O aviso vai para quem PODE VER o evento (só liderança: administradores e
-- líderes de ministério ativo) e nunca para quem agiu (`criar_aviso` já recusa a própria pessoa, conta não aprovada, "No app" desligado e chave repetida).
-- Não há redefinição de `preferencia_efetiva`: a regra atual já dá "No app" ligado e "No aparelho" desligado para toda categoria fora de Escalas, Disponibilidade e Gestão.

create or replace function public.categoria_do_tipo(p_tipo public.tipo_aviso)
returns public.categoria_aviso
language sql
immutable
set search_path = public
as $$
  select case p_tipo
    when 'consulta_aberta' then 'disponibilidade'
    when 'lembrete_consulta_prazo' then 'disponibilidade'
    when 'informativo_novo' then 'informativos'
    when 'estudo_novo' then 'estudos'
    when 'pedido_entrada' then 'gestao'
    when 'conta_nova' then 'gestao'
    when 'evento_novo' then 'agenda'
    when 'evento_alterado' then 'agenda'
    when 'evento_cancelado' then 'agenda'
    when 'lembrete_evento_vespera' then 'agenda'
    else 'escalas_trocas'
  end::public.categoria_aviso;
$$;

-- Contas aprovadas que PODEM ver um evento (a mesma regra de `pode_ver_evento`, mas para outras pessoas que não quem está logada).
create function public.pessoas_que_veem_evento(p_so_lideranca boolean)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.id
    from public.perfis p
   where p.situacao = 'aprovado'
     and (not p_so_lideranca
          or p.papel = 'administrador'
          or exists (select 1 from public.participacoes_ministerio pm join public.ministerios m on m.id = pm.ministerio_id and m.ativo
                      where pm.perfil_id = p.id and pm.papel = 'lider'));
$$;

-- "Quando e onde" de um evento numa linha só, para saber se mudou data, horário ou local.
create function public.assinatura_do_quando(p_evento uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(string_agg(o.data || '|' || coalesce(o.hora_inicio::text, '') || '|' || coalesce(o.hora_fim::text, '') || '|' || o.dia_inteiro || '|' || coalesce(o.local, ''),
                             ';' order by o.data), '') || '#' || coalesce((select e.local from public.eventos e where e.id = p_evento), '')
    from public.ocorrencias_evento o where o.evento_id = p_evento;
$$;

-- Cria os avisos de um evento para quem pode vê-lo. O link leva à próxima ocorrência (ou à primeira). Os dados NÃO levam nome de pessoa.
create function public.avisar_evento(p_evento uuid, p_tipo public.tipo_aviso, p_chave text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ev    public.eventos;
  v_oc    public.ocorrencias_evento;
  v_dados jsonb;
  v_id    uuid;
  v_total integer := 0;
  r       record;
begin
  select * into v_ev from public.eventos where id = p_evento;
  if v_ev.id is null then
    return 0;
  end if;
  select * into v_oc from public.ocorrencias_evento o where o.evento_id = p_evento order by (o.data >= public.hoje_sp()) desc, o.data limit 1;
  v_dados := jsonb_build_object('titulo', v_ev.titulo, 'data', v_oc.data, 'horario', case when v_oc.dia_inteiro or v_oc.hora_inicio is null then null else to_char(v_oc.hora_inicio, 'HH24:MI') end);
  for r in select pessoas_que_veem_evento as perfil from public.pessoas_que_veem_evento(v_ev.so_lideranca) loop
    v_id := public.criar_aviso(p_perfil => r.perfil, p_tipo => p_tipo, p_dados => v_dados, p_link => '/agenda/' || v_oc.id, p_chave => p_chave);
    if v_id is not null then
      update public.avisos set evento_id = p_evento where id = v_id;
      v_total := v_total + 1;
    end if;
  end loop;
  return v_total;
end;
$$;

-- Funções de escrita da 0004, agora chamando `avisar_evento` quando `p_avisar`.
create or replace function public.criar_evento(
  p_ministerio uuid, p_titulo text, p_tipo public.tipo_evento, p_data date, p_hora_inicio time, p_hora_fim time, p_dia_inteiro boolean,
  p_local text, p_link text, p_descricao text, p_so_lideranca boolean, p_permite_reacoes boolean, p_pede_presenca boolean,
  p_repeticao public.repeticao_evento, p_repete_ate date, p_avisar boolean default false)
returns table (evento_id uuid, ocorrencia_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_evento uuid;
  v_datas  date[];
begin
  if auth.uid() is null or not public.pode_gerir_evento(p_ministerio) then
    raise exception 'sem_permissao';
  end if;
  if p_data is null or p_tipo is null or p_repeticao is null then
    raise exception 'dados_invalidos';
  end if;
  if p_ministerio is not null and not exists (select 1 from public.ministerios m where m.id = p_ministerio and m.ativo) then
    raise exception 'dados_invalidos';
  end if;
  if p_repeticao <> 'nao_repete' and (p_repete_ate is null or p_repete_ate < p_data or p_repete_ate > (p_data + interval '1 year')::date) then
    raise exception 'dados_invalidos';
  end if;

  v_datas := array(select public.datas_da_serie(p_data, p_repeticao, case when p_repeticao = 'nao_repete' then null else p_repete_ate end));
  if cardinality(v_datas) > 60 then
    raise exception 'limite_ocorrencias';
  end if;

  begin
    insert into public.eventos (ministerio_id, titulo, tipo, local, link, descricao, so_lideranca, permite_reacoes, pede_presenca,
                                repeticao, primeira_data, repete_ate, criado_por)
    values (p_ministerio, nullif(btrim(p_titulo), ''), p_tipo, nullif(btrim(p_local), ''), nullif(btrim(p_link), ''), nullif(btrim(p_descricao), ''),
            coalesce(p_so_lideranca, false), coalesce(p_permite_reacoes, true), coalesce(p_pede_presenca, false),
            p_repeticao, p_data, case when p_repeticao = 'nao_repete' then null else p_repete_ate end, auth.uid())
    returning id into v_evento;

    insert into public.ocorrencias_evento (evento_id, data, hora_inicio, hora_fim, dia_inteiro)
    select v_evento, d, case when p_dia_inteiro then null else p_hora_inicio end, case when p_dia_inteiro then null else p_hora_fim end, coalesce(p_dia_inteiro, false)
      from unnest(v_datas) d;
  exception when check_violation or not_null_violation then
    raise exception 'dados_invalidos';
  end;

  if p_avisar then
    perform public.avisar_evento(v_evento, 'evento_novo', 'evento-novo:' || v_evento);
  end if;

  return query select v_evento, o.id from public.ocorrencias_evento o where o.evento_id = v_evento order by o.data limit 1;
end;
$$;
create or replace function public.editar_evento(
  p_evento uuid, p_versao integer, p_escopo text, p_ocorrencia uuid,
  p_titulo text, p_tipo public.tipo_evento, p_data date, p_hora_inicio time, p_hora_fim time, p_dia_inteiro boolean,
  p_local text, p_link text, p_descricao text, p_so_lideranca boolean, p_permite_reacoes boolean, p_pede_presenca boolean,
  p_repete_ate date, p_avisar boolean default false)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ev      public.eventos;
  v_hoje    date := public.hoje_sp();
  v_local   text := nullif(btrim(p_local), '');
  v_hi      time := case when p_dia_inteiro then null else p_hora_inicio end;
  v_hf      time := case when p_dia_inteiro then null else p_hora_fim end;
  v_ate     date;
  v_datas   date[];
  v_antes   text;
begin
  v_ev := public.exigir_gestor_evento(p_evento);
  if v_ev.versao <> p_versao then
    raise exception 'conflito_versao';
  end if;
  if p_escopo not in ('esta', 'todas') then
    raise exception 'dados_invalidos';
  end if;
  v_antes := public.assinatura_do_quando(p_evento);

  begin
    if v_ev.repeticao <> 'nao_repete' and p_escopo = 'esta' then
      -- Só esta ocorrência: horário, dia inteiro, local e data. O resto do evento vale para todas e não muda aqui.
      if p_data is null or not exists (select 1 from public.ocorrencias_evento o where o.id = p_ocorrencia and o.evento_id = p_evento) then
        raise exception 'dados_invalidos';
      end if;
      update public.ocorrencias_evento
         set data = p_data, hora_inicio = v_hi, hora_fim = v_hf, dia_inteiro = coalesce(p_dia_inteiro, false),
             local = case when v_local is not distinct from v_ev.local then null else v_local end, excecao = true
       where id = p_ocorrencia;
      update public.eventos set versao = versao + 1, atualizado_em = now(), editado_em = now() where id = p_evento;
    else
      if p_titulo is null or p_tipo is null then
        raise exception 'dados_invalidos';
      end if;
      if v_ev.repeticao = 'nao_repete' then
        if p_data is null then
          raise exception 'dados_invalidos';
        end if;
        update public.eventos
           set titulo = nullif(btrim(p_titulo), ''), tipo = p_tipo, local = v_local, link = nullif(btrim(p_link), ''), descricao = nullif(btrim(p_descricao), ''),
               so_lideranca = coalesce(p_so_lideranca, false), permite_reacoes = coalesce(p_permite_reacoes, true), pede_presenca = coalesce(p_pede_presenca, false),
               primeira_data = p_data, versao = versao + 1, atualizado_em = now(), editado_em = now()
         where id = p_evento;
        update public.ocorrencias_evento
           set data = p_data, hora_inicio = v_hi, hora_fim = v_hf, dia_inteiro = coalesce(p_dia_inteiro, false), local = null
         where evento_id = p_evento;
      else
        v_ate := coalesce(p_repete_ate, v_ev.repete_ate);
        if v_ate < v_ev.primeira_data or v_ate > (v_ev.primeira_data + interval '1 year')::date then
          raise exception 'dados_invalidos';
        end if;
        v_datas := array(select public.datas_da_serie(v_ev.primeira_data, v_ev.repeticao, v_ate));
        if cardinality(v_datas) > 60 then
          raise exception 'limite_ocorrencias';
        end if;

        update public.eventos
           set titulo = nullif(btrim(p_titulo), ''), tipo = p_tipo, local = v_local, link = nullif(btrim(p_link), ''), descricao = nullif(btrim(p_descricao), ''),
               so_lideranca = coalesce(p_so_lideranca, false), permite_reacoes = coalesce(p_permite_reacoes, true), pede_presenca = coalesce(p_pede_presenca, false),
               repete_ate = v_ate, versao = versao + 1, atualizado_em = now(), editado_em = now()
         where id = p_evento;

        -- Encurtar: some só o futuro além da nova data final (o passado e suas reações e presenças ficam).
        delete from public.ocorrencias_evento where evento_id = p_evento and data > v_ate and data >= v_hoje;
        -- Das ocorrências de hoje em diante, as que NÃO são exceção recebem o horário novo no lugar (mesmo `id`: reações e presenças ficam).
        update public.ocorrencias_evento
           set hora_inicio = v_hi, hora_fim = v_hf, dia_inteiro = coalesce(p_dia_inteiro, false), local = null
         where evento_id = p_evento and data >= v_hoje and not excecao;
        -- Estender: só as datas DEPOIS da data final antiga ganham ocorrência (assim uma data de onde uma ocorrência foi movida não "volta").
        insert into public.ocorrencias_evento (evento_id, data, hora_inicio, hora_fim, dia_inteiro)
        select p_evento, d, v_hi, v_hf, coalesce(p_dia_inteiro, false) from unnest(v_datas) d where d > v_ev.repete_ate and d >= v_hoje
        on conflict (evento_id, data) do nothing;
      end if;
    end if;
  exception when check_violation or not_null_violation or unique_violation then
    raise exception 'dados_invalidos';
  end;

  -- Só mudar data, horário ou local avisa (e uma vez por versão); mudar o título ou a descrição, não.
  if p_avisar and v_antes is distinct from public.assinatura_do_quando(p_evento) then
    perform public.avisar_evento(p_evento, 'evento_alterado', 'evento-alterado:' || p_evento || ':' || (v_ev.versao + 1));
  end if;

  return v_ev.versao + 1;
end;
$$;
create or replace function public.cancelar_ocorrencias(p_evento uuid, p_versao integer, p_escopo text, p_ocorrencia uuid, p_cancelar boolean, p_avisar boolean default false)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ev    public.eventos;
  v_total integer;
begin
  v_ev := public.exigir_gestor_evento(p_evento);
  if v_ev.versao <> p_versao then
    raise exception 'conflito_versao';
  end if;
  if p_escopo not in ('esta', 'todas') or p_cancelar is null then
    raise exception 'dados_invalidos';
  end if;

  if v_ev.repeticao <> 'nao_repete' and p_escopo = 'esta' then
    if not exists (select 1 from public.ocorrencias_evento o where o.id = p_ocorrencia and o.evento_id = p_evento) then
      raise exception 'dados_invalidos';
    end if;
    update public.ocorrencias_evento set cancelada = p_cancelar, cancelada_em = case when p_cancelar then public.agora_sp() end
     where id = p_ocorrencia and cancelada is distinct from p_cancelar;
  elsif v_ev.repeticao = 'nao_repete' then
    update public.ocorrencias_evento set cancelada = p_cancelar, cancelada_em = case when p_cancelar then public.agora_sp() end
     where evento_id = p_evento and cancelada is distinct from p_cancelar;
  else
    update public.ocorrencias_evento set cancelada = p_cancelar, cancelada_em = case when p_cancelar then public.agora_sp() end
     where evento_id = p_evento and data >= public.hoje_sp() and cancelada is distinct from p_cancelar;
  end if;
  get diagnostics v_total = row_count;

  update public.eventos set versao = versao + 1, atualizado_em = now() where id = p_evento;
  if p_avisar and p_cancelar and v_total > 0 then
    perform public.avisar_evento(p_evento, 'evento_cancelado', 'evento-cancelado:' || p_evento || ':' || (v_ev.versao + 1));
  end if;
  return v_total;
end;
$$;
-- Lembrete na véspera, só entre 8h e 9h59 de São Paulo, para quem respondeu "Vou" numa ocorrência de AMANHÃ não cancelada e ainda PODE ver o evento. Uma vez por pessoa e
-- ocorrência (a chave leva a ocorrência). `criar_aviso` respeita "No app" desligado da categoria Agenda. Devolve quantos criou. O parâmetro de data existe para testar.
create function public.gerar_lembretes_agenda(p_agora timestamptz default now())
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_local timestamp := p_agora at time zone 'America/Sao_Paulo';
  v_hoje  date := v_local::date;
  v_hora  integer := extract(hour from v_local);
  v_total integer := 0;
  v_id    uuid;
  r       record;
begin
  if v_hora < 8 or v_hora >= 10 then
    return 0;
  end if;
  for r in
    select o.id as ocorrencia, o.hora_inicio, o.dia_inteiro, o.data, e.id as evento, e.titulo, pr.perfil_id
      from public.presencas_evento pr
      join public.ocorrencias_evento o on o.id = pr.ocorrencia_id
      join public.eventos e on e.id = o.evento_id
     where pr.resposta = 'vou' and not o.cancelada and o.data = v_hoje + 1
       and pr.perfil_id in (select public.pessoas_que_veem_evento(e.so_lideranca))
  loop
    v_id := public.criar_aviso(p_perfil => r.perfil_id, p_tipo => 'lembrete_evento_vespera',
                               p_dados => jsonb_build_object('titulo', r.titulo, 'data', r.data, 'horario', case when r.dia_inteiro or r.hora_inicio is null then null else to_char(r.hora_inicio, 'HH24:MI') end),
                               p_link => '/agenda/' || r.ocorrencia, p_chave => 'lembrete-evento:' || r.ocorrencia);
    if v_id is not null then
      update public.avisos set evento_id = r.evento where id = v_id;
      v_total := v_total + 1;
    end if;
  end loop;
  return v_total;
end;
$$;

-- Funções internas: ninguém de fora as executa (as de escrita acima mantêm as permissões que já tinham).
revoke execute on function public.pessoas_que_veem_evento(boolean) from public, anon, authenticated;
revoke execute on function public.assinatura_do_quando(uuid) from public, anon, authenticated;
revoke execute on function public.avisar_evento(uuid, public.tipo_aviso, text) from public, anon, authenticated;
revoke execute on function public.gerar_lembretes_agenda(timestamptz) from public, anon, authenticated;

select cron.schedule('gerar-lembretes-agenda', '*/30 * * * *', 'select public.gerar_lembretes_agenda()');
