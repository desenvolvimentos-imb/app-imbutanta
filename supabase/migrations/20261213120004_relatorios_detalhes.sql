-- Relatórios para a liderança (feature 020): equilíbrio das escalas, disponibilidade e estudos/trilhas/quiz.

-- EQUILÍBRIO DAS ESCALAS: a ÚNICA informação por pessoa dos relatórios. Devolve SÓ `nome` e `vezes` (quantas escalas publicadas do período a pessoa
-- tem), em ordem alfabética sem acento. Nenhuma coluna de recusa, falta, resposta, sexo, telefone ou id; nenhuma ordem por quantidade.
-- Entra quem participa agora e também quem saiu mas teve escala no período. Só por ministério (nunca na visão geral).
-- Esta função é chamada SÓ pela tela: a planilha e a impressão não a usam (um teste confere o código).
create function public.relatorio_equilibrio(p_ministerio uuid, p_de date, p_ate date)
returns table (nome text, vezes integer)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public.exigir_acesso_relatorio(p_ministerio);
  if p_ministerio is null then
    raise exception 'nao_encontrado';
  end if;
  perform public.validar_periodo_relatorio(p_de, p_ate);
  return query
    with escaladas as (
      select v.perfil_id, count(distinct e.id)::integer as vezes
        from public.vagas_escala v
        join public.escalas e on e.id = v.escala_id
       where e.ministerio_id = p_ministerio and e.situacao = 'publicada' and e.data between p_de and p_ate
         and v.perfil_id is not null
       group by v.perfil_id
    ), pessoas as (
      select pm.perfil_id from public.participacoes_ministerio pm where pm.ministerio_id = p_ministerio
      union
      select s.perfil_id from escaladas s
    )
    select pf.nome, coalesce(s.vezes, 0)
      from pessoas q
      join public.perfis pf on pf.id = q.perfil_id and pf.situacao = 'aprovado'
      left join escaladas s on s.perfil_id = q.perfil_id
     order by public.normalizar_nome_ministerio(pf.nome), pf.nome, pf.id;
end;
$$;

-- DISPONIBILIDADE: consultas criadas no período ou encerradas nele. `percentual_respondido` = participantes do ministério que responderam a
-- ao menos uma data ÷ participantes; `faltam` só nas abertas. Só totais (quem falta se acompanha na tela da consulta).
create function public.relatorio_disponibilidade(p_ministerio uuid, p_de date, p_ate date)
returns table (consulta_id uuid, titulo text, aberta boolean, percentual_respondido integer, faltam integer)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_participantes integer;
begin
  perform public.exigir_acesso_relatorio(p_ministerio);
  if p_ministerio is null then
    raise exception 'nao_encontrado';
  end if;
  perform public.validar_periodo_relatorio(p_de, p_ate);
  select count(*)::integer into v_participantes
    from public.participacoes_ministerio pm
    join public.perfis p on p.id = pm.perfil_id and p.situacao = 'aprovado'
   where pm.ministerio_id = p_ministerio;
  return query
    select c.id, c.titulo, not c.fechada,
           public.percentual_relatorio(r.n, v_participantes),
           case when c.fechada then null else greatest(v_participantes - r.n, 0)::integer end
      from public.consultas_disponibilidade c
      cross join lateral (
        select count(distinct rd.perfil_id) as n
          from public.respostas_disponibilidade rd
          join public.datas_consulta dc on dc.id = rd.data_id
          join public.participacoes_ministerio pm on pm.ministerio_id = p_ministerio and pm.perfil_id = rd.perfil_id
          join public.perfis p on p.id = pm.perfil_id and p.situacao = 'aprovado'
         where dc.consulta_id = c.id
      ) r
     where c.ministerio_id = p_ministerio
       and ((c.criada_em at time zone 'America/Sao_Paulo')::date between p_de and p_ate
            or (c.fechada and (c.atualizada_em at time zone 'America/Sao_Paulo')::date between p_de and p_ate))
     order by c.fechada, c.criada_em desc, c.id
     limit 100;
end;
$$;

-- ESTUDOS, TRILHAS E QUIZ do ministério: reaproveita as funções de totais da 017, 019 e 011 (uma única fonte do limiar de 5 e de "quem tem acesso").
-- Só publicados. Abaixo do limiar devolve SÓ {"suficiente": false}. O quiz exige o limiar de 5 (a spec) além do próprio do `resumo_quiz`.
-- NÃO é `stable` de propósito: as funções reaproveitadas travam a linha do estudo (erro 25006 em transação de leitura).
create function public.relatorio_estudos(p_ministerio uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estudos jsonb;
  v_trilhas jsonb;
  v_quizzes jsonb;
begin
  perform public.exigir_acesso_relatorio(p_ministerio);
  if p_ministerio is null then
    raise exception 'nao_encontrado';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'titulo', x.titulo, 'total', public.totais_conclusao_estudo(x.id)) order by x.ordem, x.id), '[]')
    into v_estudos
    from (select e.id, e.titulo, public.normalizar_nome_ministerio(e.titulo) as ordem
            from public.estudos e
           where e.ministerio_id = p_ministerio and e.situacao = 'publicado'
           order by 3, 1 limit 100) x;

  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'nome', x.nome, 'total', public.totais_conclusao_trilha(x.id)) order by x.ordem, x.id), '[]')
    into v_trilhas
    from (select t.id, t.nome, public.normalizar_nome_ministerio(t.nome) as ordem
            from public.trilhas t
           where t.ministerio_id = p_ministerio and t.situacao = 'publicado'
           order by 3, 1 limit 100) x;

  select coalesce(jsonb_agg(jsonb_build_object(
           'estudo_id', x.id, 'titulo', x.titulo,
           'total', case when public.totais_conclusao_estudo(x.id) @> '{"suficiente": true}'::jsonb
                         then public.resumo_quiz(x.id) else jsonb_build_object('suficiente', false) end) order by x.ordem, x.id), '[]')
    into v_quizzes
    from (select e.id, e.titulo, public.normalizar_nome_ministerio(e.titulo) as ordem
            from public.estudos e
            join public.quizzes q on q.estudo_id = e.id and q.situacao = 'publicado'
           where e.ministerio_id = p_ministerio and e.situacao = 'publicado'
           order by 3, 1 limit 100) x;

  return jsonb_build_object('estudos', v_estudos, 'trilhas', v_trilhas, 'quizzes', v_quizzes);
end;
$$;

revoke execute on function public.relatorio_equilibrio(uuid, date, date) from public, anon;
grant execute on function public.relatorio_equilibrio(uuid, date, date) to authenticated;
revoke execute on function public.relatorio_disponibilidade(uuid, date, date) from public, anon;
grant execute on function public.relatorio_disponibilidade(uuid, date, date) to authenticated;
revoke execute on function public.relatorio_estudos(uuid) from public, anon;
grant execute on function public.relatorio_estudos(uuid) to authenticated;
