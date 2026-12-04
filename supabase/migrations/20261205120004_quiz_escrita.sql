-- Quiz dos estudos (feature 011): escrita e leitura para edição. Contrato: contracts/banco-rpc.md (Edição).
-- Todas confirmam a permissão por `exigir_gestor_estudo` (da 010) ANTES de qualquer trava: administrador em qualquer estudo, líder
-- válido nos do ministério que lidera. Quem não gerencia recebe `sem_permissao`; `nao_encontrado` só para o administrador. Ordem
-- de travas do projeto: estudos (por `exigir_gestor_estudo`) antes de quizzes, igual ao envio de tentativa (que só lê o estudo).

-- Reescreve o quiz INTEIRO do estudo (e o cria se faltar), de forma atômica. Só em rascunho. Valida os LIMITES e a coerência dos
-- ids, não a completude: o rascunho pode estar incompleto, a publicação confere (`publicar_quiz`).
create function public.salvar_quiz(p_estudo uuid, p_perguntas jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estudo public.estudos := public.exigir_gestor_estudo(p_estudo);
  v_quiz public.quizzes;
  v_n integer;
  v_pergunta jsonb;
  v_alt jsonb;
  v_i integer := 0;
  v_m integer;
  v_ids_perguntas uuid[] := '{}';
  v_ids_alternativas uuid[] := '{}';
  v_id uuid;
  v_pergunta_id uuid;
  v_correta uuid;
  v_explicacao text;
begin
  if p_perguntas is null or jsonb_typeof(p_perguntas) <> 'array' then
    raise exception using message = 'quiz_invalido', detail = 'pergunta=0;campo=quiz';
  end if;
  v_n := jsonb_array_length(p_perguntas);
  if v_n > 20 then
    raise exception 'limite_perguntas';
  end if;

  -- Limites e coerência, na ordem das perguntas (o primeiro problema é o que a pessoa vê).
  for v_pergunta in select * from jsonb_array_elements(p_perguntas) loop
    v_i := v_i + 1;
    if jsonb_typeof(v_pergunta) <> 'object' or jsonb_typeof(v_pergunta -> 'alternativas') is distinct from 'array' then
      raise exception using message = 'quiz_invalido', detail = format('pergunta=%s;campo=alternativas', v_i);
    end if;
    begin
      v_pergunta_id := (v_pergunta ->> 'id')::uuid;
    exception when others then
      raise exception using message = 'quiz_invalido', detail = format('pergunta=%s;campo=enunciado', v_i);
    end;
    if v_pergunta_id = any (v_ids_perguntas) then
      raise exception using message = 'quiz_invalido', detail = format('pergunta=%s;campo=enunciado', v_i);
    end if;
    v_ids_perguntas := v_ids_perguntas || v_pergunta_id;

    if char_length(coalesce(v_pergunta ->> 'enunciado', '')) > 300 then
      raise exception using message = 'texto_muito_longo', detail = format('pergunta=%s;campo=enunciado', v_i);
    end if;
    v_explicacao := v_pergunta ->> 'explicacao';
    if char_length(coalesce(v_explicacao, '')) > 500 then
      raise exception using message = 'texto_muito_longo', detail = format('pergunta=%s;campo=explicacao', v_i);
    end if;
    if jsonb_array_length(v_pergunta -> 'alternativas') > 5 then
      raise exception 'limite_alternativas';
    end if;

    v_m := 0;
    for v_alt in select * from jsonb_array_elements(v_pergunta -> 'alternativas') loop
      v_m := v_m + 1;
      begin
        v_id := (v_alt ->> 'id')::uuid;
      exception when others then
        raise exception using message = 'quiz_invalido', detail = format('pergunta=%s;campo=alternativa:%s', v_i, v_m);
      end;
      if v_id = any (v_ids_alternativas) then
        raise exception using message = 'quiz_invalido', detail = format('pergunta=%s;campo=alternativa:%s', v_i, v_m);
      end if;
      v_ids_alternativas := v_ids_alternativas || v_id;
      if char_length(coalesce(v_alt ->> 'texto', '')) > 150 then
        raise exception using message = 'texto_muito_longo', detail = format('pergunta=%s;campo=alternativa:%s', v_i, v_m);
      end if;
    end loop;

    -- A correta, se marcada, é uma das alternativas DESTA pergunta.
    if v_pergunta ->> 'correta_id' is not null then
      begin
        v_correta := (v_pergunta ->> 'correta_id')::uuid;
      exception when others then
        raise exception using message = 'quiz_invalido', detail = format('pergunta=%s;campo=correta', v_i);
      end;
      if not exists (select 1 from jsonb_array_elements(v_pergunta -> 'alternativas') a where (a ->> 'id')::uuid = v_correta) then
        raise exception using message = 'quiz_invalido', detail = format('pergunta=%s;campo=correta', v_i);
      end if;
    end if;
  end loop;

  -- Quiz do estudo: cria se faltar; trava (`for update`) e recusa se já está publicado.
  select q.* into v_quiz from public.quizzes q where q.estudo_id = v_estudo.id for update;
  if not found then
    insert into public.quizzes (estudo_id, criado_por) values (v_estudo.id, auth.uid()) returning * into v_quiz;
  elsif v_quiz.situacao = 'publicado' then
    raise exception 'quiz_publicado';
  end if;

  -- Apaga as perguntas atuais (a cascata leva alternativas e gabaritos) e grava as novas.
  delete from public.perguntas_quiz where quiz_id = v_quiz.id;
  -- Id que já pertence a OUTRO quiz: recusa em vez de estourar a chave primária.
  if exists (select 1 from public.perguntas_quiz where id = any (v_ids_perguntas))
     or exists (select 1 from public.alternativas_quiz where id = any (v_ids_alternativas)) then
    raise exception using message = 'quiz_invalido', detail = 'pergunta=0;campo=quiz';
  end if;

  v_i := 0;
  for v_pergunta in select * from jsonb_array_elements(p_perguntas) loop
    v_i := v_i + 1;
    v_pergunta_id := (v_pergunta ->> 'id')::uuid;
    insert into public.perguntas_quiz (id, quiz_id, posicao, enunciado)
    values (v_pergunta_id, v_quiz.id, v_i, coalesce(v_pergunta ->> 'enunciado', ''));
    v_m := 0;
    for v_alt in select * from jsonb_array_elements(v_pergunta -> 'alternativas') loop
      v_m := v_m + 1;
      insert into public.alternativas_quiz (id, pergunta_id, posicao, texto)
      values ((v_alt ->> 'id')::uuid, v_pergunta_id, v_m, coalesce(v_alt ->> 'texto', ''));
    end loop;
    insert into public.gabaritos_quiz (pergunta_id, alternativa_id, explicacao)
    values (v_pergunta_id, (v_pergunta ->> 'correta_id')::uuid, nullif(v_pergunta ->> 'explicacao', ''));
  end loop;

  -- Nova versão: quem estava respondendo a anterior terá o envio recusado (`quiz_mudou`). NÃO toca em `estudos`.
  update public.quizzes set versao = gen_random_uuid(), atualizado_em = now() where id = v_quiz.id;
  return v_quiz.id;
end $$;

-- O quiz inteiro COM o gabarito, para o editor e a prévia. Só quem gerencia. É, com a correção, o único caminho que lê o gabarito.
create function public.ler_quiz_para_edicao(p_estudo uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estudo public.estudos := public.exigir_gestor_estudo(p_estudo);
  v_quiz public.quizzes;
begin
  select q.* into v_quiz from public.quizzes q where q.estudo_id = v_estudo.id;
  if not found then
    return null;
  end if;
  return jsonb_build_object(
    'quiz_id', v_quiz.id,
    'situacao', v_quiz.situacao,
    'versao', v_quiz.versao,
    'ministerio_ativo', v_estudo.ministerio_id is null
                        or coalesce((select m.ativo from public.ministerios m where m.id = v_estudo.ministerio_id), false),
    'perguntas', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', p.id,
               'enunciado', p.enunciado,
               'explicacao', g.explicacao,
               'correta_id', g.alternativa_id,
               'alternativas', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'texto', a.texto) order by a.posicao)
                                           from public.alternativas_quiz a where a.pergunta_id = p.id), '[]'::jsonb))
             order by p.posicao)
        from public.perguntas_quiz p
        left join public.gabaritos_quiz g on g.pergunta_id = p.id
       where p.quiz_id = v_quiz.id), '[]'::jsonb));
