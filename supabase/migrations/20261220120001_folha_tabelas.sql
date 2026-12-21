-- A ocorrência da Agenda identifica o culto mesmo depois de remarcar a série.
create type public.situacao_ordem_culto as enum ('em_edicao', 'publicada');

create table public.ordens_culto (
  ocorrencia_id uuid primary key references public.ocorrencias_evento(id) on delete cascade,
  situacao public.situacao_ordem_culto not null default 'em_edicao',
  publicada_em timestamptz,
  versao integer not null check (versao >= 1),
  criado_por uuid references public.perfis(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check ((situacao = 'publicada') = (publicada_em is not null))
);

create table public.momentos_culto (
  id uuid primary key default gen_random_uuid(),
  ocorrencia_id uuid not null references public.ordens_culto(ocorrencia_id) on delete cascade,
  posicao integer not null check (posicao >= 1),
  titulo text not null check (char_length(btrim(titulo)) between 1 and 80),
  duracao_minutos smallint check (duracao_minutos between 1 and 600),
  responsavel_perfil_id uuid references public.perfis(id) on delete set null,
  responsavel_texto text check (char_length(btrim(responsavel_texto)) between 1 and 100),
  observacao text not null default '' check (char_length(observacao) <= 600),
  check (num_nonnulls(responsavel_perfil_id, responsavel_texto) <= 1),
  unique (ocorrencia_id, posicao) deferrable initially deferred
);

alter table public.escalas
  add column culto_ocorrencia_id uuid references public.ocorrencias_evento(id) on delete set null;

create index escalas_culto_idx on public.escalas (culto_ocorrencia_id)
  where culto_ocorrencia_id is not null;

alter table public.ordens_culto enable row level security;
alter table public.momentos_culto enable row level security;
revoke all on public.ordens_culto, public.momentos_culto from public, anon, authenticated, service_role;
