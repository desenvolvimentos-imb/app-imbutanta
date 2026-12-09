-- Relatórios para a liderança (feature 020): a PORTA de acesso e a validação do período. Toda função `relatorio_*` começa por elas.
-- Quem pode: o administrador (qualquer ministério ativo e a visão geral) e o líder VÁLIDO do ministério (`eh_lider_de` já exige conta aprovada
-- e ministério ativo, e lê do banco a cada chamada: perder a liderança ou desativar o ministério vale na hora).
-- Participante comum, líder de outro ministério e ministério inexistente recebem o MESMO erro (`sem_permissao`), para o relatório não revelar o que existe.
-- O administrador é avisado de que o ministério não existe ou está desativado (`nao_encontrado`).
create function public.exigir_acesso_relatorio(p_ministerio uuid)
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'sem_permissao';
  end if;
  if public.eh_administrador_aprovado() then
    if p_ministerio is not null
       and not exists (select 1 from public.ministerios m where m.id = p_ministerio and m.ativo) then
      raise exception 'nao_encontrado';
    end if;
    return;
  end if;
  -- visão geral (ministério nulo) é só do administrador
  if p_ministerio is null or not public.eh_lider_de(p_ministerio) then
    raise exception 'sem_permissao';
  end if;
end;
$$;

-- O período do relatório: datas preenchidas, em ordem e com no máximo 12 meses (366 dias). Repetido aqui para valer também em chamada direta à API.
create function public.validar_periodo_relatorio(p_de date, p_ate date)
returns void
language plpgsql
immutable
set search_path = public
as $$
begin
  if p_de is null or p_ate is null or p_de > p_ate or p_ate - p_de > 366 then
    raise exception 'periodo_invalido';
  end if;
end;
$$;

revoke execute on function public.exigir_acesso_relatorio(uuid) from public, anon, authenticated;
revoke execute on function public.validar_periodo_relatorio(date, date) from public, anon, authenticated;
