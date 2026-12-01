-- Geração de escalas do Louvor: leitura do "retrato" do mês e da última geração
-- (specs/005-geracao-escalas-louvor, contracts/banco-rpc.md). O motor (TypeScript, puro) recebe este
-- retrato e devolve o resultado; o banco NÃO calcula a escala. Só gestor lê (líder ou administrador).

-- Retrato do mês, numa chamada. `p_mes` é qualquer dia do mês. Contém só participantes ATIVOS e
-- vínculos de quem é ativo (quem saiu fica oculto, sem ser apagado). As respostas de disponibilidade
-- vêm de TODAS as consultas do ministério com datas no mês (uma data está em no máximo uma consulta,
-- garantido pela 004), cada uma só com as datas do mês. Restrições: só as do mês pedido.
create function public.ler_dados_louvor(p_ministerio uuid, p_mes date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_inicio date := date_trunc('month', p_mes::timestamp)::date;
  v_fim date := (date_trunc('month', p_mes::timestamp) + interval '1 month')::date;
  v_ministerio public.ministerios;
begin
  if auth.uid() is null or not public.eh_gestor_de(p_ministerio) then
    return null;
  end if;
  perform public.exigir_ministerio_com_regras(p_ministerio);
  select * into v_ministerio from public.ministerios where id = p_ministerio;

  return jsonb_build_object(
    'ministerio', jsonb_build_object('id', v_ministerio.id, 'nome', v_ministerio.nome, 'ativo', v_ministerio.ativo),
    'mes', v_inicio,
    'hoje', public.hoje_sp(),
    'regras', coalesce((
      select jsonb_agg(jsonb_build_object('codigo', r.codigo, 'tipo', r.tipo, 'classificacao', r.classificacao, 'parametros', r.parametros)
                       order by r.ordem, r.codigo)
        from public.regras_ministerio r where r.ministerio_id = p_ministerio and r.ativa), '[]'::jsonb),
    -- Todas as funções (inclusive as desativadas): vagas e aptidões antigas ainda citam o nome delas.
    'funcoes', coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'nome', f.nome, 'ativa', f.ativa) order by f.nome, f.id)
        from public.funcoes_ministerio f where f.ministerio_id = p_ministerio), '[]'::jsonb),
    'pessoas', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', p.id, 'nome', p.nome, 'sexo', s.sexo,
          'aptidoes', coalesce((
            select jsonb_agg(jsonb_build_object('funcao_id', a.funcao_id, 'tipo', a.tipo) order by a.funcao_id)
              from public.aptidoes a
              join public.funcoes_ministerio f on f.id = a.funcao_id and f.ministerio_id = p_ministerio
             where a.perfil_id = p.id), '[]'::jsonb))
        order by p.nome, p.id)
        from public.participacoes_ministerio pm
        join public.perfis p on p.id = pm.perfil_id and p.situacao = 'aprovado'
        left join public.sexos_participantes s on s.ministerio_id = p_ministerio and s.perfil_id = p.id
       where pm.ministerio_id = p_ministerio), '[]'::jsonb),
    'grupos', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', g.id, 'nome', g.nome,
          'integrantes', coalesce((
            select jsonb_agg(ig.perfil_id order by ig.perfil_id)
              from public.integrantes_grupo ig
             where ig.grupo_id = g.id and public.eh_participante_aprovado(p_ministerio, ig.perfil_id)), '[]'::jsonb))
        order by g.id)
        from public.grupos_familiares g where g.ministerio_id = p_ministerio), '[]'::jsonb),
    'dependencias', coalesce((
      select jsonb_agg(jsonb_build_object('dependente_id', d.dependente_id, 'requerida_id', d.requerida_id)
                       order by d.dependente_id, d.requerida_id)
        from public.dependencias_pessoas d
       where d.ministerio_id = p_ministerio
         and public.eh_participante_aprovado(p_ministerio, d.dependente_id)
         and public.eh_participante_aprovado(p_ministerio, d.requerida_id)), '[]'::jsonb),
    'excecoes', coalesce((
      select jsonb_agg(jsonb_build_object('pessoa_id', e.perfil_id, 'funcao_a', e.funcao_a, 'funcao_b', e.funcao_b)
                       order by e.perfil_id, e.funcao_a, e.funcao_b)
        from public.excecoes_acumulo e
       where e.ministerio_id = p_ministerio and public.eh_participante_aprovado(p_ministerio, e.perfil_id)), '[]'::jsonb),
    'restricoes_mes', coalesce((
      select jsonb_agg(jsonb_build_object(
          'tipo', r.tipo, 'pessoa_id', r.perfil_id, 'funcao_id', r.funcao_id, 'datas', to_jsonb(r.datas),
          'limite_preferido', r.limite_preferido, 'limite_maximo', r.limite_maximo)
        order by r.tipo, r.perfil_id, r.id)
        from public.restricoes_mes r where r.ministerio_id = p_ministerio and r.mes = v_inicio), '[]'::jsonb),
    -- Escalas do mês NÃO canceladas, com as vagas na ordem em que foram montadas.
    'escalas', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', e.id, 'data', e.data, 'situacao', e.situacao,
          'vagas', coalesce((
            select jsonb_agg(jsonb_build_object('id', v.id, 'funcao_id', v.funcao_id, 'rotulo', v.rotulo, 'pessoa_id', v.perfil_id)
                             order by v.ordem, v.id)
              from public.vagas_escala v where v.escala_id = e.id), '[]'::jsonb))
        order by e.data, e.id)
        from public.escalas e
       where e.ministerio_id = p_ministerio and e.situacao <> 'cancelada' and e.data >= v_inicio and e.data < v_fim), '[]'::jsonb),
    -- Todas as consultas com datas no mês; resposta = ausência de linha significa "sem resposta".
    'consultas', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', c.id, 'titulo', c.titulo, 'aberta', public.consulta_esta_aberta(c),
          'datas', (
            select jsonb_agg(jsonb_build_object(
                'data', d.data,
                'respostas', coalesce((
                  select jsonb_object_agg(r.perfil_id, r.resposta)
                    from public.respostas_disponibilidade r
                   where r.data_id = d.id and public.eh_participante_aprovado(p_ministerio, r.perfil_id)), '{}'::jsonb))
              order by d.data)
              from public.datas_consulta d where d.consulta_id = c.id and d.data >= v_inicio and d.data < v_fim))
        order by c.criada_em, c.id)
        from public.consultas_disponibilidade c
       where c.ministerio_id = p_ministerio
         and exists (select 1 from public.datas_consulta d where d.consulta_id = c.id and d.data >= v_inicio and d.data < v_fim)), '[]'::jsonb),
    'excecoes_do_lider', coalesce((
      select jsonb_agg(jsonb_build_object('escala_id', x.escala_id, 'pessoa_id', x.perfil_id, 'regra', x.regra)
                       order by x.escala_id, x.perfil_id, x.regra)
        from public.excecoes_do_lider x
        join public.escalas e on e.id = x.escala_id
       where x.ministerio_id = p_ministerio and e.data >= v_inicio and e.data < v_fim and e.situacao <> 'cancelada'), '[]'::jsonb),
    -- Para pré-preencher o formulário ao gerar de novo o MESMO mês (não vale para outros meses).
    'ultima_geracao', (
      select jsonb_build_object('mes', g.mes, 'ministros', g.ministros, 'evento', g.evento, 'horario', to_char(g.horario, 'HH24:MI'))
        from public.geracoes_escala g where g.ministerio_id = p_ministerio and g.mes = v_inicio),
    'versao', public.versao_das_escalas_do_mes(p_ministerio, v_inicio)
  );
