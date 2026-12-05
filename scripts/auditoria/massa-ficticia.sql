-- MASSA FICTÍCIA PARA MEDIÇÃO (feature 009): apenas ambiente LOCAL.
--
-- Sobe o volume do banco para algo próximo de uma igreja real, para que as medições de tela e de
-- consulta mostrem o custo de verdade (o seed tem só ~20 pessoas). TUDO aqui é inventado: pessoas
-- "Pessoa 001" a "Pessoa 200" (massa001@teste.local …), ministérios "Ministério Exemplo N" e textos
-- genéricos. Nenhum dado real de membros, nunca (repositório público, ADR 0004 e 0010).
--
-- Roda pelo `massa-ficticia.ts`, que antes confere que o destino é o Supabase LOCAL.
-- Idempotente: se a Pessoa 001 já existe, não faz nada. Para recarregar do zero: `npx supabase db reset`.
-- Os identificadores são derivados de md5 de um texto fixo, então a massa é sempre a mesma.

do $massa$
declare
  v_hash  text := extensions.crypt('Senha1234', extensions.gen_salt('bf', 4));
  v_admin uuid := '11111111-1111-1111-1111-111111111101';
begin
  if exists (select 1 from auth.users where email = 'massa001@teste.local') then
    raise notice 'Massa fictícia já carregada: nada a fazer (para recarregar, rode npx supabase db reset).';
    return;
  end if;

  -- ===== Pessoas: 200 contas aprovadas =====
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  )
  select '00000000-0000-0000-0000-000000000000', md5('massa-pessoa-' || n)::uuid, 'authenticated', 'authenticated',
         'massa' || lpad(n::text, 3, '0') || '@teste.local', v_hash, now(),
         '{"provider": "email", "providers": ["email"]}'::jsonb,
         jsonb_build_object('nome', 'Pessoa ' || lpad(n::text, 3, '0'), 'email_verified', true),
         now(), now(), '', '', '', ''
    from generate_series(1, 200) as n;

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  select gen_random_uuid(), u.id, u.id::text,
         jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
         'email', now(), now(), now()
    from auth.users u
   where u.email like 'massa%@teste.local';

  update public.perfis set situacao = 'aprovado', papel = 'membro' where email like 'massa%@teste.local';

  -- ===== Ministérios: 5 novos (somam 8 com Louvor, Recepção e Teatro do seed) =====
  insert into public.ministerios (id, nome, descricao, ativo)
  select md5('massa-ministerio-' || n)::uuid, 'Ministério Exemplo ' || n, 'Ministério fictício para medição.', true
    from generate_series(1, 5) as n;

  -- Os 7 ministérios ativos, numerados: 1 Louvor, 2 Recepção, 3 a 7 os novos.
  create temp table t_min on commit drop as
  select row_number() over (order by case nome when 'Louvor' then 0 when 'Recepção' then 1 else 2 end, nome) as idx, id, nome
    from public.ministerios
   where ativo;

  -- Funções dos ministérios novos (o Louvor e a Recepção já têm as do seed).
  insert into public.funcoes_ministerio (id, ministerio_id, nome)
  select md5('massa-funcao-' || m.id || '-' || f)::uuid, m.id, 'Função ' || f
    from t_min m
   cross join generate_series(1, 4) as f
   where m.nome like 'Ministério Exemplo %';

  -- Funções de cada ministério, numeradas (o Louvor não usa o Cajon, que o gerador ignora).
  create temp table t_func on commit drop as
  select m.idx as midx, f.id, row_number() over (partition by m.id order by f.nome) as fidx,
         count(*) over (partition by m.id) as total
    from t_min m
    join public.funcoes_ministerio f on f.ministerio_id = m.id and f.ativa and f.nome <> 'Cajon';

  -- ===== Participações: cada pessoa em 2 ministérios; as 40 primeiras também no Louvor =====
  -- Liderança dos ministérios novos: Pessoa 001 a 005.
  insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel)
  select m.id, md5('massa-pessoa-' || (m.idx - 2))::uuid, 'lider'
    from t_min m
   where m.nome like 'Ministério Exemplo %';

  create temp table t_part on commit drop as
  select distinct m.id as ministerio_id, m.idx as midx, p.n
    from generate_series(1, 200) as p(n)
    join t_min m on m.idx in (((p.n - 1) % 7) + 1, ((p.n + 2) % 7) + 1) or (m.idx = 1 and p.n <= 40);

  insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel)
  select ministerio_id, md5('massa-pessoa-' || n)::uuid, 'participante'
    from t_part
  on conflict do nothing;

  -- Aptidões: uma principal e uma secundária por participação (o sorteio é fixo, não aleatório).
  insert into public.aptidoes (funcao_id, perfil_id, tipo)
  select f.id, md5('massa-pessoa-' || p.n)::uuid,
         case when k = 0 then 'principal' else 'secundaria' end::public.tipo_aptidao
    from t_part p
   cross join generate_series(0, 1) as k
    join t_func f on f.midx = p.midx and f.fidx = ((p.n + k - 1) % f.total) + 1
  on conflict do nothing;

  -- Louvor: sexo das 40 pessoas (a composição vocal depende disso) e restrições do próximo mês.
  insert into public.sexos_participantes (ministerio_id, perfil_id, sexo)
  select m.id, md5('massa-pessoa-' || n)::uuid, case when n % 2 = 0 then 'feminino' else 'masculino' end::public.sexo_pessoa
    from t_min m, generate_series(1, 40) as n
   where m.idx = 1
  on conflict do nothing;

  -- A própria pessoa informa sexo e telefone (fictícios). Fica no lugar da tabela antiga na etapa do Louvor.
  insert into public.dados_pessoais (perfil_id, sexo, telefone_e164, telefone_pais, maioridade_confirmada_em)
  select md5('massa-pessoa-' || n)::uuid, case when n % 2 = 0 then 'feminino' else 'masculino' end::public.sexo_pessoa,
         '+5511958' || lpad(n::text, 6, '0'), 'BR', now()
    from generate_series(1, 40) as n
  on conflict do nothing;

  insert into public.restricoes_mes (ministerio_id, mes, tipo, perfil_id, funcao_id)
  select m.id, (date_trunc('month', current_date) + interval '1 month')::date, 'funcao_proibida',
         md5('massa-pessoa-' || n)::uuid, f.id
    from t_min m
    join generate_series(5, 40, 5) as n on true
    join t_func f on f.midx = m.idx and f.fidx = 1
   where m.idx = 1
  on conflict do nothing;

  -- Respostas da consulta de exemplo do Louvor (próximo mês): as 40 pessoas, padrão fixo.
  insert into public.respostas_disponibilidade (data_id, perfil_id, resposta)
  select d.id, md5('massa-pessoa-' || n)::uuid,
         case when (n + d.ord) % 3 = 0 then 'indisponivel' else 'disponivel' end::public.resposta_disponibilidade
    from (select id, row_number() over (order by data) as ord
            from public.datas_consulta where consulta_id = '66666666-6666-6666-6666-666666666603') d
   cross join generate_series(1, 40) as n
  on conflict do nothing;

  -- ===== Escalas: 16 por ministério ativo (8 passadas, 6 futuras publicadas, 2 rascunhos) =====
  insert into public.escalas (id, ministerio_id, evento, data, horario, observacao, situacao, criada_por)
  select md5('massa-escala-' || m.id || '-' || w)::uuid, m.id,
         case when w % 2 = 0 then 'Culto de celebração' else 'Culto de domingo' end,
         current_date + (w * 7),
         case when w % 2 = 0 then time '19:00' else time '09:00' end,
         'Escala fictícia para medição.',
         case when w >= 7 then 'rascunho' else 'publicada' end::public.situacao_escala,
         v_admin
    from t_min m
   cross join generate_series(-8, 8) as w
   where w <> 0;

  -- Cinco vagas por escala, ocupadas por participantes do ministério (a cada quarta vaga futura, em aberto).
  create temp table t_pessoas_min on commit drop as
  select ministerio_id, n, row_number() over (partition by ministerio_id order by n) as pidx,
         count(*) over (partition by ministerio_id) as total
    from t_part;

  insert into public.vagas_escala (id, escala_id, funcao_id, rotulo, perfil_id, ordem)
  select md5('massa-vaga-' || e.id || '-' || v)::uuid, e.id, f.id, '',
         case when e.data > current_date and v = 4 then null
              else (select md5('massa-pessoa-' || p.n)::uuid
                      from t_pessoas_min p
                     where p.ministerio_id = e.ministerio_id
                       and p.pidx = (((extract(epoch from e.data)::bigint / 86400) + v)::bigint % p.total) + 1)
         end,
         v
    from public.escalas e
    join t_min m on m.id = e.ministerio_id
   cross join generate_series(1, 5) as v
    join t_func f on f.midx = m.idx and f.fidx = ((v - 1) % f.total) + 1
   where e.criada_por = v_admin and e.observacao = 'Escala fictícia para medição.';

  -- Metade das pessoas escaladas nas escalas futuras já respondeu (confirmou).
  insert into public.respostas_escala (escala_id, perfil_id, resposta, motivo)
  select distinct on (vg.escala_id, vg.perfil_id) vg.escala_id, vg.perfil_id, 'confirmado'::public.resposta_escala, ''
    from public.vagas_escala vg
    join public.escalas e on e.id = vg.escala_id
   where e.observacao = 'Escala fictícia para medição.' and e.data > current_date and e.situacao = 'publicada'
     and vg.perfil_id is not null and (vg.ordem % 2) = 0
  on conflict do nothing;

  -- ===== Disponibilidade: 2 consultas por ministério (uma encerrada, uma aberta), 4 datas cada =====
  insert into public.consultas_disponibilidade (id, ministerio_id, titulo, mensagem, prazo, fechada, criada_por)
  select md5('massa-consulta-' || m.id || '-' || k)::uuid, m.id,
         case when k = 0 then 'Consulta encerrada (exemplo)' else 'Consulta aberta (exemplo)' end,
         'Consulta fictícia para medição.',
         case when k = 0 then null else current_date + 10 end, k = 0, v_admin
    from t_min m cross join generate_series(0, 1) as k;

  -- Datas bem afastadas das do seed: a mesma data não entra em duas consultas do mesmo ministério.
  insert into public.datas_consulta (id, consulta_id, ministerio_id, data, rotulo)
  select md5('massa-data-' || c.id || '-' || d)::uuid, c.id, c.ministerio_id,
         case when c.fechada then current_date - (100 + d) else current_date + (100 + d) end, ''
    from public.consultas_disponibilidade c
   cross join generate_series(1, 4) as d
   where c.mensagem = 'Consulta fictícia para medição.';

  insert into public.respostas_disponibilidade (data_id, perfil_id, resposta)
  select d.id, md5('massa-pessoa-' || p.n)::uuid,
         case when (p.n + d.ord) % 4 = 0 then 'indisponivel' else 'disponivel' end::public.resposta_disponibilidade
    from (select dc.id, dc.ministerio_id, row_number() over (partition by dc.consulta_id order by dc.data) as ord
            from public.datas_consulta dc
            join public.consultas_disponibilidade c on c.id = dc.consulta_id
           where c.mensagem = 'Consulta fictícia para medição.') d
    join t_part p on p.ministerio_id = d.ministerio_id
  on conflict do nothing;

  -- ===== Informativos: 100 (parte pública, de ministério, rascunhos e arquivados) =====
  insert into public.informativos (id, ministerio_id, titulo, texto, situacao, fixado, publico, publicado_em, criado_por, imagem_alt, imagem_versao)
  select md5('massa-informativo-' || n)::uuid,
         case when n between 61 and 85 then (select id from t_min where idx = ((n % 7) + 1)) else null end,
         'Informativo fictício ' || lpad(n::text, 3, '0'),
         'Texto fictício do informativo ' || n || E'.\n\nEste conteúdo existe só para dar volume à medição: **nenhuma informação real**, apenas frases genéricas repetidas para preencher a tela com algumas linhas de texto, como um aviso comum de uma igreja teria.\n\n- Primeiro ponto do aviso\n- Segundo ponto do aviso',
         case when n between 86 and 95 then 'rascunho' when n > 95 then 'arquivado' else 'publicado' end::public.situacao_informativo,
         n in (1),
         n <= 40,
         case when n between 86 and 95 then null else now() - (n || ' hours')::interval end,
         v_admin,
         case when n <= 5 then 'Imagem fictícia do informativo ' || n end,
         case when n <= 5 then now() - (n || ' hours')::interval end
    from generate_series(1, 100) as n;

  insert into public.imagens_informativo (informativo_id, leitura, miniatura)
  select md5('massa-informativo-' || n)::uuid,
         '\xffd8ffe000104a46494600010100000100010000ffd9', '\xffd8ffe000104a46494600010100000100010000ffd9'
    from generate_series(1, 5) as n;

  raise notice 'Massa fictícia carregada.';
end
$massa$;
