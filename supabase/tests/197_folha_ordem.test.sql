-- Feature 032: ordem do culto e pregação: quem grava, quem vê, acesso de quem prega ou é responsável, versão, modelos e cópia.
begin;
create extension if not exists pgtap with schema extensions;
select plan(29);
\ir fixtures/culto_massa.inc

create function pg_temp.salva(p_ator text, p_versao integer, p_pregacao jsonb, p_momentos jsonb) returns text language sql as $$
  select pg_temp.ler(p_ator, format('select public.salvar_folha_culto(%L, %s, %L, %L)::text', pg_temp.oc('EV1'), p_versao, p_pregacao, p_momentos))
$$;
create function pg_temp.folha(p_ator text, p_caminho text) returns text language sql as $$
  select pg_temp.ler(p_ator, format('select coalesce(public.ler_folha_culto(%L) #>> %L, ''nulo'')', pg_temp.oc('EV1'), string_to_array(p_caminho, '.')))
$$;
create function pg_temp.vecu(p_ator text) returns text language sql as $$
  select pg_temp.ler(p_ator, format('select public.pode_ver_culto(%L)::text', pg_temp.oc('EV1')))
$$;

-- Quem grava
select is(pg_temp.salva('LX', 0, '{}', '[]'), 'sem_permissao', 'líder de equipe não monta a ordem');
select is(pg_temp.salva('NM', 0, '{}', '[]'), 'sem_permissao', 'membro não monta a ordem');
select is(pg_temp.ler('LX', format('select coalesce(public.apoio_da_folha(%L)::text, ''nulo'')', pg_temp.oc('EV1'))), 'nulo', 'líder não lê a lista de pessoas');
select is(pg_temp.ler('ANO', format('select public.ler_folha_culto(%L)::text', pg_temp.oc('EV1'))), 'negado_banco', 'visitante não executa');
select is(pg_temp.folha('NM', 'versao'), 'nulo', 'membro que não serve não lê a folha');

-- Administrador monta; NM vira pregador e PX responsável por um momento
select is(pg_temp.vecu('NM'), 'false', 'antes: membro não vê o culto');
select is(pg_temp.salva('ADM', 0, jsonb_build_object('pregador_id', pg_temp.ator('NM'), 'tema', 'Graça', 'texto_base', 'Rm 8.1-4'),
  jsonb_build_array(jsonb_build_object('titulo', 'Adoração', 'duracao_min', 20, 'responsavel_id', pg_temp.ator('PX')),
                    jsonb_build_object('titulo', 'Palavra', 'duracao_min', 40), jsonb_build_object('titulo', 'Avisos', 'responsavel_nome', 'Convidado'))), '1', 'administrador salva');
select is(pg_temp.vecu('NM'), 'true', 'quem prega passa a ver o culto');
select is(pg_temp.vecu('PX'), 'true', 'responsável por momento passa a ver o culto');
select is(pg_temp.folha('NM', 'pregacao.tema'), 'Graça', 'e lê a folha');
select is(pg_temp.folha('NM', 'momentos.2.responsavel'), 'Convidado', 'responsável escrito pelo nome');
select is(pg_temp.ler('NM', 'select public.meu_proximo_culto() #>> ''{funcoes,0,funcao}'''), 'Pregação', 'cartão do Início mostra a pregação');
select is(pg_temp.ler('NM', 'select public.meus_dados() #>> ''{agenda,cultos,0,participacao}'''), 'Pregação', 'entra em Meus dados');

-- Versão e identidade dos momentos
select is(pg_temp.salva('ADM', 0, '{}', '[]'), 'folha_mudou', 'versão antiga é recusada');
reset role;
create temp table t_mom as select id, titulo from public.momentos_culto where ocorrencia_id = pg_temp.oc('EV1');
select is(pg_temp.salva('ADM', 1, '{"pregador_nome":"Pastor visitante"}',
  (select jsonb_agg(jsonb_build_object('id', id, 'titulo', titulo) order by titulo desc) from t_mom where titulo <> 'Avisos')), '2', 'salva de novo, reordenado');
reset role;
select is((select string_agg(titulo, ',' order by ordem) from public.momentos_culto where ocorrencia_id = pg_temp.oc('EV1')), 'Palavra,Adoração', 'ordem nova, sem o que saiu');
select is((select count(*)::integer from public.momentos_culto m join t_mom t using (id)), 2, 'os momentos mantêm o id');
select is(pg_temp.vecu('NM'), 'false', 'quem deixou de pregar deixa de ver');
select is(pg_temp.folha('ADM', 'pregacao.pregador'), 'Pastor visitante', 'pregador sem conta');

-- Dados inválidos
select is(pg_temp.salva('ADM', 2, '{}', '[{"titulo":"A"}]'), 'dados_invalidos', 'título curto demais');
select is(pg_temp.salva('ADM', 2, '{}', '[{"titulo":"Palavra","duracao_min":0}]'), 'dados_invalidos', 'duração zero');
select is(pg_temp.salva('ADM', 2, jsonb_build_object('pregador_id', pg_temp.ator('PEN')), '[]'), 'pessoa_invalida', 'conta pendente não pode pregar');

-- Ministério responsável: organiza, mas só escolhe entre as equipes e os administradores
reset role;
update public.ministerios set organiza_culto = true where id = pg_temp.mi('Y');
select is(pg_temp.salva('PY', 2, jsonb_build_object('pregador_id', pg_temp.ator('PX')), '[{"titulo":"Palavra"}]'), '3', 'participante do responsável monta a ordem');
select is(pg_temp.salva('PY', 3, jsonb_build_object('pregador_id', pg_temp.ator('NM')), '[]'), 'pessoa_invalida', 'mas não escolhe quem está fora das equipes');

-- Modelos e cópia do culto anterior
select is(pg_temp.ler('LX', 'select coalesce(public.listar_modelos_culto()::text, ''nulo'')'), 'nulo', 'líder não lê os modelos');
select ok(pg_temp.ler('ADM', 'select public.salvar_modelo_culto(null, ''Santa Ceia'', ''[{"titulo":"Ceia","duracao_min":15}]'')::text') ~ '^[0-9a-f-]{36}$', 'cria modelo');
select is(pg_temp.ler('ADM', 'select public.salvar_modelo_culto(null, ''santa ceia'', ''[{"titulo":"Ceia"}]'')::text'), 'modelo_duplicado', 'nome repetido');
select is(pg_temp.ler('ADM', format('select public.apoio_da_folha(%L) #>> ''{anteriores,0,itens,0,titulo}''', pg_temp.oc('EV7'))), 'Palavra', 'o culto anterior pode ser copiado');
select ok(pg_temp.ler('ADM', format('select (public.apoio_da_folha(%L) -> ''anteriores'')::text', pg_temp.oc('EV7'))) !~ 'responsavel', 'sem os responsáveis');

select * from finish();
rollback;
