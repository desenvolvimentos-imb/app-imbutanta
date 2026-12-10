-- Feature 024 (Agenda da igreja): tipos, tabelas, índices e acesso fechado. Modelo: specs/024-agenda-da-igreja/data-model.md. Decisões: ADR 0033 e research.md.
--
-- Regra de ouro: NINGUÉM escreve nestas tabelas direto. Eventos nascem e mudam por funções `security definer` (migração …0004), reações e presenças por
-- `reagir` e `confirmar_presenca` (…0005). A leitura passa por `pode_ver_evento` (…0003). Datas e horas são LOCAIS DE BRASÍLIA, sem fuso (ADR 0033, D10).

create type public.tipo_evento as enum ('culto', 'reuniao', 'estudo', 'especial', 'outro');
create type public.repeticao_evento as enum ('nao_repete', 'semanal', 'quinzenal', 'mensal');
create type public.emoji_reacao as enum ('curtir', 'amei', 'orar', 'celebrar', 'sorriso');
create type public.resposta_presenca as enum ('vou', 'nao_vou');

-- O compromisso. `ministerio_id` nulo = "Igreja toda". O escopo é definido na criação e nenhuma função o altera depois (como nos informativos).
create table public.eventos (
  id              uuid primary key default gen_random_uuid(),
  ministerio_id   uuid references public.ministerios (id) on delete restrict,
  titulo          text not null check (char_length(btrim(titulo)) between 1 and 80),
  tipo            public.tipo_evento not null,
  local           text check (local is null or char_length(btrim(local)) between 1 and 120),
  link            text check (link is null or char_length(link) <= 300),
  descricao       text check (descricao is null or char_length(descricao) <= 2000),
  so_lideranca    boolean not null default false,
  permite_reacoes boolean not null default true,
  pede_presenca   boolean not null default false,
  repeticao       public.repeticao_evento not null default 'nao_repete',
  primeira_data   date not null,
  repete_ate      date,
  -- Edição simultânea: cada gravação confere e soma 1 (erro `conflito_versao`).
  versao          integer not null default 1,
  -- Autoria de ato de gestão (como `informativos.criado_por`): some da conta sem apagar o evento.
  criado_por      uuid references public.perfis (id) on delete set null,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now(),
  -- Preenchido só quando alguém edita depois de criado ("editado em").
  editado_em      timestamptz,
  check (link is null or link ~ '^https://[^[:space:]<>"''`]+$'),
  check ((repeticao = 'nao_repete' and repete_ate is null)
         or (repeticao <> 'nao_repete' and repete_ate is not null and repete_ate >= primeira_data
             and repete_ate <= (primeira_data + interval '1 year')::date))
);
create index eventos_ministerio_idx on public.eventos (ministerio_id);
create index eventos_titulo_idx on public.eventos (lower(titulo));

-- Cada data do evento, MATERIALIZADA (no máximo 60 por evento, conferido nas funções). Reação e presença apontam para ela: por isso editar "Todas"
-- atualiza as linhas no lugar (mesmo `id`) e nada se perde.
create table public.ocorrencias_evento (
  id          uuid primary key default gen_random_uuid(),
  evento_id   uuid not null references public.eventos (id) on delete cascade,
  data        date not null,
  hora_inicio time,
  -- Menor que `hora_inicio` vale como "dia seguinte" (22h às 1h). Igual ao início é recusado.
  hora_fim    time,
  dia_inteiro boolean not null default false,
  -- Só em exceção ("só esta ocorrência"): substitui o local do evento.
  local       text check (local is null or char_length(btrim(local)) between 1 and 120),
  cancelada   boolean not null default false,
  cancelada_em timestamptz,
  -- Alterada individualmente: "Todas" não a sobrescreve. Só passa a verdadeira, nunca volta.
  excecao     boolean not null default false,
  unique (evento_id, data),
  check ((dia_inteiro and hora_inicio is null and hora_fim is null)
         or (not dia_inteiro and hora_inicio is not null and (hora_fim is null or hora_fim <> hora_inicio)))
);
create index ocorrencias_evento_data_idx on public.ocorrencias_evento (data);

-- Uma reação por pessoa e ocorrência. DADO PESSOAL: entra no registro de dados pessoais e em "Meus dados" (014).
create table public.reacoes_evento (
  ocorrencia_id uuid not null references public.ocorrencias_evento (id) on delete cascade,
  perfil_id     uuid not null references public.perfis (id) on delete cascade,
  emoji         public.emoji_reacao not null,
  criado_em     timestamptz not null default now(),
  primary key (ocorrencia_id, perfil_id)
);
create index reacoes_evento_perfil_idx on public.reacoes_evento (perfil_id);

-- Uma resposta de presença por pessoa e ocorrência. DADO PESSOAL (mesma regra).
create table public.presencas_evento (
  ocorrencia_id uuid not null references public.ocorrencias_evento (id) on delete cascade,
  perfil_id     uuid not null references public.perfis (id) on delete cascade,
  resposta      public.resposta_presenca not null,
  criado_em     timestamptz not null default now(),
  primary key (ocorrencia_id, perfil_id)
);
create index presencas_evento_perfil_idx on public.presencas_evento (perfil_id);

-- Os avisos de evento (015) caem junto com o evento. O `check` de origem única é recriado com a coluna nova.
alter table public.avisos add column evento_id uuid references public.eventos (id) on delete cascade;
create index avisos_evento_idx on public.avisos (evento_id) where evento_id is not null;
do $$
declare
  v_nome text;
begin
  for v_nome in
    select conname from pg_constraint
     where conrelid = 'public.avisos'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%num_nonnulls%'
  loop
    execute format('alter table public.avisos drop constraint %I', v_nome);
  end loop;
end $$;
alter table public.avisos add constraint avisos_origem_unica
  check (num_nonnulls(escala_id, consulta_id, informativo_id, estudo_id, pedido_troca_id, pedido_entrada_id, evento_id) <= 1);

-- Acesso fechado: a leitura é aberta na migração seguinte (políticas e permissões por coluna); a escrita nunca é direta.
alter table public.eventos enable row level security;
alter table public.ocorrencias_evento enable row level security;
alter table public.reacoes_evento enable row level security;
alter table public.presencas_evento enable row level security;
revoke all on public.eventos from anon, authenticated;
revoke all on public.ocorrencias_evento from anon, authenticated;
revoke all on public.reacoes_evento from anon, authenticated;
revoke all on public.presencas_evento from anon, authenticated;
