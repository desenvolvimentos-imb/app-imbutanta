-- Regras editáveis do Louvor (specs/006-regras-editaveis-louvor): a geração e a leitura passam a usar
-- SÓ a versão vigente (a publicada de maior número). Substitui, por migração nova, as funções da 005 que
-- liam "as regras ativas do ministério" (a 005 não é editada). Também ensina a semeadura a criar a versão 1.

-- A versão vigente do ministério: a publicada de maior número (nula se não houver). Interna.
create function public.versao_vigente_id(p_ministerio uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select v.id from public.versoes_regras v
   where v.ministerio_id = p_ministerio and v.numero is not null
   order by v.numero desc limit 1;
$$;

-- Copia as regras de uma versão para outra do mesmo ministério (edição, restauração). Interna.
create function public.copiar_regras_para_versao(p_origem uuid, p_destino uuid)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.regras_ministerio
    (ministerio_id, versao_id, codigo, tipo, classificacao, parametros, ordem, ativa, observacao, essencial)
  select d.ministerio_id, d.id, r.codigo, r.tipo, r.classificacao, r.parametros, r.ordem, r.ativa, r.observacao, r.essencial
    from public.regras_ministerio r
    join public.versoes_regras d on d.id = p_destino
   where r.versao_id = p_origem;
$$;

-- Cadastra as regras padrão do ministério como VERSÃO 1, se ele ainda não tem nenhuma versão. Idempotente:
-- não cria outra versão nem altera a que existe (uma regra editada continua como está). Interna.
-- A versão nasce sem número, recebe as regras e só então é publicada como 1 (o gatilho de imutabilidade
-- não deixa inserir regra em versão publicada).
create or replace function public.semear_regras_louvor(p_ministerio uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v uuid;
begin
  if exists (select 1 from public.versoes_regras where ministerio_id = p_ministerio) then
    return;
  end if;
  insert into public.versoes_regras (ministerio_id) values (p_ministerio) returning id into v;
  insert into public.regras_ministerio (ministerio_id, versao_id, codigo, tipo, classificacao, parametros, ordem, essencial) values
    (p_ministerio, v, 'elegibilidade', 'elegibilidade', 'obrigatoria',
     '{"somente_resposta":"disponivel","exigir_participante_ativo":true,"exigir_aptidao":true}', 1, true),
    (p_ministerio, v, 'composicao_vocal', 'composicao_sexo', 'obrigatoria',
     '{"vagas":["Ministro de Louvor","Vocal 1","Vocal 2"],"feminino":2,"masculino":1,"funcao_excluida":"Vocal 3"}', 2, true),
    (p_ministerio, v, 'vocal3_complementar', 'limite_participacoes', 'obrigatoria',
     '{"escopo":"funcao","funcao":"Vocal 3","maximo_por_mes":1,"nao_ocupa_vagas":["Ministro de Louvor","Vocal 1","Vocal 2"],"completa_composicao":false}', 3, false),
    (p_ministerio, v, 'uma_funcao_por_culto', 'excecao_acumulo', 'obrigatoria',
     '{"maximo_vagas_por_culto":1,"conta_uma_participacao":true}', 4, true),
    (p_ministerio, v, 'dependencia_pessoas', 'dependencia_pessoas', 'obrigatoria',
     '{"mesmo_culto":true}', 5, true),
    (p_ministerio, v, 'limite_mensal', 'limite_participacoes', 'preferencia',
     '{"escopo":"pessoa","preferido":2,"pode_ultrapassar_para":["vaga_principal","audio_minimo"]}', 6, false),
    (p_ministerio, v, 'equilibrio', 'prioridade_preenchimento', 'preferencia',
     '{"variante":"equilibrio","funcao_sem_igualar":"Vocal 3"}', 7, false),
    (p_ministerio, v, 'audio_duas_pessoas', 'prioridade_preenchimento', 'preferencia',
     '{"variante":"audio","funcao":"Áudio","desejado":2,"minimo":1,"nao_ultrapassar_limite_para_segunda":true}', 8, false),
    (p_ministerio, v, 'instrumento_antes_audio', 'prioridade_preenchimento', 'preferencia',
     '{"variante":"instrumento_antes_audio","funcao_audio":"Áudio"}', 9, false),
    (p_ministerio, v, 'dependente_no_audio', 'prioridade_preenchimento', 'preferencia',
     '{"variante":"dependente_no_audio","funcao":"Áudio"}', 10, false),
    (p_ministerio, v, 'afinidade_familiar', 'afinidade_familiar', 'preferencia',
     '{"mesmo_culto":true}', 11, false),
    (p_ministerio, v, 'ordem_de_conflito', 'prioridade_preenchimento', 'obrigatoria',
     '{"variante":"ordem_de_conflito","ordem":["obrigatorias","vagas_principais","audio_minimo","limite_e_equilibrio","audio_segunda_vaga","afinidade_familiar"]}', 12, true);
  update public.versoes_regras set numero = 1, publicada_em = now(), nota = 'Regras iniciais' where id = v;
end;
$$;

-- Regras ATIVAS da versão VIGENTE, em ordem. Só gestor (líder ou administrador); os demais recebem
-- `null`, sem revelar nada. O texto em português é montado pelo app (descreverRegra).
create or replace function public.listar_regras(p_ministerio uuid)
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
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'codigo', r.codigo, 'tipo', r.tipo, 'classificacao', r.classificacao,
             'parametros', r.parametros, 'ordem', r.ordem)
           order by r.ordem, r.codigo)
      from public.regras_ministerio r
     where r.versao_id = public.versao_vigente_id(p_ministerio) and r.ativa), '[]'::jsonb);
