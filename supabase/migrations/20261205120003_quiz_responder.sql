-- Quiz dos estudos (feature 011): correção e envio de tentativa. Contrato: contracts/banco-rpc.md (Responder).
--   * `corrigir_quiz_interna`: a ÚNICA implementação do cálculo; valida as respostas, conta e monta os itens com a correta e a
--     explicação. Sem `execute` para ninguém: só as funções `security definer` abaixo e a da prévia a chamam.
--   * `enviar_tentativa_quiz`: confere, corrige, grava SÓ a pontuação e devolve a correção (a única resposta que contém o
--     gabarito para um leitor, e só depois de gravar). Idempotente pelo id da tentativa (D6).
-- Códigos de erro estáveis (o texto da exceção é o código): sem_permissao, nao_encontrado, tentativa_invalida, quiz_mudou,
-- respostas_incompletas, resposta_invalida.

create function public.corrigir_quiz_interna(p_quiz uuid, p_respostas jsonb)
returns table (acertos integer, total integer, itens jsonb)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_total integer;
  v_dadas integer;
  v_distintas integer;
  v_fora integer;
begin
  select count(*) into v_total from public.perguntas_quiz where quiz_id = p_quiz;

  -- Forma: tem de ser uma lista de objetos com os dois ids.
  if p_respostas is null or jsonb_typeof(p_respostas) <> 'array' then
    raise exception 'respostas_incompletas';
  end if;
  begin
    select count(*), count(distinct (r ->> 'pergunta_id')::uuid)
      into v_dadas, v_distintas
      from jsonb_array_elements(p_respostas) r;
    select count(*) into v_fora
      from jsonb_array_elements(p_respostas) r
     where not exists (select 1 from public.perguntas_quiz p where p.quiz_id = p_quiz and p.id = (r ->> 'pergunta_id')::uuid);
  exception when invalid_text_representation or invalid_parameter_value or others then
    raise exception 'respostas_incompletas';
  end;

  -- Uma resposta para CADA pergunta, sem repetida e sem pergunta de fora.
  if v_total = 0 or v_dadas <> v_total or v_distintas <> v_total or v_fora > 0 then
    raise exception 'respostas_incompletas';
  end if;

  -- Cada alternativa pertence à pergunta citada.
  if exists (
    select 1 from jsonb_array_elements(p_respostas) r
     where not exists (select 1 from public.alternativas_quiz a
                        where a.pergunta_id = (r ->> 'pergunta_id')::uuid and a.id = (r ->> 'alternativa_id')::uuid)
  ) then
    raise exception 'resposta_invalida';
  end if;

  return query
  with itens as (
    select p.posicao,
           p.id as pergunta_id,
           (r ->> 'alternativa_id')::uuid as marcada_id,
           g.alternativa_id as correta_id,
           g.explicacao
      from public.perguntas_quiz p
      join jsonb_array_elements(p_respostas) r on (r ->> 'pergunta_id')::uuid = p.id
      left join public.gabaritos_quiz g on g.pergunta_id = p.id
     where p.quiz_id = p_quiz
  )
  select (count(*) filter (where i.correta_id is not null and i.marcada_id = i.correta_id))::integer,
         count(*)::integer,
         jsonb_agg(jsonb_build_object(
           'pergunta_id', i.pergunta_id,
           'marcada_id', i.marcada_id,
           'correta_id', i.correta_id,
           'acertou', i.correta_id is not null and i.marcada_id = i.correta_id,
           'explicacao', nullif(btrim(coalesce(i.explicacao, '')), '')) order by i.posicao)
    from itens i;
end $$;

revoke execute on function public.corrigir_quiz_interna(uuid, jsonb) from public, anon, authenticated;

