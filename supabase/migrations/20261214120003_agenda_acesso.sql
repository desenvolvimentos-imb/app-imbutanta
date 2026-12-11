-- Feature 024: quem VÊ e quem GERE eventos, as políticas de leitura, a visão da agenda e as funções de leitura com nomes.
-- Contrato: specs/024-agenda-da-igreja/contracts/banco-rpc.md §1 e §2; matriz: contracts/matriz-permissoes.md.

-- Quem pode LER um evento (regra única, usada pela política da tabela, pela visão e pelas funções):
--   * conta não aprovada (pendente, recusada, acesso removido) ou sem login: ninguém;
--   * administrador aprovado: tudo;
--   * "só liderança": quem lidera ao menos um ministério ativo;
--   * demais: qualquer conta aprovada (de qualquer ministério).
create function public.pode_ver_evento(p_ministerio uuid, p_so_lideranca boolean)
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
      when p_so_lideranca then exists (select 1 from public.ministerios_que_lidero())
      else true
    end,
    false);
$$;

-- Quem pode GERIR (criar, editar, cancelar, excluir, ver nomes de presença): administrador aprovado, ou líder válido do ministério do evento.
-- "Igreja toda" (ministério nulo) só o administrador. Ministério desativado deixa de ter líder válido (`eh_lider_de`), então a gestão passa à administração.
create function public.pode_gerir_evento(p_ministerio uuid)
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

revoke execute on function public.pode_ver_evento(uuid, boolean) from public, anon;
revoke execute on function public.pode_gerir_evento(uuid) from public, anon;
grant execute on function public.pode_ver_evento(uuid, boolean) to authenticated;
grant execute on function public.pode_gerir_evento(uuid) to authenticated;

create policy eventos_ler on public.eventos
  for select to authenticated
  using (public.pode_ver_evento(ministerio_id, so_lideranca));

-- A ocorrência segue o evento: quem não vê o evento não vê a ocorrência (a subconsulta passa pela política de `eventos`).
create policy ocorrencias_evento_ler on public.ocorrencias_evento
  for select to authenticated
  using (exists (select 1 from public.eventos e where e.id = evento_id));

-- Permissão por coluna: `criado_por` não é lido por ninguém direto (autoria de ato de gestão). Reações e presenças NÃO têm leitura direta:
-- a pessoa lê pelas funções abaixo (e pelos "Meus dados").
grant select (id, ministerio_id, titulo, tipo, local, link, descricao, so_lideranca, permite_reacoes, pede_presenca, repeticao, primeira_data, repete_ate,
              versao, criado_em, atualizado_em, editado_em) on public.eventos to authenticated;
grant select on public.ocorrencias_evento to authenticated;

-- O que lista, mês, cartão do início e "Gerenciar" consultam. `security_invoker = true`: a RLS vale por baixo, com a identidade de quem consulta.
-- Sem `criado_por` e sem nome de pessoa.
create view public.agenda_leitura with (security_invoker = true) as
select o.id as ocorrencia_id,
       e.id as evento_id,
       e.titulo,
       e.tipo,
       e.ministerio_id,
       public.nome_do_ministerio(e.ministerio_id) as ministerio_nome,
       coalesce(o.local, e.local) as local,
       e.link,
       e.descricao,
       o.data,
       o.hora_inicio,
       o.hora_fim,
       o.dia_inteiro,
       o.cancelada,
       e.repeticao,
       e.repete_ate,
       e.so_lideranca,
       e.permite_reacoes,
       e.pede_presenca,
       e.editado_em,
       e.versao
  from public.ocorrencias_evento o
  join public.eventos e on e.id = o.evento_id;

revoke all on public.agenda_leitura from public, anon, authenticated;
grant select on public.agenda_leitura to authenticated;

-- Totais de reações e quem reagiu. Devolve NADA (como se não existisse) a quem não vê o evento. Os nomes vêm de `perfis` aqui dentro:
-- a pessoa não lê `perfis` de outras, mas todos que veem o evento veem quem reagiu (decisão do produto, spec RF-018).
create function public.reacoes_da_ocorrencia(p_ocorrencia uuid)
returns table (emoji public.emoji_reacao, total integer, minha boolean, nomes text[])
language sql
stable
security definer
set search_path = public
as $$
  select r.emoji,
         count(*)::integer,
         coalesce(bool_or(r.perfil_id = auth.uid()), false),
         array_agg(p.nome order by r.criado_em, p.nome)
    from public.reacoes_evento r
    join public.perfis p on p.id = r.perfil_id
    join public.ocorrencias_evento o on o.id = r.ocorrencia_id
    join public.eventos e on e.id = o.evento_id
   where r.ocorrencia_id = p_ocorrencia
     and public.pode_ver_evento(e.ministerio_id, e.so_lideranca)
   group by r.emoji;
$$;

-- Totais de presença para quem vê o evento; os NOMES só para quem gere o evento (`pode_gerir_evento`).
create function public.presencas_da_ocorrencia(p_ocorrencia uuid)
returns table (resposta public.resposta_presenca, total integer, minha boolean, nomes text[])
language sql
stable
security definer
set search_path = public
as $$
  select r.resposta,
         count(*)::integer,
         coalesce(bool_or(r.perfil_id = auth.uid()), false),
         case when public.pode_gerir_evento(e.ministerio_id)
              then array_agg(p.nome order by r.criado_em, p.nome)
              else '{}'::text[] end
    from public.presencas_evento r
    join public.perfis p on p.id = r.perfil_id
    join public.ocorrencias_evento o on o.id = r.ocorrencia_id
    join public.eventos e on e.id = o.evento_id
   where r.ocorrencia_id = p_ocorrencia
     and public.pode_ver_evento(e.ministerio_id, e.so_lideranca)
   group by r.resposta, e.ministerio_id;
$$;

revoke execute on function public.reacoes_da_ocorrencia(uuid) from public, anon;
revoke execute on function public.presencas_da_ocorrencia(uuid) from public, anon;
grant execute on function public.reacoes_da_ocorrencia(uuid) to authenticated;
grant execute on function public.presencas_da_ocorrencia(uuid) to authenticated;
