-- Feature 030 (T071, ADR 0042): leitura de UM capítulo da tabela privada `biblia_versiculos`, só para pessoa autenticada.
--   * `biblia_versiculos` segue sem SELECT direto para anon/authenticated; esta função (SECURITY DEFINER) é a única porta de leitura.
--   * Autentica por `auth.uid()` (anônimo recebe 42501 pelos grants e, por garantia, `nao_autenticado`); qualquer situação de conta autenticada lê.
--   * Um capítulo por chamada; versão/livro/capítulo precisam existir na estrutura da revisão PUBLICADA do catálogo (sem versão publicada, nada é devolvido).
--     Sem listagem, sem inventário (não há função que liste versões ou capítulos disponíveis aqui; o catálogo estrutural já é público e sem texto).
--   * Não é dado pessoal e não depende de consentimento. Sem log, gatilho ou telemetria do que foi lido. Resposta pessoal por chamada: o app a serve sem cache compartilhado.
create function public.biblia_ler_capitulo(p_versao text, p_livro text, p_capitulo integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_cat public.biblia_catalogos%rowtype;
  v_unidades jsonb;
begin
  if auth.uid() is null then
    raise exception 'nao_autenticado' using errcode = '28000';
  end if;
  if p_versao is null or p_livro is null or p_capitulo is null
     or p_versao !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(p_versao) > 60
     or p_livro !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(p_livro) > 40
     or p_capitulo not between 1 and 999 then
    raise exception 'referencia_invalida';
  end if;

  select * into v_cat from public.biblia_catalogos where versao = p_versao and publicada;
  if not found then
    raise exception 'versao_indisponivel';
  end if;
  if not jsonb_path_exists(v_cat.estrutura, '$.livros[*] ? (@.livro == $livro).capitulos[*] ? (@.capitulo == $cap)',
                           jsonb_build_object('livro', p_livro, 'cap', p_capitulo)) then
    raise exception 'referencia_invalida';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('numero', v.numero, 'texto', v.texto) order by v.numero), '[]'::jsonb)
    into v_unidades
    from public.biblia_versiculos v
   where v.versao = v_cat.versao and v.revisao = v_cat.revisao and v.livro = p_livro and v.capitulo = p_capitulo;
  if jsonb_array_length(v_unidades) = 0 then
    raise exception 'versao_indisponivel';   -- catálogo publicado sem texto importado: não finge capítulo vazio
  end if;

  return jsonb_build_object('versao', v_cat.versao, 'revisao', v_cat.revisao, 'livro', p_livro, 'capitulo', p_capitulo,
                            'atribuicao', v_cat.atribuicao, 'unidades', v_unidades);
end;
$$;

revoke execute on function public.biblia_ler_capitulo(text, text, integer) from public, anon, service_role;
grant execute on function public.biblia_ler_capitulo(text, text, integer) to authenticated;
