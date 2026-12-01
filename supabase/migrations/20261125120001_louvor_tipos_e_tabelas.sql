-- Geração automática de escalas do Louvor (specs/005-geracao-escalas-louvor): tipos e tabelas.
-- Nenhuma tabela aceita acesso direto: tudo passa por funções (migrações seguintes).
-- Detalhes e o porquê de cada campo: specs/005-geracao-escalas-louvor/data-model.md e research.md.
--
-- IMPORTANTE (repositório público, ADR 0004): estas tabelas guardam dados de pessoas (sexo, família,
-- dependências), mas as MIGRAÇÕES nunca trazem nenhum dado de pessoa: só estrutura e as regras
-- genéricas do Louvor (migração 20261125120003). Dados reais entram só pelo app, no banco de cada
-- ambiente.

-- Sexo do participante, usado SOMENTE na composição vocal (RF-001).
create type public.sexo_pessoa as enum ('masculino', 'feminino');

-- Tipos de regra que o sistema conhece (research.md, decisão 3). O comportamento de cada tipo é
-- código do motor; os parâmetros vêm da tabela de regras. `elegibilidade` entra além dos tipos
-- citados na spec porque a regra de elegibilidade não cabe em nenhum deles.
create type public.tipo_regra as enum (
  'elegibilidade', 'limite_participacoes', 'composicao_sexo', 'dependencia_pessoas',
  'afinidade_familiar', 'excecao_acumulo', 'prioridade_preenchimento'
);

create type public.classificacao_regra as enum ('obrigatoria', 'preferencia');

-- Restrições válidas só para um mês (RF-034).
create type public.tipo_restricao_mes as enum ('funcao_proibida', 'funcao_em_datas', 'limite_participacoes');

-- Mesma normalização do nome de ministério e de função (sem acento, caixa nem espaços repetidos),
-- para impedir dois grupos familiares com o mesmo nome no mesmo ministério. Fica aqui (e não na
-- migração de acesso) porque o índice único abaixo precisa dela.
create function public.normalizar_nome_grupo(p_nome text)
returns text
language sql
immutable
set search_path = ''
as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary,
                                   regexp_replace(btrim(p_nome), '\s+', ' ', 'g')));
$$;

-- Todas as datas de uma lista pertencem ao mês (primeiro dia em `p_mes`)? Usada em `check` de
-- tabela, que não aceita subconsulta.
create function public.datas_todas_no_mes(p_datas date[], p_mes date)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(bool_and(date_trunc('month', d::timestamp)::date = p_mes), true)
    from unnest(p_datas) as d;
$$;

-- Regras do ministério como DADOS (RF-008, RF-009). Os parâmetros são números, nomes de funções e
-- listas de prioridade, NUNCA pessoas.
create table public.regras_ministerio (
  id            uuid primary key default gen_random_uuid(),
  ministerio_id uuid not null references public.ministerios (id) on delete restrict,
  codigo        text not null check (char_length(btrim(codigo)) between 2 and 60),
  tipo          public.tipo_regra not null,
  classificacao public.classificacao_regra not null,
  parametros    jsonb not null default '{}'::jsonb,
  ordem         integer not null default 0,
  ativa         boolean not null default true,
  unique (ministerio_id, codigo)
);

-- Sexo do participante (RF-001). Chaveado por ministério (e não em `perfis`, que é fechada pela
-- ADR 0006): o líder de outro ministério nunca o lê. Excluir a conta apaga o dado (LGPD); sair do
-- ministério o oculta sem apagar, como as aptidões.
create table public.sexos_participantes (
  ministerio_id  uuid not null references public.ministerios (id) on delete restrict,
  perfil_id      uuid not null references public.perfis (id) on delete cascade,
  sexo           public.sexo_pessoa not null,
  atualizado_por uuid references public.perfis (id) on delete set null,
  atualizado_em  timestamptz not null default now(),
  primary key (ministerio_id, perfil_id)
);

-- Grupos familiares (RF-002).
create table public.grupos_familiares (
  id            uuid primary key default gen_random_uuid(),
  ministerio_id uuid not null references public.ministerios (id) on delete restrict,
  nome          text not null check (char_length(btrim(nome)) between 2 and 60),
  -- Alvo da chave estrangeira composta de `integrantes_grupo`.
  unique (id, ministerio_id)
);
-- Dois grupos do mesmo ministério não têm o mesmo nome; vale mesmo se duas pessoas criarem juntas.
create unique index grupos_familiares_nome_unico
  on public.grupos_familiares (ministerio_id, public.normalizar_nome_grupo(nome));

create table public.integrantes_grupo (
  grupo_id      uuid not null,
  ministerio_id uuid not null,
  perfil_id     uuid not null references public.perfis (id) on delete cascade,
  primary key (grupo_id, perfil_id),
  -- O integrante só entra em grupo do mesmo ministério (a chave composta garante).
  foreign key (grupo_id, ministerio_id)
    references public.grupos_familiares (id, ministerio_id) on delete cascade
);
-- Cada pessoa está em NO MÁXIMO UM grupo por ministério, garantido pelo banco mesmo em corrida.
create unique index integrantes_grupo_pessoa_unica on public.integrantes_grupo (ministerio_id, perfil_id);

