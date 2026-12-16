-- Feature 029: a GRAVAÇÃO do histórico. `historico_gravar` é a única porta de entrada; o gatilho genérico (`historico_gatilho`) e o gatilho de tabelas-filhas
-- (`historico_gatilho_filho`) são configurados por tabela com `historico_cobrir` / `historico_cobrir_filho` (migração de cobertura).
-- Tudo aqui é INTERNO: ninguém (nem `authenticated`, nem `service_role`) executa direto. Contrato: specs/029-historico-atividades/contracts/banco-rpc.md.

-- ---------------------------------------------------------------------------------------------------------------------------------------------
-- Gravar um registro. Autor = quem está logado no banco (`auth.uid()`); sem identidade (agendador, service_role, migração) = Sistema; identidade cuja
-- conta já não existe (a própria pessoa excluindo a conta) = Conta excluída. Qualquer erro vira `historico_falhou` e a ação inteira é desfeita.
create function public.historico_gravar(
  p_area text, p_acao text, p_tipo_item text, p_item_id text, p_nome_item text, p_ministerio_id uuid, p_alvo_id uuid,
  p_mudancas jsonb, p_resumo jsonb, p_aparelho text default null)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_papel text;
  v_tipo text;
  v_autor uuid;
  v_min_nome text;
  v_alvo uuid := p_alvo_id;
  v_alvo_excluido boolean := false;
  v_item text := p_item_id;
  v_mud jsonb := coalesce(p_mudancas, '[]'::jsonb);
begin
  if v_uid is null then
    v_tipo := 'sistema';
  else
    select p.papel::text into v_papel from public.perfis p where p.id = v_uid;
    if found then
      v_tipo := 'pessoa';
      v_autor := v_uid;
      -- Papel da hora: administrador, líder (de ao menos um ministério ativo) ou membro.
      if v_papel is distinct from 'administrador' then
        v_papel := case when exists (select 1 from public.participacoes_ministerio pm join public.ministerios m on m.id = pm.ministerio_id and m.ativo
                                      where pm.perfil_id = v_uid and pm.papel = 'lider') then 'lider' else 'membro' end;
      end if;
    else
      v_tipo := 'excluida';
    end if;
  end if;

  if p_ministerio_id is not null then
    select m.nome into v_min_nome from public.ministerios m where m.id = p_ministerio_id;
  end if;

  if v_alvo is not null and not exists (select 1 from public.perfis p where p.id = v_alvo) then
    v_alvo_excluido := true;
    -- A conta já saiu: o id dela não pode sobrar no item (a anonimização já limpou os registros antigos; este é o da própria exclusão).
    if p_item_id like '%' || v_alvo::text || '%' then
      v_item := null;
    end if;
    v_alvo := null;
  end if;

  if jsonb_array_length(v_mud) > 40 then
    select coalesce(jsonb_agg(t.e order by t.n), '[]'::jsonb) into v_mud
      from (select e, n from jsonb_array_elements(v_mud) with ordinality x(e, n) order by n limit 40) t;
  end if;

  insert into public.historico_atividades (
    autor_id, autor_tipo, autor_papel, area, acao, tipo_item, item_id, nome_item, nome_busca,
    ministerio_id, ministerio_nome, alvo_id, alvo_excluido, mudancas, resumo, aparelho)
  values (
    v_autor, v_tipo, case when v_tipo = 'pessoa' then v_papel end, p_area, p_acao, p_tipo_item, left(v_item, 120), left(p_nome_item, 200),
    lower(extensions.unaccent(coalesce(left(p_nome_item, 200), ''))),
    p_ministerio_id, left(v_min_nome, 200), v_alvo, v_alvo_excluido, v_mud, p_resumo, p_aparelho);
exception
  when others then
    -- O motivo real fica no log do servidor; a pessoa só vê o erro do contrato.
    raise warning 'historico_gravar falhou: %', sqlerrm;
    raise exception 'historico_falhou';
end;
$$;

-- ---------------------------------------------------------------------------------------------------------------------------------------------
-- Memória DA TRANSAÇÃO (variável local): "este item já foi registrado agora". Evita dois registros para a mesma ação (o do pai e o das filhas).
create function public.historico_memo_tem(p_chave text)
returns boolean
language sql
stable
as $$
  select position(';' || p_chave || ';' in ';' || coalesce(current_setting('historico.memo', true), '')) > 0;
$$;

