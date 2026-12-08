-- Baixar meus dados (specs/014-baixar-meus-dados, ADR 0023): a pessoa vê e baixa uma cópia do que o app guarda sobre ela.
-- Contrato: specs/014-baixar-meus-dados/contracts/banco-rpc.md
--
-- Três peças, todas `security definer` e fechadas por padrão:
--   * `downloads_meus_dados`: só a data e a hora em que a pessoa baixou a cópia (NUNCA o conteúdo). Serve para a pessoa ver quando baixou e
--     para o limite por hora. Tabela fechada, como `dados_pessoais` (ADR 0021): só as funções abaixo leem e escrevem.
--   * `meus_dados()`: devolve as seções de "Meus dados" da pessoa logada. Não tem parâmetro de pessoa: a pessoa é sempre `auth.uid()`, então
--     ninguém consegue pedir os dados de outra (nem administrador nem líder) por construção.
--   * `registrar_download_meus_dados()`: confere entrada recente e limite por hora e grava a data. É chamada DEPOIS de a cópia estar pronta.
--   * `locais_de_dados_pessoais()`: lista o catálogo do banco para a verificação do registro de dados pessoais (só `service_role`).
-- Erros levantados (a mensagem é o código; o app traduz para português): nao_autenticado, formato_invalido, entrada_antiga.

create table public.downloads_meus_dados (
  id         uuid primary key default gen_random_uuid(),
  -- Excluir a conta apaga as datas de download junto (RF-027).
  perfil_id  uuid not null references public.perfis (id) on delete cascade,
  formato    text not null check (formato in ('leitura', 'estruturado')),
  baixado_em timestamptz not null default now()
);

comment on table public.downloads_meus_dados is
  'Data e hora em que a pessoa baixou a cópia dos próprios dados. NÃO guarda o conteúdo. Fechada: só as funções leem e escrevem (ADR 0023).';

create index downloads_meus_dados_pessoa_idx on public.downloads_meus_dados (perfil_id, baixado_em desc);

alter table public.downloads_meus_dados enable row level security;
revoke all on public.downloads_meus_dados from public, anon, authenticated;

