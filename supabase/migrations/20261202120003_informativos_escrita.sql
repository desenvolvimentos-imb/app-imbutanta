-- Informativos: ESCRITA pelas funções (nenhuma tabela aceita insert/update/delete direto), com as regras de
-- fixado, validade e "público" dentro delas. Contrato: specs/007-informativos-igreja-ministerios/contracts/banco-rpc.md.
-- Padrão do projeto: `security definer`, erro = código estável na mensagem (`sem_permissao`...), a permissão
-- é conferida ANTES de qualquer outra coisa e ANTES de travar a linha (quem não pode não consegue bloquear).

-- O texto é aceitável? 1 a 10.000 caracteres, sem marcas de HTML e sem links com esquema executável.
-- É a mesma regra da restrição da tabela (migração 20261202120001), aplicada aqui para devolver o erro
-- certo (`texto_invalido`) em vez de um erro de restrição.
create function public.texto_informativo_valido(p_texto text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_texto is not null
         and char_length(btrim(p_texto)) between 1 and 10000
         and p_texto !~ '<[A-Za-z/!?]'
         and p_texto !~* '\]\(\s*(javascript|data|vbscript|file)\s*:';
$$;

-- Quem chama é administrador aprovado?
create function public.eh_administrador_aprovado()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.papel_aprovado_atual() = 'administrador', false);
$$;

-- Confere que quem chama gere o escopo do informativo, TRAVA a linha (`for update`) e a devolve.
-- Informativo inexistente: o administrador é avisado (nao_encontrado); os demais recebem sem_permissao,
-- para não revelar quais informativos existem. A permissão é conferida ANTES da trava.
create function public.exigir_gestor_informativo(p_id uuid)
returns public.informativos
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ministerio uuid;
  v_informativo public.informativos;
begin
  if auth.uid() is null then
    raise exception 'sem_permissao';
  end if;
  select ministerio_id into v_ministerio from public.informativos where id = p_id;
  if not found then
    raise exception using message =
      case when public.eh_administrador_aprovado() then 'nao_encontrado' else 'sem_permissao' end;
  end if;
  if not public.pode_gerir_informativo(v_ministerio) then
    raise exception 'sem_permissao';
  end if;
  select * into v_informativo from public.informativos where id = p_id for update;
  if not found then
    -- Excluído por outra pessoa entre a leitura e a trava.
    raise exception using message =
      case when public.eh_administrador_aprovado() then 'nao_encontrado' else 'sem_permissao' end;
  end if;
  return v_informativo;
end;
$$;

-- No máximo 3 informativos PUBLICADOS e fixados por escopo (geral ou cada ministério). Uma trava consultiva
-- por escopo faz duas pessoas fixando o último lugar ao mesmo tempo acontecerem uma depois da outra: só
-- uma consegue (CS-006). Rascunho, arquivado e vencido NÃO contam (situação efetiva). `p_ignorar` é o
-- próprio informativo, que não ocupa vaga contra si mesmo.
create function public.exigir_fixados_livres(p_ministerio uuid, p_ignorar uuid default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_fixados integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('informativos_fixados:' || coalesce(p_ministerio::text, 'geral'), 0));
  select count(*) into v_fixados
    from public.informativos i
   where i.ministerio_id is not distinct from p_ministerio
     and i.fixado
     and public.situacao_efetiva_informativo(i.situacao, i.validade) = 'publicado'
     and i.id is distinct from p_ignorar;
  if v_fixados >= 3 then
    raise exception 'limite_fixados';
  end if;
end;
$$;

