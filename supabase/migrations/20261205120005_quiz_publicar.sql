-- Quiz dos estudos (feature 011): publicar. Contrato: contracts/banco-rpc.md (Estados).
--   * `validar_quiz_para_publicar` (interna, sem `execute` para ninguém): devolve o PRIMEIRO problema na ordem das perguntas, no
--     formato (pergunta, campo): `quiz` (nenhuma pergunta), `enunciado`, `alternativas` (menos de duas), `alternativa:M` (vazia),
--     `repetida:M` (igual a outra, sem diferenciar maiúsculas, acento e espaços das pontas) e `correta` (nenhuma marcada).
--   * `publicar_quiz`: rascunho para publicado, com nova versão.

create function public.validar_quiz_para_publicar(p_quiz uuid)
returns table (pergunta integer, campo text)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  r record;
  a record;
  v_n integer := 0;
  v_total integer;
  v_vistas text[];
  v_norma text;
begin
  select count(*) into v_total from public.perguntas_quiz where quiz_id = p_quiz;
  if v_total = 0 then
    return query select 0, 'quiz'::text;
    return;
  end if;
  for r in select p.id, p.enunciado, g.alternativa_id
             from public.perguntas_quiz p left join public.gabaritos_quiz g on g.pergunta_id = p.id
            where p.quiz_id = p_quiz order by p.posicao loop
    v_n := v_n + 1;
    if btrim(r.enunciado) = '' then
      return query select v_n, 'enunciado'::text;
      return;
    end if;
    if (select count(*) from public.alternativas_quiz where pergunta_id = r.id) < 2 then
      return query select v_n, 'alternativas'::text;
      return;
    end if;
    v_vistas := '{}';
    for a in select x.id, x.texto, x.posicao from public.alternativas_quiz x where x.pergunta_id = r.id order by x.posicao loop
      if btrim(a.texto) = '' then
        return query select v_n, 'alternativa:' || a.posicao;
        return;
      end if;
      v_norma := public.normalizar_nome_ministerio(a.texto);
      if v_norma = any (v_vistas) then
        return query select v_n, 'repetida:' || a.posicao;
        return;
      end if;
      v_vistas := v_vistas || v_norma;
    end loop;
    if r.alternativa_id is null then
      return query select v_n, 'correta'::text;
      return;
    end if;
  end loop;
end $$;

revoke execute on function public.validar_quiz_para_publicar(uuid) from public, anon, authenticated;

-- Rascunho -> publicado. O ministério desativado impede publicar (o estudo dele só pode ficar arquivado); o quiz que já está
-- publicado de um estudo arquivado segue legível. Devolve a linha SEM `criado_por`.
create function public.publicar_quiz(p_estudo uuid)
returns public.quizzes
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estudo public.estudos := public.exigir_gestor_estudo(p_estudo);
  v_quiz public.quizzes;
  v_problema record;
begin
  select q.* into v_quiz from public.quizzes q where q.estudo_id = v_estudo.id for update;
  if not found then
    raise exception 'nao_encontrado';
  end if;
  if v_quiz.situacao <> 'rascunho' then
    raise exception 'transicao_invalida';
  end if;
  if v_estudo.ministerio_id is not null
     and not coalesce((select m.ativo from public.ministerios m where m.id = v_estudo.ministerio_id), false) then
    raise exception 'ministerio_inativo';
  end if;
  select * into v_problema from public.validar_quiz_para_publicar(v_quiz.id);
  if found then
    raise exception using message = 'quiz_invalido', detail = format('pergunta=%s;campo=%s', v_problema.pergunta, v_problema.campo);
  end if;
  update public.quizzes set situacao = 'publicado', versao = gen_random_uuid(), atualizado_em = now()
   where id = v_quiz.id returning * into v_quiz;
  v_quiz.criado_por := null;
  return v_quiz;
end $$;

revoke execute on function public.publicar_quiz(uuid) from public, anon;
grant execute on function public.publicar_quiz(uuid) to authenticated;
