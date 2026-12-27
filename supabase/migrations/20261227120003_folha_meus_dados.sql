-- Feature 032: "Meus dados" ganha os cultos em que a pessoa prega ou é responsável por um momento (agenda.cultos). O resto é igual à versão anterior.
CREATE OR REPLACE FUNCTION public.meus_dados()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_id uuid := auth.uid();
begin
  if v_id is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;

  return jsonb_build_object(
    'conta', (
      select jsonb_build_object(
        'nome', p.nome,
        'email', p.email,
        'sexo', d.sexo,
        'telefone', d.telefone_e164,
        'telefone_pais', d.telefone_pais,
        'papel', p.papel,
        'situacao', p.situacao,
        'criado_em', p.criado_em,
        'maioridade_confirmada_em', d.maioridade_confirmada_em,
        'ultimo_download_em', (select max(dl.baixado_em) from public.downloads_meus_dados dl where dl.perfil_id = v_id))
        from public.perfis p
        left join public.dados_pessoais d on d.perfil_id = p.id
       where p.id = v_id),
    'ministerios', jsonb_build_object(
      'participacoes', coalesce((
        select jsonb_agg(jsonb_build_object('ministerio', m.nome, 'papel', pm.papel, 'desde', pm.desde) order by pm.desde desc)
          from public.participacoes_ministerio pm
          join public.ministerios m on m.id = pm.ministerio_id
         where pm.perfil_id = v_id), '[]'::jsonb),
      'pedidos', coalesce((
        select jsonb_agg(jsonb_build_object('ministerio', m.nome, 'situacao', pe.situacao, 'criado_em', pe.criado_em, 'decidido_em', pe.decidido_em)
                         order by pe.criado_em desc)
          from public.pedidos_entrada_ministerio pe
          join public.ministerios m on m.id = pe.ministerio_id
         where pe.perfil_id = v_id), '[]'::jsonb)),
    'escalas', jsonb_build_object(
      'vagas', coalesce((
        select jsonb_agg(jsonb_build_object('evento', e.evento, 'data', e.data, 'horario', e.horario, 'ministerio', m.nome,
                                            'funcao', f.nome, 'rotulo', va.rotulo, 'situacao_escala', e.situacao)
                         order by e.data desc, e.horario desc)
          from public.vagas_escala va
          join public.escalas e on e.id = va.escala_id
          join public.ministerios m on m.id = e.ministerio_id
          join public.funcoes_ministerio f on f.id = va.funcao_id
         where va.perfil_id = v_id), '[]'::jsonb),
      'respostas', coalesce((
        select jsonb_agg(jsonb_build_object('evento', e.evento, 'data', e.data, 'ministerio', m.nome, 'resposta', r.resposta,
                                            'motivo', r.motivo, 'respondida_em', r.respondida_em)
                         order by r.respondida_em desc)
          from public.respostas_escala r
          join public.escalas e on e.id = r.escala_id
          join public.ministerios m on m.id = e.ministerio_id
         where r.perfil_id = v_id), '[]'::jsonb),
      -- Pedido de troca: só o LADO da pessoa, a situação, a data e a escala. O id e o nome da outra pessoa nunca saem.
      'trocas', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'lado', case when t.solicitante_id = v_id then 'pediu' else 'foi_indicada' end,
                 'situacao', t.situacao, 'criado_em', t.criado_em, 'evento', e.evento, 'data', e.data, 'ministerio', m.nome)
               order by t.criado_em desc)
          from public.pedidos_troca t
          join public.escalas e on e.id = t.escala_id
          join public.ministerios m on m.id = e.ministerio_id
         where t.solicitante_id = v_id or t.indicada_id = v_id), '[]'::jsonb)),
    'disponibilidade', jsonb_build_object(
      'respostas', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'consulta', c.titulo, 'ministerio', m.nome, 'data', dc.data, 'resposta', rd.resposta, 'atualizada_em', rd.atualizada_em,
                 -- Só diz SE um líder preencheu, nunca quem.
                 'preenchida_por_lider', rd.preenchida_por is not null and rd.preenchida_por <> v_id)
               order by dc.data desc)
          from public.respostas_disponibilidade rd
          join public.datas_consulta dc on dc.id = rd.data_id
          join public.consultas_disponibilidade c on c.id = dc.consulta_id
          join public.ministerios m on m.id = c.ministerio_id
         where rd.perfil_id = v_id), '[]'::jsonb),
      'observacoes', coalesce((
        select jsonb_agg(jsonb_build_object('consulta', c.titulo, 'ministerio', m.nome, 'texto', o.texto, 'atualizada_em', o.atualizada_em)
                         order by o.atualizada_em desc)
          from public.observacoes_disponibilidade o
          join public.consultas_disponibilidade c on c.id = o.consulta_id
          join public.ministerios m on m.id = c.ministerio_id
         where o.perfil_id = v_id), '[]'::jsonb)),
    'quiz', jsonb_build_object(
      'tentativas', coalesce((
        select jsonb_agg(jsonb_build_object('estudo', s.titulo, 'acertos', t.acertos, 'total', t.total, 'criado_em', t.criado_em)
                         order by t.criado_em desc)
          from public.tentativas_quiz t
          join public.quizzes q on q.id = t.quiz_id
          join public.estudos s on s.id = q.estudo_id
         where t.pessoa_id = v_id), '[]'::jsonb)),
    'progresso', jsonb_build_object(
      'conclusoes', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'estudo', case when public.pode_ler_estudo(s.ministerio_id, s.situacao) then s.titulo
                                else 'Estudo de um ministério do qual você não participa mais' end,
                 'concluido_em', c.concluido_em)
               order by c.concluido_em desc)
          from public.conclusoes_estudo c
          join public.estudos s on s.id = c.estudo_id
         where c.pessoa_id = v_id), '[]'::jsonb)),
    'agenda', jsonb_build_object(
      'reacoes', coalesce((
        select jsonb_agg(jsonb_build_object('evento', e.titulo, 'data', o.data, 'emoji', r.emoji, 'criado_em', r.criado_em) order by r.criado_em desc)
          from public.reacoes_evento r
          join public.ocorrencias_evento o on o.id = r.ocorrencia_id
          join public.eventos e on e.id = o.evento_id
         where r.perfil_id = v_id), '[]'::jsonb),
      'presencas', coalesce((
        select jsonb_agg(jsonb_build_object('evento', e.titulo, 'data', o.data, 'resposta', p.resposta, 'criado_em', p.criado_em) order by p.criado_em desc)
          from public.presencas_evento p
          join public.ocorrencias_evento o on o.id = p.ocorrencia_id
          join public.eventos e on e.id = o.evento_id
         where p.perfil_id = v_id), '[]'::jsonb),
      'eventos', coalesce((
        select jsonb_agg(jsonb_build_object('titulo', e.titulo, 'primeira_data', e.primeira_data, 'criado_em', e.criado_em) order by e.criado_em desc)
          from public.eventos e where e.criado_por = v_id), '[]'::jsonb),
      'cultos', coalesce((
        select jsonb_agg(jsonb_build_object('evento', e.titulo, 'data', o.data, 'participacao', t.participacao) order by o.data desc, t.participacao)
          from (select f.ocorrencia_id, 'Pregação' as participacao from public.folhas_culto f where f.pregador_id = v_id
                union all
                select m.ocorrencia_id, m.titulo from public.momentos_culto m where m.responsavel_id = v_id) t
          join public.ocorrencias_evento o on o.id = t.ocorrencia_id
          join public.eventos e on e.id = o.evento_id), '[]'::jsonb)),
    'conteudos', jsonb_build_object(
      'avisos', coalesce((
        select jsonb_agg(jsonb_build_object('titulo', i.titulo, 'criado_em', i.criado_em) order by i.criado_em desc)
          from public.avisos i where i.criado_por = v_id), '[]'::jsonb),
      'estudos', coalesce((
        select jsonb_agg(jsonb_build_object('titulo', s.titulo, 'criado_em', s.criado_em) order by s.criado_em desc)
          from public.estudos s where s.criado_por = v_id), '[]'::jsonb),
      'quizzes', coalesce((
        select jsonb_agg(jsonb_build_object('estudo', s.titulo, 'criado_em', q.criado_em) order by q.criado_em desc)
          from public.quizzes q join public.estudos s on s.id = q.estudo_id
         where q.criado_por = v_id), '[]'::jsonb)),
    -- Avisos (015): só a categoria, o tipo, os dados da mensagem e as datas. As chaves para o conteúdo (escala, aviso...) são técnicas.
    'notificacoes', jsonb_build_object(
      'notificacoes', coalesce((
        select jsonb_agg(jsonb_build_object('categoria', a.categoria, 'tipo', a.tipo, 'dados', a.dados, 'criado_em', a.criado_em,
                                            'lido_em', a.lido_em, 'resolvido_em', a.resolvido_em) order by a.criado_em desc)
          from public.notificacoes a where a.perfil_id = v_id), '[]'::jsonb)),
    'preferencias_notificacoes', jsonb_build_object(
      'lembrete_escala', (select c.lembrete_escala from public.configuracoes_notificacao c where c.perfil_id = v_id),
      'convite_recusado', (select c.convite_recusado from public.configuracoes_notificacao c where c.perfil_id = v_id),
      'convite_dispensado_em', (select c.convite_dispensado_em from public.configuracoes_notificacao c where c.perfil_id = v_id),
      'preferencias', coalesce((
        select jsonb_agg(jsonb_build_object('categoria', p.categoria, 'canal', p.canal, 'ligado', p.ligado) order by p.categoria, p.canal)
          from public.preferencias_notificacao p where p.perfil_id = v_id), '[]'::jsonb)),
    'aparelhos_notificacoes', jsonb_build_object(
      'aparelhos', coalesce((
        select jsonb_agg(jsonb_build_object('nome', d.nome, 'ativado_em', d.ativado_em, 'estado', d.estado) order by d.ativado_em desc)
          from public.aparelhos_notificacao d where d.perfil_id = v_id), '[]'::jsonb)),
    -- Histórico de atividades (029): o que a própria pessoa fez no app. Só campo e fato, sem valores; as atividades de outras pessoas sobre ela NÃO entram.
    'atividades', jsonb_build_object(
      'total', (select count(*) from public.historico_atividades h where h.autor_id = v_id),
      'registros', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'criado_em', x.criado_em, 'area', x.area, 'acao', x.acao, 'tipo_item', x.tipo_item, 'nome_item', x.nome_item,
                 'ministerio', x.ministerio_nome,
                 'campos', (select coalesce(jsonb_agg(m ->> 'campo'), '[]'::jsonb) from jsonb_array_elements(x.mudancas) m)) order by x.criado_em desc, x.id desc)
          from (select * from public.historico_atividades h where h.autor_id = v_id order by h.criado_em desc, h.id desc limit 5000) x), '[]'::jsonb)),
    -- Bíblia (030): a decisão da própria pessoa e o que ela guardou (versão padrão, posição, marcações e desmarcações retidas). Sem o texto bíblico e
    -- sem colunas técnicas de sincronização (geração, revisão, relógios, ids de operação). Só `auth.uid()`: nada de outra pessoa.
    'biblia', jsonb_build_object(
      'consentimento', (
        select jsonb_build_object('decisao', b.decisao, 'versao_do_aviso', b.versao_do_aviso, 'decidido_em', b.decidido_em)
          from public.biblia_consentimentos b where b.perfil_id = v_id),
      'versao_padrao', (select e.versao_padrao from public.biblia_estado_pessoal e where e.pessoa_id = v_id),
      'posicao', (
        select jsonb_build_object('versao', e.posicao_versao, 'livro', e.posicao_livro, 'capitulo', e.posicao_capitulo)
          from public.biblia_estado_pessoal e where e.pessoa_id = v_id and e.posicao_versao is not null),
      'marcacoes', coalesce((
        select jsonb_agg(jsonb_build_object('versao', m.versao, 'livro', m.livro, 'capitulo', m.capitulo, 'versiculo', m.versiculo,
                                            'marcada', m.marcada, 'momento', m.momento)
                         order by m.versao, m.livro, m.capitulo, m.versiculo)
          from public.biblia_marcacoes m where m.pessoa_id = v_id), '[]'::jsonb))
  );
end;
$function$;
