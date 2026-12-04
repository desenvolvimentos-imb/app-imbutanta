-- Estudos: PUBLICAR (rascunho → publicado). As outras mudanças de estado vêm na migração 05.
-- Contrato: specs/010-estudos-texto-video-fotos/contracts/banco-rpc.md (Estados).

-- Publica um RASCUNHO. Precisa de ao menos um bloco e, se for de ministério, que ele esteja ativo. Grava `publicado_em`
-- só se ainda não houver (despublicar e publicar de novo mantém a data da primeira publicação). `editado_em` não muda.
-- Devolve a linha SEM `criado_por` (autoria não sai do banco para ninguém).
create function public.publicar_estudo(p_id uuid)
returns public.estudos
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estudo public.estudos;
begin
  v_estudo := public.exigir_gestor_estudo(p_id);
  if v_estudo.situacao <> 'rascunho' then
    raise exception 'transicao_invalida';
  end if;
  if not exists (select 1 from public.blocos_estudo b where b.estudo_id = p_id) then
    raise exception 'estudo_sem_blocos';
  end if;
  perform public.exigir_ministerio_ativo_para_publicar(v_estudo.ministerio_id);
  update public.estudos
     set situacao = 'publicado', publicado_em = coalesce(publicado_em, public.agora_sp())
   where id = p_id
  returning * into v_estudo;
  v_estudo.criado_por := null;
  return v_estudo;
end;
$$;

revoke execute on function public.publicar_estudo(uuid) from public, anon;
grant execute on function public.publicar_estudo(uuid) to authenticated;
