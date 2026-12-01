-- Restrições do mês (specs/005-geracao-escalas-louvor, RF-034, contracts/banco-rpc.md).
-- Valem SÓ para o mês informado: toda leitura filtra pelo mês e esta função só mexe nele.
--
-- Erros: sem_permissao, ministerio_inativo, geracao_sem_regras, restricao_invalida.

-- Substitui o conjunto de restrições do mês (aceita qualquer dia do mês). Cada item:
--   {"tipo":"funcao_proibida","perfil_id":…,"funcao_id":…}
--   {"tipo":"funcao_em_datas","perfil_id":…,"funcao_id":…,"datas":["2026-11-29"]}
--   {"tipo":"limite_participacoes","perfil_id":…,"limite_preferido":2,"limite_maximo":3}
-- Tudo ou nada: qualquer item inválido desfaz a função inteira e o conjunto anterior continua valendo.
create function public.salvar_restricoes_mes(p_ministerio uuid, p_mes date, p_restricoes jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_mes date;
  v_item jsonb;
  v_funcao uuid;
  v_pessoa uuid;
  v_datas date[];
begin
  perform public.exigir_gestor_ministerio(p_ministerio);
  perform public.exigir_ministerio_com_regras(p_ministerio);
  if p_mes is null or p_restricoes is null or jsonb_typeof(p_restricoes) <> 'array' then
    raise exception 'restricao_invalida';
  end if;
  v_mes := date_trunc('month', p_mes::timestamp)::date;

  -- Trava o ministério: duas gravações simultâneas do mesmo mês acontecem uma depois da outra.
  perform 1 from public.ministerios where id = p_ministerio for update;
  delete from public.restricoes_mes where ministerio_id = p_ministerio and mes = v_mes;

  for v_item in select * from jsonb_array_elements(p_restricoes) loop
    v_pessoa := (v_item ->> 'perfil_id')::uuid;
    v_funcao := nullif(v_item ->> 'funcao_id', '')::uuid;
    if not public.eh_participante_aprovado(p_ministerio, v_pessoa) then
      raise exception 'restricao_invalida';
    end if;
    if v_funcao is not null and not exists (
      select 1 from public.funcoes_ministerio f where f.id = v_funcao and f.ministerio_id = p_ministerio and f.ativa
    ) then
      raise exception 'restricao_invalida';
    end if;
    select coalesce(array_agg(x::date order by x::date), '{}'::date[]) into v_datas
      from jsonb_array_elements_text(coalesce(v_item -> 'datas', '[]'::jsonb)) as x;
    -- As verificações de formato (campos de outro tipo, datas fora do mês, máximo menor que o
    -- preferido) ficam por conta das restrições da tabela, que sobem como check_violation.
    insert into public.restricoes_mes (
      ministerio_id, mes, tipo, perfil_id, funcao_id, datas, limite_preferido, limite_maximo, criada_por)
    values (
      p_ministerio, v_mes, (v_item ->> 'tipo')::public.tipo_restricao_mes, v_pessoa, v_funcao, v_datas,
      nullif(v_item ->> 'limite_preferido', '')::integer, nullif(v_item ->> 'limite_maximo', '')::integer, auth.uid());
  end loop;
exception
  when invalid_text_representation or invalid_datetime_format or datetime_field_overflow
       or check_violation or not_null_violation or foreign_key_violation or numeric_value_out_of_range then
    raise exception 'restricao_invalida';
end;
$$;

revoke execute on function public.salvar_restricoes_mes(uuid, date, jsonb) from public, anon;
grant execute on function public.salvar_restricoes_mes(uuid, date, jsonb) to authenticated;
