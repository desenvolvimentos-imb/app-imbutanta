-- Feature 032: ordem do culto e pregação. Decisões: docs/folha-de-culto.md e ADR 0046.
-- Tudo fechado: só se lê e grava por função (20261227120002).

-- Uma linha por culto que já tem alguma parte da folha. Quem prega é uma pessoa do app OU um nome escrito (convidado sem conta), nunca os dois.
create table public.folhas_culto (
  ocorrencia_id uuid primary key references public.ocorrencias_evento (id) on delete cascade,
  pregador_id   uuid references public.perfis (id) on delete set null,
  pregador_nome text not null default '' check (char_length(pregador_nome) <= 80),
  tema          text not null default '' check (char_length(tema) <= 120),
  texto_base    text not null default '' check (char_length(texto_base) <= 120),
  serie         text not null default '' check (char_length(serie) <= 80),
  versao        integer not null default 0,
  alterada_em   timestamptz not null default now(),
  check (pregador_id is null or pregador_nome = '')
);
create index folhas_culto_pregador_idx on public.folhas_culto (pregador_id) where pregador_id is not null;

create table public.momentos_culto (
  id               uuid primary key default gen_random_uuid(),
  ocorrencia_id    uuid not null references public.folhas_culto (ocorrencia_id) on delete cascade,
  ordem            integer not null,
  titulo           text not null check (char_length(titulo) between 2 and 80),
  duracao_min      integer check (duracao_min between 1 and 240),
  responsavel_id   uuid references public.perfis (id) on delete set null,
  responsavel_nome text not null default '' check (char_length(responsavel_nome) <= 80),
  observacao       text not null default '' check (char_length(observacao) <= 300),
  check (responsavel_id is null or responsavel_nome = '')
);
create index momentos_culto_ocorrencia_idx on public.momentos_culto (ocorrencia_id, ordem);
create index momentos_culto_responsavel_idx on public.momentos_culto (responsavel_id) where responsavel_id is not null;

-- Modelos por tipo de culto: só momentos, sem pessoas.
create table public.modelos_culto (
  id   uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 2 and 60)
);
create unique index modelos_culto_nome_unico on public.modelos_culto (public.normalizar_nome_ministerio(nome));

create table public.itens_modelo_culto (
  id          uuid primary key default gen_random_uuid(),
  modelo_id   uuid not null references public.modelos_culto (id) on delete cascade,
  ordem       integer not null,
  titulo      text not null check (char_length(titulo) between 2 and 80),
  duracao_min integer check (duracao_min between 1 and 240),
  observacao  text not null default '' check (char_length(observacao) <= 300)
);
create index itens_modelo_culto_modelo_idx on public.itens_modelo_culto (modelo_id, ordem);

alter table public.folhas_culto enable row level security;
alter table public.momentos_culto enable row level security;
alter table public.modelos_culto enable row level security;
alter table public.itens_modelo_culto enable row level security;
revoke all on public.folhas_culto, public.momentos_culto, public.modelos_culto, public.itens_modelo_culto from anon, authenticated;

-- Ponto de partida combinado: Adoração, Confissão, Oferta, Palavra e Avisos, tudo editável.
with m as (insert into public.modelos_culto (nome) values ('Culto de domingo') returning id)
insert into public.itens_modelo_culto (modelo_id, ordem, titulo)
select m.id, t.ordem, t.titulo from m, unnest(array['Adoração', 'Confissão', 'Oferta', 'Palavra', 'Avisos']) with ordinality t (titulo, ordem);

-- Histórico de atividades (029).
select public.historico_cobrir('folhas_culto', '{"area":"agenda","tipo":"culto","id":"ocorrencia_id","acao_fixa":"alterou","ocultas":["pregador_nome"],"pessoas":["pregador_id"],
  "ignorar":["versao","alterada_em"],"via":{"tabela":"ocorrencias_evento","fk":"ocorrencia_id","pk":"id","nome":"Culto de {data}"}}');
select public.historico_cobrir_filho('momentos_culto', '{"area":"agenda","tipo":"culto","campo":"ordem do culto","fk":"ocorrencia_id",
  "pai":{"tabela":"folhas_culto","pk":"ocorrencia_id","via":{"tabela":"ocorrencias_evento","fk":"ocorrencia_id","pk":"id","nome":"Culto de {data}"}}}');
select public.historico_cobrir('modelos_culto', '{"area":"agenda","tipo":"modelo_culto","nome":"{nome}"}');
select public.historico_cobrir_filho('itens_modelo_culto', '{"area":"agenda","tipo":"modelo_culto","campo":"momentos","fk":"modelo_id",
  "pai":{"tabela":"modelos_culto","pk":"id","nome":"{nome}"}}');
