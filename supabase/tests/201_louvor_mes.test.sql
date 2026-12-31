-- 037: o mês do Louvor numa tela só. Quem vê o quê em `escalas_do_mes`; só culto conta no mês; publicar tudo de uma vez; regra que vale ao salvar.
begin;
create extension if not exists pgtap with schema extensions;
select plan(29);
\ir fixtures/culto_massa.inc

reset role;
select public.semear_regras_louvor(pg_temp.mi('X'));
update public.ministerios set serve_no_culto = true, cuida_das_musicas = true where id = pg_temp.mi('X');
insert into public.funcoes_ministerio (id, ministerio_id, nome) values ('00000000-0000-0000-0000-00000201f001', pg_temp.mi('X'), 'Ministro de Louvor');
insert into public.escalas (id, ministerio_id, evento, data, horario, situacao, ocorrencia_id) values
  ('00000000-0000-0000-0000-00000201e001', pg_temp.mi('X'), 'Evento EV1', '2026-12-20', '19:00', 'rascunho', pg_temp.oc('EV1')),
  ('00000000-0000-0000-0000-00000201e002', pg_temp.mi('X'), 'Culto da tarde', '2026-12-22', '16:00', 'rascunho', null),
  ('00000000-0000-0000-0000-00000201e003', pg_temp.mi('X'), 'Ensaio geral do culto', '2026-12-22', '20:00', 'rascunho', null),
  ('00000000-0000-0000-0000-00000201e004', pg_temp.mi('X'), 'Vigilia', '2026-12-23', '20:00', 'rascunho', null),
  ('00000000-0000-0000-0000-00000201e005', pg_temp.mi('X'), 'Reuniao', '2026-12-24', '20:00', 'publicada', null),
  ('00000000-0000-0000-0000-00000201e006', pg_temp.mi('X'), 'Culto passado', '2026-12-06', '19:00', 'rascunho', null);
insert into public.vagas_escala (escala_id, funcao_id, rotulo, perfil_id, ordem) values
  ('00000000-0000-0000-0000-00000201e001', pg_temp.fx(), 'Vaga A', pg_temp.ator('LX'), 1),
  ('00000000-0000-0000-0000-00000201e001', pg_temp.fx(), 'Vaga B', null, 2),
  ('00000000-0000-0000-0000-00000201e002', pg_temp.fx(), 'Vaga A', pg_temp.ator('LX'), 1),
  ('00000000-0000-0000-0000-00000201e004', '00000000-0000-0000-0000-00000201f001', 'Ministro de Louvor', pg_temp.ator('LX'), 1);

-- ===== O que é escala de culto =====
select ok(public.escala_e_de_culto('00000000-0000-0000-0000-00000201e001'), 'ligada a um culto da agenda');
select ok(public.escala_e_de_culto('00000000-0000-0000-0000-00000201e002'), 'sem agenda, mas com "culto" no nome');
select ok(not public.escala_e_de_culto('00000000-0000-0000-0000-00000201e003'), 'ensaio nunca é culto, mesmo citando o culto');
select ok(public.escala_e_de_culto('00000000-0000-0000-0000-00000201e004'), 'outro nome, com ministro de louvor');
select ok(not public.escala_e_de_culto('00000000-0000-0000-0000-00000201e005'), 'reunião não é culto');

-- ===== Quem vê o quê =====
create function pg_temp.mes(p_ator text, p_expr text) returns text language sql as $$
  select pg_temp.ler(p_ator, format('select (%s)::text from (select public.escalas_do_mes(%L, ''2026-12-15'') as m) x', p_expr, pg_temp.mi('X')))
