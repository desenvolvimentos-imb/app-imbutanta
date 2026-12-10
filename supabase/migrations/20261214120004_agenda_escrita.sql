-- Feature 024: escrita de eventos. Todas as funções começam por: sessão obrigatória → carregar o evento → conferir `pode_gerir_evento` (senão `sem_permissao`) →
-- só então travar a linha (`for update`). A gravação do evento e das ocorrências é ATÔMICA (a mesma transação). Contrato: contracts/banco-rpc.md §3.
-- `p_avisar` já é aceito aqui; o aviso em si é ligado na migração …0006.

-- As datas de uma série. Mensal: âncora no dia da primeira data; em mês sem esse dia, cai no ÚLTIMO dia do mês, sempre calculado a partir da âncora
-- (31/01 → 28/02 → 31/03). O espelho em TypeScript (src/lib/agenda/repeticao.ts) é conferido por tests/integration/agenda-repeticao-espelho.test.ts.
create function public.datas_da_serie(p_inicio date, p_regra public.repeticao_evento, p_ate date)
returns setof date
language plpgsql
immutable
set search_path = public
as $$
begin
  if p_regra = 'nao_repete' or p_ate is null then
    return next p_inicio;
  elsif p_regra = 'semanal' then
    return query select d::date from generate_series(p_inicio::timestamp, p_ate::timestamp, interval '7 days') d;
  elsif p_regra = 'quinzenal' then
    return query select d::date from generate_series(p_inicio::timestamp, p_ate::timestamp, interval '14 days') d;
  else
    return query
      select x.d from (
        select least((date_trunc('month', p_inicio) + make_interval(months => k))::date + (extract(day from p_inicio)::integer - 1),
                     ((date_trunc('month', p_inicio) + make_interval(months => k + 1))::date - 1)) as d
          from generate_series(0, 400) k) x
       where x.d <= p_ate
       order by x.d;
  end if;
end;
$$;
revoke execute on function public.datas_da_serie(date, public.repeticao_evento, date) from public, anon;
grant execute on function public.datas_da_serie(date, public.repeticao_evento, date) to authenticated;

-- Confere que quem chama gere o evento, TRAVA a linha e a devolve. Evento inexistente: o administrador é avisado (`nao_encontrado`); os demais recebem
-- `sem_permissao`, para não revelar quais eventos existem. A permissão é conferida ANTES da trava.
create function public.exigir_gestor_evento(p_id uuid)
returns public.eventos
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ministerio uuid;
  v_evento     public.eventos;
begin
  if auth.uid() is null then
    raise exception 'sem_permissao';
  end if;
  select ministerio_id into v_ministerio from public.eventos where id = p_id;
  if not found then
    raise exception using message = case when public.papel_aprovado_atual() = 'administrador' then 'nao_encontrado' else 'sem_permissao' end;
  end if;
  if not public.pode_gerir_evento(v_ministerio) then
    raise exception 'sem_permissao';
  end if;
  select * into v_evento from public.eventos where id = p_id for update;
  if not found then
    raise exception using message = case when public.papel_aprovado_atual() = 'administrador' then 'nao_encontrado' else 'sem_permissao' end;
  end if;
  return v_evento;
end;
$$;
revoke execute on function public.exigir_gestor_evento(uuid) from public, anon, authenticated;

-- Cria o evento e TODAS as ocorrências (no máximo 60). `p_ministerio` nulo = "Igreja toda" (só administrador). Devolve o evento e a primeira ocorrência.
create function public.criar_evento(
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

  return query select v_evento, o.id from public.ocorrencias_evento o where o.evento_id = v_evento order by o.data limit 1;
end;
$$;

-- Edita. `p_escopo`: 'esta' (só a ocorrência `p_ocorrencia`: horário, dia inteiro, local e DATA) ou 'todas' (o evento e as ocorrências de hoje em diante
-- que não são exceção; frequência e dia da série não mudam; a data final pode ser estendida ou encurtada). Evento que não repete ignora o escopo.
-- `p_versao` diferente da atual → `conflito_versao`, sem gravar. Devolve a versão nova.
create function public.editar_evento(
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
begin
  v_ev := public.exigir_gestor_evento(p_evento);
  if v_ev.versao <> p_versao then
    raise exception 'conflito_versao';
  end if;
  if p_escopo not in ('esta', 'todas') then
    raise exception 'dados_invalidos';
  end if;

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

  return v_ev.versao + 1;
end;
$$;

-- Cancela (ou desfaz o cancelamento). 'esta' = a ocorrência `p_ocorrencia`; 'todas' = as de hoje em diante. Evento que não repete ignora o escopo.
-- Cancelado continua visível até passar e não aceita reação nem presença; as já dadas ficam. Devolve quantas ocorrências mudaram.
create function public.cancelar_ocorrencias(p_evento uuid, p_versao integer, p_escopo text, p_ocorrencia uuid, p_cancelar boolean, p_avisar boolean default false)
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
  return v_total;
end;
$$;

-- Exclui o evento; ocorrências, reações, presenças e avisos saem por cascata.
create function public.excluir_evento(p_evento uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.exigir_gestor_evento(p_evento);
  delete from public.eventos where id = p_evento;
end;
$$;

revoke execute on function public.criar_evento(uuid, text, public.tipo_evento, date, time, time, boolean, text, text, text, boolean, boolean, boolean, public.repeticao_evento, date, boolean) from public, anon;
revoke execute on function public.editar_evento(uuid, integer, text, uuid, text, public.tipo_evento, date, time, time, boolean, text, text, text, boolean, boolean, boolean, date, boolean) from public, anon;
revoke execute on function public.cancelar_ocorrencias(uuid, integer, text, uuid, boolean, boolean) from public, anon;
revoke execute on function public.excluir_evento(uuid) from public, anon;
grant execute on function public.criar_evento(uuid, text, public.tipo_evento, date, time, time, boolean, text, text, text, boolean, boolean, boolean, public.repeticao_evento, date, boolean) to authenticated;
grant execute on function public.editar_evento(uuid, integer, text, uuid, text, public.tipo_evento, date, time, time, boolean, text, text, text, boolean, boolean, boolean, date, boolean) to authenticated;
grant execute on function public.cancelar_ocorrencias(uuid, integer, text, uuid, boolean, boolean) to authenticated;
grant execute on function public.excluir_evento(uuid) to authenticated;
