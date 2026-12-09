-- Relatórios para a liderança (feature 020), decisão D2: o histórico de SAÍDAS do ministério.
-- Hoje a participação é APAGADA quando a pessoa sai (`remover_participante`) ou exclui a conta (cascata), então não há como contar saídas depois.
-- Esta tabela é um CONTADOR DE EVENTOS: só o ministério e o dia. NÃO tem pessoa, papel, nome nem qualquer coluna que identifique alguém
-- (um teste confere isso). Conta a partir da ativação; antes disso não há registro. RLS ligada, sem política e sem permissão: só as funções
-- `relatorio_*` (security definer) a leem.
create table public.saidas_ministerio (
  id            uuid primary key default gen_random_uuid(),
  ministerio_id uuid not null references public.ministerios (id) on delete restrict,
  saiu_em       date not null
);

comment on table public.saidas_ministerio is
  'Contador anônimo de saídas de participantes de um ministério (feature 020): só ministério e dia, sem pessoa.';

create index saidas_ministerio_idx on public.saidas_ministerio (ministerio_id, saiu_em);

alter table public.saidas_ministerio enable row level security;
revoke all on public.saidas_ministerio from public, anon, authenticated;

-- Registra 1 linha por participação apagada. `security definer` porque quem apaga (a função de remover, a cascata da conta) não tem permissão aqui.
create function public.registrar_saida_ministerio()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.saidas_ministerio (ministerio_id, saiu_em) values (old.ministerio_id, public.hoje_sp());
  return old;
end;
$$;

revoke execute on function public.registrar_saida_ministerio() from public, anon, authenticated;

create trigger trg_registrar_saida_ministerio
  after delete on public.participacoes_ministerio
  for each row execute function public.registrar_saida_ministerio();
