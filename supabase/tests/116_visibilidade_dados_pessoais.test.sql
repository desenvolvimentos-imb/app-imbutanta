-- T011 (feature 013): MATRIZ DE VISIBILIDADE de sexo e telefone (contracts/matriz-permissoes.md §2 e §3). Prova, com os 15 atores da massa:
-- a tabela é fechada (nem ADM lê direto), cada pessoa vê os próprios dados, ADM vê os de todos os APROVADOS, o líder vê só os participantes aprovados
-- dos ministérios ATIVOS que lidera, participante comum e membro sem ministério não veem de ninguém, pendente e acesso removido nunca aparecem, e a
-- saída do ministério ou a perda da liderança tem efeito NA HORA. Explicação didática: "como(ator)" faz o teste agir COMO aquela pessoa (papel authenticated
-- e identidade dela), para a regra de acesso do banco valer; testar como dono do banco ignoraria a regra e "tudo passaria".
begin;
create extension if not exists pgtap with schema extensions;
select plan(44);

\ir fixtures/perfil_matriz.inc

-- Quem aparece em `listar_contatos_ministerio`, como lista de siglas (para comparar com a matriz).
create function pg_temp.quem_aparece(p_ator text, p_min text) returns text language plpgsql as $$
declare v text;
begin
  perform pg_temp.como(p_ator);
  select coalesce(string_agg(s, ' ' order by s), '') into v
    from public.listar_contatos_ministerio(pg_temp.mi(p_min)) c
    join unnest(pg_temp.siglas()) s on pg_temp.ator(s) = c.perfil_id;
  reset role;
  return v;
exception when others then
  reset role;
  return case when sqlstate = '42501' then 'negado_banco' else sqlerrm end;
end $$;

create function pg_temp.quem_aparece_aprovados(p_ator text) returns text language plpgsql as $$
declare v text;
begin
  perform pg_temp.como(p_ator);
  select coalesce(string_agg(s, ' ' order by s), '') into v
    from public.listar_contatos_aprovados() c
    join unnest(pg_temp.siglas()) s on pg_temp.ator(s) = c.perfil_id;
  reset role;
  return v;
exception when others then
  reset role;
  return case when sqlstate = '42501' then 'negado_banco' else sqlerrm end;
end $$;

select ok(pg_temp.massa_perfil_ok(), 'a massa de sexo e telefone existe (14 atores com dados)');

-- Tabela fechada: NINGUÉM lê ou escreve direto, nem o administrador ---------------------------------------------------------------------
select is(pg_temp.tenta('ADM', 'select count(*) from public.dados_pessoais'), 'negado_banco', 'ADM não lê dados_pessoais direto');
select is(pg_temp.tenta('LX', 'select count(*) from public.dados_pessoais'), 'negado_banco', 'LX não lê dados_pessoais direto');
select is(pg_temp.tenta('NM', 'select count(*) from public.dados_pessoais'), 'negado_banco', 'NM não lê dados_pessoais direto');
select is(pg_temp.tenta('ANO', 'select count(*) from public.dados_pessoais'), 'negado_banco', 'anon não lê dados_pessoais direto');
select is(pg_temp.tenta('ADM', $$update public.dados_pessoais set sexo = 'feminino'$$), 'negado_banco', 'ADM não escreve direto');
select is(pg_temp.tenta('PX', $$delete from public.dados_pessoais$$), 'negado_banco', 'PX não apaga direto');
select is(pg_temp.tenta('ADM', 'select count(*) from public.paises_telefone'), 'negado_banco', 'ninguém lê paises_telefone direto');

-- Cada pessoa vê os próprios dados (inclusive pendente e acesso removido, para poder corrigir) -----------------------------------------------
select is(pg_temp.dados('NM') ->> 'telefone_e164', '+5511956730' || lpad(array_position(pg_temp.siglas(), 'NM')::text, 3, '0'), 'NM vê o próprio telefone');
select is(pg_temp.dados('PX') ->> 'telefone_pais', 'PT', 'PX vê o próprio país (número internacional)');
select isnt(pg_temp.dados('PEN') ->> 'sexo', null, 'PEN (pendente) vê o próprio sexo');
select isnt(pg_temp.dados('REC') ->> 'sexo', null, 'REC (acesso removido) vê o próprio sexo');
select is(pg_temp.dados('ANO'), null, 'anon: ver_meus_dados devolve nulo ou negado');