-- "A só pode ser escalada quando B também estiver escalada no mesmo culto" (RF-003). A dependência
-- mútua é recusada pela função de escrita.
create table public.dependencias_pessoas (
  ministerio_id uuid not null references public.ministerios (id) on delete restrict,
  dependente_id uuid not null references public.perfis (id) on delete cascade,
  requerida_id  uuid not null references public.perfis (id) on delete cascade,
  primary key (ministerio_id, dependente_id, requerida_id),
  check (dependente_id <> requerida_id)
);
create index dependencias_pessoas_requerida_idx on public.dependencias_pessoas (requerida_id);

-- Pessoa autorizada a exercer DUAS funções no mesmo culto (RF-004). Cada linha autoriza um PAR; por
-- isso "ministro + guitarra" e "ministro + teclado" são duas linhas e "guitarra + teclado" não existe.
create table public.excecoes_acumulo (
  id            uuid primary key default gen_random_uuid(),
  ministerio_id uuid not null references public.ministerios (id) on delete restrict,
  perfil_id     uuid not null references public.perfis (id) on delete cascade,
  funcao_a      uuid not null references public.funcoes_ministerio (id) on delete restrict,
  funcao_b      uuid not null references public.funcoes_ministerio (id) on delete restrict,
  -- Par em ordem canônica: (A, B) e (B, A) são o mesmo par.
  check (funcao_a < funcao_b),
  unique (perfil_id, funcao_a, funcao_b)
);

-- Restrições válidas só para o mês informado (RF-034). `mes` é sempre o primeiro dia do mês. Nunca
-- são lidas para outro mês: toda leitura filtra pelo mês pedido.
create table public.restricoes_mes (
  id               uuid primary key default gen_random_uuid(),
  ministerio_id    uuid not null references public.ministerios (id) on delete restrict,
  mes              date not null check (date_trunc('month', mes::timestamp)::date = mes),
  tipo             public.tipo_restricao_mes not null,
  perfil_id        uuid not null references public.perfis (id) on delete cascade,
  funcao_id        uuid references public.funcoes_ministerio (id) on delete restrict,
  datas            date[] not null default '{}',
  limite_preferido integer,
  limite_maximo    integer,
  criada_por       uuid references public.perfis (id) on delete set null,
  criada_em        timestamptz not null default now(),
  -- Só os campos do tipo podem estar preenchidos.
  check (
    (tipo = 'funcao_proibida'
       and funcao_id is not null and cardinality(datas) = 0
       and limite_preferido is null and limite_maximo is null)
    or (tipo = 'funcao_em_datas'
       and funcao_id is not null and cardinality(datas) > 0
       and limite_preferido is null and limite_maximo is null)
    or (tipo = 'limite_participacoes'
       and funcao_id is null and cardinality(datas) = 0
       and limite_preferido between 0 and 10
       and (limite_maximo is null or (limite_maximo >= limite_preferido and limite_maximo <= 10)))
  ),
  check (public.datas_todas_no_mes(datas, mes))
);
create index restricoes_mes_ministerio_idx on public.restricoes_mes (ministerio_id, mes);

-- Última geração do ministério (RF-035). SÓ A ÚLTIMA é guardada: gerar de novo substitui a linha e,
-- por cascata, as limitações. `ministros` serve só para pré-preencher o formulário ao gerar de novo
-- o mesmo mês (research.md, decisão 4).
create table public.geracoes_escala (
  ministerio_id uuid primary key references public.ministerios (id) on delete restrict,
  consulta_id   uuid references public.consultas_disponibilidade (id) on delete set null,
  mes           date not null check (date_trunc('month', mes::timestamp)::date = mes),
  datas         date[] not null default '{}',
  evento        text not null,
  horario       time not null,
  ministros     jsonb not null default '[]'::jsonb,
  resumo        jsonb not null default '{}'::jsonb,
  gerada_por    uuid references public.perfis (id) on delete set null,
  gerada_em     timestamptz not null default now()
);

create table public.limitacoes_geracao (
  id            uuid primary key default gen_random_uuid(),
  ministerio_id uuid not null references public.geracoes_escala (ministerio_id) on delete cascade,
  data          date not null,
  vaga          text,
  regra         text,
  motivo        text not null check (char_length(btrim(motivo)) > 0),
  gravidade     text not null default 'limitacao' check (gravidade in ('limitacao', 'decisao_do_lider')),
  ordem         integer not null default 0
);
create index limitacoes_geracao_ordem_idx on public.limitacoes_geracao (ministerio_id, data, ordem);

-- Registro de que o líder, avisado, ultrapassou um limite obrigatório ao editar (RF-041). É só uma
-- MARCA: a conferência rotula a violação como "exceção do líder" se houver linha aqui; se a
-- violação some, a linha fica inerte. Some junto com a escala.
create table public.excecoes_do_lider (
  id            uuid primary key default gen_random_uuid(),
  ministerio_id uuid not null references public.ministerios (id) on delete restrict,
  escala_id     uuid not null references public.escalas (id) on delete cascade,
  perfil_id     uuid not null references public.perfis (id) on delete cascade,
  regra         text not null check (regra in ('vocal3_complementar', 'uma_funcao_por_culto')),
  criada_por    uuid references public.perfis (id) on delete set null,
  criada_em     timestamptz not null default now(),
  unique (escala_id, perfil_id, regra)
);
create index excecoes_do_lider_ministerio_idx on public.excecoes_do_lider (ministerio_id);

comment on table public.sexos_participantes is
  'Sexo do participante, só para a composição vocal do Louvor. Visível apenas a líderes e administradores, por função.';
comment on table public.geracoes_escala is
  'Última geração de escalas do ministério. A seguinte substitui esta e as limitações.';
