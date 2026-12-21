-- Só a ordem identifica os momentos no histórico. O conteúdo livre e responsáveis nunca são registrados.
select public.historico_cobrir('ordens_culto', '{
  "area":"agenda","tipo":"ordem_culto","id":"ocorrencia_id",
  "via":{"tabela":"ocorrencias_evento","fk":"ocorrencia_id","pk":"id","nome":"Culto de {data}"},
  "transicoes":{"situacao":{"publicada":"publicou"}},
  "toque":["versao"],"toque_campo":"momentos"
}');
select public.historico_cobrir_filho('momentos_culto', '{
  "area":"agenda","tipo":"ordem_culto","campo":"momentos","fk":"ocorrencia_id",
  "pai":{"tabela":"ordens_culto","pk":"ocorrencia_id",
         "via":{"tabela":"ocorrencias_evento","fk":"ocorrencia_id","pk":"id","nome":"Culto de {data}"}}
}');

-- O vínculo tem um registro explícito na escala. O set null por cascata fica no registro da Agenda.
select public.historico_cobrir('escalas', '{
  "area":"escalas","tipo":"escala","nome":"{evento} {data}","ministerio":"ministerio_id",
  "ignorar":["culto_ocorrencia_id"],
  "transicoes":{"situacao":{"publicada":"publicou","cancelada":"cancelou"}}
}');

create function public.folha_historico_copia(p_destino uuid, p_origem uuid, p_momentos integer, p_existia boolean, p_substituiu boolean)
returns void
language plpgsql
set search_path = public
as $$
declare
  v_data date;
  v_ministerio uuid;
begin
  select o.data, ev.ministerio_id into v_data, v_ministerio
  from public.ocorrencias_evento o join public.eventos ev on ev.id = o.evento_id
  where o.id = p_destino;

  perform public.historico_lote_resumir(
    'agenda', case when p_existia then 'alterou' else 'criou' end, 'ordem_culto', p_destino::text,
    'Culto de ' || to_char(v_data, 'DD/MM/YYYY'), v_ministerio,
    jsonb_build_object('copiada_de', p_origem, 'momentos', p_momentos, 'substituiu', p_substituiu)
  );
  -- Os gatilhos deferidos dos momentos encontram o resumo já gravado.
  perform public.historico_memo_marcar('ordem_culto:' || p_destino::text);
end;
$$;

create function public.folha_historico_ligacao(p_escala public.escalas, p_anterior uuid)
returns void
language plpgsql
set search_path = public
as $$
declare
  v_culto jsonb;
  v_acao text;
begin
  v_acao := case
    when p_escala.culto_ocorrencia_id is null then 'desligou'
    when p_anterior is null then 'ligou'
    else 'trocou'
  end;
  select jsonb_build_object('ocorrencia_id', o.id, 'titulo', ev.titulo, 'data', o.data)
  into v_culto
  from public.ocorrencias_evento o join public.eventos ev on ev.id = o.evento_id
  where o.id = coalesce(p_escala.culto_ocorrencia_id, p_anterior);

  perform public.historico_gravar(
    'escalas', 'alterou', 'escala', p_escala.id::text,
    p_escala.evento || ' ' || to_char(p_escala.data, 'DD/MM/YYYY'), p_escala.ministerio_id, null,
    '[]'::jsonb, jsonb_build_object('vinculo', v_acao, 'culto', v_culto)
  );
end;
$$;

revoke execute on function public.folha_historico_copia(uuid, uuid, integer, boolean, boolean),
  public.folha_historico_ligacao(public.escalas, uuid) from public, anon, authenticated, service_role;
grant execute on function public.copiar_ordem_culto(uuid, uuid, integer, boolean),
  public.ligar_escala_culto(uuid, uuid) to authenticated;
