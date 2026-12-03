-- Página pública de informativos (feature 008): a IMAGEM do informativo público.
-- A tabela `imagens_informativo` segue sem nenhuma permissão para o visitante: ele só executa esta função,
-- que devolve os bytes SOMENTE quando o informativo dono da imagem é público pela mesma regra única
-- (`informativo_esta_publico`). Informativo não público, inexistente, sem imagem ou tamanho inválido: nulo
-- (nunca erro), para a resposta não revelar nada. Só leitura; nada é registrado sobre quem chama.

-- O PostgREST só entrega os bytes "crus" (com `Accept: application/octet-stream`) quando a função devolve um
-- domínio com esse nome; com `bytea` puro a resposta é recusada (406). O domínio é só um apelido de `bytea`.
create domain "application/octet-stream" as bytea;

create function public.ler_imagem_informativo_publica(p_id uuid, p_tamanho text)
returns "application/octet-stream"
language sql
stable
security definer
set search_path = public
as $$
  select case p_tamanho when 'leitura' then m.leitura when 'miniatura' then m.miniatura end
    from public.informativos i
    join public.imagens_informativo m on m.informativo_id = i.id
   where i.id = p_id
     and p_tamanho in ('leitura', 'miniatura')
     and public.informativo_esta_publico(i.ministerio_id, i.publico, i.situacao, i.validade);
$$;

-- Mesmas permissões das outras funções públicas: revoga o padrão do Supabase e concede só o necessário.
revoke all on function public.ler_imagem_informativo_publica(uuid, text) from public, anon, authenticated;
grant execute on function public.ler_imagem_informativo_publica(uuid, text) to anon, authenticated;