-- Ministério desativado não publica (nem o administrador): RF-019. O geral não tem ministério.
create function public.exigir_ministerio_ativo_para_publicar(p_ministerio uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_ministerio is not null
     and not exists (select 1 from public.ministerios m where m.id = p_ministerio and m.ativo) then
    raise exception 'ministerio_inativo';
  end if;
end;
$$;

-- Cria um RASCUNHO. `p_ministerio` nulo = informativo geral (só administrador). O escopo é definido aqui e
-- nenhuma função o altera depois (RF-001).
create function public.criar_informativo(
  p_ministerio uuid, p_titulo text, p_texto text, p_fixado boolean, p_publico boolean, p_validade date)
returns public.informativos
language plpgsql
security definer
set search_path = public
as $$
declare
  v_titulo text := btrim(coalesce(p_titulo, ''));
  v_texto text := btrim(coalesce(p_texto, ''));
  v_informativo public.informativos;
begin
  if auth.uid() is null or not public.pode_gerir_informativo(p_ministerio) then
    raise exception 'sem_permissao';
  end if;
  -- "Público" é do administrador: o líder recebe sem_permissao antes de qualquer outra checagem (E3).
  if coalesce(p_publico, false) and not public.eh_administrador_aprovado() then
    raise exception 'sem_permissao';
  end if;
  if p_ministerio is not null
     and not exists (select 1 from public.ministerios m where m.id = p_ministerio and m.ativo) then
    raise exception 'ministerio_inativo';
  end if;
  if coalesce(p_publico, false) and p_ministerio is not null then
    raise exception 'publico_so_geral';
  end if;
  if char_length(v_titulo) not between 1 and 120 then
    raise exception 'titulo_invalido';
  end if;
  if not public.texto_informativo_valido(v_texto) then
    raise exception 'texto_invalido';
  end if;
  if p_validade is not null and p_validade < public.hoje_sp() then
    raise exception 'validade_passada';
  end if;

  insert into public.informativos (ministerio_id, titulo, texto, fixado, publico, validade, criado_por)
  values (p_ministerio, v_titulo, v_texto, coalesce(p_fixado, false), coalesce(p_publico, false), p_validade, auth.uid())
  returning * into v_informativo;
  return v_informativo;
end;
$$;

-- Altera os campos de um informativo em qualquer situação (o escopo NÃO é parâmetro).
-- "editado em" muda só quando título ou texto mudam e o informativo já foi publicado (RF-015).
create function public.editar_informativo(
  p_id uuid, p_titulo text, p_texto text, p_fixado boolean, p_publico boolean, p_validade date)
returns public.informativos
language plpgsql
security definer
set search_path = public
as $$
declare
  v_atual public.informativos := public.exigir_gestor_informativo(p_id);
  v_titulo text := btrim(coalesce(p_titulo, ''));
  v_texto text := btrim(coalesce(p_texto, ''));
  v_fixado boolean := coalesce(p_fixado, false);
  v_publico boolean := coalesce(p_publico, false);
  v_efetiva_antes public.situacao_informativo := public.situacao_efetiva_informativo(v_atual.situacao, v_atual.validade);
  v_efetiva_depois public.situacao_informativo;
  v_resultado public.informativos;
begin
  -- Mudar "público": só o administrador e só no geral (E2, E4).
  if v_publico is distinct from v_atual.publico then
    if not public.eh_administrador_aprovado() then
      raise exception 'sem_permissao';
    end if;
    if v_publico and v_atual.ministerio_id is not null then
      raise exception 'publico_so_geral';
    end if;
  end if;
  if char_length(v_titulo) not between 1 and 120 then
    raise exception 'titulo_invalido';
  end if;
  if not public.texto_informativo_valido(v_texto) then
    raise exception 'texto_invalido';
  end if;
  -- Só a validade NOVA precisa ser de hoje em diante; manter a que já está (mesmo vencida) é aceito, para
  -- editar um arquivado sem mexer na validade.
  if p_validade is distinct from v_atual.validade and p_validade is not null and p_validade < public.hoje_sp() then
    raise exception 'validade_passada';
  end if;
  -- O limite de 3 vale quando o informativo PASSA a ocupar uma vaga de fixado: fixando agora, ou
  -- voltando a valer como publicado por ganhar uma validade nova, estando fixado.
  v_efetiva_depois := public.situacao_efetiva_informativo(v_atual.situacao, p_validade);
  if v_fixado and v_efetiva_depois = 'publicado'
     and not (v_atual.fixado and v_efetiva_antes = 'publicado') then
    perform public.exigir_fixados_livres(v_atual.ministerio_id, v_atual.id);
  end if;

  update public.informativos
     set titulo = v_titulo,
         texto = v_texto,
         fixado = v_fixado,
         publico = v_publico,
         validade = p_validade,
         editado_em = case
           when publicado_em is not null and (titulo is distinct from v_titulo or texto is distinct from v_texto)
             then public.agora_sp()
           else editado_em end
   where id = v_atual.id
   returning * into v_resultado;
  return v_resultado;
end;
$$;

-- Leitura para a GESTÃO: o informativo completo, com `texto`, `publico` e `imagem_alt`. Devolve NULO (nunca
-- erro) a quem não gere, para não revelar a existência. Quem só é líder de ministério desativado não gere.
create function public.ler_informativo_gestao(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select to_jsonb(i) - 'criado_por'
         || jsonb_build_object(
              'ministerio_nome', public.nome_do_ministerio(i.ministerio_id),
              'situacao_efetiva', public.situacao_efetiva_informativo(i.situacao, i.validade),
              'tem_imagem', exists (select 1 from public.imagens_informativo g where g.informativo_id = i.id))
    from public.informativos i
   where i.id = p_id
     and auth.uid() is not null
     and public.pode_gerir_informativo(i.ministerio_id);
$$;

-- Ministérios ATIVOS em que a pessoa pode criar informativos: todos, para o administrador; os que lidera,
-- para o líder; nenhum para os demais. O escopo "geral" só aparece ao administrador (decidido pela tela).
create function public.ministerios_para_informativo()
returns table (id uuid, nome text)
language sql
stable
security definer
set search_path = public
as $$
  select m.id, m.nome
    from public.ministerios m
   where m.ativo
     and auth.uid() is not null
     and public.pode_gerir_informativo(m.id)
   order by m.nome;
$$;

revoke execute on function public.texto_informativo_valido(text) from public, anon, authenticated;
revoke execute on function public.eh_administrador_aprovado() from public, anon, authenticated;
revoke execute on function public.exigir_gestor_informativo(uuid) from public, anon, authenticated;
revoke execute on function public.exigir_fixados_livres(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.exigir_ministerio_ativo_para_publicar(uuid) from public, anon, authenticated;
revoke execute on function public.criar_informativo(uuid, text, text, boolean, boolean, date) from public, anon;
revoke execute on function public.editar_informativo(uuid, text, text, boolean, boolean, date) from public, anon;
revoke execute on function public.ler_informativo_gestao(uuid) from public, anon;
revoke execute on function public.ministerios_para_informativo() from public, anon;
grant execute on function public.criar_informativo(uuid, text, text, boolean, boolean, date) to authenticated;
grant execute on function public.editar_informativo(uuid, text, text, boolean, boolean, date) to authenticated;
grant execute on function public.ler_informativo_gestao(uuid) to authenticated;
grant execute on function public.ministerios_para_informativo() to authenticated;
