-- Estudos: acesso de LEITURA por linha (RLS), permissão por coluna, a visão dos leitores e a leitura binária
-- das imagens. Mesma regra por linha dos informativos (007), com uma função única, `pode_ler_estudo`, usada pela
-- política de `estudos`; blocos e imagens herdam a política por `exists` sobre `estudos` e a visão dos leitores
-- herda por `security_invoker`, então não existe segundo caminho com regra própria.
-- Matriz completa e testes: specs/010-estudos-texto-video-fotos/contracts/matriz-permissoes.md (testes 097 e 103).

-- Quem pode LER um estudo (regra única, decisão 1 do research):
--   * conta não aprovada (pendente, recusada, acesso removido) ou sem login: ninguém lê nada, mesmo que conste
--     como participante ou líder de ministério;
--   * administrador aprovado: lê tudo, inclusive rascunhos;
--   * RASCUNHO: só o líder válido do ministério (os gerais só o administrador);
--   * publicado ou arquivado: geral, qualquer conta aprovada; de ministério, quem participa dele (líder também
--     participa) mesmo que o ministério tenha sido desativado.
-- Lê o banco a cada chamada: entrar, sair ou mudar de papel vale na hora.
create function public.pode_ler_estudo(p_ministerio uuid, p_situacao public.situacao_estudo)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    case
      when public.papel_aprovado_atual() is null then false
      when public.papel_aprovado_atual() = 'administrador' then true
      when p_situacao = 'rascunho' then p_ministerio is not null and public.eh_lider_de(p_ministerio)
      when p_ministerio is null then true
      else public.eh_participante_de(p_ministerio)
    end,
    false);
$$;

-- Quem pode GERIR (criar, editar, publicar, arquivar, excluir) estudos de um escopo: administrador aprovado, ou
-- líder válido do ministério (o geral, `p_ministerio` nulo, só o administrador).
create function public.pode_gerir_estudo(p_ministerio uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    public.papel_aprovado_atual() = 'administrador'
    or (p_ministerio is not null and public.eh_lider_de(p_ministerio)),
    false);
$$;

-- "Novo": publicado há 7 dias ou menos, contando pelo dia de São Paulo (não o de UTC). `security definer`
-- porque `hoje_sp()` não é executável por ninguém de fora.
create function public.estudo_novo(p_publicado_em timestamptz)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_publicado_em is not null
         and public.hoje_sp() - (p_publicado_em at time zone 'America/Sao_Paulo')::date <= 7;
$$;

revoke execute on function public.pode_ler_estudo(uuid, public.situacao_estudo) from public, anon;
revoke execute on function public.pode_gerir_estudo(uuid) from public, anon;
revoke execute on function public.estudo_novo(timestamptz) from public, anon;
grant execute on function public.pode_ler_estudo(uuid, public.situacao_estudo) to authenticated;
grant execute on function public.pode_gerir_estudo(uuid) to authenticated;
grant execute on function public.estudo_novo(timestamptz) to authenticated;

-- Políticas de leitura. Ninguém escreve direto: sem política de insert/update/delete e sem permissão de tabela
-- para isso (só as funções `security definer` da escrita, nas migrações seguintes).
create policy estudos_ler on public.estudos
  for select to authenticated
  using (public.pode_ler_estudo(ministerio_id, situacao));

-- Bloco e imagem seguem a linha: quem não vê o estudo não vê bloco nem imagem. A subconsulta passa pela
-- política de `estudos` (a RLS vale também dentro da política).
create policy blocos_estudo_ler on public.blocos_estudo
  for select to authenticated
  using (exists (select 1 from public.estudos e where e.id = estudo_id));

create policy imagens_estudo_ler on public.imagens_estudo
  for select to authenticated
  using (exists (select 1 from public.estudos e where e.id = estudo_id));

-- Permissão por coluna: leitores NÃO recebem `criado_por` (nem o administrador direto na tabela). O visitante
-- (`anon`) não recebe nada. As listas e páginas pedem colunas explícitas; os bytes das imagens só saem pela
-- função `ler_imagem_estudo` (mais abaixo), nunca por uma lista.
grant select (
  id, ministerio_id, titulo, titulo_busca, resumo, situacao, publicado_em, editado_em, capa_id, capa_alt,
  criado_em, atualizado_em
) on public.estudos to authenticated;
grant select on public.blocos_estudo to authenticated;
grant select on public.imagens_estudo to authenticated;

-- O que os leitores consultam. `security_invoker = true`: a RLS de `estudos` vale por baixo, com a identidade
-- de quem consulta (sem isso a visão rodaria como dono e mostraria tudo). Não tem `criado_por`.
create view public.estudos_leitura with (security_invoker = true) as
select e.id,
       e.ministerio_id,
       public.nome_do_ministerio(e.ministerio_id) as ministerio_nome,
       e.titulo,
       e.titulo_busca,
       e.resumo,
       e.situacao,
       e.publicado_em,
       e.editado_em,
       public.estudo_novo(e.publicado_em) as novo,
       e.capa_id,
       e.capa_alt,
       public.pode_gerir_estudo(e.ministerio_id) as gerenciavel
  from public.estudos e;

revoke all on public.estudos_leitura from public, anon, authenticated;
grant select on public.estudos_leitura to authenticated;

-- Bytes de UMA imagem (capa, foto ou pré-visualização) em binário puro, para a rota de imagem entregar sem
-- converter para hexadecimal (metade do tráfego; spike T004). `security invoker` DE PROPÓSITO: roda com a
-- identidade de quem chama, então a RLS de `imagens_estudo` (que herda a de `estudos`) decide. Sem permissão,
-- estudo inexistente, imagem de outro estudo, tamanho inválido ou foto sem miniatura: nulo, nunca erro, para
-- a resposta não revelar nada. O PostgREST só entrega bytes crus (`Accept: application/octet-stream`) quando a
-- função devolve o domínio "application/octet-stream" (criado na 008).
create function public.ler_imagem_estudo(p_estudo uuid, p_imagem uuid, p_tamanho text)
returns "application/octet-stream"
language sql
stable
set search_path = public
as $$
  select case p_tamanho when 'leitura' then i.leitura when 'miniatura' then i.miniatura end
    from public.imagens_estudo i
   where i.id = p_imagem
     and i.estudo_id = p_estudo
     and p_tamanho in ('leitura', 'miniatura');
$$;

revoke all on function public.ler_imagem_estudo(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.ler_imagem_estudo(uuid, uuid, text) to authenticated;
