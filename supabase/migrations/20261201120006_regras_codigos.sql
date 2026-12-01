-- Regras editáveis do Louvor (specs/006-regras-editaveis-louvor): os códigos de regra já usados.
-- Um código nunca é reaproveitado no ministério (ele liga a regra à sua história e é citado em limitações e
-- exceções do líder). A importação de arquivo precisa saber quais códigos já existiram em QUALQUER versão
-- (publicada, em edição ou restaurada) para recusar um código novo que repita um antigo.
create function public.ler_codigos_regras(p_ministerio uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.eh_gestor_de(p_ministerio) then
    return null;
  end if;
  perform public.exigir_ministerio_com_regras(p_ministerio);
  return coalesce((select jsonb_agg(c order by c) from (select distinct codigo as c from public.regras_ministerio where ministerio_id = p_ministerio) t), '[]'::jsonb);
end;
$$;

revoke execute on function public.ler_codigos_regras(uuid) from public, anon;
grant execute on function public.ler_codigos_regras(uuid) to authenticated;
