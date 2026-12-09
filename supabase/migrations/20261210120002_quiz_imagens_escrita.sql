-- Quiz com imagens (feature 016): escrita. Contrato: specs/016-quiz-com-imagens/contracts/banco-rpc.md.
--   * `guardar_imagem_pendente_quiz`: recebe UMA imagem já reduzida (o corpo de uma Server Action cabe ~1 MB) na área de espera.
--   * `salvar_quiz` e `ler_quiz_para_edicao` são REDEFINIDAS (`create or replace`, a 004 não é editada): o formato antigo, sem
--     `imagem`, continua valendo (compatível com o código anterior). Imagem não citada é apagada: nada fica órfão.
-- Nenhuma função daqui lê `gabaritos_quiz` além do que `salvar_quiz` e `ler_quiz_para_edicao` já faziam.

-- Lê e valida o `imagem` de uma pergunta ou alternativa: nulo/ausente = sem imagem; senão exatamente `id` (uuid) e `descricao`
-- (1 a 150 caracteres sem espaços nas pontas). Interna: sem permissão para ninguém.
create function public.ler_imagem_citada_quiz(p_imagem jsonb, p_pergunta integer, p_campo text)
returns table (id uuid, descricao text)
language plpgsql
immutable
set search_path = public
as $$
declare
  v_id uuid;
  v_desc text;
begin
  if p_imagem is null or jsonb_typeof(p_imagem) = 'null' then
    return;
  end if;
  if not public.chaves_json_ok(p_imagem, array['id', 'descricao']) then
    raise exception using message = 'quiz_invalido', detail = format('pergunta=%s;campo=%s', p_pergunta, p_campo);
  end if;
  begin
    v_id := (p_imagem ->> 'id')::uuid;
  exception when others then
    raise exception using message = 'quiz_invalido', detail = format('pergunta=%s;campo=%s', p_pergunta, p_campo);
  end;
  if v_id is null then
    raise exception using message = 'quiz_invalido', detail = format('pergunta=%s;campo=%s', p_pergunta, p_campo);
  end if;
  v_desc := btrim(coalesce(p_imagem ->> 'descricao', ''));
  if v_desc = '' then
    raise exception using message = 'descricao_obrigatoria', detail = format('pergunta=%s;campo=%s', p_pergunta, p_campo);
  end if;
  if char_length(v_desc) > 150 then
    raise exception using message = 'texto_muito_longo', detail = format('pergunta=%s;campo=%s', p_pergunta, p_campo);
  end if;
  return query select v_id, v_desc;
end $$;

-- Guarda UMA imagem já reduzida na área de espera e devolve o identificador, que `salvar_quiz` usa para movê-la. Só quem
-- gerencia o estudo. Apaga as pendentes de mais de 24 h (sem tarefa agendada); no máximo 50 pendentes por pessoa.
create function public.guardar_imagem_pendente_quiz(
  p_estudo uuid, p_largura integer, p_altura integer, p_leitura bytea, p_miniatura bytea)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estudo public.estudos := public.exigir_gestor_estudo(p_estudo);
  v_id uuid;
begin
  if p_leitura is null or p_miniatura is null
     or p_largura is null or p_largura not between 1 and 4000
     or p_altura is null or p_altura not between 1 and 4000
     or substring(p_leitura from 1 for 3) <> decode('ffd8ff', 'hex')
     or octet_length(p_leitura) > 512000
     or substring(p_miniatura from 1 for 3) <> decode('ffd8ff', 'hex')
     or octet_length(p_miniatura) > 61440 then
    raise exception 'imagem_invalida';
  end if;
  delete from public.imagens_pendentes_quiz where criado_em < now() - interval '24 hours';
  if (select count(*) from public.imagens_pendentes_quiz where criado_por = auth.uid()) >= 50 then
    raise exception 'limite_pendentes';
  end if;
  insert into public.imagens_pendentes_quiz (criado_por, largura, altura, leitura, miniatura)
  values (auth.uid(), p_largura, p_altura, p_leitura, p_miniatura)
  returning id into v_id;
  return v_id;
end $$;

