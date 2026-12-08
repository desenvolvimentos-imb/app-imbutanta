-- Feature 014, T004: `meus_dados()` devolve SÓ os dados de quem chama, para qualquer ator e qualquer situação de conta (contrato banco-rpc.md §1 e §4).
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

\ir fixtures/meus_dados_massa.inc

select ok(pg_temp.massa_md_ok(), 'a massa de teste foi criada');

-- Cada ator recebe os PRÓPRIOS dados --------------------------------------------------------------------------------------------------------
select is(pg_temp.md('PX') #>> '{conta,nome}', 'Ator PX', 'PX recebe o próprio nome');
select is(pg_temp.md('LX') #>> '{conta,nome}', 'Ator LX', 'LX recebe o próprio nome');
select is(pg_temp.md('ADM') #>> '{conta,nome}', 'Ator ADM', 'o administrador recebe só o próprio nome');
select is(pg_temp.md('PX') #>> '{conta,telefone_pais}', 'PT', 'PX recebe o telefone dele (internacional)');
select is(jsonb_array_length(pg_temp.md('PX') #> '{escalas,vagas}'), 1, 'PX tem 1 vaga (a dele)');
select is(jsonb_array_length(pg_temp.md('LX') #> '{escalas,vagas}'), 1, 'LX tem 1 vaga (a dele)');
select is(jsonb_array_length(pg_temp.md('PX') #> '{quiz,tentativas}'), 1, 'PX vê a própria tentativa de quiz');
select is(jsonb_array_length(pg_temp.md('LX') #> '{quiz,tentativas}'), 0, 'LX não recebe a tentativa de quiz de PX');

-- Administrador e líder NÃO recebem nada de outra pessoa ------------------------------------------------------------------------------------
select is(jsonb_array_length(pg_temp.md('ADM') #> '{escalas,vagas}'), 0, 'o administrador não recebe as vagas de PX');
select is(jsonb_array_length(pg_temp.md('ADM') #> '{disponibilidade,respostas}'), 0, 'o administrador não recebe as respostas de PX');
select is(jsonb_array_length(pg_temp.md('LX') #> '{disponibilidade,observacoes}'), 0, 'o líder não recebe as observações de PX');

-- Conteúdos criados: só os do autor ---------------------------------------------------------------------------------------------------------
select is(jsonb_array_length(pg_temp.md('LX') #> '{conteudos,informativos}'), 1, 'LX vê o informativo que criou');
select is(jsonb_array_length(pg_temp.md('PX') #> '{conteudos,informativos}'), 0, 'PX não vê o informativo de LX');

-- A situação da conta não importa -----------------------------------------------------------------------------------------------------------
select is(pg_temp.md('PEN') #>> '{conta,situacao}', 'pendente', 'conta pendente recebe os próprios dados');
select is(pg_temp.md('REC') #>> '{conta,situacao}', 'acesso_removido', 'conta sem acesso recebe os próprios dados');

-- Não existe parâmetro de pessoa: pedir os dados de outra pessoa não é possível ------------------------------------------------------------
select pg_temp.como('ADM');
select throws_ok(format($q$select public.meus_dados(p_pessoa => %L)$q$, pg_temp.ator('PX')), '42883', null, 'a função não aceita parâmetro de pessoa');

-- Sem login ---------------------------------------------------------------------------------------------------------------------------------
select pg_temp.como('ANO');
select throws_ok('select public.meus_dados()', '42501', null, 'visitante (anon) não pode executar a função');
-- Token de "authenticated" sem identidade (sub) também é recusado, com o código de não autenticado.
reset role;
select set_config('request.jwt.claims', '{"role": "authenticated"}', true);
set local role authenticated;
select throws_ok('select public.meus_dados()', '28000', 'nao_autenticado', 'sem identidade no token: nao_autenticado');
select * from finish();
rollback;