create function public.historico_memo_marcar(p_chave text)
returns void
language plpgsql
as $$
begin
  perform set_config('historico.memo', coalesce(current_setting('historico.memo', true), '') || p_chave || ';', true);
end;
$$;

-- Preenche "{coluna}" de um modelo com os valores da linha; datas ISO viram dd/mm/aaaa e horas perdem os segundos.
create function public.historico_modelo(p_modelo text, p_linha jsonb)
returns text
language plpgsql
immutable
as $$
declare
  v_texto text := p_modelo;
  v_chave text;
  v_valor text;
begin
  if p_modelo is null or p_linha is null then
    return null;
  end if;
  for v_chave in select m[1] from regexp_matches(p_modelo, '\{([a-z_0-9]+)\}', 'g') m loop
    v_valor := p_linha ->> v_chave;
    if v_valor ~ '^\d{4}-\d{2}-\d{2}$' then
      v_valor := to_char(v_valor::date, 'DD/MM/YYYY');
    elsif v_valor ~ '^\d{2}:\d{2}:\d{2}$' then
      v_valor := left(v_valor, 5);
    end if;
    v_texto := replace(v_texto, '{' || v_chave || '}', coalesce(v_valor, ''));
  end loop;
  return nullif(btrim(v_texto), '');
end;
$$;