end;
$$;

-- O chamador é gestor E o ministério tem regras de geração (na vigente)? Usada para mostrar o atalho "Louvor".
create or replace function public.ministerio_tem_geracao(p_ministerio uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null
         and public.eh_gestor_de(p_ministerio)
         and exists (select 1 from public.regras_ministerio r
                      where r.versao_id = public.versao_vigente_id(p_ministerio) and r.ativa);
$$;

create or replace function public.exigir_ministerio_com_regras(p_ministerio uuid)
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.regras_ministerio r
     where r.versao_id = public.versao_vigente_id(p_ministerio) and r.ativa
  ) then
    raise exception 'geracao_sem_regras';
  end if;
end;
$$;

-- Retrato do mês, agora com as regras da versão vigente e o campo `versao_regras` (id, número e data).
create or replace function public.ler_dados_louvor(p_ministerio uuid, p_mes date)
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
  v_versao uuid;
begin
  if auth.uid() is null or not public.eh_gestor_de(p_ministerio) then
    return null;
  end if;
  perform public.exigir_ministerio_com_regras(p_ministerio);
  select * into v_ministerio from public.ministerios where id = p_ministerio;
  v_versao := public.versao_vigente_id(p_ministerio);

  return jsonb_build_object(
    'ministerio', jsonb_build_object('id', v_ministerio.id, 'nome', v_ministerio.nome, 'ativo', v_ministerio.ativo),
    'mes', v_inicio,
    'hoje', public.hoje_sp(),
    'regras', coalesce((
      select jsonb_agg(jsonb_build_object('codigo', r.codigo, 'tipo', r.tipo, 'classificacao', r.classificacao, 'parametros', r.parametros)
                       order by r.ordem, r.codigo)
        from public.regras_ministerio r where r.versao_id = v_versao and r.ativa), '[]'::jsonb),
    -- Qual versão das regras gerou o retrato: a geração a registra e recusa gravar se ela mudou (006).
    'versao_regras', (
      select jsonb_build_object('id', v.id, 'numero', v.numero, 'publicada_em', v.publicada_em)
        from public.versoes_regras v where v.id = v_versao),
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

revoke execute on function public.versao_vigente_id(uuid) from public, anon, authenticated;
revoke execute on function public.copiar_regras_para_versao(uuid, uuid) from public, anon, authenticated;
