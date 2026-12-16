-- 029 / US2 (RF-001 a RF-009, RF-011): O QUE é gravado, por quem, e o que NÃO é. Mexe nas tabelas como o ator (identidade no JWT, sem trocar o papel do
-- banco, para provar o gatilho e não as permissões de cada tela) e confere o registro. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(35);

\ir fixtures/relatorios_massa.inc

create function pg_temp.id_como(p_ator text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case when p_ator is null then '' else json_build_object('sub', pg_temp.ator(p_ator), 'role', 'authenticated')::text end, true);
end $$;
create function pg_temp.ultimo(p_tipo text) returns public.historico_atividades language sql as $$
  select h from public.historico_atividades h where h.tipo_item = p_tipo order by h.id desc limit 1
$$;
create function pg_temp.total() returns bigint language sql as $$ select count(*) from public.historico_atividades $$;

select ok(pg_temp.relatorios_ok(), 'a massa existe');
set constraints all immediate;

-- Autor, papel da hora e hora do servidor ----------------------------------------------------------------------------------------------------------------
select pg_temp.id_como('ADM');
update public.estudos set titulo = 'Título novo X2' where id = pg_temp.est('X2');
select is((pg_temp.ultimo('estudo')).acao, 'alterou', 'alterar um estudo grava "alterou"');
select is((pg_temp.ultimo('estudo')).autor_id, pg_temp.ator('ADM'), 'o autor é quem estava logado');
select is((pg_temp.ultimo('estudo')).autor_papel, 'administrador', 'o papel da hora do administrador');
select is((pg_temp.ultimo('estudo')).nome_item, 'Título novo X2', 'o nome legível do item é o título');
select is((pg_temp.ultimo('estudo')).ministerio_id, pg_temp.mi('X'), 'o ministério do estudo');
select is((pg_temp.ultimo('estudo')).area, 'estudos', 'a área');
select is((pg_temp.ultimo('estudo')).mudancas -> 0 ->> 'campo', 'titulo', 'o campo que mudou');
select is((pg_temp.ultimo('estudo')).mudancas -> 0 ->> 'depois', 'Título novo X2', 'o valor depois');
select ok(abs(extract(epoch from (now() - (pg_temp.ultimo('estudo')).criado_em))) < 5, 'a hora é a do servidor');

select pg_temp.id_como('LX');
update public.estudos set resumo = 'Resumo curto novo' where id = pg_temp.est('X3');
select is((pg_temp.ultimo('estudo')).autor_papel, 'lider', 'o papel da hora de uma líder');

select pg_temp.id_como(null);
update public.estudos set resumo = 'Outro resumo' where id = pg_temp.est('X3');
select is((pg_temp.ultimo('estudo')).autor_tipo, 'sistema', 'sem pessoa logada o autor é o Sistema');
select is((pg_temp.ultimo('estudo')).autor_id, null, 'e não há id de autor');

-- Só colunas de controle: não é atividade (RF-009) -------------------------------------------------------------------------------------------------------
select pg_temp.id_como('ADM');
select pg_temp.total() as antes \gset
update public.estudos set atualizado_em = now() + interval '1 minute' where id = pg_temp.est('X2');
select is(pg_temp.total(), :antes::bigint, 'mudar só o carimbo de atualização não gera registro');
update public.estudos set titulo = titulo where id = pg_temp.est('X2');
select is(pg_temp.total(), :antes::bigint, 'salvar sem mudar nada não gera registro');

-- Texto longo: "alterou o texto", sem repetir o texto ---------------------------------------------------------------------------------------------------
update public.estudos set resumo = repeat('palavra ', 25) where id = pg_temp.est('X2');
select is((pg_temp.ultimo('estudo')).mudancas -> 0 ->> 'texto', 'true', 'texto longo vira "alterou o texto"');
select ok(position('palavra' in (pg_temp.ultimo('estudo')).mudancas::text) = 0, 'o texto longo não aparece no registro');

-- Situação: publicar e arquivar viram ações próprias ------------------------------------------------------------------------------------------------------
update public.estudos set situacao = 'publicado', publicado_em = now() where id = pg_temp.est('X1');
select is((pg_temp.ultimo('estudo')).acao, 'publicou', 'rascunho para publicado grava "publicou"');
update public.estudos set situacao = 'arquivado' where id = pg_temp.est('X1');
select is((pg_temp.ultimo('estudo')).acao, 'arquivou', 'publicado para arquivado grava "arquivou"');

