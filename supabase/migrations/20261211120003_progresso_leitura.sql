-- Progresso dos estudos (feature 017): a visão da lista com a conclusão da própria pessoa e o resumo "X de Y".
-- NÃO copia a regra de quem pode ler: as duas coisas rodam com a identidade de quem consulta (`security_invoker`), então a RLS de
-- `estudos` decide o que existe para a pessoa. Rascunho, arquivado, excluído e estudo exclusivo de ministério que ela deixou
-- simplesmente não aparecem, não contam e nunca mostram o título (RF-014, RF-015, RF-017). A conclusão não é apagada ao sair do
-- ministério, então voltar restaura o progresso.

-- As mesmas colunas de `estudos_leitura` mais `concluido_em` (nulo = não concluído). A RLS de `conclusoes_estudo` (só a dona) vale por baixo;
-- o filtro por `pessoa_id` no join é só para não depender dela e deixar a intenção explícita.
create view public.estudos_com_progresso with (security_invoker = true) as
select l.id,
       l.ministerio_id,
       l.ministerio_nome,
       l.titulo,
       l.titulo_busca,
       l.resumo,
       l.situacao,
       l.publicado_em,
       l.editado_em,
       l.novo,
       l.capa_id,
       l.capa_alt,
       l.gerenciavel,
       c.concluido_em
  from public.estudos_leitura l
  left join public.conclusoes_estudo c on c.estudo_id = l.id and c.pessoa_id = auth.uid();

revoke all on public.estudos_com_progresso from public, anon, authenticated;
grant select on public.estudos_com_progresso to authenticated;

-- {"total": estudos publicados que a pessoa pode ler, "concluidos": quantos ela concluiu}. `concluidos <= total` sempre.
create function public.resumo_progresso()
returns jsonb
language sql
stable
set search_path = public
as $$
  select jsonb_build_object('total', count(*), 'concluidos', count(p.concluido_em))
    from public.estudos_com_progresso p
   where p.situacao = 'publicado';
$$;

revoke execute on function public.resumo_progresso() from public, anon;
grant execute on function public.resumo_progresso() to authenticated;