-- De uma linha e da configuração do item, devolve o ministério e o nome (direto da linha ou do pai, conforme `via`).
-- Configuração: {"ministerio": "coluna", "nome": "{coluna} ...", "via": {"tabela":..., "fk": "coluna desta linha", "pk": "coluna do pai", "ministerio": "coluna do pai", "nome": "{...}"}}
create function public.historico_resolver(p_cfg jsonb, p_linha jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_min uuid;
  v_nome text;
  v_via jsonb := p_cfg -> 'via';
  v_pai jsonb;
begin
  if p_cfg ->> 'ministerio' is not null then
    v_min := nullif(p_linha ->> (p_cfg ->> 'ministerio'), '')::uuid;
  end if;
  v_nome := public.historico_modelo(p_cfg ->> 'nome', p_linha);
  if v_via is not null and nullif(p_linha ->> (v_via ->> 'fk'), '') is not null then
    execute format('select to_jsonb(t) from public.%I t where t.%I::text = $1 limit 1', v_via ->> 'tabela', v_via ->> 'pk')
      into v_pai using p_linha ->> (v_via ->> 'fk');
    if v_pai is not null then
      v_min := coalesce(v_min, nullif(v_pai ->> (v_via ->> 'ministerio'), '')::uuid);
      v_nome := coalesce(v_nome, public.historico_modelo(v_via ->> 'nome', v_pai));
    end if;
  end if;
  return jsonb_build_object('ministerio', v_min, 'nome', v_nome);
end;
$$;

-- A mudança é EFEITO de uma exclusão em cascata (`on delete cascade` ou `set null`)? O PostgreSQL dispara esses gatilhos no mesmo nível do comando
-- original (`pg_trigger_depth` não os distingue), então olha-se o PAI: se a linha foi apagada (ou o valor virou nulo) porque a linha-mãe já não existe, é
-- cascata, e o registro da exclusão da mãe já conta o que importa. Só chaves estrangeiras de uma coluna.
create function public.historico_e_cascata(p_relid oid, p_op text, p_velho jsonb, p_novo jsonb)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  fk record;
  v_valor text;
  v_existe boolean;
begin
  for fk in
    select a.attname::text as col, c.confrelid::regclass::text as pai, ap.attname::text as pk, c.confdeltype
      from pg_constraint c
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
      join pg_attribute ap on ap.attrelid = c.confrelid and ap.attnum = c.confkey[1]
     where c.contype = 'f' and c.conrelid = p_relid and array_length(c.conkey, 1) = 1 and c.confdeltype in ('c', 'n')
  loop
    v_valor := p_velho ->> fk.col;
    continue when v_valor is null;
    -- UPDATE: só interessa o `set null` (valor antigo preenchido, novo nulo); DELETE: qualquer FK com cascata.
    continue when p_op = 'UPDATE' and not (fk.confdeltype = 'n' and (p_novo ->> fk.col) is null);
    execute format('select exists (select 1 from %s where %I::text = $1)', fk.pai, fk.pk) into v_existe using v_valor;
    if not v_existe then
      return true;
    end if;
  end loop;
  return false;
end;
$$;

-- ---------------------------------------------------------------------------------------------------------------------------------------------
-- O gatilho genérico (por linha, depois do comando). O único argumento é a configuração da tabela, em JSON:
--   area, tipo (tipo do item), nome (modelo), id (coluna ou lista de colunas; padrão "id"), ministerio, via, alvo (coluna com a pessoa afetada),
--   ignorar[], manter[] (colunas _em/_por que NÃO se ignoram), ocultas[] (só "alterou"), pessoas[] (colunas com o id de uma pessoa),
--   toque[] (colunas de carimbo que contam como "alterou o conteúdo" quando só filhas mudaram), toque_campo, acao_fixa (em INSERT e UPDATE), transicoes ({coluna: {valor: ação}}; "__preenchido" = a coluna deixou de ser nula), aninhado (registra mesmo
--   quando a linha mudou por outro gatilho ou cascata).
-- Não registra: dentro de um LOTE declarado (variável `historico.lote`), nem mudança de outro gatilho ou de cascata (a da mãe já conta o que importa),
-- nem UPDATE em que só colunas ignoradas mudaram.
create function public.historico_gatilho()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_cfg jsonb := tg_argv[0]::jsonb;
  v_novo jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  v_velho jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_base jsonb;
  v_acao text;
  v_mud jsonb := '[]'::jsonb;
  v_col text;
  v_a jsonb;
  v_d jsonb;
  v_ign text[] := array(select jsonb_array_elements_text(coalesce(v_cfg -> 'ignorar', '[]')));
  v_manter text[] := array(select jsonb_array_elements_text(coalesce(v_cfg -> 'manter', '[]')));
  v_ocultas text[] := array(select jsonb_array_elements_text(coalesce(v_cfg -> 'ocultas', '[]')));
  v_pessoas text[] := array(select jsonb_array_elements_text(coalesce(v_cfg -> 'pessoas', '[]')));
  v_n integer := 0;
  v_limite integer := case when tg_op = 'UPDATE' then 40 else 12 end;
  v_transicoes jsonb := coalesce(v_cfg -> 'transicoes', '{}');
  v_tcol text;
  v_alvo_col text;
  v_resolvido jsonb;
  v_item text;
  v_id_cfg jsonb := coalesce(v_cfg -> 'id', '"id"'::jsonb);
  v_texto text;
begin
  if coalesce(current_setting('historico.lote', true), '') <> '' then
    return null;
  end if;
  if pg_trigger_depth() > 1 and not coalesce((v_cfg ->> 'aninhado')::boolean, false) then
    return null;
  end if;

  if tg_op <> 'INSERT' and not coalesce((v_cfg ->> 'aninhado')::boolean, false) and public.historico_e_cascata(tg_relid, tg_op, v_velho, v_novo) then
    return null;
  end if;

  v_base := coalesce(v_novo, v_velho);
  v_acao := case tg_op when 'INSERT' then 'criou' when 'DELETE' then 'excluiu' else 'alterou' end;
  if tg_op in ('INSERT', 'UPDATE') and v_cfg ->> 'acao_fixa' is not null then
    v_acao := v_cfg ->> 'acao_fixa';
  end if;

  -- O que mudou (UPDATE), ou os dados básicos (INSERT e DELETE).
  for v_col in select jsonb_object_keys(v_base) loop
    if v_col <> all (v_manter) and (v_col = 'id' or v_col ~ '(_em|_por)$' or v_col in ('versao', 'revisao', 'titulo_busca') or v_col = any (v_ign)) then
      continue;
    end if;
    v_a := v_velho -> v_col;
    v_d := v_novo -> v_col;
    if tg_op = 'UPDATE' and v_a is not distinct from v_d then
      continue;
    end if;
    v_texto := coalesce(v_d, v_a) #>> '{}';
    if tg_op <> 'UPDATE' and (coalesce(v_d, v_a) is null or jsonb_typeof(coalesce(v_d, v_a)) = 'null') then
      continue;
    end if;
    exit when v_n >= v_limite;

    if v_col = any (v_ocultas) then
      v_mud := v_mud || jsonb_build_array(jsonb_build_object('campo', v_col, 'oculto', true));
    elsif v_col = any (v_pessoas) then
      v_mud := v_mud || jsonb_build_array(jsonb_build_object('campo', v_col, 'pessoa', true, 'antes', v_a, 'depois', v_d));
    elsif jsonb_typeof(coalesce(v_d, v_a)) = 'string' and coalesce(v_texto, '') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      -- Id de outra linha: não diz nada a quem lê; só vale o fato de ter mudado.
      if tg_op = 'UPDATE' then
        v_mud := v_mud || jsonb_build_array(jsonb_build_object('campo', v_col, 'oculto', true));
      else
        continue;
      end if;
    elsif length(coalesce(v_a::text, '')) > 160 or length(coalesce(v_d::text, '')) > 160 then
      v_mud := v_mud || jsonb_build_array(jsonb_build_object('campo', v_col, 'texto', true));
    else
      v_mud := v_mud || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('campo', v_col, 'antes', v_a, 'depois', v_d)));
    end if;
    v_n := v_n + 1;
  end loop;

  -- Transições de situação (publicou, cancelou, aprovou...).
  if tg_op = 'UPDATE' then
    for v_tcol in select jsonb_object_keys(v_transicoes) loop
      if (v_velho -> v_tcol) is distinct from (v_novo -> v_tcol) then
        if (v_transicoes -> v_tcol) ? (v_novo ->> v_tcol) then
          v_acao := v_transicoes -> v_tcol ->> (v_novo ->> v_tcol);
          exit;
        elsif (v_transicoes -> v_tcol) ? '__preenchido' and (v_velho ->> v_tcol) is null and (v_novo ->> v_tcol) is not null then
          v_acao := v_transicoes -> v_tcol ->> '__preenchido';
          exit;
        end if;
      end if;
    end loop;
    -- `toque`: colunas de carimbo/versão que a função de salvar mexe quando só as FILHAS mudaram (blocos do estudo, alternativas do quiz...).
    if jsonb_array_length(v_mud) = 0 and v_acao = 'alterou' and v_cfg ? 'toque' then
      for v_tcol in select jsonb_array_elements_text(v_cfg -> 'toque') loop
        if (v_velho -> v_tcol) is distinct from (v_novo -> v_tcol) then
          v_mud := jsonb_build_array(jsonb_build_object('campo', coalesce(v_cfg ->> 'toque_campo', 'conteudo'), 'texto', true));
          exit;
        end if;
      end loop;
    end if;
    if jsonb_array_length(v_mud) = 0 and v_acao = 'alterou' then
      return null;  -- só colunas de controle mudaram: não é atividade
    end if;
  end if;

  -- Quem é o item, de qual ministério e quem foi afetado.
  v_resolvido := public.historico_resolver(v_cfg, v_base);
  v_item := case when jsonb_typeof(v_id_cfg) = 'array'
                 then (select string_agg(v_base ->> c, ':' order by n) from jsonb_array_elements_text(v_id_cfg) with ordinality t(c, n))
                 else v_base ->> (v_id_cfg #>> '{}') end;
  v_alvo_col := v_cfg ->> 'alvo';

  perform public.historico_gravar(
    v_cfg ->> 'area', v_acao, v_cfg ->> 'tipo', v_item, v_resolvido ->> 'nome', nullif(v_resolvido ->> 'ministerio', '')::uuid,
    case when v_alvo_col is not null then nullif(v_base ->> v_alvo_col, '')::uuid end,
    v_mud, null);
  perform public.historico_memo_marcar((v_cfg ->> 'tipo') || ':' || coalesce(v_item, ''));
  return null;
end;
$$;

-- O gatilho das tabelas-FILHAS (blocos do estudo, perguntas do quiz, datas da consulta...): roda NO FIM da transação (deferido) e registra uma única
-- vez "alterou o conteúdo" do pai, a não ser que o pai já tenha sido registrado nesta transação (criação, edição, exclusão).
-- Configuração: {"area", "tipo" (do pai), "campo" (rótulo do que mudou), "fk" (coluna desta tabela que aponta o pai), "pai": {"tabela","pk","ministerio","nome","via","subir"}}
-- (`subir`: {"fk": coluna do pai que aponta o avô, ...configuração do avô}, para filhas de filhas.)
create function public.historico_gatilho_filho()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_cfg jsonb := tg_argv[0]::jsonb;
  v_pai_cfg jsonb := v_cfg -> 'pai';
  v_fk text;
  v_pai jsonb;
  v_resolvido jsonb;
  v_chave text;
begin
  if coalesce(current_setting('historico.lote', true), '') <> '' then
    return null;
  end if;
  -- Valor da coluna que aponta o pai, sem converter a linha inteira (algumas filhas guardam imagens).
  execute format('select ($1).%I::text', v_cfg ->> 'fk') into v_fk using case when tg_op = 'DELETE' then old else new end;
  if v_fk is null then
    return null;
  end if;
  -- Sobe até o pai que vira o "item" do registro (alternativa -> pergunta -> quiz): `subir` descreve cada degrau acima.
  loop
    execute format('select to_jsonb(t) from public.%I t where t.%I::text = $1 limit 1', v_pai_cfg ->> 'tabela', v_pai_cfg ->> 'pk') into v_pai using v_fk;
    if v_pai is null then
      return null;  -- o pai saiu: a exclusão dele já foi registrada
    end if;
    exit when not (v_pai_cfg ? 'subir');
    v_fk := v_pai ->> (v_pai_cfg #>> '{subir,fk}');
    v_pai_cfg := v_pai_cfg -> 'subir';
    if v_fk is null then
      return null;
    end if;
  end loop;
  v_chave := (v_cfg ->> 'tipo') || ':' || v_fk;
  if public.historico_memo_tem(v_chave) then
    return null;
  end if;
  v_resolvido := public.historico_resolver(v_pai_cfg, v_pai);
  perform public.historico_gravar(
    v_cfg ->> 'area', 'alterou', v_cfg ->> 'tipo', v_fk, v_resolvido ->> 'nome', nullif(v_resolvido ->> 'ministerio', '')::uuid, null,
    jsonb_build_array(jsonb_build_object('campo', v_cfg ->> 'campo', 'texto', true)), null);
  perform public.historico_memo_marcar(v_chave);
  return null;
end;
$$;

-- ---------------------------------------------------------------------------------------------------------------------------------------------
-- Ligar o histórico a uma tabela (usadas só nas migrações e nos testes). Idempotentes: rodar de novo troca a configuração.
create function public.historico_cobrir(p_tabela text, p_config jsonb)
returns void
language plpgsql
as $$
begin
  execute format('drop trigger if exists historico_ins on public.%I', p_tabela);
  execute format('drop trigger if exists historico_upd on public.%I', p_tabela);
  execute format('drop trigger if exists historico_del on public.%I', p_tabela);
  execute format('create trigger historico_ins after insert on public.%I for each row execute function public.historico_gatilho(%L)', p_tabela, p_config::text);
  execute format('create trigger historico_upd after update on public.%I for each row when (old.* is distinct from new.*) execute function public.historico_gatilho(%L)', p_tabela, p_config::text);
  execute format('create trigger historico_del after delete on public.%I for each row execute function public.historico_gatilho(%L)', p_tabela, p_config::text);
end;
$$;

create function public.historico_cobrir_filho(p_tabela text, p_config jsonb)
returns void
language plpgsql
as $$
begin
  execute format('drop trigger if exists historico_filho on public.%I', p_tabela);
  execute format(
    'create constraint trigger historico_filho after insert or update or delete on public.%I deferrable initially deferred for each row execute function public.historico_gatilho_filho(%L)',
    p_tabela, p_config::text);
end;
$$;

-- LOTE (uma operação que mexe em muitas linhas): a função de lote liga o sinal no começo (nada é registrado linha a linha) e grava UM resumo no fim.
create function public.historico_lote_iniciar(p_nome text)
returns void
language plpgsql
as $$
begin
  perform set_config('historico.lote', coalesce(nullif(p_nome, ''), 'lote'), true);
end;
$$;

create function public.historico_lote_resumir(
  p_area text, p_acao text, p_tipo_item text, p_item_id text, p_nome_item text, p_ministerio_id uuid, p_resumo jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform set_config('historico.lote', '', true);
  perform public.historico_gravar(p_area, p_acao, p_tipo_item, p_item_id, p_nome_item, p_ministerio_id, null, '[]'::jsonb, p_resumo);
end;
$$;

revoke execute on function
  public.historico_gravar(text, text, text, text, text, uuid, uuid, jsonb, jsonb, text),
  public.historico_memo_tem(text), public.historico_memo_marcar(text), public.historico_modelo(text, jsonb), public.historico_resolver(jsonb, jsonb),
  public.historico_e_cascata(oid, text, jsonb, jsonb), public.historico_gatilho(), public.historico_gatilho_filho(), public.historico_cobrir(text, jsonb), public.historico_cobrir_filho(text, jsonb),
  public.historico_lote_iniciar(text), public.historico_lote_resumir(text, text, text, text, text, uuid, jsonb)
from public, anon, authenticated, service_role;
