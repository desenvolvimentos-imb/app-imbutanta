-- Trilhas de estudo (feature 019): as LEITURAS. Todas `security_invoker`: a RLS de `trilhas`, `passos_trilha`, `estudos` e `conclusoes_estudo` vale com
-- a identidade de quem consulta. NÃO copiam a regra de quem pode ler: estudo em rascunho, arquivado ou de ministério que a pessoa deixou some sozinho,
-- sem nunca mostrar o título (RF-019, RF-021); sair e voltar do ministério restaura o progresso porque nada é apagado. Nenhuma lê blocos ou texto.

-- Trilhas com o progresso da PRÓPRIA pessoa: `disponiveis` (passos cujo estudo está publicado) e `concluidos` (desses, os que ela concluiu).
create view public.trilhas_leitura with (security_invoker = true) as
select t.id,
       t.ministerio_id,
       t.nome,
       t.descricao,
       t.situacao,
       t.comece_por_aqui,
       t.versao,
       t.atualizada_em,
       (select count(*) from public.passos_trilha p
          join public.estudos_leitura e on e.id = p.estudo_id
         where p.trilha_id = t.id and e.situacao = 'publicado')::integer as disponiveis,
       (select count(*) from public.passos_trilha p
          join public.estudos_leitura e on e.id = p.estudo_id
          join public.conclusoes_estudo c on c.estudo_id = e.id and c.pessoa_id = auth.uid()
         where p.trilha_id = t.id and e.situacao = 'publicado')::integer as concluidos,
       public.pode_gerir_estudo(t.ministerio_id) as gerenciavel
  from public.trilhas t;

-- Passos disponíveis (estudo publicado e legível) com título e a conclusão da própria pessoa.
create view public.passos_trilha_leitura with (security_invoker = true) as
select p.trilha_id,
       p.estudo_id,
       p.posicao,
       p.observacao,
       e.titulo,
       c.concluido_em
  from public.passos_trilha p
  join public.estudos_leitura e on e.id = p.estudo_id
  left join public.conclusoes_estudo c on c.estudo_id = p.estudo_id and c.pessoa_id = auth.uid()
 where e.situacao = 'publicado';

-- Para quem GERENCIA: todos os passos, com a situação do estudo. Se o estudo não é legível por quem consulta (por exemplo, um líder de ministério e um
-- estudo da igreja que voltou a rascunho), o passo continua na lista, sem título e como "indisponivel", para a edição não o perder em silêncio.
create view public.passos_trilha_gestao with (security_invoker = true) as
select p.trilha_id,
       p.estudo_id,
       p.posicao,
       p.observacao,
       coalesce(e.titulo, 'Estudo indisponível') as titulo,
       coalesce(e.situacao::text, 'indisponivel') as situacao_estudo
  from public.passos_trilha p
  left join public.estudos_leitura e on e.id = p.estudo_id;

-- Trilhas publicadas que a pessoa lê e que contêm o estudo, com a posição ENTRE OS PASSOS DISPONÍVEIS ("passo 3 de 6") e o próximo passo.
create function public.trilhas_do_estudo(p_estudo uuid)
returns table (trilha_id uuid, nome text, posicao integer, disponiveis integer, proximo_id uuid, proximo_titulo text)
language sql
stable
set search_path = public
as $$
  with disp as (
    select t.id as trilha_id, t.nome, p.estudo_id,
           row_number() over (partition by t.id order by p.posicao) as ordem,
           count(*) over (partition by t.id) as total,
           lead(p.estudo_id) over (partition by t.id order by p.posicao) as proximo_id,
           lead(e.titulo) over (partition by t.id order by p.posicao) as proximo_titulo
      from public.trilhas t
      join public.passos_trilha p on p.trilha_id = t.id
      join public.estudos_leitura e on e.id = p.estudo_id
     where t.situacao = 'publicado'
       and e.situacao = 'publicado'
       and t.id in (select x.trilha_id from public.passos_trilha x where x.estudo_id = p_estudo)
  )
  select d.trilha_id, d.nome, d.ordem::integer, d.total::integer, d.proximo_id, d.proximo_titulo
    from disp d
   where d.estudo_id = p_estudo
   order by d.nome, d.trilha_id;
$$;

revoke all on public.trilhas_leitura from public, anon, authenticated;
revoke all on public.passos_trilha_leitura from public, anon, authenticated;
revoke all on public.passos_trilha_gestao from public, anon, authenticated;
grant select on public.trilhas_leitura to authenticated;
grant select on public.passos_trilha_leitura to authenticated;
grant select on public.passos_trilha_gestao to authenticated;
revoke execute on function public.trilhas_do_estudo(uuid) from public, anon;
grant execute on function public.trilhas_do_estudo(uuid) to authenticated;
