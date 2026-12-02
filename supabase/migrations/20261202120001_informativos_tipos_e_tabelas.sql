-- Informativos da igreja e dos ministérios (specs/007-informativos-igreja-ministerios): tipo e tabelas.
-- Nenhuma tabela aceita acesso direto ainda: o acesso de leitura entra na migração seguinte
-- (20261202120002) e toda ESCRITA passa por funções (migrações posteriores).
-- Detalhes e o porquê de cada campo: specs/007-informativos-igreja-ministerios/data-model.md.
--
-- IMPORTANTE (repositório público, ADR 0004): estas migrações trazem só estrutura; nenhum conteúdo real.

-- Situação GUARDADA. A situação que a pessoa enxerga ("efetiva") também considera a validade
-- (migração de acesso): o informativo com validade vencida vale como arquivado sem tarefa agendada.
create type public.situacao_informativo as enum ('rascunho', 'publicado', 'arquivado');

-- Um informativo geral (ministerio_id nulo) ou de um ministério.
create table public.informativos (
  id            uuid primary key default gen_random_uuid(),
  -- Ministério nunca é apagado (só desativado): `restrict` impede perder avisos por acidente.
  ministerio_id uuid references public.ministerios (id) on delete restrict,
  titulo        text not null check (char_length(btrim(titulo)) between 1 and 120),
  -- Subconjunto de Markdown (contracts/formato-texto.md). O app limpa o texto ao salvar; esta
  -- restrição é a rede de proteção do banco: recusa qualquer marca de HTML (`<` seguido de letra,
  -- `/`, `!` ou `?`) e links com esquema executável. `a < b` e `1 <3` continuam permitidos.
  texto         text not null check (
                  char_length(btrim(texto)) between 1 and 10000
                  and texto !~ '<[A-Za-z/!?]'
                  and texto !~* '\]\(\s*(javascript|data|vbscript|file)\s*:'
                ),
  situacao      public.situacao_informativo not null default 'rascunho',
  fixado        boolean not null default false,
  -- "Público": só registrado nesta funcionalidade; não muda quem lê (RF-023). Só em informativo geral.
  publico       boolean not null default false check (not publico or ministerio_id is null),
  -- Último dia em que o informativo aparece como publicado (a comparação com hoje é feita em
  -- São Paulo pelas funções, nunca por tarefa agendada).
  validade      date,
  -- PRIMEIRA publicação. Nulo se e somente se ainda é rascunho (RF-014).
  publicado_em  timestamptz,
  -- Última edição de CONTEÚDO depois de publicado (RF-015).
  editado_em    timestamptz,
  -- Descrição (texto alternativo) e versão da imagem andam juntas: ambas nulas ou ambas preenchidas.
  imagem_alt    text check (imagem_alt is null or char_length(btrim(imagem_alt)) between 1 and 200),
  imagem_versao timestamptz,
  -- Autor: só referência (LGPD). Excluir a conta deixa nulo; o informativo é da igreja (RF-041).
  criado_por    uuid references public.perfis (id) on delete set null,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint informativos_publicado_em_ck
    check ((situacao = 'rascunho') = (publicado_em is null)),
  constraint informativos_imagem_ck
    check ((imagem_alt is null) = (imagem_versao is null))
);

comment on table public.informativos is
  'Informativos gerais (ministerio_id nulo) ou de um ministério. Sem escrita direta: só as funções.';
comment on column public.informativos.ministerio_id is
  'Escopo. Imutável depois de criado (gatilho): para mudar o escopo, cria-se outro informativo.';
comment on column public.informativos.publico is
  'Só registrado: poderá liberar leitura sem login numa funcionalidade futura. Não é legível pelos leitores.';
comment on column public.informativos.publicado_em is
  'Data e hora da primeira publicação; nulo apenas em rascunho.';
comment on column public.informativos.criado_por is
  'Autor. Fica nulo se a conta for excluída (o informativo permanece). Não é legível pelos leitores.';

-- Listas por escopo/situação, com fixados no topo e os mais recentes primeiro.
create index informativos_lista_idx
  on public.informativos (ministerio_id, situacao, fixado desc, publicado_em desc);
-- Contagem de fixados (limite de 3 por escopo, feita pelas funções).
create index informativos_fixados_idx
  on public.informativos (ministerio_id) where fixado and situacao = 'publicado';

-- Imagem do informativo, separada para as listas nunca carregarem bytes de imagem.
-- Guardada no Postgres (e não no Storage) por simplicidade e para o CI não depender da storage-api
-- (specs/007.../research.md). O app reduz a foto no navegador antes de enviar.
create table public.imagens_informativo (
  informativo_id uuid primary key references public.informativos (id) on delete cascade,
  -- Até 500 KB (CS-005), sempre JPEG (assinatura FF D8 FF).
  leitura        bytea not null check (octet_length(leitura) <= 512000 and substring(leitura from 1 for 3) = '\xffd8ff'),
  -- Até 60 KB, para a lista.
  miniatura      bytea not null check (octet_length(miniatura) <= 61440 and substring(miniatura from 1 for 3) = '\xffd8ff')
);

comment on table public.imagens_informativo is
  'Imagem (JPEG) de um informativo: tamanho de leitura e miniatura. Sem escrita direta.';

-- O escopo é definido na criação e não muda (RF-001). Vale até para o dono do banco.
-- Também mantém `atualizado_em` em toda alteração.
create function public.informativos_antes_de_alterar()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.ministerio_id is distinct from old.ministerio_id then
    raise exception 'escopo_imutavel';
  end if;
  new.atualizado_em := clock_timestamp();
  return new;
end;
$$;

create trigger informativos_antes_de_alterar
  before update on public.informativos
  for each row execute function public.informativos_antes_de_alterar();

-- Nenhum acesso direto até a migração de acesso (RLS + permissões por coluna).
alter table public.informativos enable row level security;
alter table public.imagens_informativo enable row level security;
revoke all on public.informativos from anon, authenticated;
revoke all on public.imagens_informativo from anon, authenticated;
revoke execute on function public.informativos_antes_de_alterar() from public, anon, authenticated;