create function public.enviar_tentativa_quiz(p_tentativa uuid, p_quiz uuid, p_versao uuid, p_respostas jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pessoa uuid := auth.uid();
  v_quiz public.quizzes;
  v_estudo public.estudos;
  v_existente public.tentativas_quiz;
  v_acertos integer;
  v_total integer;
  v_itens jsonb;
begin
  -- 1. Login e permissão, ANTES de qualquer trava ou leitura de dados do quiz. Só quem LÊ o estudo como leitor envia: o estudo
  -- precisa estar publicado ou arquivado (quem gerencia um estudo em rascunho usa a prévia, Q4) e legível por `pode_ler_estudo`.
  if v_pessoa is null or public.papel_aprovado_atual() is null then
    raise exception 'sem_permissao';
  end if;

  select q.* into v_quiz from public.quizzes q where q.id = p_quiz;
  if not found then
    raise exception '%', case when public.papel_aprovado_atual() = 'administrador' then 'nao_encontrado' else 'sem_permissao' end;
  end if;
  select e.* into v_estudo from public.estudos e where e.id = v_quiz.estudo_id;
  if v_estudo.situacao not in ('publicado', 'arquivado')
     or not public.pode_ler_estudo(v_estudo.ministerio_id, v_estudo.situacao) then
    raise exception 'sem_permissao';
  end if;

  -- 2. Trava compartilhada na linha do quiz: uma edição ou despublicação simultânea (que pede `for update`) espera este envio
  -- terminar, ou este envio enxerga o estado novo. Ordem de travas do projeto: estudos antes de quizzes.
  select q.* into v_quiz from public.quizzes q where q.id = p_quiz for share;
  if not found then
    raise exception 'sem_permissao';
  end if;

  -- 3. Tentativa já existente: de outra pessoa = recusada sem vazar nada; da mesma pessoa = devolve a pontuação guardada.
  select t.* into v_existente from public.tentativas_quiz t where t.id = p_tentativa;
  if found then
    if v_existente.pessoa_id <> v_pessoa then
      raise exception 'tentativa_invalida';
    end if;
    if v_existente.quiz_id = v_quiz.id and v_existente.versao = v_quiz.versao and v_quiz.situacao = 'publicado' then
      -- Ainda é o mesmo quiz: refaz a correção para a pessoa rever.
      select c.itens into v_itens from public.corrigir_quiz_interna(v_quiz.id, p_respostas) c;
    end if;
    return jsonb_build_object('tentativa_id', v_existente.id, 'acertos', v_existente.acertos, 'total', v_existente.total,
                              'repetida', true, 'itens', v_itens);
  end if;

  -- 4. Quiz que mudou (outra versão) ou voltou a rascunho: nada é contado.
  if v_quiz.situacao <> 'publicado' or p_versao is distinct from v_quiz.versao then
    raise exception 'quiz_mudou';
  end if;

  -- 5. Respostas completas e válidas; 6. pontuação calculada só aqui e gravada com `on conflict`.
  select c.acertos, c.total, c.itens into v_acertos, v_total, v_itens from public.corrigir_quiz_interna(v_quiz.id, p_respostas) c;

  insert into public.tentativas_quiz (id, quiz_id, pessoa_id, versao, acertos, total)
  values (p_tentativa, v_quiz.id, v_pessoa, v_quiz.versao, v_acertos, v_total)
  on conflict (id) do nothing;

  if not found then
    -- Outro envio com o mesmo id venceu a corrida entre a conferência do passo 3 e a gravação: reconfere de quem é.
    select t.* into v_existente from public.tentativas_quiz t where t.id = p_tentativa;
    if v_existente.pessoa_id <> v_pessoa then
      raise exception 'tentativa_invalida';
    end if;
    return jsonb_build_object('tentativa_id', v_existente.id, 'acertos', v_existente.acertos, 'total', v_existente.total,
                              'repetida', true, 'itens', v_itens);
  end if;

  return jsonb_build_object('tentativa_id', p_tentativa, 'acertos', v_acertos, 'total', v_total,
                            'repetida', false, 'itens', v_itens);
end $$;

revoke execute on function public.enviar_tentativa_quiz(uuid, uuid, uuid, jsonb) from public, anon;
grant execute on function public.enviar_tentativa_quiz(uuid, uuid, uuid, jsonb) to authenticated;
