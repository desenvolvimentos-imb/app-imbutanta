-- Feature 015: leitura dos avisos (contratos banco-rpc.md §2). A lista e a contagem do sino são leitura direta de `avisos` sob a política de linha;
-- aqui ficam só as duas ações que ESCREVEM: abrir um aviso (marca como lido) e marcar todos como lidos. Nenhuma tem parâmetro "de quem": a pessoa é `auth.uid()`.
-- Aviso de outra pessoa ou de ministério de que a pessoa saiu se comporta como inexistente (nulo), nunca revela que existe.

create function public.abrir_aviso(p_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id   uuid := auth.uid();
  v_link text;
begin
  if v_id is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;

  select a.link into v_link
    from public.avisos a
   where a.id = p_id
     and a.perfil_id = v_id
     and (a.ministerio_id is null or public.eh_participante_de(a.ministerio_id));
  if not found then
    return null;
  end if;

  -- Só a PRIMEIRA leitura grava a data (RF-048: guarda se foi lido e quando, nada mais).
  update public.avisos set lido_em = now() where id = p_id and lido_em is null;
  return v_link;
end;
$$;

-- Marca o que o sino conta (não lido e não resolvido) e que a pessoa ainda pode ver. Devolve quantos marcou.
create function public.marcar_todos_avisos_lidos()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid := auth.uid();
  v_qtd integer;
begin
  if v_id is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;

  update public.avisos a
     set lido_em = now()
   where a.perfil_id = v_id
     and a.lido_em is null
     and a.resolvido_em is null
     and (a.ministerio_id is null or public.eh_participante_de(a.ministerio_id));
  get diagnostics v_qtd = row_count;
  return v_qtd;
end;
$$;

revoke execute on function public.abrir_aviso(uuid) from public, anon;
revoke execute on function public.marcar_todos_avisos_lidos() from public, anon;
grant execute on function public.abrir_aviso(uuid) to authenticated;
grant execute on function public.marcar_todos_avisos_lidos() to authenticated;
