-- Estudos: ao DESATIVAR um ministério, os estudos PUBLICADOS dele passam a arquivados (como os informativos, na migração
-- 20261202120007). Aqui é um GATILHO, e não mais uma cópia de `desativar_ministerio` (já reescrita três vezes, risco R8): a
-- função continua como está e o arquivamento acontece na MESMA transação da desativação, venha ela da função ou de um
-- UPDATE direto. Rascunhos e arquivados ficam como estão. Reativar o ministério NÃO republica nada: só `desarquivar_estudo`.
-- Contrato: specs/010-estudos-texto-video-fotos/contracts/banco-rpc.md (efeito da desativação).
create function public.estudos_ao_desativar_ministerio()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.estudos
     set situacao = 'arquivado'
   where ministerio_id = new.id
     and situacao = 'publicado';
  return null;
end;
$$;

-- Interna: só o gatilho a chama (a função não recebe nem devolve nada que alguém possa usar).
revoke all on function public.estudos_ao_desativar_ministerio() from public, anon, authenticated;

create trigger estudos_ao_desativar_ministerio
  after update of ativo on public.ministerios
  for each row
  when (old.ativo is true and new.ativo is false)
  execute function public.estudos_ao_desativar_ministerio();
