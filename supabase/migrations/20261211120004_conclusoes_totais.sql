-- Totais de conclusão para quem GERENCIA o estudo (feature 017, RF-018 a RF-021). Sem nomes, sem datas, sem ids, sem lista.
-- Mesmo desenho do `resumo_quiz`: com poucas pessoas com acesso devolve SÓ {"suficiente": false} (nenhum número), para que ninguém seja
-- identificado por dedução. NÃO é `stable` de propósito: `exigir_gestor_estudo` trava a linha do estudo (erro 25006 em transação de leitura).

-- O limiar: abaixo disso nenhum total aparece. `src/lib/progresso/limites.ts` repete o número e um teste confere os dois lados.
create function public.limiar_totais_conclusao()
returns integer
language sql
immutable
as $$ select 5 $$;

revoke execute on function public.limiar_totais_conclusao() from public, anon;
grant execute on function public.limiar_totais_conclusao() to authenticated;

-- "Com acesso": contas aprovadas que podem ler o estudo (geral: todas; de ministério: participantes aprovados e administradores aprovados).
-- "Concluíram": entre ESSAS pessoas (quem deixou o ministério mantém a conclusão guardada, mas não entra aqui), logo nunca passa de "com acesso".
create function public.totais_conclusao_estudo(p_estudo uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estudo public.estudos := public.exigir_gestor_estudo(p_estudo);
  v_com_acesso integer;
  v_concluiram integer;
begin
  select count(*), count(c.pessoa_id)
    into v_com_acesso, v_concluiram
    from public.perfis p
    left join public.conclusoes_estudo c on c.estudo_id = v_estudo.id and c.pessoa_id = p.id
   where p.situacao = 'aprovado'
     and (v_estudo.ministerio_id is null
          or p.papel = 'administrador'
          or exists (select 1 from public.participacoes_ministerio pm
                      where pm.ministerio_id = v_estudo.ministerio_id and pm.perfil_id = p.id));
  if v_com_acesso < public.limiar_totais_conclusao() then
    return jsonb_build_object('suficiente', false);
  end if;
  return jsonb_build_object('suficiente', true, 'concluiram', v_concluiram, 'com_acesso', v_com_acesso);
end;
$$;

revoke execute on function public.totais_conclusao_estudo(uuid) from public, anon;
grant execute on function public.totais_conclusao_estudo(uuid) to authenticated;