-- Matriz §2/§3: ministério X (ativo). Participantes APROVADOS: LX, LXY, PX, REB, ENT (REC é acesso removido; PEN, pendente; EXP não participa) --------
select is(pg_temp.quem_aparece('ADM', 'X'), 'ENT LX LXY PX REB', 'ADM vê os 5 participantes aprovados de X');
select is(pg_temp.quem_aparece('LX', 'X'), 'ENT LX LXY PX REB', 'LX (líder de X) vê os mesmos 5');
select is(pg_temp.quem_aparece('LXY', 'X'), 'ENT LX LXY PX REB', 'LXY (líder de X e Y) vê os 5 de X');
select is(pg_temp.quem_aparece('LY', 'X'), '', 'LY (líder só de Y) não vê ninguém de X');
select is(pg_temp.quem_aparece('PX', 'X'), '', 'PX (participante comum de X) não vê sexo nem telefone dos colegas');
select is(pg_temp.quem_aparece('REB', 'X'), '', 'REB (participante) não vê');
select is(pg_temp.quem_aparece('NM', 'X'), '', 'NM (sem ministério) não vê');
select is(pg_temp.quem_aparece('EXP', 'X'), '', 'EXP (removido) não vê');
select is(pg_temp.quem_aparece('PEN', 'X'), '', 'PEN (pendente) não vê');
select is(pg_temp.quem_aparece('REC', 'X'), '', 'REC (acesso removido, consta como líder) não vê');
select is(pg_temp.quem_aparece('ANO', 'X'), 'negado_banco', 'anon: sem execute');

-- Ministério Y: LY, LXY e PY ---------------------------------------------------------------------------------------------------------------
select is(pg_temp.quem_aparece('LY', 'Y'), 'LXY LY PY', 'LY vê os 3 de Y');
select is(pg_temp.quem_aparece('LX', 'Y'), '', 'LX não vê ninguém de Y');
select is(pg_temp.quem_aparece('LXY', 'Y'), 'LXY LY PY', 'LXY vê os 3 de Y (sem duplicar: LXY lidera X e Y)');
select is(pg_temp.quem_aparece('PY', 'Y'), '', 'PY não vê os colegas');

-- Ministério Z (DESATIVADO): só o administrador; o líder de Z já não lidera um ministério ativo ----------------------------------------------
select is(pg_temp.quem_aparece('ADM', 'Z'), 'LZ PZ', 'ADM vê os dados de quem está em Z (desativado)');
select is(pg_temp.quem_aparece('LZ', 'Z'), '', 'LZ não vê (ministério desativado: deixou de liderar um ministério ativo)');

-- Administrador vê todos os aprovados ---------------------------------------------------------------------------------------------------------
select is(pg_temp.quem_aparece_aprovados('ADM'), 'ADM ENT EXP LX LXY LY LZ NM PX PY PZ REB', 'ADM vê os 12 aprovados (sem PEN, pendente, e sem REC, acesso removido)');
select is(pg_temp.quem_aparece_aprovados('LXY'), '', 'líder não usa a lista geral');
select is(pg_temp.quem_aparece_aprovados('PX'), '', 'participante não usa a lista geral');
select is(pg_temp.quem_aparece_aprovados('ANO'), 'negado_banco', 'anon: sem execute');

-- Colegas continuam vendo só nome e papel: `listar_participantes` não tem coluna de sexo nem de telefone (S5) -------------------------------------
select ok(pg_get_function_result('public.listar_participantes(uuid)'::regprocedure) !~* '(sexo|telefone)', 'listar_participantes não devolve sexo nem telefone');
select ok(pg_get_function_result('public.buscar_pessoas(uuid, text)'::regprocedure) !~* '(sexo|telefone)', 'buscar_pessoas não devolve sexo nem telefone');

-- Efeito NA HORA da saída do ministério e da perda da liderança (RF-029) -------------------------------------------------------------------
delete from public.participacoes_ministerio where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('ENT');
select is(pg_temp.quem_aparece('LX', 'X'), 'LX LXY PX REB', 'ENT saiu de X: LX deixa de ver os dados dele na hora');

update public.participacoes_ministerio set papel = 'participante' where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('LX');
select is(pg_temp.quem_aparece('LX', 'X'), '', 'LX deixou de liderar X: deixa de ver os participantes na hora');
select is(pg_temp.quem_aparece('LXY', 'X'), 'LX LXY PX REB', 'LXY continua líder de X e continua vendo (e agora vê LX como participante)');

-- Aprovação e remoção de acesso mudam a visibilidade na hora ---------------------------------------------------------------------------------
update public.perfis set situacao = 'aprovado' where id = pg_temp.ator('PEN');
select is(pg_temp.quem_aparece('LXY', 'X'), 'LX LXY PEN PX REB', 'PEN foi aprovado: passa a aparecer para o líder');
update public.perfis set situacao = 'acesso_removido' where id = pg_temp.ator('PX');
select is(pg_temp.quem_aparece('LXY', 'X'), 'LX LXY PEN REB', 'PX perdeu o acesso: some para o líder');

-- Permissões das funções ------------------------------------------------------------------------------------------------------------------
select ok(has_function_privilege('authenticated', 'public.listar_contatos_ministerio(uuid)', 'execute') and not has_function_privilege('anon', 'public.listar_contatos_ministerio(uuid)', 'execute'),
          'listar_contatos_ministerio: authenticated sim, anon não');
select ok(not has_function_privilege('authenticated', 'public.pode_ver_dados_de(uuid)', 'execute'), 'pode_ver_dados_de não é chamável por authenticated');
select ok(not has_function_privilege('authenticated', 'public.recalcular_cadastro_completo(uuid)', 'execute'), 'recalcular_cadastro_completo não é chamável por authenticated');

select * from finish();
rollback;
