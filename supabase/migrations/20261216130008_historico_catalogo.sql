-- Feature 029: catálogo para o teste de cobertura do histórico (`tests/integration/historico-cobertura.test.ts`). Devolve, por tabela do esquema `public`, os gatilhos do
-- histórico ligados a ela. Só o `service_role` (o teste) chama; não expõe dado nenhum, só nomes de tabelas e de gatilhos.
create function public.historico_catalogo()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object('nome', c.relname, 'gatilhos', coalesce(g.nomes, '[]'::jsonb)) order by c.relname), '[]'::jsonb)
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public'
    left join lateral (
      select jsonb_agg(t.tgname order by t.tgname) nomes
        from pg_trigger t
       where t.tgrelid = c.oid and not t.tgisinternal and t.tgname like 'historico\_%') g on true
   where c.relkind = 'r';
$$;

revoke execute on function public.historico_catalogo() from public, anon, authenticated;
grant execute on function public.historico_catalogo() to service_role;
