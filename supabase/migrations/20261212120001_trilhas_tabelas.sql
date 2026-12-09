-- Trilhas de estudo (feature 019): as TABELAS. Nascem fechadas: RLS ligada, ninguém escreve direto (a escrita é por funções, na migração
-- seguinte). Modelo e porquês: specs/019-trilhas-de-estudo/data-model.md e research.md.
--
-- Trilha é CONTEÚDO da igreja, não dado de pessoa: nenhuma coluna aqui guarda quem criou, quem segue ou quem concluiu (RF-029). O progresso de cada
-- pessoa é derivado das conclusões de estudos (feature 017), na leitura.

create type public.situacao_trilha as enum ('rascunho', 'publicado', 'arquivado');

-- Os limites vivem no banco; `src/lib/trilhas/limites.ts` repete os números e um teste confere os dois lados.
create function public.limite_passos_trilha() returns integer language sql immutable as $$ select 30 $$;
create function public.limite_trilhas_por_escopo() returns integer language sql immutable as $$ select 20 $$;
revoke execute on function public.limite_passos_trilha() from public, anon;
revoke execute on function public.limite_trilhas_por_escopo() from public, anon;
grant execute on function public.limite_passos_trilha() to authenticated;
grant execute on function public.limite_trilhas_por_escopo() to authenticated;

create table public.trilhas (
  id              uuid primary key default gen_random_uuid(),
  -- Nulo = trilha da igreja. Ministério nunca é apagado (só desativado): `restrict` impede perder trilhas por acidente.
  ministerio_id   uuid references public.ministerios (id) on delete restrict,
  nome            text not null check (char_length(btrim(nome)) between 1 and 80),
  descricao       text not null default '' check (char_length(descricao) <= 300),
  situacao        public.situacao_trilha not null default 'rascunho',
  -- Destaque na tela inicial. Só trilha da igreja publicada; uma só por vez (índice abaixo).
  comece_por_aqui boolean not null default false,
  -- Sobe a cada gravação de conteúdo ou de estado: é o que detecta a edição simultânea e o que faz o cartão "Comece por aqui" voltar para
  -- quem o dispensou (a assinatura do aparelho é `id:versao`).
  versao          integer not null default 1,
  criada_em       timestamptz not null default now(),
  atualizada_em   timestamptz not null default now(),
  check (not comece_por_aqui or (ministerio_id is null and situacao = 'publicado'))
);

comment on table public.trilhas is
  'Trilhas de estudo: conjuntos ordenados de estudos, da igreja ou de um ministério. Conteúdo, não dado de pessoa. Sem escrita direta: só as funções.';

create index trilhas_escopo_idx on public.trilhas (ministerio_id, situacao);
-- Uma única trilha "Comece por aqui" em todo o app.
create unique index trilhas_comece_por_aqui_unica on public.trilhas ((true)) where comece_por_aqui;

-- O escopo (igreja ou ministério) não muda depois de criada: é isso que garante que todo passo seja legível por quem lê a trilha.
create function public.trilhas_proteger_escopo()
returns trigger
language plpgsql
as $$
begin
  if new.ministerio_id is distinct from old.ministerio_id then
    raise exception 'escopo_imutavel';
  end if;
  return new;
end;
$$;
create trigger trilhas_escopo_imutavel before update on public.trilhas
  for each row execute function public.trilhas_proteger_escopo();
revoke execute on function public.trilhas_proteger_escopo() from public, anon, authenticated;

create table public.passos_trilha (
  trilha_id   uuid not null references public.trilhas (id) on delete cascade,
  -- Excluir o estudo remove só o passo; excluir a trilha nunca toca no estudo (a cascata só vai de estudo para passo).
  estudo_id   uuid not null references public.estudos (id) on delete cascade,
  posicao     integer not null check (posicao between 1 and 30),
  observacao  text check (observacao is null or char_length(observacao) <= 200),
  -- Um estudo não se repete na mesma trilha (pode estar em outras).
  primary key (trilha_id, estudo_id),
  unique (trilha_id, posicao) deferrable initially deferred
);

comment on table public.passos_trilha is 'Passos das trilhas: cada um liga uma trilha a um estudo, em uma posição. Sem pessoa. Sem escrita direta.';

create index passos_trilha_estudo_idx on public.passos_trilha (estudo_id);

-- Defesa em profundidade: o estudo tem de caber no escopo da trilha (igreja: só estudos da igreja; ministério: da igreja e do próprio ministério).
create function public.passos_trilha_conferir_escopo()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trilha uuid;
  v_estudo uuid;
begin
  select t.ministerio_id into v_trilha from public.trilhas t where t.id = new.trilha_id;
  select e.ministerio_id into v_estudo from public.estudos e where e.id = new.estudo_id;
  if v_estudo is not null and v_estudo is distinct from v_trilha then
    raise exception 'estudo_fora_do_escopo';
  end if;
  return new;
end;
$$;
create trigger passos_trilha_escopo before insert or update on public.passos_trilha
  for each row execute function public.passos_trilha_conferir_escopo();
revoke execute on function public.passos_trilha_conferir_escopo() from public, anon, authenticated;

-- Quem pode LER uma trilha (regra única, usada pela política):
--   * conta não aprovada ou sem login: ninguém lê nada;
--   * PUBLICADA: da igreja, qualquer conta aprovada; de ministério, quem participa dele (líder também) e o administrador;
--   * RASCUNHO e ARQUIVADA: só quem gerencia o escopo (administrador; líder do ministério).
create function public.pode_ler_trilha(p_ministerio uuid, p_situacao public.situacao_trilha)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    case
      when public.papel_aprovado_atual() is null then false
      when p_situacao = 'publicado' then
        p_ministerio is null
        or public.papel_aprovado_atual() = 'administrador'
        or public.eh_participante_de(p_ministerio)
      else public.pode_gerir_estudo(p_ministerio)
    end,
    false);
$$;
revoke execute on function public.pode_ler_trilha(uuid, public.situacao_trilha) from public, anon;
grant execute on function public.pode_ler_trilha(uuid, public.situacao_trilha) to authenticated;

alter table public.trilhas enable row level security;
alter table public.passos_trilha enable row level security;
revoke all on public.trilhas from public, anon, authenticated;
revoke all on public.passos_trilha from public, anon, authenticated;
grant select on public.trilhas to authenticated;
grant select on public.passos_trilha to authenticated;

create policy trilhas_ler on public.trilhas
  for select to authenticated
  using (public.pode_ler_trilha(ministerio_id, situacao));

-- Os passos herdam a visibilidade da trilha: só existem para quem enxerga a trilha (a RLS dela vale dentro do `exists`).
create policy passos_trilha_ler on public.passos_trilha
  for select to authenticated
  using (exists (select 1 from public.trilhas t where t.id = trilha_id));
