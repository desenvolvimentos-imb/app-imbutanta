-- Feature 030 (B-02, T065): decisão de consentimento da pessoa para guardar marcações, posição de leitura e versão padrão.
-- Tabela FECHADA: a pessoa só chega a ela por estas funções (todas usam auth.uid(); nenhuma recebe "de quem"). Uma linha por pessoa
-- com a decisão ATUAL; a data e a versão do texto do aviso acompanham a decisão. Ninguém além da própria pessoa lê (nem liderança,
-- nem administração). NÃO entra no histórico de atividades (dado sensível; ADR 0039/0040).
-- ATENÇÃO: escrita sem banco local disponível; os testes pgTAP de `supabase/tests/184_biblia_consentimento.test.sql` AINDA NÃO FORAM EXECUTADOS.
create table public.biblia_consentimentos (
  perfil_id       uuid primary key references public.perfis (id) on delete cascade,
  decisao         text not null check (decisao in ('aceito', 'recusado', 'retirado')),
  versao_do_aviso integer not null check (versao_do_aviso >= 1),
  decidido_em     timestamptz not null default now()
);
alter table public.biblia_consentimentos enable row level security;
revoke all on public.biblia_consentimentos from anon, authenticated;

-- Grava aceite/recusa/retirada. "retirado" só existe depois de uma decisão anterior.
create function public.biblia_decidir_consentimento(p_decisao text, p_versao integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid := auth.uid();
begin
  if v_id is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;
  if p_decisao is null or p_decisao not in ('aceito', 'recusado', 'retirado') or p_versao is null or p_versao < 1 then
    raise exception 'decisao_invalida';
  end if;
  if p_decisao = 'retirado' and not exists (select 1 from public.biblia_consentimentos where perfil_id = v_id) then
    raise exception 'sem_decisao_anterior';
  end if;
  insert into public.biblia_consentimentos (perfil_id, decisao, versao_do_aviso, decidido_em)
  values (v_id, p_decisao, p_versao, now())
  on conflict (perfil_id) do update
     set decisao = excluded.decisao, versao_do_aviso = excluded.versao_do_aviso, decidido_em = excluded.decidido_em;
  return jsonb_build_object('decisao', p_decisao, 'versao_do_aviso', p_versao);
end;
$$;

-- Lê a decisão da própria pessoa (null = ainda não decidiu).
create function public.biblia_ler_consentimento()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object('decisao', decisao, 'versao_do_aviso', versao_do_aviso, 'em', to_char(decidido_em at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'))
    from public.biblia_consentimentos where perfil_id = auth.uid();
$$;

-- Porta para as RPCs de gravação pessoal (T010, T066): true só com aceite ATIVO da versão atual do aviso. Também vale no banco.
create function public.biblia_aceite_ativo(p_versao integer)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select decisao = 'aceito' and versao_do_aviso = p_versao from public.biblia_consentimentos where perfil_id = auth.uid()), false);
$$;

revoke execute on function public.biblia_decidir_consentimento(text, integer) from public, anon;
revoke execute on function public.biblia_ler_consentimento() from public, anon;
revoke execute on function public.biblia_aceite_ativo(integer) from public, anon;
grant execute on function public.biblia_decidir_consentimento(text, integer) to authenticated;
grant execute on function public.biblia_ler_consentimento() to authenticated;
grant execute on function public.biblia_aceite_ativo(integer) to authenticated;
