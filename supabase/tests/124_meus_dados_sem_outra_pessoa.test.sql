-- Feature 014, T005: dados que citam OUTRA pessoa saem sem identificá-la (RF-005 e RF-010; contrato banco-rpc.md §4, cenários 3 e 4).
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

\ir fixtures/meus_dados_massa.inc

-- Pedido de troca entre PX e LX: cada um vê só o seu lado ------------------------------------------------------------------------------------
select is(pg_temp.md('PX') #>> '{escalas,trocas,0,lado}', 'pediu', 'PX vê que pediu a troca');
select is(pg_temp.md('LX') #>> '{escalas,trocas,0,lado}', 'foi_indicada', 'LX vê que foi indicado');
select is(jsonb_array_length(pg_temp.md('PX') #> '{escalas,trocas}'), 1, 'PX tem 1 troca');
select is(jsonb_array_length(pg_temp.md('ADM') #> '{escalas,trocas}'), 0, 'quem não é parte do pedido não o vê');

-- Varredura do texto inteiro: nem o nome nem o id da outra pessoa aparecem ------------------------------------------------------------------
select ok(position('Ator LX' in (pg_temp.md('PX'))::text) = 0, 'a resposta de PX não contém o nome de LX');
select ok(position(pg_temp.ator('LX')::text in (pg_temp.md('PX'))::text) = 0, 'a resposta de PX não contém o id de LX');
select ok(position('Ator PX' in (pg_temp.md('LX'))::text) = 0, 'a resposta de LX não contém o nome de PX');
select ok(position(pg_temp.ator('PX')::text in (pg_temp.md('LX'))::text) = 0, 'a resposta de LX não contém o id de PX');

-- Resposta de disponibilidade preenchida por um líder: diz SE, nunca QUEM ----------------------------------------------------------------------
select is((pg_temp.md('PX') #>> '{disponibilidade,respostas,0,preenchida_por_lider}')::boolean, true, 'PX vê que um líder preencheu a resposta');
select ok((pg_temp.md('PX'))::text !~ '"preenchida_por"', 'a chave preenchida_por não sai');

-- Nenhuma coluna de autoria ou decisão de outra pessoa sai ----------------------------------------------------------------------------------
select ok((pg_temp.md('PX'))::text !~ '"(decidido_por|adicionado_por|criada_por|criado_por|solicitante_id|indicada_id|perfil_id|pessoa_id)"',
          'nenhum campo de autoria ou de pessoa sai (PX)');
select ok((pg_temp.md('LX'))::text !~ '"(decidido_por|adicionado_por|criada_por|criado_por|solicitante_id|indicada_id|perfil_id|pessoa_id)"',
          'nenhum campo de autoria ou de pessoa sai (LX)');

select * from finish();
rollback;
