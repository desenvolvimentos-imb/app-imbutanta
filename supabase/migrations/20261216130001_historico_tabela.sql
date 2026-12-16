-- Feature 029: histórico de atividades. A TABELA, só acrescenta (ADR 0039, specs/029-historico-atividades/data-model.md).
-- Ninguém lê nem escreve direto: nem `anon`, nem `authenticated`, nem `service_role`. A gravação é só pelos gatilhos e funções internas; a leitura,
-- só pelas funções `historico_*` da migração de consulta. Alterar, apagar e truncar são bloqueados para TODOS, inclusive administradores e
-- `service_role`; só duas funções (limpeza de 24 meses e anonimização da conta excluída), donas do papel `historico_manutencao`, passam.

create extension if not exists pg_trgm with schema extensions;

-- Papel sem login: só existe para ser DONO das duas funções de manutenção. O gatilho de bloqueio confere `current_user`, que dentro de uma função
-- `security definer` é o dono dela; ninguém mais consegue ser esse papel pelo app.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'historico_manutencao') then
    create role historico_manutencao nologin;
  end if;
end $$;
grant historico_manutencao to postgres;  -- permite criar as funções com este dono (migração); não dá login a ninguém

create table public.historico_atividades (
  id bigint generated always as identity primary key,
  -- Hora do servidor, sempre: nenhuma função recebe a hora de fora.
  criado_em timestamptz not null default now(),
  -- Sem chave estrangeira de propósito: o registro sobrevive à conta; na exclusão da conta o id é apagado (anonimização).
  autor_id uuid,
  autor_tipo text not null check (autor_tipo in ('pessoa', 'sistema', 'excluida')),
  autor_papel text check (autor_papel in ('administrador', 'lider', 'membro')),
  area text not null check (area in (
    'escalas', 'louvor', 'disponibilidade', 'estudos', 'quiz', 'trilhas', 'avisos', 'agenda', 'ministerios_equipe',
    'contas', 'perfil', 'notificacoes', 'relatorios', 'historico')),
  acao text not null check (acao in (
    'criou', 'alterou', 'excluiu', 'publicou', 'cancelou', 'arquivou', 'aprovou', 'recusou', 'entrou', 'baixou', 'gerou', 'limpou')),
  tipo_item text not null check (char_length(tipo_item) between 1 and 60),
  item_id text check (char_length(item_id) <= 120),
  nome_item text check (char_length(nome_item) <= 200),
  nome_busca text not null default '',
  ministerio_id uuid,
  ministerio_nome text check (char_length(ministerio_nome) <= 200),
  alvo_id uuid,
  alvo_excluido boolean not null default false,
  mudancas jsonb not null default '[]'::jsonb check (jsonb_typeof(mudancas) = 'array'),
  resumo jsonb check (resumo is null or jsonb_typeof(resumo) = 'object'),
  aparelho text check (aparelho in ('celular', 'computador', 'desconhecido')),
  constraint historico_entrada_com_aparelho check (acao <> 'entrou' or aparelho is not null)
);

comment on table public.historico_atividades is
  'Histórico de atividades (029): só acrescenta. Sem permissão para ninguém; lido por historico_listar/detalhe/exportar, escrito por gatilhos e funções internas.';

create index historico_recentes on public.historico_atividades (criado_em desc, id desc);
create index historico_por_ministerio on public.historico_atividades (ministerio_id, criado_em desc, id desc);
create index historico_por_autor on public.historico_atividades (autor_id, criado_em desc, id desc);
create index historico_por_item on public.historico_atividades (tipo_item, item_id, criado_em desc, id desc);
create index historico_busca on public.historico_atividades using gin (nome_busca extensions.gin_trgm_ops);

-- Nada para ninguém (o Supabase concede tudo por padrão a anon, authenticated e service_role em tabelas novas do esquema public).
alter table public.historico_atividades enable row level security;
revoke all on table public.historico_atividades from public, anon, authenticated, service_role;
revoke all on sequence public.historico_atividades_id_seq from public, anon, authenticated, service_role;

-- Só o papel de manutenção toca em linhas existentes (as duas funções dele fazem o `select`, o `update` e o `delete`).
grant usage on schema public to historico_manutencao;
grant select, update, delete on table public.historico_atividades to historico_manutencao;
-- A RLS está ligada sem política para os papéis comuns; o papel de manutenção (dono das duas funções) precisa enxergar as linhas para limpar e anonimizar.
create policy historico_manutencao on public.historico_atividades for all to historico_manutencao using (true) with check (true);

-- Bloqueio: alterar e apagar linhas falham para todos, menos quando a execução está DENTRO de uma função do papel de manutenção.
create function public.historico_bloquear()
returns trigger
language plpgsql
as $$
begin
  if current_user = 'historico_manutencao' then
    return case tg_op when 'DELETE' then old else new end;
  end if;
  raise exception 'historico_imutavel' using errcode = 'P0001';
end;
$$;

-- Truncar apaga tudo de uma vez: nunca, nem pela manutenção (a limpeza usa `delete` com data).
create function public.historico_bloquear_truncate()
returns trigger
language plpgsql
as $$
begin
  raise exception 'historico_imutavel' using errcode = 'P0001';
end;
$$;

create trigger historico_nao_alterar
before update or delete on public.historico_atividades
for each row execute function public.historico_bloquear();

create trigger historico_nao_truncar
before truncate on public.historico_atividades
for each statement execute function public.historico_bloquear_truncate();

revoke execute on function public.historico_bloquear() from public, anon, authenticated, service_role;
revoke execute on function public.historico_bloquear_truncate() from public, anon, authenticated, service_role;