-- Reescreve o quiz INTEIRO do estudo (e o cria se faltar), de forma atômica. Só em rascunho. Valida os LIMITES e a coerência dos
-- ids, não a completude: o rascunho pode estar incompleto, a publicação confere (`publicar_quiz`).
create or replace function public.salvar_quiz(p_estudo uuid, p_perguntas jsonb)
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
  -- Imagens citadas no payload (uma linha por imagem, mesma posição nos quatro arrays).
  v_img_ids uuid[] := '{}';
  v_img_perg uuid[] := '{}';
  v_img_alt uuid[] := '{}';
  v_img_desc text[] := '{}';
  v_img uuid;
  v_desc text;
  v_k integer;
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

    -- Imagem da pergunta (opcional): só `id` e `descricao`.
    select c.id, c.descricao into v_img, v_desc from public.ler_imagem_citada_quiz(v_pergunta -> 'imagem', v_i, 'imagem') c;
    if v_img is not null then
      if v_img = any (v_img_ids) then
        raise exception using message = 'quiz_invalido', detail = format('pergunta=%s;campo=imagem', v_i);
      end if;
      v_img_ids := v_img_ids || v_img;
      v_img_perg := v_img_perg || v_pergunta_id;
      v_img_alt := v_img_alt || null::uuid;
      v_img_desc := v_img_desc || v_desc;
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
      select c.id, c.descricao into v_img, v_desc
        from public.ler_imagem_citada_quiz(v_alt -> 'imagem', v_i, 'imagem:' || v_m) c;
      if v_img is not null then
        if v_img = any (v_img_ids) then
          raise exception using message = 'quiz_invalido', detail = format('pergunta=%s;campo=imagem:%s', v_i, v_m);
        end if;
        v_img_ids := v_img_ids || v_img;
        v_img_perg := v_img_perg || v_pergunta_id;
        v_img_alt := v_img_alt || v_id;
        v_img_desc := v_img_desc || v_desc;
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

  if cardinality(v_img_ids) > 30 then
    raise exception 'limite_imagens';
  end if;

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

  -- Imagens (RF-006, RF-025): primeiro apaga as do quiz que NÃO foram citadas (trocadas, removidas, de pergunta ou alternativa
  -- que saiu), o que também libera o lugar (a unicidade é por pergunta e por alternativa) para a imagem nova; depois move as
  -- pendentes da própria pessoa ou confirma as do quiz. Qualquer erro desfaz a função inteira (nada gravado pela metade).
  delete from public.imagens_pendentes_quiz where criado_em < now() - interval '24 hours';
  delete from public.imagens_quiz where quiz_id = v_quiz.id and id <> all (v_img_ids);
  for v_k in 1 .. coalesce(cardinality(v_img_ids), 0) loop
    if exists (select 1 from public.imagens_pendentes_quiz p where p.id = v_img_ids[v_k] and p.criado_por = auth.uid()) then
      insert into public.imagens_quiz (id, quiz_id, pergunta_id, alternativa_id, descricao, largura, altura, leitura, miniatura)
      select p.id, v_quiz.id, v_img_perg[v_k], v_img_alt[v_k], v_img_desc[v_k], p.largura, p.altura, p.leitura, p.miniatura
        from public.imagens_pendentes_quiz p where p.id = v_img_ids[v_k];
      delete from public.imagens_pendentes_quiz where id = v_img_ids[v_k];
    elsif exists (select 1 from public.imagens_quiz i
                   where i.id = v_img_ids[v_k] and i.quiz_id = v_quiz.id and i.pergunta_id = v_img_perg[v_k]
                     and i.alternativa_id is not distinct from v_img_alt[v_k]) then
      update public.imagens_quiz set descricao = v_img_desc[v_k] where id = v_img_ids[v_k];
    else
      raise exception 'imagem_nao_encontrada';
    end if;
  end loop;

  -- Nova versão: quem estava respondendo a anterior terá o envio recusado (`quiz_mudou`). NÃO toca em `estudos`.
  update public.quizzes set versao = gen_random_uuid(), atualizado_em = now() where id = v_quiz.id;
  return v_quiz.id;
end $$;

-- O quiz inteiro COM o gabarito, para o editor e a prévia. Só quem gerencia. É, com a correção, o único caminho que lê o gabarito.
create or replace function public.ler_quiz_para_edicao(p_estudo uuid)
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
               'imagem', (select jsonb_build_object('id', i.id, 'descricao', i.descricao, 'largura', i.largura, 'altura', i.altura)
                            from public.imagens_quiz i
                           where i.quiz_id = v_quiz.id and i.pergunta_id = p.id and i.alternativa_id is null),
               'explicacao', g.explicacao,
               'correta_id', g.alternativa_id,
               'alternativas', coalesce((select jsonb_agg(jsonb_build_object(
                                      'id', a.id, 'texto', a.texto,
                                      'imagem', (select jsonb_build_object('id', i.id, 'descricao', i.descricao, 'largura', i.largura, 'altura', i.altura)
                                                   from public.imagens_quiz i
                                                  where i.quiz_id = v_quiz.id and i.alternativa_id = a.id)) order by a.posicao)
                                           from public.alternativas_quiz a where a.pergunta_id = p.id), '[]'::jsonb))
             order by p.posicao)
        from public.perguntas_quiz p
        left join public.gabaritos_quiz g on g.pergunta_id = p.id
       where p.quiz_id = v_quiz.id), '[]'::jsonb));
end $$;


revoke execute on function public.ler_imagem_citada_quiz(jsonb, integer, text) from public, anon, authenticated;
revoke execute on function public.guardar_imagem_pendente_quiz(uuid, integer, integer, bytea, bytea) from public, anon;
grant execute on function public.guardar_imagem_pendente_quiz(uuid, integer, integer, bytea, bytea) to authenticated;
revoke execute on function public.salvar_quiz(uuid, jsonb) from public, anon;
revoke execute on function public.ler_quiz_para_edicao(uuid) from public, anon;
grant execute on function public.salvar_quiz(uuid, jsonb) to authenticated;
grant execute on function public.ler_quiz_para_edicao(uuid) to authenticated;