$$;
select is(pg_temp.mes('LX', 'jsonb_array_length(m -> ''escalas'')'), '6', 'quem lidera vê rascunhos e publicadas do mês');
select is(pg_temp.mes('LX', 'm ->> ''tem_geracao'''), 'true', 'e o app sabe que o ministério monta por regras');
select is(pg_temp.mes('LX', 'm #>> ''{escalas,1,vagas,0,rotulo}'''), 'Vaga A', 'vagas na ordem da montagem');
select is(pg_temp.mes('LX', 'm #>> ''{escalas,1,musicas,quantas}'''), '0', 'culto da agenda traz as músicas');
select is(pg_temp.mes('LX', 'm #> ''{escalas,2,musicas}'''), 'null', 'escala fora da agenda não tem músicas');
select is(pg_temp.mes('LX', 'm #>> ''{escalas,1,ve_folha}'''), 'true', 'quem lidera abre a folha do culto');
select is(pg_temp.mes('LX', 'm #>> ''{escalas,2,ve_folha}'''), 'false', 'sem culto na agenda não há folha');
select ok(pg_temp.mes('LX', 'm -> ''cultos_sem_escala''') like '%2026-12-15%', 'culto da agenda sem escala aparece para quem lidera');
select ok(pg_temp.mes('LX', 'm -> ''cultos_sem_escala''') not like '%2026-12-20%', 'o que já tem escala, não');
select ok(pg_temp.mes('LX', 'm -> ''cultos_sem_escala''') not like '%2026-12-19%', 'nem o cancelado');
select is(pg_temp.mes('PX', 'jsonb_array_length(m -> ''escalas'')'), '1', 'quem participa vê só a publicada');
select is(pg_temp.mes('PX', 'm -> ''cultos_sem_escala'''), '[]', 'e nenhuma pendência de quem monta');
select is(coalesce(pg_temp.mes('LY', 'm'), ''), '', 'quem é de outro ministério não vê nada');

-- ===== Só culto conta para o gerador =====
select is(pg_temp.ler('LX', format('select string_agg(e ->> ''data'', '','' order by e ->> ''data'') from jsonb_array_elements(public.ler_dados_louvor(%L, ''2026-12-01'') -> ''escalas'') e where not (e ->> ''de_culto'')::boolean', pg_temp.mi('X'))),
          '2026-12-22,2026-12-24', 'o retrato diz quais escalas não são de culto');

-- ===== Publicar o mês =====
select ok(pg_temp.exec('PX', format('select public.publicar_mes(%L, ''2026-12-01'')', pg_temp.mi('X'))) not like 'ok:%', 'quem participa não publica');
select is(pg_temp.exec('LX', format('select public.publicar_mes(%L, ''2026-12-01'')', pg_temp.mi('X'))), 'ok:3', 'publica os rascunhos de culto de hoje em diante');
reset role;
select is((select string_agg(id::text, ',' order by id) from public.escalas where ministerio_id = pg_temp.mi('X') and situacao = 'rascunho'),
          '00000000-0000-0000-0000-00000201e003,00000000-0000-0000-0000-00000201e006', 'o ensaio e o culto que já passou continuam rascunho');

-- ===== Regra que vale ao salvar =====
create function pg_temp.aplica(p_ator text, p_numero int, p_preferido int) returns text language sql as $$
  select pg_temp.exec(p_ator, format('select public.aplicar_regra(%L, %s, ''limite_mensal'', ''limite_participacoes'', ''limite_mensal'', ''preferencia'', %L::jsonb, true) ->> ''numero''',
    pg_temp.mi('X'), p_numero, jsonb_build_object('escopo', 'pessoa', 'preferido', p_preferido, 'pode_ultrapassar_para', '[]'::jsonb)))
$$;
create function pg_temp.preferido() returns text language sql as $$
  select parametros ->> 'preferido' from public.regras_ministerio where versao_id = public.versao_vigente_id(pg_temp.mi('X')) and codigo = 'limite_mensal'
$$;
select is(pg_temp.aplica('LX', 1, 3), 'ok:2', 'salvar uma regra já publica a versão 2');
reset role;
select is(pg_temp.preferido(), '3', 'e ela já vale');
select ok(pg_temp.aplica('LX', 1, 4) like '%versao_editada%', 'quem estava com a tela antiga é avisado, sem gravar');
select ok(pg_temp.aplica('PX', 2, 4) not like 'ok:%', 'quem participa não muda regra');
reset role;
-- Uma edição deixada aberta pela tela antiga nunca valeu: é descartada, sem travar o salvamento.
do $$ begin perform pg_temp.exec('LX', format('select public.criar_edicao(%L)', pg_temp.mi('X'))); end $$;
select is(pg_temp.aplica('LX', 2, 1), 'ok:3', 'edição antiga aberta não atrapalha');
select is(pg_temp.exec('LX', format('select public.voltar_regras(%L, 1) ->> ''numero''', pg_temp.mi('X'))), 'ok:4', 'voltar cria uma versão nova');
reset role;
select is(pg_temp.preferido(), '2', 'com as regras da versão escolhida');

select * from finish();
rollback;
