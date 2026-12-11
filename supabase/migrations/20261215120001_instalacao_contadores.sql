-- Guia de instalação do app (feature 025): CONTADORES ANÔNIMOS de "guia visto" e "instalação confirmada".
-- A tabela guarda só (dia, sistema, navegador, evento, total): nenhuma pessoa, conta, aparelho, endereço de rede nem texto do navegador.
-- Fechada para todos (RLS ligada, sem política, sem permissão): só a função abaixo escreve e só `relatorio_instalacao_app` lê.
create table public.instalacao_contadores (
  dia date not null,
  sistema text not null check (sistema in ('android','ios','outro')),
  navegador text not null check (navegador in ('chrome','safari','samsung','firefox','edge','opera','embutido','outro')),
  evento text not null check (evento in ('guia_visto','instalacao_confirmada')),
  total integer not null default 0 check (total between 0 and 300),
  primary key (dia, sistema, navegador, evento)
);
alter table public.instalacao_contadores enable row level security;
revoke all on public.instalacao_contadores from public, anon, authenticated;

-- Soma 1 no contador do dia (de Brasília). Só conta aprovada. Valores fora do previsto são recusados. O app envia no máximo um "guia visto" por visita e uma
-- "instalação confirmada" por aparelho; como o servidor NÃO identifica aparelho (privacidade), o teto abaixo limita o estrago de quem tentar inflar:
-- 300 por linha e 2 000 por dia. Acima do teto devolve false (sem erro: a tela nunca mostra falha de contador).
create function public.registrar_evento_instalacao(p_sistema text, p_navegador text, p_evento text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_dia date := public.hoje_sp();
  v_linhas integer;
begin
  if public.papel_aprovado_atual() is null then
    raise exception 'sem_permissao';
  end if;
  if p_sistema is null or p_navegador is null or p_evento is null
     or p_sistema not in ('android','ios','outro')
     or p_navegador not in ('chrome','safari','samsung','firefox','edge','opera','embutido','outro')
     or p_evento not in ('guia_visto','instalacao_confirmada') then
    raise exception 'valor_invalido';
  end if;
  if (select coalesce(sum(c.total), 0) from public.instalacao_contadores c where c.dia = v_dia) >= 2000 then
    return false;
  end if;
  insert into public.instalacao_contadores as c (dia, sistema, navegador, evento, total)
  values (v_dia, p_sistema, p_navegador, p_evento, 1)
  on conflict (dia, sistema, navegador, evento) do update set total = c.total + 1 where c.total < 300;
  get diagnostics v_linhas = row_count;
  return v_linhas > 0;
end;
$$;

revoke execute on function public.registrar_evento_instalacao(text, text, text) from public, anon;
grant execute on function public.registrar_evento_instalacao(text, text, text) to authenticated;
