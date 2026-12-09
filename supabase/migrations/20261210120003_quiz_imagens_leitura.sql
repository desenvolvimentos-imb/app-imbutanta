-- Quiz com imagens (feature 016): os bytes de UMA imagem em binário puro, para a rota de imagem entregar sem converter para
-- hexadecimal (o PostgREST só entrega bytes crus quando a função devolve o domínio "application/octet-stream", criado na 008).
-- `security invoker` DE PROPÓSITO: roda com a identidade de quem chama, então a RLS de `imagens_quiz` (que herda a de `quizzes`,
-- que herda a de `estudos`) decide. Sem permissão, quiz em rascunho para leitor, estudo arquivado ou em rascunho, imagem de outro
-- estudo, tamanho inválido ou imagem inexistente: nulo, nunca erro, para a resposta não revelar nada (RF-022).
-- Esta função NÃO lê `gabaritos_quiz` e não recebe o id da alternativa correta: nada nela pode servir de pista (RF-023).
create function public.ler_imagem_quiz(p_estudo uuid, p_imagem uuid, p_tamanho text)
returns "application/octet-stream"
language sql
stable
set search_path = public
as $$
  select case p_tamanho when 'leitura' then i.leitura when 'miniatura' then i.miniatura end
    from public.imagens_quiz i
    join public.quizzes q on q.id = i.quiz_id
   where i.id = p_imagem
     and q.estudo_id = p_estudo
     and p_tamanho in ('leitura', 'miniatura');
$$;

revoke all on function public.ler_imagem_quiz(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.ler_imagem_quiz(uuid, uuid, text) to authenticated;
