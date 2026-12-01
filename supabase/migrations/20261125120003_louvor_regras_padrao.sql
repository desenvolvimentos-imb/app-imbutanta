-- Regras padrão do Louvor como DADOS (specs/005-geracao-escalas-louvor, RF-008 a RF-010,
-- research.md decisão 3). O comportamento de cada TIPO de regra é código do motor
-- (src/lib/louvor); aqui ficam só os parâmetros, e NUNCA nomes de pessoas (repositório público).
--
-- As mesmas regras existem como constante em src/lib/louvor/regras-padrao.ts; um teste de
-- integração confere que as duas fontes são iguais (tests/integration/louvor-regras-padrao.test.ts).

-- Cadastra as regras padrão do ministério. Idempotente: não duplica nem altera regra que já existe
-- (quando a edição de regras chegar, uma regra editada continua como está). Interna.
create function public.semear_regras_louvor(p_ministerio uuid)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.regras_ministerio (ministerio_id, codigo, tipo, classificacao, parametros, ordem) values
    (p_ministerio, 'elegibilidade', 'elegibilidade', 'obrigatoria',
     '{"somente_resposta":"disponivel","exigir_participante_ativo":true,"exigir_aptidao":true}', 1),
    (p_ministerio, 'composicao_vocal', 'composicao_sexo', 'obrigatoria',
     '{"vagas":["Ministro de Louvor","Vocal 1","Vocal 2"],"feminino":2,"masculino":1,"funcao_excluida":"Vocal 3"}', 2),
    (p_ministerio, 'vocal3_complementar', 'limite_participacoes', 'obrigatoria',
     '{"escopo":"funcao","funcao":"Vocal 3","maximo_por_mes":1,"nao_ocupa_vagas":["Ministro de Louvor","Vocal 1","Vocal 2"],"completa_composicao":false}', 3),
    (p_ministerio, 'uma_funcao_por_culto', 'excecao_acumulo', 'obrigatoria',
     '{"maximo_vagas_por_culto":1,"conta_uma_participacao":true}', 4),
    (p_ministerio, 'dependencia_pessoas', 'dependencia_pessoas', 'obrigatoria',
     '{"mesmo_culto":true}', 5),
    (p_ministerio, 'limite_mensal', 'limite_participacoes', 'preferencia',
     '{"escopo":"pessoa","preferido":2,"pode_ultrapassar_para":["vaga_principal","audio_minimo"]}', 6),
    (p_ministerio, 'equilibrio', 'prioridade_preenchimento', 'preferencia',
     '{"variante":"equilibrio","funcao_sem_igualar":"Vocal 3"}', 7),
    (p_ministerio, 'audio_duas_pessoas', 'prioridade_preenchimento', 'preferencia',
     '{"variante":"audio","funcao":"Áudio","desejado":2,"minimo":1,"nao_ultrapassar_limite_para_segunda":true}', 8),
    (p_ministerio, 'instrumento_antes_audio', 'prioridade_preenchimento', 'preferencia',
     '{"variante":"instrumento_antes_audio","funcao_audio":"Áudio"}', 9),
    (p_ministerio, 'dependente_no_audio', 'prioridade_preenchimento', 'preferencia',
     '{"variante":"dependente_no_audio","funcao":"Áudio"}', 10),
    (p_ministerio, 'afinidade_familiar', 'afinidade_familiar', 'preferencia',
     '{"mesmo_culto":true}', 11),
    (p_ministerio, 'ordem_de_conflito', 'prioridade_preenchimento', 'obrigatoria',
     '{"variante":"ordem_de_conflito","ordem":["obrigatorias","vagas_principais","audio_minimo","limite_e_equilibrio","audio_segunda_vaga","afinidade_familiar"]}', 12)
  on conflict (ministerio_id, codigo) do nothing;
$$;
revoke execute on function public.semear_regras_louvor(uuid) from public, anon, authenticated;

-- Quando um ministério ATIVO passa a se chamar "Louvor" (criado, renomeado ou reativado), as regras
-- padrão são cadastradas. Assim "o sistema já vem com as regras" sem depender do id do ministério,
-- que é diferente em cada ambiente.
create function public.semear_regras_do_louvor_ao_mudar()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.ativo and public.normalizar_nome_ministerio(new.nome) = 'louvor' then
    perform public.semear_regras_louvor(new.id);
  end if;
  return null;
end;
$$;
revoke execute on function public.semear_regras_do_louvor_ao_mudar() from public, anon, authenticated;

create trigger ministerios_semear_regras_louvor
  after insert or update of nome, ativo on public.ministerios
  for each row execute function public.semear_regras_do_louvor_ao_mudar();

-- O Louvor que já existe no momento desta migração (produção e desenvolvimento) recebe as regras.
select public.semear_regras_louvor(m.id)
  from public.ministerios m
 where m.ativo and public.normalizar_nome_ministerio(m.nome) = 'louvor';

-- Regras ativas do ministério, em ordem. Só gestor (líder ou administrador); os demais recebem
-- `null`, sem revelar nada. O texto em português é montado pelo app (descreverRegra).
create function public.listar_regras(p_ministerio uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.eh_gestor_de(p_ministerio) then
    return null;
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'codigo', r.codigo, 'tipo', r.tipo, 'classificacao', r.classificacao,
             'parametros', r.parametros, 'ordem', r.ordem)
           order by r.ordem, r.codigo)
      from public.regras_ministerio r
     where r.ministerio_id = p_ministerio and r.ativa), '[]'::jsonb);
end;
$$;

-- O chamador é gestor E o ministério tem regras de geração? Usada para mostrar o atalho "Louvor".
create function public.ministerio_tem_geracao(p_ministerio uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null
         and public.eh_gestor_de(p_ministerio)
         and exists (select 1 from public.regras_ministerio r where r.ministerio_id = p_ministerio and r.ativa);
$$;

revoke execute on function public.listar_regras(uuid) from public, anon;
grant execute on function public.listar_regras(uuid) to authenticated;
revoke execute on function public.ministerio_tem_geracao(uuid) from public, anon;
grant execute on function public.ministerio_tem_geracao(uuid) to authenticated;