-- Os dados da PRÓPRIA pessoa, em seções. Só lê linhas de auth.uid(). Colunas que apontam para OUTRA pessoa (decidido_por, adicionado_por, criada_por,
-- o outro lado de um pedido de troca) nunca saem. Listas do mais recente para o mais antigo, para ficar igual na tela e nos arquivos.
create function public.meus_dados()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_id uuid := auth.uid();
begin
  if v_id is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;

  return jsonb_build_object(
    'conta', (
      select jsonb_build_object(
        'nome', p.nome,
        'email', p.email,
        'sexo', d.sexo,
        'telefone', d.telefone_e164,
        'telefone_pais', d.telefone_pais,
        'papel', p.papel,
        'situacao', p.situacao,
        'criado_em', p.criado_em,
        'maioridade_confirmada_em', d.maioridade_confirmada_em,
        'ultimo_download_em', (select max(dl.baixado_em) from public.downloads_meus_dados dl where dl.perfil_id = v_id))
        from public.perfis p
        left join public.dados_pessoais d on d.perfil_id = p.id
       where p.id = v_id),
    'ministerios', jsonb_build_object(
      'participacoes', coalesce((
        select jsonb_agg(jsonb_build_object('ministerio', m.nome, 'papel', pm.papel, 'desde', pm.desde) order by pm.desde desc)
          from public.participacoes_ministerio pm
          join public.ministerios m on m.id = pm.ministerio_id
         where pm.perfil_id = v_id), '[]'::jsonb),
      'pedidos', coalesce((
        select jsonb_agg(jsonb_build_object('ministerio', m.nome, 'situacao', pe.situacao, 'criado_em', pe.criado_em, 'decidido_em', pe.decidido_em)
                         order by pe.criado_em desc)
          from public.pedidos_entrada_ministerio pe
          join public.ministerios m on m.id = pe.ministerio_id
         where pe.perfil_id = v_id), '[]'::jsonb)),
    'escalas', jsonb_build_object(
      'vagas', coalesce((
        select jsonb_agg(jsonb_build_object('evento', e.evento, 'data', e.data, 'horario', e.horario, 'ministerio', m.nome,
                                            'funcao', f.nome, 'rotulo', va.rotulo, 'situacao_escala', e.situacao)
                         order by e.data desc, e.horario desc)
          from public.vagas_escala va
          join public.escalas e on e.id = va.escala_id
          join public.ministerios m on m.id = e.ministerio_id
          join public.funcoes_ministerio f on f.id = va.funcao_id
         where va.perfil_id = v_id), '[]'::jsonb),
      'respostas', coalesce((
        select jsonb_agg(jsonb_build_object('evento', e.evento, 'data', e.data, 'ministerio', m.nome, 'resposta', r.resposta,
                                            'motivo', r.motivo, 'respondida_em', r.respondida_em)
                         order by r.respondida_em desc)
          from public.respostas_escala r
          join public.escalas e on e.id = r.escala_id
          join public.ministerios m on m.id = e.ministerio_id
         where r.perfil_id = v_id), '[]'::jsonb),
      -- Pedido de troca: só o LADO da pessoa, a situação, a data e a escala. O id e o nome da outra pessoa nunca saem.
      'trocas', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'lado', case when t.solicitante_id = v_id then 'pediu' else 'foi_indicada' end,
                 'situacao', t.situacao, 'criado_em', t.criado_em, 'evento', e.evento, 'data', e.data, 'ministerio', m.nome)
               order by t.criado_em desc)
          from public.pedidos_troca t
          join public.escalas e on e.id = t.escala_id
          join public.ministerios m on m.id = e.ministerio_id
         where t.solicitante_id = v_id or t.indicada_id = v_id), '[]'::jsonb)),
    'disponibilidade', jsonb_build_object(
      'respostas', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'consulta', c.titulo, 'ministerio', m.nome, 'data', dc.data, 'resposta', rd.resposta, 'atualizada_em', rd.atualizada_em,
                 -- Só diz SE um líder preencheu, nunca quem.
                 'preenchida_por_lider', rd.preenchida_por is not null and rd.preenchida_por <> v_id)
               order by dc.data desc)
          from public.respostas_disponibilidade rd
          join public.datas_consulta dc on dc.id = rd.data_id
          join public.consultas_disponibilidade c on c.id = dc.consulta_id
          join public.ministerios m on m.id = c.ministerio_id
         where rd.perfil_id = v_id), '[]'::jsonb),
      'observacoes', coalesce((
        select jsonb_agg(jsonb_build_object('consulta', c.titulo, 'ministerio', m.nome, 'texto', o.texto, 'atualizada_em', o.atualizada_em)
                         order by o.atualizada_em desc)
          from public.observacoes_disponibilidade o
          join public.consultas_disponibilidade c on c.id = o.consulta_id
          join public.ministerios m on m.id = c.ministerio_id
         where o.perfil_id = v_id), '[]'::jsonb)),
    'quiz', jsonb_build_object(
      'tentativas', coalesce((
        select jsonb_agg(jsonb_build_object('estudo', s.titulo, 'acertos', t.acertos, 'total', t.total, 'criado_em', t.criado_em)
                         order by t.criado_em desc)
          from public.tentativas_quiz t
          join public.quizzes q on q.id = t.quiz_id
          join public.estudos s on s.id = q.estudo_id
         where t.pessoa_id = v_id), '[]'::jsonb)),
    'conteudos', jsonb_build_object(
      'informativos', coalesce((
        select jsonb_agg(jsonb_build_object('titulo', i.titulo, 'criado_em', i.criado_em) order by i.criado_em desc)
          from public.informativos i where i.criado_por = v_id), '[]'::jsonb),
      'estudos', coalesce((
        select jsonb_agg(jsonb_build_object('titulo', s.titulo, 'criado_em', s.criado_em) order by s.criado_em desc)
          from public.estudos s where s.criado_por = v_id), '[]'::jsonb),
      'quizzes', coalesce((
        select jsonb_agg(jsonb_build_object('estudo', s.titulo, 'criado_em', q.criado_em) order by q.criado_em desc)
          from public.quizzes q join public.estudos s on s.id = q.estudo_id
         where q.criado_por = v_id), '[]'::jsonb))
  );
end;
$$;

revoke execute on function public.meus_dados() from public, anon;
grant execute on function public.meus_dados() to authenticated;