end $$;

-- Prévia: quem gerencia responde como o leitor, em QUALQUER estado do quiz, sem contar. Mesma correção do envio. Não tem insert
-- nem update: nenhuma linha muda (Q12).
create function public.corrigir_previa_quiz(p_estudo uuid, p_respostas jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estudo public.estudos := public.exigir_gestor_estudo(p_estudo);
  v_quiz public.quizzes;
  v_acertos integer;
  v_total integer;
  v_itens jsonb;
begin
  select q.* into v_quiz from public.quizzes q where q.estudo_id = v_estudo.id;
  if not found or not exists (select 1 from public.perguntas_quiz where quiz_id = v_quiz.id) then
    raise exception using message = 'quiz_invalido', detail = 'pergunta=0;campo=quiz';
  end if;
  select c.acertos, c.total, c.itens into v_acertos, v_total, v_itens from public.corrigir_quiz_interna(v_quiz.id, p_respostas) c;
  return jsonb_build_object('tentativa_id', null, 'acertos', v_acertos, 'total', v_total, 'repetida', false, 'itens', v_itens);
end $$;

revoke execute on function public.salvar_quiz(uuid, jsonb) from public, anon;
revoke execute on function public.ler_quiz_para_edicao(uuid) from public, anon;
revoke execute on function public.corrigir_previa_quiz(uuid, jsonb) from public, anon;
grant execute on function public.salvar_quiz(uuid, jsonb) to authenticated;
grant execute on function public.ler_quiz_para_edicao(uuid) to authenticated;
grant execute on function public.corrigir_previa_quiz(uuid, jsonb) to authenticated;
