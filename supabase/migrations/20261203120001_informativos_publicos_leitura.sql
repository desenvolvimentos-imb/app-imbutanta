-- Página pública de informativos (feature 008): a LEITURA do visitante (quem não fez login).
--
-- Decisão central (ADR 0015): o visitante NÃO recebe permissão em tabela nenhuma. Ele só consegue
-- EXECUTAR duas funções (a imagem vem na migração seguinte), e cada função devolve apenas as colunas
-- certas dos informativos que a regra "público" aceita. Assim, "a regra de acesso sem login é a mais
-- restrita possível e não abre leitura geral nas tabelas existentes" vale por construção: se alguém
-- esquecer um filtro numa tela, o banco continua sem entregar nada além disso.
-- Contrato: specs/008-pagina-publica-informativos/contracts/banco-rpc.md.

-- A regra única de "informativo público": geral (sem ministério) E marcado como público E publicado e
-- dentro da validade. A validade vale até o FIM do dia em São Paulo e vence sozinha, sem tarefa agendada,
-- porque `situacao_efetiva_informativo` compara com a data de hoje a cada consulta.
-- Valor nulo em qualquer entrada resulta em FALSO (nunca em erro e nunca em verdadeiro).
-- Função INTERNA: ninguém de fora a executa (as funções públicas, abaixo, a chamam por dentro).
create function public.informativo_esta_publico(
  p_ministerio uuid,
  p_publico boolean,
  p_situacao public.situacao_informativo,
  p_validade date
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    p_ministerio is null
    and p_publico
    and public.situacao_efetiva_informativo(p_situacao, p_validade) = 'publicado',
    false);
$$;

-- Índice parcial: só as linhas que PODEM ser públicas, já na ordem da lista (fixados primeiro, depois a
-- publicação mais recente). A validade não entra no índice (muda com o tempo); é filtrada na consulta.
create index informativos_publicos_idx
  on public.informativos (fixado desc, publicado_em desc, id)
  where ministerio_id is null and publico and situacao = 'publicado';

-- A LISTA pública. Colunas mínimas: nada de ministério, situação, validade, fixado, marcação "público"
-- ou autor. O trecho vem com até 400 caracteres (o corte final e a retirada da formatação são da tela).
-- Limite: nulo vira 10; menor que 1 vira 1; acima de 101 vira 101 (o app pede um a mais que a página para
-- saber se há mais; o teto impede que quem chama a API direto leve a tabela inteira).
create function public.listar_informativos_publicos(p_limite integer default 10)
returns table (
  id uuid,
  titulo text,
  trecho text,
  publicado_em timestamptz,
  imagem_alt text,
  imagem_versao timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select i.id,
         i.titulo,
         left(i.texto, 400),
         i.publicado_em,
         i.imagem_alt,
         i.imagem_versao
    from public.informativos i
   where public.informativo_esta_publico(i.ministerio_id, i.publico, i.situacao, i.validade)
   order by i.fixado desc, i.publicado_em desc, i.id asc
   limit least(greatest(coalesce(p_limite, 10), 1), 101);
$$;

-- A LEITURA de um informativo. Zero linhas quando o id é nulo, não existe OU não é público: "não existe" e
-- "não é público" são indistinguíveis de propósito (a tela mostra a mesma mensagem nos dois casos).
create function public.ler_informativo_publico(p_id uuid)
returns table (
  id uuid,
  titulo text,
  texto text,
  publicado_em timestamptz,
  editado_em timestamptz,
  imagem_alt text,
  imagem_versao timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select i.id,
         i.titulo,
         i.texto,
         i.publicado_em,
         i.editado_em,
         i.imagem_alt,
         i.imagem_versao
    from public.informativos i
   where i.id = p_id
     and public.informativo_esta_publico(i.ministerio_id, i.publico, i.situacao, i.validade);
$$;

-- Permissões. O Supabase concede EXECUTE a `public`, `anon` e `authenticated` em toda função nova; por isso
-- primeiro se revoga tudo e depois se concede só o que a regra pede (a pegadinha que o teste 095 vigia).
revoke all on function public.informativo_esta_publico(uuid, boolean, public.situacao_informativo, date)
  from public, anon, authenticated;
revoke all on function public.listar_informativos_publicos(integer) from public, anon, authenticated;
revoke all on function public.ler_informativo_publico(uuid) from public, anon, authenticated;

-- Visitante E membro logado executam as duas (o dado é o mesmo, público para qualquer pessoa).
-- A função interna da regra não recebe NENHUM grant.
grant execute on function public.listar_informativos_publicos(integer) to anon, authenticated;
grant execute on function public.ler_informativo_publico(uuid) to anon, authenticated;
