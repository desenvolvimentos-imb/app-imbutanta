-- Guia de instalação do app (feature 025): os totais dos últimos 30 dias para o cartão "Instalação do app" de Relatórios. SÓ ADMINISTRADOR
-- (`exigir_acesso_relatorio(null)`: líder, participante, conta pendente ou recusada e visitante recebem `sem_permissao`).
-- Só contagens por sistema e navegador: não há lista de quem instalou, e o equilíbrio das escalas não tem relação com isto.
create function public.relatorio_instalacao_app()
returns table (sistema text, navegador text, evento text, total integer)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public.exigir_acesso_relatorio(null);
  return query
    select c.sistema, c.navegador, c.evento, sum(c.total)::integer
      from public.instalacao_contadores c
     where c.dia >= public.hoje_sp() - 29
     group by c.sistema, c.navegador, c.evento
     order by c.evento, c.sistema, c.navegador;
end;
$$;

revoke execute on function public.relatorio_instalacao_app() from public, anon;
grant execute on function public.relatorio_instalacao_app() to authenticated;
