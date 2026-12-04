-- Estudos: ESCRITA pelas funções (nenhuma tabela aceita insert/update/delete direto). Contrato:
-- specs/010-estudos-texto-video-fotos/contracts/banco-rpc.md. Mesmo padrão da 007: `security definer`, erro = código
-- estável na mensagem (`sem_permissao`...), a permissão é conferida ANTES de qualquer outra coisa e ANTES de travar a
-- linha (quem não pode não consegue bloquear). O resto das funções de estado (despublicar, arquivar, desarquivar e
-- excluir) vem na migração 05; `publicar_estudo`, na 04.

-- Auxiliares internos (ninguém de fora os executa) ----------------------------------------------------------------------

-- Texto → uuid, ou nulo se não for um identificador válido (o JSON do navegador não é confiável).
create function public.uuid_ou_nulo(p_texto text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return p_texto::uuid;
exception when others then
  return null;
end;
$$;

-- O objeto JSON só tem as chaves permitidas? ("campo de outro tipo" vira `blocos_invalidos`.)
create function public.chaves_json_ok(p_objeto jsonb, p_permitidas text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(p_objeto) = 'object'
         and not exists (select 1 from jsonb_object_keys(p_objeto) as k where k <> all (p_permitidas));
$$;

-- Confere que quem chama gere o escopo do estudo, TRAVA a linha (`for update`) e a devolve. Estudo inexistente: o
-- administrador é avisado (nao_encontrado); os demais recebem sem_permissao, para não revelar quais estudos existem.
-- A permissão é conferida ANTES da trava.
create function public.exigir_gestor_estudo(p_id uuid)
returns public.estudos
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ministerio uuid;
  v_estudo public.estudos;
begin
  if auth.uid() is null then
    raise exception 'sem_permissao';
  end if;
  select ministerio_id into v_ministerio from public.estudos where id = p_id;
  if not found then
    raise exception using message =
      case when public.eh_administrador_aprovado() then 'nao_encontrado' else 'sem_permissao' end;
  end if;
  if not public.pode_gerir_estudo(v_ministerio) then
    raise exception 'sem_permissao';
  end if;
  select * into v_estudo from public.estudos where id = p_id for update;
  if not found then
    -- Excluído por outra pessoa entre a leitura e a trava.
    raise exception using message =
      case when public.eh_administrador_aprovado() then 'nao_encontrado' else 'sem_permissao' end;
  end if;
  return v_estudo;
end;
$$;

revoke execute on function public.uuid_ou_nulo(text) from public, anon, authenticated;
revoke execute on function public.chaves_json_ok(jsonb, text[]) from public, anon, authenticated;
revoke execute on function public.exigir_gestor_estudo(uuid) from public, anon, authenticated;

-- Funções públicas ------------------------------------------------------------------------------------------------------------

-- Ministérios ATIVOS que a pessoa gerencia (administrador: todos os ativos): as opções de escopo na criação.
create function public.ministerios_para_estudo()
returns table (id uuid, nome text)
language sql
stable
security definer
set search_path = public
as $$
  select m.id, m.nome
    from public.ministerios m
   where auth.uid() is not null
     and m.ativo
     and public.pode_gerir_estudo(m.id)
   order by m.nome;
$$;

-- Guarda UMA imagem já reduzida na área de espera (o navegador envia uma por vez) e devolve o identificador, que
-- `salvar_estudo` usa para movê-la ao estudo. Vale para quem gerencia ALGUM escopo (a conferência de onde a imagem
-- será usada é feita em `salvar_estudo`). Apaga as pendentes com mais de 24 h (sem tarefa agendada).
create function public.guardar_imagem_pendente_estudo(
  p_papel public.papel_imagem_estudo, p_largura integer, p_altura integer, p_leitura bytea, p_miniatura bytea)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  -- Teto da imagem principal: 500 KB (a pré-visualização do vídeo, 150 KB).
  v_teto integer := case p_papel when 'previa_video' then 153600 else 512000 end;
begin
  if auth.uid() is null
     or not (public.eh_administrador_aprovado() or exists (select 1 from public.ministerios_para_estudo())) then
    raise exception 'sem_permissao';
  end if;
  if p_papel is null or p_leitura is null
     or p_largura is null or p_largura not between 1 and 4000
     or p_altura is null or p_altura not between 1 and 4000
     or substring(p_leitura from 1 for 3) <> decode('ffd8ff', 'hex')
     or octet_length(p_leitura) > v_teto
     or (p_papel = 'capa') <> (p_miniatura is not null)
     or (p_miniatura is not null
         and (substring(p_miniatura from 1 for 3) <> decode('ffd8ff', 'hex') or octet_length(p_miniatura) > 61440)) then
    raise exception 'imagem_invalida';
  end if;
  delete from public.imagens_pendentes_estudo where criado_em < now() - interval '24 hours';
  if (select count(*) from public.imagens_pendentes_estudo where criado_por = auth.uid()) >= 50 then
    raise exception 'limite_pendentes';
  end if;
  insert into public.imagens_pendentes_estudo (criado_por, papel, largura, altura, leitura, miniatura)
  values (auth.uid(), p_papel, p_largura, p_altura, p_leitura, p_miniatura)
  returning id into v_id;
  return v_id;
end;
$$;

-- Cria ou atualiza o CONTEÚDO INTEIRO do estudo, de forma atômica (ou grava tudo ou não grava nada: um erro em qualquer
-- ponto desfaz a função inteira), e devolve o id. A ordem do array de blocos é a ordem do estudo. Primeiro valida TUDO,
-- depois grava. Ver o contrato (banco-rpc.md) para o formato do JSON e os códigos de erro.
create function public.salvar_estudo(
  p_id uuid, p_ministerio uuid, p_titulo text, p_resumo text, p_capa jsonb, p_blocos jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estudo public.estudos;
  v_id uuid;
  v_titulo text := btrim(coalesce(p_titulo, ''));
  v_resumo text := btrim(coalesce(p_resumo, ''));
  v_blocos jsonb := coalesce(p_blocos, '[]'::jsonb);
  v_bloco jsonb;
  v_foto jsonb;
  v_n integer;
  v_m integer;
  v_bid uuid;
  v_tipo text;
  v_texto text;
  v_video text;
  v_vtitulo text;
  v_img uuid;
  v_desc text;
  v_leg text;
  v_fotos integer := 0;
  v_ids_blocos uuid[] := '{}';
  v_ids_imagens uuid[] := '{}';
  v_manter uuid[] := '{}';
  v_capa_img uuid;
  v_capa_desc text;
  v_existe boolean;
begin
  if auth.uid() is null then
    raise exception 'sem_permissao';
  end if;

  -- Permissão e escopo (sempre ANTES de qualquer validação do conteúdo) ----------------------------------
  if p_id is null then
    if not public.pode_gerir_estudo(p_ministerio) then
      raise exception 'sem_permissao';
    end if;
    if p_ministerio is not null
       and not exists (select 1 from public.ministerios m where m.id = p_ministerio and m.ativo) then
      raise exception 'ministerio_inativo';
    end if;
    v_id := gen_random_uuid();
  else
    v_estudo := public.exigir_gestor_estudo(p_id);
    if p_ministerio is not null and p_ministerio is distinct from v_estudo.ministerio_id then
      raise exception 'escopo_imutavel';
    end if;
    v_id := v_estudo.id;
  end if;

  -- Título e resumo --------------------------------------------------------------------------------------
  if char_length(v_titulo) not between 1 and 120 then
    raise exception 'titulo_invalido';
  end if;
  if char_length(v_resumo) not between 1 and 300 then
    raise exception 'resumo_invalido';
  end if;

  -- Blocos: forma, limite e conteúdo (nada é gravado ainda) -----------------------------------------------
  if jsonb_typeof(v_blocos) <> 'array' then
    raise exception 'blocos_invalidos';
  end if;
  if jsonb_array_length(v_blocos) > 30 then
    raise exception 'limite_blocos';
  end if;

  for v_bloco in select b from jsonb_array_elements(v_blocos) as b loop
    if jsonb_typeof(v_bloco) <> 'object' then
      raise exception 'blocos_invalidos';
    end if;
    v_bid := public.uuid_ou_nulo(v_bloco ->> 'id');
    v_tipo := v_bloco ->> 'tipo';
    if v_bid is null or v_bid = any (v_ids_blocos) or v_tipo is null
       or exists (select 1 from public.blocos_estudo b where b.id = v_bid and b.estudo_id <> v_id) then
      raise exception 'blocos_invalidos';
    end if;
    v_ids_blocos := v_ids_blocos || v_bid;

    if v_tipo = 'texto' then
      if not public.chaves_json_ok(v_bloco, array['id', 'tipo', 'texto'])
         or jsonb_typeof(v_bloco -> 'texto') is distinct from 'string' then
        raise exception 'blocos_invalidos';
      end if;
      if not public.texto_estudo_valido(btrim(v_bloco ->> 'texto')) then
        raise exception 'texto_invalido';
      end if;

    elsif v_tipo = 'video' then
      if not public.chaves_json_ok(v_bloco, array['id', 'tipo', 'video_id', 'titulo', 'previa_id']) then
        raise exception 'blocos_invalidos';
      end if;
      v_video := v_bloco ->> 'video_id';
      v_vtitulo := btrim(coalesce(v_bloco ->> 'titulo', ''));
      if v_video is null or v_video !~ '^[A-Za-z0-9_-]{11}$' or char_length(v_vtitulo) not between 1 and 100 then
        raise exception 'video_invalido';
      end if;
      if jsonb_typeof(v_bloco -> 'previa_id') = 'string' then
        v_img := public.uuid_ou_nulo(v_bloco ->> 'previa_id');
        if v_img is null or v_img = any (v_ids_imagens) then
          raise exception 'imagem_nao_encontrada';
        end if;
        v_ids_imagens := v_ids_imagens || v_img;
        if exists (select 1 from public.imagens_pendentes_estudo p
                    where p.id = v_img and p.criado_por = auth.uid() and p.papel = 'previa_video') then
          null; -- pendente da própria pessoa: será movida
        elsif exists (select 1 from public.imagens_estudo i
                       where i.id = v_img and i.estudo_id = v_id and i.bloco_id = v_bid and i.papel = 'previa_video') then
          v_manter := v_manter || v_img;
        else
          raise exception 'imagem_nao_encontrada';
        end if;
      end if;

    elsif v_tipo = 'fotos' then
      if not public.chaves_json_ok(v_bloco, array['id', 'tipo', 'fotos'])
         or jsonb_typeof(v_bloco -> 'fotos') is distinct from 'array'
         or jsonb_array_length(v_bloco -> 'fotos') = 0 then
        raise exception 'blocos_invalidos';
      end if;
      for v_foto in select f from jsonb_array_elements(v_bloco -> 'fotos') as f loop
        if not public.chaves_json_ok(v_foto, array['imagem_id', 'descricao', 'legenda']) then
          raise exception 'blocos_invalidos';
        end if;
        v_desc := btrim(coalesce(v_foto ->> 'descricao', ''));
        v_leg := btrim(coalesce(v_foto ->> 'legenda', ''));
        if char_length(v_desc) not between 1 and 200 then
          raise exception 'descricao_obrigatoria';
        end if;
        if char_length(v_leg) > 150 then
          raise exception 'legenda_invalida';
        end if;
        v_img := public.uuid_ou_nulo(v_foto ->> 'imagem_id');
        if v_img is null or v_img = any (v_ids_imagens) then
          raise exception 'imagem_nao_encontrada';
        end if;
        v_ids_imagens := v_ids_imagens || v_img;
        if exists (select 1 from public.imagens_pendentes_estudo p
                    where p.id = v_img and p.criado_por = auth.uid() and p.papel = 'foto') then
          null;
        elsif exists (select 1 from public.imagens_estudo i
                       where i.id = v_img and i.estudo_id = v_id and i.papel = 'foto') then
          v_manter := v_manter || v_img;
        else
          raise exception 'imagem_nao_encontrada';
        end if;
        v_fotos := v_fotos + 1;
      end loop;

    else
      raise exception 'blocos_invalidos';
    end if;
  end loop;

  -- Capa ---------------------------------------------------------------------------------------------------
  if p_capa is not null and jsonb_typeof(p_capa) <> 'null' then
    if not public.chaves_json_ok(p_capa, array['imagem_id', 'descricao']) then
      raise exception 'imagem_nao_encontrada';
    end if;
    v_capa_desc := btrim(coalesce(p_capa ->> 'descricao', ''));
    if char_length(v_capa_desc) not between 1 and 200 then
      raise exception 'descricao_obrigatoria';
    end if;
    v_capa_img := public.uuid_ou_nulo(p_capa ->> 'imagem_id');
    if v_capa_img is null or v_capa_img = any (v_ids_imagens) then
      raise exception 'imagem_nao_encontrada';
    end if;
    if exists (select 1 from public.imagens_pendentes_estudo p
                where p.id = v_capa_img and p.criado_por = auth.uid() and p.papel = 'capa') then
      null;
    elsif exists (select 1 from public.imagens_estudo i
                   where i.id = v_capa_img and i.estudo_id = v_id and i.papel = 'capa') then
      v_manter := v_manter || v_capa_img;
    else
      raise exception 'imagem_nao_encontrada';
    end if;
    v_fotos := v_fotos + 1;
  else
    v_capa_img := null;
  end if;

  if v_fotos > 20 then
    raise exception 'limite_fotos';
  end if;

  -- Gravação ---------------------------------------------------------------------------------------------------------
  -- As posições (blocos e fotos) são conferidas ao fim, não a cada comando: trocar a ordem passa por estados
  -- intermediários com posição repetida.
  set constraints public.blocos_estudo_posicao_un, public.imagens_estudo_posicao_un deferred;

  if p_id is null then
    insert into public.estudos (id, ministerio_id, titulo, resumo, situacao, criado_por)
    values (v_id, p_ministerio, v_titulo, v_resumo, 'rascunho', auth.uid());
  else
    -- `editado_em` só muda na ATUALIZAÇÃO de estudo que já foi publicado alguma vez (em qualquer estado).
    update public.estudos
       set titulo = v_titulo,
           resumo = v_resumo,
           editado_em = case when publicado_em is not null then public.agora_sp() else editado_em end
     where id = v_id;
  end if;

  -- Blocos: insere ou atualiza por id, na ordem do array
  v_n := 0;
  for v_bloco in select b from jsonb_array_elements(v_blocos) as b loop
    v_n := v_n + 1;
    v_bid := (v_bloco ->> 'id')::uuid;
    v_tipo := v_bloco ->> 'tipo';
    insert into public.blocos_estudo (id, estudo_id, posicao, tipo, texto, video_id, video_titulo)
    values (v_bid, v_id, v_n, v_tipo::public.tipo_bloco_estudo,
            case when v_tipo = 'texto' then btrim(v_bloco ->> 'texto') end,
            case when v_tipo = 'video' then v_bloco ->> 'video_id' end,
            case when v_tipo = 'video' then btrim(v_bloco ->> 'titulo') end)
    on conflict (id) do update
      set posicao = excluded.posicao, tipo = excluded.tipo, texto = excluded.texto,
          video_id = excluded.video_id, video_titulo = excluded.video_titulo;
  end loop;

  -- Imagens JÁ gravadas e citadas: atualiza descrição, legenda, posição e bloco (antes de apagar blocos, para uma
  -- foto passada de um bloco removido a outro não ir embora com o bloco antigo).
  v_n := 0;
  for v_bloco in select b from jsonb_array_elements(v_blocos) as b loop
    v_bid := (v_bloco ->> 'id')::uuid;
    if v_bloco ->> 'tipo' = 'fotos' then
      v_m := 0;
      for v_foto in select f from jsonb_array_elements(v_bloco -> 'fotos') as f loop
        v_m := v_m + 1;
        v_img := (v_foto ->> 'imagem_id')::uuid;
        update public.imagens_estudo
           set bloco_id = v_bid, posicao = v_m, descricao = btrim(v_foto ->> 'descricao'),
               legenda = nullif(btrim(coalesce(v_foto ->> 'legenda', '')), '')
         where id = v_img and estudo_id = v_id;
      end loop;
    elsif v_bloco ->> 'tipo' = 'video' and jsonb_typeof(v_bloco -> 'previa_id') = 'string' then
      update public.imagens_estudo
         set descricao = btrim(v_bloco ->> 'titulo')
       where id = (v_bloco ->> 'previa_id')::uuid and estudo_id = v_id;
    end if;
  end loop;
  if v_capa_img is not null then
    update public.imagens_estudo set descricao = v_capa_desc where id = v_capa_img and estudo_id = v_id;
  end if;

  -- Apaga os blocos que saíram do array e as imagens que deixaram de ser citadas (foto removida, capa trocada,
  -- bloco removido). Antes de mover as novas: a capa e a pré-visualização têm índice único que não é adiável.
  delete from public.blocos_estudo where estudo_id = v_id and id <> all (v_ids_blocos);
  delete from public.imagens_estudo where estudo_id = v_id and id <> all (v_manter);

  -- Move as pendentes citadas para `imagens_estudo` (mesmo identificador, bytes preservados)
  v_n := 0;
  for v_bloco in select b from jsonb_array_elements(v_blocos) as b loop
    v_bid := (v_bloco ->> 'id')::uuid;
    if v_bloco ->> 'tipo' = 'fotos' then
      v_m := 0;
      for v_foto in select f from jsonb_array_elements(v_bloco -> 'fotos') as f loop
        v_m := v_m + 1;
        v_img := (v_foto ->> 'imagem_id')::uuid;
        if v_img <> all (v_manter) then
          insert into public.imagens_estudo (id, estudo_id, bloco_id, papel, posicao, descricao, legenda, largura, altura, leitura)
          select p.id, v_id, v_bid, 'foto', v_m, btrim(v_foto ->> 'descricao'),
                 nullif(btrim(coalesce(v_foto ->> 'legenda', '')), ''), p.largura, p.altura, p.leitura
            from public.imagens_pendentes_estudo p where p.id = v_img;
          delete from public.imagens_pendentes_estudo where id = v_img;
        end if;
      end loop;
    elsif v_bloco ->> 'tipo' = 'video' and jsonb_typeof(v_bloco -> 'previa_id') = 'string' then
      v_img := (v_bloco ->> 'previa_id')::uuid;
      if v_img <> all (v_manter) then
        insert into public.imagens_estudo (id, estudo_id, bloco_id, papel, posicao, descricao, largura, altura, leitura)
        select p.id, v_id, v_bid, 'previa_video', 1, btrim(v_bloco ->> 'titulo'), p.largura, p.altura, p.leitura
          from public.imagens_pendentes_estudo p where p.id = v_img;
        delete from public.imagens_pendentes_estudo where id = v_img;
      end if;
    end if;
  end loop;
  if v_capa_img is not null and v_capa_img <> all (v_manter) then
    insert into public.imagens_estudo (id, estudo_id, bloco_id, papel, posicao, descricao, largura, altura, leitura, miniatura)
    select p.id, v_id, null, 'capa', 1, v_capa_desc, p.largura, p.altura, p.leitura, p.miniatura
      from public.imagens_pendentes_estudo p where p.id = v_capa_img;
    delete from public.imagens_pendentes_estudo where id = v_capa_img;
  end if;

  -- A capa fica copiada no estudo (para a lista mostrar a imagem sem uma segunda consulta por item)
  update public.estudos set capa_id = v_capa_img, capa_alt = case when v_capa_img is null then null else v_capa_desc end
   where id = v_id;

  -- Confere as posições AGORA (e não só no fim da transação), para o erro aparecer dentro da função.
  set constraints public.blocos_estudo_posicao_un, public.imagens_estudo_posicao_un immediate;

  -- Sem tarefa agendada: as pendentes esquecidas (mais de 24 h) são apagadas aqui.
  delete from public.imagens_pendentes_estudo where criado_em < now() - interval '24 hours';

  return v_id;
end;
$$;

revoke execute on function public.ministerios_para_estudo() from public, anon;
revoke execute on function public.guardar_imagem_pendente_estudo(public.papel_imagem_estudo, integer, integer, bytea, bytea) from public, anon;
revoke execute on function public.salvar_estudo(uuid, uuid, text, text, jsonb, jsonb) from public, anon;
grant execute on function public.ministerios_para_estudo() to authenticated;
grant execute on function public.guardar_imagem_pendente_estudo(public.papel_imagem_estudo, integer, integer, bytea, bytea) to authenticated;
grant execute on function public.salvar_estudo(uuid, uuid, text, text, jsonb, jsonb) to authenticated;
