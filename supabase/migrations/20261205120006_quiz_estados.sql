-- Quiz dos estudos (feature 011): despublicar e excluir. Contrato: contracts/banco-rpc.md (Estados). Ambas passam por
-- `exigir_gestor_estudo` (permissão antes de qualquer trava; `nao_encontrado` só para o administrador) e travam a linha do quiz
-- (`for update`). NENHUMA delas é impedida por ministério desativado (só publicar é): despublicar e excluir sempre podem.

-- Publicado -> rascunho. Nova versão: quem estava respondendo a versão anterior tem o envio recusado (`quiz_mudou`). As
-- tentativas já guardadas continuam registradas (RF-027). Devolve a linha SEM `criado_por`.
create function public.despublicar_quiz(p_estudo uuid)
returns public.quizzes
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estudo public.estudos := public.exigir_gestor_estudo(p_estudo);
  v_quiz public.quizzes;
begin
  select q.* into v_quiz from public.quizzes q where q.estudo_id = v_estudo.id for update;
  if not found then
    raise exception 'nao_encontrado';
  end if;
  if v_quiz.situacao <> 'publicado' then
    raise exception 'transicao_invalida';
  end if;
  update public.quizzes set situacao = 'rascunho', versao = gen_random_uuid(), atualizado_em = now()
   where id = v_quiz.id returning * into v_quiz;
  v_quiz.criado_por := null;
  return v_quiz;
end $$;

-- Apaga o quiz, as perguntas, as alternativas, os gabaritos e TODAS as tentativas (cascata). Irreversível: a tela pede confirmação.
create function public.excluir_quiz(p_estudo uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estudo public.estudos := public.exigir_gestor_estudo(p_estudo);
  v_quiz public.quizzes;
begin
  select q.* into v_quiz from public.quizzes q where q.estudo_id = v_estudo.id for update;
  if not found then
    raise exception 'nao_encontrado';
  end if;
  delete from public.quizzes where id = v_quiz.id;
end $$;

revoke execute on function public.despublicar_quiz(uuid) from public, anon;
revoke execute on function public.excluir_quiz(uuid) from public, anon;
grant execute on function public.despublicar_quiz(uuid) to authenticated;
grant execute on function public.excluir_quiz(uuid) to authenticated;
