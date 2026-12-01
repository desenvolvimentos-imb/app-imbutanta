-- Geração de escalas do Louvor: exceções feitas pelo líder e avisos da vaga
-- (specs/005-geracao-escalas-louvor, RF-041, research.md decisão 7, contracts/banco-rpc.md).
-- O AVISO de limite obrigatório é calculado no app (motor TypeScript); aqui só se guarda a marca de
-- que o líder, avisado, continuou. Nenhuma função da 003/004 é alterada.
--
-- Erros: sem_permissao, nao_encontrado, ministerio_inativo, geracao_sem_regras, regra_desconhecida,
--        nao_escalado, escala_cancelada, escala_somente_leitura.

-- Registra (idempotente) que o líder aceitou ultrapassar um limite obrigatório. É só uma MARCA: a
-- conferência rotula a violação como "exceção feita pelo líder" se houver linha aqui; se a violação
-- some, a linha fica inerte. Some junto com a escala (cascata).
create function public.registrar_excecao_lider(p_escala uuid, p_perfil uuid, p_regra text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_escala public.escalas;
begin
  v_escala := public.exigir_gestor_escala(p_escala);
  perform public.exigir_escala_editavel(v_escala);
  perform public.exigir_ministerio_com_regras(v_escala.ministerio_id);
  if p_regra is null or p_regra not in ('vocal3_complementar', 'uma_funcao_por_culto') then
    raise exception 'regra_desconhecida';
  end if;
  if not exists (select 1 from public.vagas_escala v where v.escala_id = p_escala and v.perfil_id = p_perfil) then
    raise exception 'nao_escalado';
  end if;
  insert into public.excecoes_do_lider (ministerio_id, escala_id, perfil_id, regra, criada_por)
  values (v_escala.ministerio_id, p_escala, p_perfil, p_regra, auth.uid())
  on conflict (escala_id, perfil_id, regra) do nothing;
end;
$$;

-- Os avisos que `salvar_vaga` mostraria para esta pessoa e função (outro ministério no mesmo dia, falta
-- de aptidão, sem disponibilidade), SEM gravar nada. Serve para o app mostrar, juntos, os avisos do
-- servidor e o aviso de limite obrigatório antes de o líder confirmar. Só gestor; os demais recebem null.
create function public.avisos_da_vaga(p_escala uuid, p_perfil uuid, p_funcao uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_ministerio uuid;
begin
  if auth.uid() is null then
    return null;
  end if;
  select ministerio_id into v_ministerio from public.escalas where id = p_escala;
  if not found or not public.eh_gestor_de(v_ministerio) then
    return null;
  end if;
  return public.avisos_para_vaga(p_escala, p_perfil, p_funcao);
end;
$$;

revoke execute on function public.registrar_excecao_lider(uuid, uuid, text) from public, anon;
revoke execute on function public.avisos_da_vaga(uuid, uuid, uuid) from public, anon;
grant execute on function public.registrar_excecao_lider(uuid, uuid, text) to authenticated;
grant execute on function public.avisos_da_vaga(uuid, uuid, uuid) to authenticated;
