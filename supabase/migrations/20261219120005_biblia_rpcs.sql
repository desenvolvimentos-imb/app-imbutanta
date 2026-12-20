-- Feature 030 (T010): RPCs do estado pessoal da Bíblia. Contrato: contracts/banco-e-sincronizacao.md; modelo: data-model.md §2 e §5. Tabelas: migração 120004.
-- Dado religioso SENSÍVEL (LGPD art. 5º, II; ADR 0039/0040). Regras comuns a todas as funções:
--   * SECURITY DEFINER com `search_path` vazio e nomes qualificados; execução só para `authenticated` (revogada de public/anon); `auth.uid()` nulo é recusado.
--   * NENHUMA função recebe id de pessoa: a pessoa é sempre `auth.uid()`. Nenhum texto bíblico nem id alheio é aceito (formato fechado das operações).
--   * Tudo numa transação (cada chamada é uma transação): erro em qualquer operação desfaz o lote inteiro.
--   * Todas as escritas e a limpeza travam a MESMA linha de `biblia_estado_pessoal` (`for update`); geração velha é rejeitada sob esse lock.
--   * Sem gatilho, log ou telemetria; nada vai ao histórico de atividades.
-- PERSISTÊNCIA DESLIGADA POR PADRÃO (B-02): `biblia_ler_estado` e `biblia_aplicar_operacoes` exigem DUAS coisas ao mesmo tempo, as duas fechadas hoje:
--   1. `biblia_coleta_liberada()` — trava do mantenedor, devolve `false` nesta migração. Só uma migração futura, após a decisão do B-02, a muda para `true`.
--   2. aceite ATIVO da pessoa para a versão atual do aviso (`biblia_aceite_ativo`, T065). Recusa, retirada, aceite de aviso antigo ou ausência de decisão = fechado.
--   Sem as duas: erro `coleta_nao_liberada`, nenhuma linha criada. `biblia_limpar_meus_dados` NÃO depende delas (apagar vale sempre, inclusive após retirar).
-- Interface de consentimento: o contrato não diz como o banco conhece a "versão atual do aviso"; assume-se `biblia_versao_atual_do_aviso()` (=1), a manter
-- igual a `VERSAO_ATUAL_DO_AVISO` em src/lib/biblia/configuracao.ts (subir um exige subir o outro, por migração). Registrado na decisão do lote.
-- Testes: `supabase/tests/187_biblia_rpcs.test.sql`. Escritos sem rodar o banco; execução pendente (npm run test:db).

-- Trava do B-02. `stable` (e não immutable) para os testes poderem trocá-la dentro de uma transação.
create function public.biblia_coleta_liberada()
returns boolean
language sql
stable
set search_path = ''
as $$ select false $$;

-- Versão do texto do aviso que vale agora (par de VERSAO_ATUAL_DO_AVISO no código).
create function public.biblia_versao_atual_do_aviso()
returns integer
language sql
immutable
set search_path = ''
as $$ select 1 $$;