end;
$$;

-- Última geração do ministério com as limitações (RF-035). Não é recalculada depois de edições.
create function public.ler_ultima_geracao(p_ministerio uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  g public.geracoes_escala;
begin
  if auth.uid() is null or not public.eh_gestor_de(p_ministerio) then
    return null;
  end if;
  select * into g from public.geracoes_escala where ministerio_id = p_ministerio;
  if not found then
    return null;
  end if;
  return jsonb_build_object(
    'mes', g.mes, 'datas', to_jsonb(g.datas), 'evento', g.evento, 'horario', to_char(g.horario, 'HH24:MI'),
    'gerada_em', g.gerada_em,
    'gerada_por_nome', (select p.nome from public.perfis p where p.id = g.gerada_por),
    'resumo', g.resumo,
    'limitacoes', coalesce((
      select jsonb_agg(jsonb_build_object(
          'data', l.data, 'vaga', l.vaga, 'regra', l.regra, 'motivo', l.motivo, 'gravidade', l.gravidade)
        order by l.data, l.ordem, l.id)
        from public.limitacoes_geracao l where l.ministerio_id = p_ministerio), '[]'::jsonb));
end;
$$;

revoke execute on function public.ler_dados_louvor(uuid, date) from public, anon;
revoke execute on function public.ler_ultima_geracao(uuid) from public, anon;
grant execute on function public.ler_dados_louvor(uuid, date) to authenticated;
grant execute on function public.ler_ultima_geracao(uuid) to authenticated;
