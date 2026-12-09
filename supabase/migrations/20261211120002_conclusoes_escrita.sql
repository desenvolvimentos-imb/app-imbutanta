-- Conclusão dos estudos (feature 017): marcar, desmarcar e limpar. Todas usam SÓ `auth.uid()` (ninguém age pela conta de outra pessoa).
-- Contrato: specs/017-conclusao-progresso-estudos/contracts/banco-rpc.md.

-- Marca o estudo como concluído. Só estudo PUBLICADO que a pessoa pode ler; estudo inexistente, em rascunho, arquivado ou de outro
-- ministério dão o MESMO erro, para a resposta não revelar que o estudo existe (RF-007). Repetir não duplica e mantém a primeira data.
create function public.marcar_conclusao_estudo(p_estudo uuid)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid := auth.uid();
  v_estudo public.estudos;
  v_em timestamptz;
begin
  if v_id is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;

  select * into v_estudo from public.estudos where id = p_estudo;
  if not found
     or v_estudo.situacao <> 'publicado'
     or not public.pode_ler_estudo(v_estudo.ministerio_id, v_estudo.situacao) then
    raise exception 'estudo_indisponivel';
  end if;

  insert into public.conclusoes_estudo (estudo_id, pessoa_id) values (p_estudo, v_id)
    on conflict (estudo_id, pessoa_id) do nothing;
  select concluido_em into v_em from public.conclusoes_estudo where estudo_id = p_estudo and pessoa_id = v_id;
  return v_em;
end;
$$;

-- Desmarca a conclusão DA PRÓPRIA pessoa. Vale mesmo com o estudo arquivado ou depois de sair do ministério (é um dado dela).
create function public.desmarcar_conclusao_estudo(p_estudo uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;
  delete from public.conclusoes_estudo where estudo_id = p_estudo and pessoa_id = auth.uid();
end;
$$;

-- "Limpar meu progresso": apaga todas as conclusões da própria pessoa e devolve quantas eram.
create function public.limpar_meu_progresso()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_n integer;
begin
  if auth.uid() is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;
  delete from public.conclusoes_estudo where pessoa_id = auth.uid();
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

revoke execute on function public.marcar_conclusao_estudo(uuid) from public, anon;
revoke execute on function public.desmarcar_conclusao_estudo(uuid) from public, anon;
revoke execute on function public.limpar_meu_progresso() from public, anon;
grant execute on function public.marcar_conclusao_estudo(uuid) to authenticated;
grant execute on function public.desmarcar_conclusao_estudo(uuid) to authenticated;
grant execute on function public.limpar_meu_progresso() to authenticated;