-- Instante em UTC com microssegundos, no formato que o cliente envia nas operações.
create function public.biblia_instante_iso(p_instante timestamptz)
returns text
language sql
immutable
set search_path = ''
as $$ select to_char(p_instante at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') $$;

-- Porta das funções que gravam ou criam linha: autenticada + trava do B-02 aberta + aceite ativo da versão atual do aviso.
create function public.biblia_exigir_coleta()
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;
  if not public.biblia_coleta_liberada()
     or not public.biblia_aceite_ativo(public.biblia_versao_atual_do_aviso()) then
    raise exception 'coleta_nao_liberada';
  end if;
end;
$$;

-- Lê o estado da própria pessoa: controle de geração/revisão e, em páginas de até 500, o que mudou depois de `p_desde`.
--   p_geracao: geração conhecida pelo aparelho (null na primeira chamada). Divergente → `reiniciar = true`, sem dados.
--   p_desde:   última revisão já consumida por inteiro (null = 0).
--   p_cursor:  objeto devolvido em `proximo_cursor` da página anterior (null na primeira página); formato fechado, validado aqui.
create function public.biblia_ler_estado(p_geracao uuid, p_desde bigint, p_cursor jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_pagina constant integer := 500;
  v_id uuid := auth.uid();
  v_agora timestamptz := clock_timestamp();
  v_desde bigint := coalesce(p_desde, 0);
  v_est public.biblia_estado_pessoal%rowtype;
  v_ate bigint;
  v_c_revisao bigint;
  v_c_capitulo integer;
  v_c_versiculo integer;
  v_c_versao text;
  v_c_livro text;
  v_marcas jsonb;
  v_mais boolean;
  v_ultima jsonb;
  v_proximo jsonb;
  v_estado jsonb;
begin
  perform public.biblia_exigir_coleta();
  if not exists (select 1 from public.perfis where id = v_id) then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;
  if v_desde < 0 then
    raise exception 'cursor_invalido';
  end if;

  -- Cursor: exatamente estas chaves, com estes tipos. Nunca vira SQL; só é comparado como valor.
  if p_cursor is not null then
    if p_geracao is null or jsonb_typeof(p_cursor) <> 'object' then
      raise exception 'cursor_invalido';
    end if;
    if (select array_agg(k order by k collate "C") from jsonb_object_keys(p_cursor) k)
       is distinct from array['ate', 'capitulo', 'geracao', 'livro', 'revisao', 'versao', 'versiculo'] then
      raise exception 'cursor_invalido';
    end if;
    if jsonb_typeof(p_cursor -> 'ate') <> 'number' or (p_cursor ->> 'ate') !~ '^[0-9]{1,15}$'
       or jsonb_typeof(p_cursor -> 'revisao') <> 'number' or (p_cursor ->> 'revisao') !~ '^[0-9]{1,15}$'
       or jsonb_typeof(p_cursor -> 'capitulo') <> 'number' or (p_cursor ->> 'capitulo') !~ '^[0-9]{1,3}$'
       or jsonb_typeof(p_cursor -> 'versiculo') <> 'number' or (p_cursor ->> 'versiculo') !~ '^[0-9]{1,3}$'
       or jsonb_typeof(p_cursor -> 'geracao') <> 'string'
       or (p_cursor ->> 'geracao') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
       or jsonb_typeof(p_cursor -> 'versao') <> 'string' or (p_cursor ->> 'versao') !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(p_cursor ->> 'versao') > 60
       or jsonb_typeof(p_cursor -> 'livro') <> 'string' or (p_cursor ->> 'livro') !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(p_cursor ->> 'livro') > 40 then
      raise exception 'cursor_invalido';
    end if;
  end if;

  -- A linha técnica nasce aqui, já com a coleta autorizada (nunca ao visitar a página pública).
  insert into public.biblia_estado_pessoal (pessoa_id) values (v_id) on conflict (pessoa_id) do nothing;
  select * into v_est from public.biblia_estado_pessoal where pessoa_id = v_id;

  -- Geração divergente (ou cursor/revisão sem geração conhecida): o aparelho descarta o que tem e recomeça. Nada de fila velha aceita.
  if (p_geracao is null and (v_desde <> 0 or p_cursor is not null))
     or (p_geracao is not null and p_geracao <> v_est.geracao) then
    return jsonb_build_object('reiniciar', true, 'geracao', v_est.geracao, 'revisao_ate', v_est.revisao,
                              'hora_servidor', public.biblia_instante_iso(v_agora));
  end if;

  if v_desde > v_est.revisao then
    raise exception 'cursor_invalido';
  end if;
  if p_cursor is null then
    v_ate := v_est.revisao;
  else
    v_ate := (p_cursor ->> 'ate')::bigint;
    v_c_revisao := (p_cursor ->> 'revisao')::bigint;
    v_c_capitulo := (p_cursor ->> 'capitulo')::integer;
    v_c_versiculo := (p_cursor ->> 'versiculo')::integer;
    v_c_versao := p_cursor ->> 'versao';
    v_c_livro := p_cursor ->> 'livro';
    if (p_cursor ->> 'geracao')::uuid <> v_est.geracao or v_ate > v_est.revisao or v_c_revisao <= v_desde or v_c_revisao > v_ate then
      raise exception 'cursor_invalido';
    end if;
  end if;

  -- Página: `revisao > p_desde` até o limite fixado `v_ate`, ordenada por revisão e chave. Linha alterada depois do limite fica para o próximo ciclo.
  with pag as (
    select m.*, row_number() over (order by m.revisao, m.versao, m.livro, m.capitulo, m.versiculo) as rn
      from (select * from public.biblia_marcacoes
             where pessoa_id = v_id and revisao > v_desde and revisao <= v_ate
               and (p_cursor is null
                    or (revisao, versao, livro, capitulo, versiculo) > (v_c_revisao, v_c_versao, v_c_livro, v_c_capitulo, v_c_versiculo))
             order by revisao, versao, livro, capitulo, versiculo
             limit c_pagina + 1) m
  )
  select coalesce(jsonb_agg(jsonb_build_object(
                    'versao', versao, 'livro', livro, 'capitulo', capitulo, 'versiculo', versiculo, 'marcada', marcada,
                    'momento', public.biblia_instante_iso(momento), 'sequencia', sequencia, 'operacao_id', operacao_id, 'revisao', revisao)
                  order by rn) filter (where rn <= c_pagina), '[]'::jsonb),
         count(*) > c_pagina,
         (jsonb_agg(jsonb_build_object('revisao', revisao, 'versao', versao, 'livro', livro, 'capitulo', capitulo, 'versiculo', versiculo)
                    order by rn) filter (where rn = c_pagina)) -> 0
    into v_marcas, v_mais, v_ultima
    from pag;
  if v_mais then
    v_proximo := v_ultima || jsonb_build_object('geracao', v_est.geracao, 'ate', v_ate);
  end if;

  -- Estado (versão padrão/posição, com os relógios) só na primeira página e só se algo mudou desde `p_desde`. Não há revisão por campo: se houve
  -- qualquer mudança, o estado vai inteiro (pode repetir um valor já conhecido; é idempotente para o cliente).
  if p_cursor is null and v_desde < v_est.revisao then
    v_estado := jsonb_build_object(
      'versao_padrao', v_est.versao_padrao,
      'preferencia', case when v_est.versao_padrao is null then null else jsonb_build_object(
        'momento', public.biblia_instante_iso(v_est.preferencia_momento), 'sequencia', v_est.preferencia_sequencia, 'operacao_id', v_est.preferencia_operacao) end,
      'posicao', case when v_est.posicao_versao is null then null else jsonb_build_object(
        'versao', v_est.posicao_versao, 'livro', v_est.posicao_livro, 'capitulo', v_est.posicao_capitulo,
        'momento', public.biblia_instante_iso(v_est.posicao_momento), 'sequencia', v_est.posicao_sequencia, 'operacao_id', v_est.posicao_operacao) end);
  end if;

  return jsonb_build_object('reiniciar', false, 'geracao', v_est.geracao, 'revisao_ate', v_ate,
                            'hora_servidor', public.biblia_instante_iso(v_agora),
                            'estado', v_estado, 'marcacoes', v_marcas, 'proximo_cursor', v_proximo);
end;
$$;

-- Aplica um lote (1 a 100 operações, até 64 KiB) de forma idempotente. Formato fechado de cada operação (chaves exatas, nenhuma extra):
--   definir_marcacao:    id, tipo, momento, sequencia, versao, livro, capitulo, versiculo, marcada
--   definir_posicao:     id, tipo, momento, sequencia, versao, livro, capitulo
--   definir_preferencia: id, tipo, momento, sequencia, versao
-- `momento` = instante UTC ISO-8601 terminado em Z. Vence a operação com maior (momento, sequencia, id) do mesmo alvo; posição e preferência têm relógios próprios.
-- Resultado por operação: aplicada | repetida (mesmo id e mesmo valor já gravados) | superada. Erros (lote inteiro desfeito): nao_autenticado, coleta_nao_liberada,
-- lote_invalido, geracao_obsoleta, versao_indisponivel, referencia_invalida, relogio_invalido.
create function public.biblia_aplicar_operacoes(p_geracao uuid, p_operacoes jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_max_operacoes constant integer := 100;
  c_max_bytes constant integer := 65536;
  c_tolerancia constant interval := interval '5 minutes';
  v_id uuid := auth.uid();
  v_agora timestamptz := clock_timestamp();
  v_est public.biblia_estado_pessoal%rowtype;
  v_marca public.biblia_marcacoes%rowtype;
  v_rev bigint;
  v_mudou boolean := false;
  v_op jsonb;
  v_tipo text;
  v_esperadas text[];
  v_opid uuid;
  v_momento timestamptz;
  v_seq bigint;
  v_versao text;
  v_livro text;
  v_cap integer;
  v_vers integer;
  v_marcada boolean;
  v_estrutura jsonb;
  v_ids uuid[] := '{}';
  v_status text;
  v_resultados jsonb := '[]'::jsonb;
begin
  perform public.biblia_exigir_coleta();

  if p_geracao is null then
    raise exception 'geracao_obsoleta';
  end if;
  if p_operacoes is null or jsonb_typeof(p_operacoes) <> 'array' then
    raise exception 'lote_invalido';
  end if;
  if jsonb_array_length(p_operacoes) < 1 or jsonb_array_length(p_operacoes) > c_max_operacoes or octet_length(p_operacoes::text) > c_max_bytes then
    raise exception 'lote_invalido';
  end if;

  -- Lock da linha pessoal: serializa com qualquer outra gravação e com a limpeza. Sem linha = o aparelho nunca leu o estado = geração obsoleta
  -- (a linha só nasce em `biblia_ler_estado`; aqui nada é criado).
  select * into v_est from public.biblia_estado_pessoal where pessoa_id = v_id for update;
  if not found or v_est.geracao <> p_geracao then
    raise exception 'geracao_obsoleta';
  end if;
  v_rev := v_est.revisao + 1;

  for v_op in select e.value from jsonb_array_elements(p_operacoes) with ordinality e (value, n) order by e.n loop
    -- Forma: objeto com as chaves exatas do tipo.
    if jsonb_typeof(v_op) <> 'object' or jsonb_typeof(v_op -> 'tipo') is distinct from 'string' then
      raise exception 'lote_invalido';
    end if;
    v_tipo := v_op ->> 'tipo';
    v_esperadas := case v_tipo
      when 'definir_marcacao' then array['capitulo', 'id', 'livro', 'marcada', 'momento', 'sequencia', 'tipo', 'versao', 'versiculo']
      when 'definir_posicao' then array['capitulo', 'id', 'livro', 'momento', 'sequencia', 'tipo', 'versao']
      when 'definir_preferencia' then array['id', 'momento', 'sequencia', 'tipo', 'versao']
    end;
    if v_esperadas is null
       or (select array_agg(k order by k collate "C") from jsonb_object_keys(v_op) k) is distinct from v_esperadas then
      raise exception 'lote_invalido';
    end if;

    -- Tipos e formatos de cada campo (texto livre não existe: só identificadores, números e booleano).
    if jsonb_typeof(v_op -> 'id') <> 'string'
       or (v_op ->> 'id') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
       or jsonb_typeof(v_op -> 'momento') <> 'string'
       or (v_op ->> 'momento') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{1,6})?Z$'
       or jsonb_typeof(v_op -> 'sequencia') <> 'number' or (v_op ->> 'sequencia') !~ '^[0-9]{1,15}$'
       or jsonb_typeof(v_op -> 'versao') <> 'string' or (v_op ->> 'versao') !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(v_op ->> 'versao') > 60 then
      raise exception 'lote_invalido';
    end if;
    if v_tipo in ('definir_marcacao', 'definir_posicao')
       and (jsonb_typeof(v_op -> 'livro') <> 'string' or (v_op ->> 'livro') !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(v_op ->> 'livro') > 40
            or jsonb_typeof(v_op -> 'capitulo') <> 'number' or (v_op ->> 'capitulo') !~ '^[1-9][0-9]{0,2}$') then
      raise exception 'lote_invalido';
    end if;
    if v_tipo = 'definir_marcacao'
       and (jsonb_typeof(v_op -> 'versiculo') <> 'number' or (v_op ->> 'versiculo') !~ '^[1-9][0-9]{0,2}$'
            or jsonb_typeof(v_op -> 'marcada') <> 'boolean') then
      raise exception 'lote_invalido';
    end if;

    v_opid := (v_op ->> 'id')::uuid;
    if v_opid = any (v_ids) then
      raise exception 'lote_invalido';
    end if;
    v_ids := v_ids || v_opid;
    begin
      v_momento := (v_op ->> 'momento')::timestamptz;
    exception when others then
      raise exception 'lote_invalido';   -- data impossível (ex.: mês 13)
    end;
    v_seq := (v_op ->> 'sequencia')::bigint;
    v_versao := v_op ->> 'versao';
    if v_momento > v_agora + c_tolerancia then
      raise exception 'relogio_invalido';
    end if;

    -- Catálogo confiável (nunca contagens do cliente): versão publicada e referência existente nela.
    select estrutura into v_estrutura from public.biblia_catalogos where versao = v_versao and publicada;
    if not found then
      raise exception 'versao_indisponivel';
    end if;

    if v_tipo = 'definir_preferencia' then
      if v_est.preferencia_operacao is null then
        v_status := 'aplicada';
      elsif v_est.preferencia_operacao = v_opid then
        if v_est.versao_padrao is distinct from v_versao then raise exception 'lote_invalido'; end if;   -- mesmo id para outra intenção
        v_status := 'repetida';
      elsif (v_momento, v_seq, v_opid) > (v_est.preferencia_momento, v_est.preferencia_sequencia, v_est.preferencia_operacao) then
        v_status := 'aplicada';
      else
        v_status := 'superada';
      end if;
      if v_status = 'aplicada' then
        v_est.versao_padrao := v_versao;
        v_est.preferencia_momento := v_momento;
        v_est.preferencia_sequencia := v_seq;
        v_est.preferencia_operacao := v_opid;
        v_mudou := true;
      end if;

    elsif v_tipo = 'definir_posicao' then
      v_livro := v_op ->> 'livro';
      v_cap := (v_op ->> 'capitulo')::integer;
      if not jsonb_path_exists(v_estrutura, '$.livros[*] ? (@.livro == $livro).capitulos[*] ? (@.capitulo == $cap)',
                               jsonb_build_object('livro', v_livro, 'cap', v_cap)) then
        raise exception 'referencia_invalida';
      end if;
      if v_est.posicao_operacao is null then
        v_status := 'aplicada';
      elsif v_est.posicao_operacao = v_opid then
        if (v_est.posicao_versao, v_est.posicao_livro, v_est.posicao_capitulo) is distinct from (v_versao, v_livro, v_cap) then
          raise exception 'lote_invalido';
        end if;
        v_status := 'repetida';
      elsif (v_momento, v_seq, v_opid) > (v_est.posicao_momento, v_est.posicao_sequencia, v_est.posicao_operacao) then
        v_status := 'aplicada';
      else
        v_status := 'superada';
      end if;
      if v_status = 'aplicada' then
        v_est.posicao_versao := v_versao;
        v_est.posicao_livro := v_livro;
        v_est.posicao_capitulo := v_cap;
        v_est.posicao_momento := v_momento;
        v_est.posicao_sequencia := v_seq;
        v_est.posicao_operacao := v_opid;
        v_mudou := true;
      end if;

    else  -- definir_marcacao
      v_livro := v_op ->> 'livro';
      v_cap := (v_op ->> 'capitulo')::integer;
      v_vers := (v_op ->> 'versiculo')::integer;
      v_marcada := (v_op ->> 'marcada')::boolean;
      if not jsonb_path_exists(v_estrutura, '$.livros[*] ? (@.livro == $livro).capitulos[*] ? (@.capitulo == $cap).numeros[*] ? (@ == $num)',
                               jsonb_build_object('livro', v_livro, 'cap', v_cap, 'num', v_vers)) then
        raise exception 'referencia_invalida';
      end if;
      select * into v_marca from public.biblia_marcacoes
       where pessoa_id = v_id and versao = v_versao and livro = v_livro and capitulo = v_cap and versiculo = v_vers;
      if not found then
        -- Desmarcar algo nunca marcado também grava (tombstone), para uma marcação mais antiga que chegue depois não vencer.
        insert into public.biblia_marcacoes (pessoa_id, versao, livro, capitulo, versiculo, marcada, momento, sequencia, operacao_id, revisao)
        values (v_id, v_versao, v_livro, v_cap, v_vers, v_marcada, v_momento, v_seq, v_opid, v_rev);
        v_status := 'aplicada';
      elsif v_marca.operacao_id = v_opid then
        if v_marca.marcada <> v_marcada then raise exception 'lote_invalido'; end if;   -- mesmo id para outra intenção
        v_status := 'repetida';
      elsif (v_momento, v_seq, v_opid) > (v_marca.momento, v_marca.sequencia, v_marca.operacao_id) then
        update public.biblia_marcacoes
           set marcada = v_marcada, momento = v_momento, sequencia = v_seq, operacao_id = v_opid, revisao = v_rev
         where pessoa_id = v_id and versao = v_versao and livro = v_livro and capitulo = v_cap and versiculo = v_vers;
        v_status := 'aplicada';
      else
        v_status := 'superada';
      end if;
      if v_status = 'aplicada' then v_mudou := true; end if;
    end if;

    v_resultados := v_resultados || jsonb_build_array(jsonb_build_object('id', v_opid, 'resultado', v_status));
  end loop;

  -- Uma revisão por lote com mudança aceita; sem mudança, a revisão não anda.
  if v_mudou then
    update public.biblia_estado_pessoal
       set revisao = v_rev,
           versao_padrao = v_est.versao_padrao, preferencia_momento = v_est.preferencia_momento,
           preferencia_sequencia = v_est.preferencia_sequencia, preferencia_operacao = v_est.preferencia_operacao,
           posicao_versao = v_est.posicao_versao, posicao_livro = v_est.posicao_livro, posicao_capitulo = v_est.posicao_capitulo,
           posicao_momento = v_est.posicao_momento, posicao_sequencia = v_est.posicao_sequencia, posicao_operacao = v_est.posicao_operacao
     where pessoa_id = v_id;
  end if;

  return jsonb_build_object('geracao', v_est.geracao, 'revisao', case when v_mudou then v_rev else v_est.revisao end,
                            'hora_servidor', public.biblia_instante_iso(v_agora), 'resultados', v_resultados);
end;
$$;

-- Apaga tudo da própria pessoa: marcações e tombstones, posição, versão padrão e relógios; troca a geração e zera a revisão. A linha técnica fica (sem
-- referência de leitura) para uma fila velha não ressuscitar dados. Exige entrada recente (até 10 min, `amr` do token), como `registrar_download_meus_dados`:
-- a API direta não contorna o requisito da tela. NÃO exige consentimento nem trava do B-02: apagar vale sempre. Sem linha = nada a apagar (nada é criado).
create function public.biblia_limpar_meus_dados()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_entrada_recente constant interval := interval '10 minutes';
  v_id uuid := auth.uid();
  v_agora timestamptz := clock_timestamp();
  v_entrada bigint;
  v_geracao uuid;
begin
  if v_id is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;

  select max((e ->> 'timestamp')::bigint)
    into v_entrada
    from jsonb_array_elements(case when jsonb_typeof(auth.jwt() -> 'amr') = 'array' then auth.jwt() -> 'amr' else '[]'::jsonb end) e
   where e ->> 'timestamp' ~ '^[0-9]{1,15}$';
  if v_entrada is null or to_timestamp(v_entrada) < v_agora - c_entrada_recente then
    raise exception 'entrada_antiga' using errcode = '42501';
  end if;

  perform 1 from public.biblia_estado_pessoal where pessoa_id = v_id for update;
  if not found then
    return jsonb_build_object('geracao', null, 'revisao', 0, 'hora_servidor', public.biblia_instante_iso(v_agora));
  end if;

  delete from public.biblia_marcacoes where pessoa_id = v_id;
  update public.biblia_estado_pessoal
     set geracao = gen_random_uuid(), revisao = 0,
         versao_padrao = null, preferencia_momento = null, preferencia_sequencia = null, preferencia_operacao = null,
         posicao_versao = null, posicao_livro = null, posicao_capitulo = null,
         posicao_momento = null, posicao_sequencia = null, posicao_operacao = null
   where pessoa_id = v_id
  returning geracao into v_geracao;

  return jsonb_build_object('geracao', v_geracao, 'revisao', 0, 'hora_servidor', public.biblia_instante_iso(v_agora));
end;
$$;

-- Grants explícitos: as três RPCs só para authenticated; auxiliares internos para ninguém da API (as funções acima rodam como dono).
revoke execute on function public.biblia_ler_estado(uuid, bigint, jsonb) from public, anon, service_role;
revoke execute on function public.biblia_aplicar_operacoes(uuid, jsonb) from public, anon, service_role;
revoke execute on function public.biblia_limpar_meus_dados() from public, anon, service_role;
grant execute on function public.biblia_ler_estado(uuid, bigint, jsonb) to authenticated;
grant execute on function public.biblia_aplicar_operacoes(uuid, jsonb) to authenticated;
grant execute on function public.biblia_limpar_meus_dados() to authenticated;
revoke execute on function public.biblia_coleta_liberada() from public, anon, authenticated, service_role;
revoke execute on function public.biblia_versao_atual_do_aviso() from public, anon, authenticated, service_role;
revoke execute on function public.biblia_instante_iso(timestamptz) from public, anon, authenticated, service_role;
revoke execute on function public.biblia_exigir_coleta() from public, anon, authenticated, service_role;