-- Confere entrada recente e limite por hora e grava a data do download. Chamada pela rota DEPOIS de a cópia estar pronta na memória:
-- falha antes disso não grava nada. As constantes (10 minutos, 5 por hora, 20 de histórico) ficam só aqui.
create function public.registrar_download_meus_dados(p_formato text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  c_entrada_recente constant interval := interval '10 minutes';
  c_limite_por_hora constant integer := 5;
  c_historico       constant integer := 20;
  v_id uuid := auth.uid();
  v_entrada bigint;
  v_na_hora integer;
  v_quinto timestamptz;
  v_agora timestamptz := now();
begin
  if v_id is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;
  if p_formato is null or p_formato not in ('leitura', 'estruturado') then
    raise exception 'formato_invalido' using errcode = '22023';
  end if;

  -- Entrada recente: o token traz o carimbo (em segundos) de quando cada método de entrada foi usado; o carimbo não muda quando o token é
  -- renovado, só quando a pessoa entra de novo. Vale o mais novo.
  select max((e ->> 'timestamp')::bigint)
    into v_entrada
    from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) e
   where e ->> 'timestamp' ~ '^[0-9]+$';
  if v_entrada is null or to_timestamp(v_entrada) < v_agora - c_entrada_recente then
    raise exception 'entrada_antiga' using errcode = '42501';
  end if;

  -- Uma pessoa por vez: duas abas ao mesmo tempo esperam uma a outra e o teto não é furado.
  perform pg_advisory_xact_lock(hashtextextended('meus_dados:' || v_id::text, 0));

  select count(*) into v_na_hora
    from public.downloads_meus_dados
   where perfil_id = v_id and baixado_em > v_agora - interval '1 hour';

  if v_na_hora >= c_limite_por_hora then
    -- Quando o mais antigo dos últimos 5 completar 1 hora, abre uma vaga.
    select baixado_em into v_quinto
      from public.downloads_meus_dados
     where perfil_id = v_id and baixado_em > v_agora - interval '1 hour'
     order by baixado_em desc
     offset c_limite_por_hora - 1 limit 1;
    return jsonb_build_object('liberado', false, 'liberado_em', v_quinto + interval '1 hour', 'limite', c_limite_por_hora);
  end if;

  insert into public.downloads_meus_dados (perfil_id, formato, baixado_em) values (v_id, p_formato, v_agora);

  delete from public.downloads_meus_dados
   where perfil_id = v_id
     and id not in (select id from public.downloads_meus_dados where perfil_id = v_id order by baixado_em desc limit c_historico);

  return jsonb_build_object('liberado', true, 'baixado_em', v_agora, 'limite', c_limite_por_hora);
end;
$$;

revoke execute on function public.registrar_download_meus_dados(text) from public, anon;
grant execute on function public.registrar_download_meus_dados(text) to authenticated;

-- Catálogo para a verificação do registro de dados pessoais (tests/integration/registro-dados-pessoais.test.ts): tabelas e colunas do esquema
-- `public` e de `auth.users`, e quais colunas apontam para `perfis` ou `auth.users`. Só `service_role`: é metadado do banco, não dado de pessoa.
create function public.locais_de_dados_pessoais()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object('tabelas', coalesce(jsonb_agg(t order by t ->> 'nome'), '[]'::jsonb))
  from (
    select jsonb_build_object(
             'nome', case when n.nspname = 'auth' then 'auth.users' else c.relname end,
             'colunas', (
               select jsonb_agg(jsonb_build_object(
                        'nome', a.attname,
                        'tipo', format_type(a.atttypid, a.atttypmod),
                        'referencia', (
                          select case when rn.nspname = 'auth' and rc.relname = 'users' then 'auth.users'
                                      when rn.nspname = 'public' and rc.relname = 'perfis' then 'perfis' end
                            from pg_constraint k
                            join pg_class rc on rc.oid = k.confrelid
                            join pg_namespace rn on rn.oid = rc.relnamespace
                           where k.conrelid = c.oid and k.contype = 'f' and a.attnum = any (k.conkey)
                           limit 1)
                      ) order by a.attnum)
                 from pg_attribute a
                where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped)
           ) as t
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where c.relkind in ('r', 'p')
       and ((n.nspname = 'public') or (n.nspname = 'auth' and c.relname = 'users'))
  ) x;
$$;

revoke execute on function public.locais_de_dados_pessoais() from public, anon, authenticated;
grant execute on function public.locais_de_dados_pessoais() to service_role;