-- Exclusão guarda o nome; filhas e cascata não viram dezenas de linhas ------------------------------------------------------------------------------------
select pg_temp.total() as antes_exc \gset
delete from public.estudos where id = pg_temp.est('Y2');
select is((pg_temp.ultimo('estudo')).acao, 'excluiu', 'excluir grava "excluiu"');
select ok((pg_temp.ultimo('estudo')).nome_item is not null, 'a exclusão guarda o nome do item');
select is((select count(*) from public.historico_atividades where item_id = pg_temp.est('Y2')::text and acao = 'excluiu'), 1::bigint, 'um único registro para o estudo excluído (cascata não repete)');

-- Filha: editar só os blocos gera UM "alterou o conteúdo" do pai ------------------------------------------------------------------------------------------
-- (cada pedido real é uma transação; aqui o teste inteiro é uma só, então a memória de "já registrado" é zerada à mão)
select set_config('historico.memo', '', true);
update public.blocos_estudo set texto = 'bloco alterado' where estudo_id = pg_temp.est('G2') and tipo = 'texto';
set constraints all immediate;
select is((select count(*) from public.historico_atividades where item_id = pg_temp.est('G2')::text and acao = 'alterou' and mudancas -> 0 ->> 'campo' = 'conteudo'), 1::bigint, 'mudar só o bloco registra o estudo uma vez');
select is((select mudancas -> 0 ->> 'campo' from public.historico_atividades where item_id = pg_temp.est('G2')::text order by id desc limit 1), 'conteudo', 'como "alterou o conteúdo"');

-- Pessoa e escala: o id da pessoa vira "alvo", o nome vem da escala ---------------------------------------------------------------------------------------
update public.vagas_escala set perfil_id = pg_temp.ator('PX') where id = pg_temp.vaga('E3', 1);
select is((pg_temp.ultimo('vaga')).alvo_id, pg_temp.ator('PX'), 'a pessoa escalada é o alvo');
select is((pg_temp.ultimo('vaga')).nome_item, 'Evento E3 28/12/2026', 'o nome é o da escala, com a data em dd/mm/aaaa');
select is((pg_temp.ultimo('vaga')).mudancas -> 0 ->> 'pessoa', 'true', 'o campo da pessoa é marcado como pessoa (nome lido na consulta)');
select ok(position('Pessoa' in (pg_temp.ultimo('vaga')).mudancas::text) = 0, 'o registro não copia o nome de ninguém');

-- Sensíveis: nunca o valor, nem antes nem depois ---------------------------------------------------------------------------------------------------------
insert into public.dados_pessoais (perfil_id, sexo, telefone_e164, telefone_pais) values (pg_temp.ator('PX'), 'feminino', '+5511987654321', 'BR')
  on conflict (perfil_id) do update set sexo = excluded.sexo, telefone_e164 = excluded.telefone_e164, telefone_pais = excluded.telefone_pais;
update public.dados_pessoais set telefone_e164 = '+5511912345678' where perfil_id = pg_temp.ator('PX');
select ok(position('5511' in (select string_agg(mudancas::text, '') from public.historico_atividades where tipo_item = 'dados_conta')) = 0, 'nenhum telefone aparece no histórico');
select ok(position('feminino' in (select string_agg(mudancas::text, '') from public.historico_atividades where tipo_item = 'dados_conta')) = 0, 'nem o sexo');
select is((pg_temp.ultimo('dados_conta')).mudancas -> 0 ->> 'oculto', 'true', 'aparece só que o dado foi alterado');
update public.perfis set nome = 'Outro Nome Fictício' where id = pg_temp.ator('PX');
select ok(position('Outro Nome' in (select string_agg(mudancas::text, '') from public.historico_atividades where tipo_item = 'conta')) = 0, 'o nome da pessoa também não vai ao histórico');

-- O que o app promete manter privado NÃO é registrado ----------------------------------------------------------------------------------------------------
select pg_temp.total() as antes_priv \gset
insert into public.conclusoes_estudo (estudo_id, pessoa_id) values (pg_temp.est('G2'), pg_temp.ator('LY'));
select is(pg_temp.total(), :antes_priv::bigint, 'concluir um estudo não gera registro');

-- Falha ao registrar: a ação desfaz e a pessoa vê o erro (RF-007) ------------------------------------------------------------------------------------------
alter table public.historico_atividades add constraint teste_bloqueio check (tipo_item <> 'estudo') not valid;
select throws_ok($$ update public.estudos set resumo = 'não deve valer' where id = pg_temp.est('X2') $$, 'P0001', 'historico_falhou', 'sem poder registrar, a ação falha com a mensagem do contrato');
select isnt((select resumo from public.estudos where id = pg_temp.est('X2')), 'não deve valer', 'e o estudo continua como estava');
alter table public.historico_atividades drop constraint teste_bloqueio;

select * from finish();
rollback;
