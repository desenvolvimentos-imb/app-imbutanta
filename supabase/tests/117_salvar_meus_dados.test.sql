-- T010 (feature 013): `salvar_meus_dados` e `ver_meus_dados`. Uma transação, sempre sobre a PRÓPRIA pessoa: nome, sexo e telefone válidos gravam; qualquer
-- falha desfaz TUDO (nada parcial, princípio III); telefone vazio é recusado; confirmação de idade só é exigida de conta pendente. Só dados fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

\ir fixtures/perfil_matriz.inc

-- Roda a chamada como o ator e devolve 'mensagem|detalhe' do erro (ou 'ok'). Sempre desfaz (sub-bloco), então não altera a massa.
create function pg_temp.tenta_detalhe(p_ator text, p_comando text) returns text language plpgsql as $$
declare v_msg text; v_det text; v_est text;
begin
  perform pg_temp.como(p_ator);
  begin
    execute p_comando;
    raise exception 'ok_desfazer';
  exception when others then
    get stacked diagnostics v_det = pg_exception_detail;
    v_msg := sqlerrm; v_est := sqlstate;
  end;
  reset role;
  if v_msg = 'ok_desfazer' then return 'ok'; end if;
  return case when v_est = '42501' then 'negado_banco' else v_msg || '|' || coalesce(v_det, '') end;
end $$;

-- Sem sessão e anon ---------------------------------------------------------------------------------------------------------------------------
select throws_ok($$ select public.salvar_meus_dados('Fulana de Tal', 'feminino', '+5511956732628', 'BR', false) $$, 'P0001', 'sem_permissao', 'sem sessão: sem_permissao');
select is(pg_temp.tenta_detalhe('ANO', $$select public.salvar_meus_dados('Fulana de Tal', 'feminino', '+5511956732628', 'BR', false)$$), 'negado_banco', 'anon: sem execute');

-- Validações (cada uma recusa e não grava) --------------------------------------------------------------------------------------------------
select is(pg_temp.tenta_detalhe('NM', $$select public.salvar_meus_dados('A', 'feminino', '+5511956732628', 'BR', false)$$), 'nome_invalido|', 'nome curto: nome_invalido');
select is(pg_temp.tenta_detalhe('NM', $$select public.salvar_meus_dados(repeat('a', 101), 'feminino', '+5511956732628', 'BR', false)$$), 'nome_invalido|', 'nome com mais de 100 caracteres: nome_invalido');
select is(pg_temp.tenta_detalhe('NM', $$select public.salvar_meus_dados('Fulana de Tal', null, '+5511956732628', 'BR', false)$$), 'sexo_invalido|', 'sexo nulo: sexo_invalido');
select is(pg_temp.tenta_detalhe('NM', $$select public.salvar_meus_dados('Fulana de Tal', 'feminino', '', 'BR', false)$$), 'telefone_invalido|vazio', 'telefone vazio: telefone_invalido (vazio) - S7');
select is(pg_temp.tenta_detalhe('NM', $$select public.salvar_meus_dados('Fulana de Tal', 'feminino', null, null, false)$$), 'telefone_invalido|vazio', 'telefone nulo: telefone_invalido (vazio)');
select is(pg_temp.tenta_detalhe('NM', $$select public.salvar_meus_dados('Fulana de Tal', 'feminino', '+551134567890', 'BR', false)$$), 'telefone_invalido|fixo', 'telefone fixo: telefone_invalido (fixo)');
select is(pg_temp.tenta_detalhe('NM', $$select public.salvar_meus_dados('Fulana de Tal', 'feminino', '+5511956739999', 'PT', false)$$), 'telefone_invalido|pais', 'país que não confere com o número: telefone_invalido (pais)');
select is(pg_temp.tenta_detalhe('NM', $$select public.salvar_meus_dados('Fulana de Tal', 'feminino', '+351912345678', 'ZZ', false)$$), 'telefone_invalido|pais', 'país que não existe: telefone_invalido (pais)');

-- Atomicidade: telefone inválido NÃO deixa o nome mudar -------------------------------------------------------------------------------------
select pg_temp.tenta_detalhe('NM', $$select public.salvar_meus_dados('Nome Que Nao Pode Valer', 'feminino', '+551134567890', 'BR', false)$$);
select is((select nome from public.perfis where id = pg_temp.ator('NM')), 'Ator NM', 'telefone inválido: o nome continua o mesmo (nada parcial)');

-- Sucesso -------------------------------------------------------------------------------------------------------------------------------------
select pg_temp.como('NM');
select public.salvar_meus_dados('  Maria da Silva  ', 'feminino', '+5521987654321', 'BR', false);
reset role;
select is((select nome from public.perfis where id = pg_temp.ator('NM')), 'Maria da Silva', 'sucesso: o nome é gravado sem espaços nas pontas');
select is((select sexo::text from public.dados_pessoais where perfil_id = pg_temp.ator('NM')), 'feminino', 'sucesso: sexo gravado');
select is((select telefone_e164 from public.dados_pessoais where perfil_id = pg_temp.ator('NM')), '+5521987654321', 'sucesso: telefone gravado em E.164');
select is((select telefone_e164 from public.dados_pessoais where perfil_id = pg_temp.ator('ADM')), '+5511956730' || lpad(array_position(pg_temp.siglas(), 'ADM')::text, 3, '0'), 'só a PRÓPRIA linha muda (a do ADM continua igual)');

-- Número internacional ----------------------------------------------------------------------------------------------------------------------
select pg_temp.como('NM');
select public.salvar_meus_dados('Maria da Silva', 'feminino', '+351912345678', 'PT', false);
reset role;
select is((select telefone_pais from public.dados_pessoais where perfil_id = pg_temp.ator('NM')), 'PT', 'número português gravado com o país PT');

-- Confirmação de idade: só conta PENDENTE e que ainda não confirmou ---------------------------------------------------------------------------
update public.dados_pessoais set maioridade_confirmada_em = null where perfil_id = pg_temp.ator('PEN');
select is(pg_temp.tenta_detalhe('PEN', $$select public.salvar_meus_dados('Ator PEN', 'masculino', '+5511956730011', 'BR', false)$$), 'maioridade_obrigatoria|', 'pendente sem confirmação de idade: maioridade_obrigatoria');
select pg_temp.como('PEN');
select public.salvar_meus_dados('Ator PEN', 'masculino', '+5511956730011', 'BR', true);
reset role;
select isnt((select maioridade_confirmada_em from public.dados_pessoais where perfil_id = pg_temp.ator('PEN')), null, 'confirmação de idade gravada');
select is((select cadastro_completo from public.perfis where id = pg_temp.ator('PEN')), true, 'o cadastro da pendente ficou completo');
update public.dados_pessoais set maioridade_confirmada_em = '2026-01-01 10:00+00' where perfil_id = pg_temp.ator('PEN');
select pg_temp.como('PEN');
select public.salvar_meus_dados('Ator PEN', 'masculino', '+5511956730011', 'BR', true);
reset role;
select is((select maioridade_confirmada_em from public.dados_pessoais where perfil_id = pg_temp.ator('PEN')), '2026-01-01 10:00+00'::timestamptz, 'a data da confirmação só é gravada na PRIMEIRA vez');

select * from finish();
rollback;
