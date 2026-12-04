-- Quiz (feature 011): a visão das PRÓPRIAS pontuações. Uma linha por quiz em que quem consulta tem tentativa: a última e a melhor
-- (maior proporção acertos/total; empate: a mais recente, depois o id). `security_invoker`: a visão roda com a permissão de quem
-- consulta, então a política de dono de `tentativas_quiz` já filtra e nem administrador vê as de outra pessoa (RF-031).
create view public.minhas_pontuacoes_quiz with (security_invoker = true) as
with ordenadas as (
  select t.*,
         row_number() over (partition by t.quiz_id, t.pessoa_id order by t.criado_em desc, t.id desc) as ordem_ultima,
         row_number() over (partition by t.quiz_id, t.pessoa_id
                            order by t.acertos::numeric / t.total desc, t.criado_em desc, t.id desc) as ordem_melhor,
         count(*) over (partition by t.quiz_id, t.pessoa_id) as quantas
    from public.tentativas_quiz t
)
select u.quiz_id,
       u.acertos as ultima_acertos, u.total as ultima_total, u.criado_em as ultima_em,
       m.acertos as melhor_acertos, m.total as melhor_total, m.criado_em as melhor_em,
       u.quantas::integer as tentativas
  from ordenadas u
  join ordenadas m on m.quiz_id = u.quiz_id and m.pessoa_id = u.pessoa_id and m.ordem_melhor = 1
 where u.ordem_ultima = 1;

comment on view public.minhas_pontuacoes_quiz is
  'Última e melhor pontuação de quem consulta, por quiz (security_invoker: a política de dono de tentativas_quiz filtra).';

revoke all on public.minhas_pontuacoes_quiz from public, anon, authenticated;
grant select on public.minhas_pontuacoes_quiz to authenticated;
