-- Informativos: acesso de LEITURA por linha (RLS), permissão por coluna e a visão dos leitores.
-- É a primeira tabela do projeto em que a mesma tabela mostra linhas diferentes a pessoas diferentes
-- (geral x ministério, líder x participante). A regra mora numa função só, `pode_ler_informativo`,
-- usada pela política da tabela; a visão dos leitores herda a política (`security_invoker`), então
-- não existe um segundo caminho com regra própria.
-- Matriz completa e testes: specs/007-informativos-igreja-ministerios/contracts/matriz-permissoes.md.

-- Quem pode LER um informativo (regra única, decisão 1 do research):
--   * conta não aprovada (pendente, recusada, acesso removido) ou sem login: ninguém lê nada, mesmo
--     que conste como participante ou líder de ministério;
--   * administrador aprovado: lê tudo, inclusive rascunhos;
--   * RASCUNHO: só o líder válido do ministério (os gerais só o administrador);
--   * publicado ou arquivado: geral, qualquer conta aprovada; de ministério, quem participa dele
--     (líder também participa) mesmo que o ministério tenha sido desativado.
-- Lê o banco a cada chamada: entrar, sair ou mudar de papel vale na hora (RF-033).
create function public.pode_ler_informativo(p_ministerio uuid, p_situacao public.situacao_informativo)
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

-- Quem pode GERIR (criar, editar, publicar, arquivar, excluir) informativos de um escopo:
-- administrador aprovado, ou líder válido do ministério (o geral, `p_ministerio` nulo, só o administrador).
create function public.pode_gerir_informativo(p_ministerio uuid)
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

-- Situação que a pessoa enxerga: publicado com validade vencida vale como arquivado, sem tarefa agendada
-- (a validade vale até o FIM do dia, em São Paulo). `security definer` porque `hoje_sp()` não é
-- executável por ninguém de fora (não existe gancho para "mudar o relógio").
create function public.situacao_efetiva_informativo(p_situacao public.situacao_informativo, p_validade date)
returns public.situacao_informativo
language sql
stable
security definer
set search_path = public
as $$
  select case when p_situacao = 'publicado' and p_validade is not null and p_validade < public.hoje_sp()
              then 'arquivado'::public.situacao_informativo
              else p_situacao end;
$$;

-- "Novo": publicado há 7 dias ou menos, contando pelo dia de São Paulo (não o de UTC).
create function public.informativo_novo(p_publicado_em timestamptz)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_publicado_em is not null
         and public.hoje_sp() - (p_publicado_em at time zone 'America/Sao_Paulo')::date <= 7;
$$;

-- Só o nome do ministério. A RLS de `ministerios` esconde ministério desativado de quem não é
-- administrador, e o "Arquivados" precisa do nome dele; nome de ministério não é dado pessoal.
create function public.nome_do_ministerio(p_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select nome from public.ministerios where id = p_id;
$$;

revoke execute on function public.pode_ler_informativo(uuid, public.situacao_informativo) from public, anon;
revoke execute on function public.pode_gerir_informativo(uuid) from public, anon;
revoke execute on function public.situacao_efetiva_informativo(public.situacao_informativo, date) from public, anon;
revoke execute on function public.informativo_novo(timestamptz) from public, anon;
revoke execute on function public.nome_do_ministerio(uuid) from public, anon;
grant execute on function public.pode_ler_informativo(uuid, public.situacao_informativo) to authenticated;
grant execute on function public.pode_gerir_informativo(uuid) to authenticated;
grant execute on function public.situacao_efetiva_informativo(public.situacao_informativo, date) to authenticated;
grant execute on function public.informativo_novo(timestamptz) to authenticated;
grant execute on function public.nome_do_ministerio(uuid) to authenticated;

-- Políticas de leitura. Ninguém escreve direto: sem política de insert/update/delete e sem permissão de
-- tabela para isso (só as funções `security definer` da escrita).
create policy informativos_ler on public.informativos
  for select to authenticated
  using (public.pode_ler_informativo(ministerio_id, situacao));

-- A imagem segue a linha: quem não vê o informativo não vê a imagem. A subconsulta passa pela política
-- de `informativos` (a RLS vale também dentro da política).
create policy imagens_informativo_ler on public.imagens_informativo
  for select to authenticated
  using (exists (select 1 from public.informativos i where i.id = informativo_id));

-- Permissão por coluna: leitores NÃO recebem `publico` nem `criado_por` (nem o administrador direto na
-- tabela: ele os lê pelas funções de gestão). O visitante (`anon`) não recebe nada.
grant select (
  id, ministerio_id, titulo, texto, situacao, fixado, validade, publicado_em, editado_em,
  imagem_alt, imagem_versao, criado_em, atualizado_em
) on public.informativos to authenticated;
grant select on public.imagens_informativo to authenticated;

-- O que os leitores consultam. `security_invoker = true`: a RLS de `informativos` vale por baixo, com a
-- identidade de quem consulta (sem isso a visão rodaria como dono e mostraria tudo). Não tem `publico`
-- nem `criado_por`. O trecho tem até 400 caracteres; o corte final (~160) é do app.
create view public.informativos_leitura with (security_invoker = true) as
select i.id,
       i.ministerio_id,
       public.nome_do_ministerio(i.ministerio_id) as ministerio_nome,
       i.titulo,
       i.texto,
       left(i.texto, 400) as trecho,
       i.situacao,
       public.situacao_efetiva_informativo(i.situacao, i.validade) as situacao_efetiva,
       i.fixado,
       i.validade,
       i.publicado_em,
       i.editado_em,
       public.informativo_novo(i.publicado_em) as novo,
       i.imagem_alt,
       i.imagem_versao
  from public.informativos i;

revoke all on public.informativos_leitura from public, anon, authenticated;
grant select on public.informativos_leitura to authenticated;
