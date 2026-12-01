-- Geração de escalas do Louvor: acesso (RLS) e auxiliares, aplicados NO BANCO (RF-043, RF-044).
-- Nenhuma das dez tabelas é lida ou escrita direto: o sexo, os grupos, as dependências e as
-- restrições só aparecem por funções que exigem gestor do ministério (líder ou administrador).
-- Sem NENHUMA política: com RLS ligada e sem política, nada passa pela API de tabelas.

alter table public.regras_ministerio enable row level security;
alter table public.sexos_participantes enable row level security;
alter table public.grupos_familiares enable row level security;
alter table public.integrantes_grupo enable row level security;
alter table public.dependencias_pessoas enable row level security;
alter table public.excecoes_acumulo enable row level security;
alter table public.restricoes_mes enable row level security;
alter table public.geracoes_escala enable row level security;
alter table public.limitacoes_geracao enable row level security;
alter table public.excecoes_do_lider enable row level security;

revoke all on public.regras_ministerio from anon, authenticated;
revoke all on public.sexos_participantes from anon, authenticated;
revoke all on public.grupos_familiares from anon, authenticated;
revoke all on public.integrantes_grupo from anon, authenticated;
revoke all on public.dependencias_pessoas from anon, authenticated;
revoke all on public.excecoes_acumulo from anon, authenticated;
revoke all on public.restricoes_mes from anon, authenticated;
revoke all on public.geracoes_escala from anon, authenticated;
revoke all on public.limitacoes_geracao from anon, authenticated;
revoke all on public.excecoes_do_lider from anon, authenticated;

-- O ministério tem regras de geração cadastradas (RF-009)? Só esses usam a geração; outros
-- ministérios recebem geracao_sem_regras. Internas: o app nunca as chama direto.
create function public.exigir_ministerio_com_regras(p_ministerio uuid)
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.regras_ministerio r where r.ministerio_id = p_ministerio and r.ativa
  ) then
    raise exception 'geracao_sem_regras';
  end if;
end;
$$;

-- Impressão digital das escalas do mês NÃO canceladas do ministério. Qualquer escala criada,
-- alterada (inclusive vagas, pois `salvar_vaga` e demais atualizam `atualizada_em`) ou cancelada
-- muda o valor. Serve para detectar que o retrato lido pelo motor ficou velho antes de aplicar a
-- geração (research.md, decisão 5). `p_mes` é qualquer dia do mês.
create function public.versao_das_escalas_do_mes(p_ministerio uuid, p_mes date)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select md5(coalesce(string_agg(
           e.id::text || '|' || e.situacao::text || '|' || e.data::text || '|' || e.horario::text || '|'
             || e.atualizada_em::text,
           ';' order by e.id), ''))
    from public.escalas e
   where e.ministerio_id = p_ministerio
     and e.situacao <> 'cancelada'
     and e.data >= date_trunc('month', p_mes::timestamp)::date
     and e.data < (date_trunc('month', p_mes::timestamp) + interval '1 month')::date;
$$;

revoke execute on function public.exigir_ministerio_com_regras(uuid) from public, anon, authenticated;
revoke execute on function public.versao_das_escalas_do_mes(uuid, date) from public, anon, authenticated;
