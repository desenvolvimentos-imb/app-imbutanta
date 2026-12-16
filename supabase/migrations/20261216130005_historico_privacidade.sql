-- Feature 029: anonimização na exclusão da conta, limpeza de 24 meses e a seção "atividades" de "Meus dados".
-- As duas funções de manutenção pertencem ao papel `historico_manutencao`: é o único `current_user` que o gatilho de bloqueio deixa passar.

-- ---- Anonimização (RF-027): zera a ligação com a pessoa (autora, alvo, id de item que carrega o id dela e o id citado nas mudanças) ----------------
create function public.historico_anonimizar(p_conta uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.historico_atividades set autor_id = null, autor_tipo = 'excluida' where autor_id = p_conta;
  update public.historico_atividades set alvo_id = null, alvo_excluido = true where alvo_id = p_conta;
  -- Itens cujo id contém o da pessoa (participação, aptidão, resposta, preferências, conta): o id deixa de existir.
  update public.historico_atividades set item_id = null where item_id like '%' || p_conta::text || '%';
  update public.historico_atividades
     set mudancas = (
       select coalesce(jsonb_agg(
         case when e ->> 'pessoa' = 'true' then
           e || jsonb_build_object(
             'antes', case when e ->> 'antes' = p_conta::text then null else e -> 'antes' end,
             'depois', case when e ->> 'depois' = p_conta::text then null else e -> 'depois' end,
             'excluida', coalesce((e ->> 'excluida')::boolean, false) or e ->> 'antes' = p_conta::text or e ->> 'depois' = p_conta::text)
         else e end order by n), '[]'::jsonb)
         from jsonb_array_elements(mudancas) with ordinality t(e, n))
   where mudancas::text like '%' || p_conta::text || '%';
end;
$$;
-- (mudar o dono exige que o novo dono possa criar no esquema; o privilégio é devolvido logo depois das duas funções)
grant create on schema public to historico_manutencao;
alter function public.historico_anonimizar(uuid) owner to historico_manutencao;

-- ---- Limpeza (RF-026): nada com mais de 24 meses; grava um registro do Sistema quando apagou algo --------------------------------------------------
create function public.historico_limpar()
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_n bigint;
begin
  delete from public.historico_atividades where criado_em < now() - interval '24 months';
  get diagnostics v_n = row_count;
  if v_n > 0 then
    perform public.historico_gravar('historico', 'limpou', 'limpeza', null, null, null, null, '[]'::jsonb,
                                    jsonb_build_object('quantidade', v_n, 'meses', 24));
  end if;
  return v_n;
end;
$$;
alter function public.historico_limpar() owner to historico_manutencao;
revoke create on schema public from historico_manutencao;

revoke execute on function public.historico_anonimizar(uuid) from public, anon, authenticated, service_role;
revoke execute on function public.historico_limpar() from public, anon, authenticated, service_role;
-- O dono do papel de manutenção grava o registro da limpeza; o `postgres` (agendador e gatilho) chama as duas.
grant execute on function public.historico_gravar(text, text, text, text, text, uuid, uuid, jsonb, jsonb, text) to historico_manutencao;
grant execute on function public.historico_anonimizar(uuid), public.historico_limpar() to postgres;

-- Antes de a conta sair, a ligação dela com os registros sai (a exclusão em cascata chega aqui por `perfis`).
create function public.historico_perfil_excluido()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.historico_anonimizar(old.id);
  return old;
end;
$$;
revoke execute on function public.historico_perfil_excluido() from public, anon, authenticated, service_role;

create trigger historico_anonimizar_antes
before delete on public.perfis
for each row execute function public.historico_perfil_excluido();

-- Todo dia às 3h30 de São Paulo (06:30 UTC).
select cron.schedule('limpar-historico', '30 6 * * *', 'select public.historico_limpar()');

-- ---- "Meus dados" com a seção "atividades" (o resto é idêntico à versão anterior, de 20261216120001) --------------------------------------------------
create or replace function public.meus_dados()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $$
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
          from public.eventos e where e.criado_por = v_id), '[]'::jsonb)),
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
          from (select * from public.historico_atividades h where h.autor_id = v_id order by h.criado_em desc, h.id desc limit 5000) x), '[]'::jsonb))
  );
end;
$$;

revoke execute on function public.meus_dados() from public, anon;
grant execute on function public.meus_dados() to authenticated;
