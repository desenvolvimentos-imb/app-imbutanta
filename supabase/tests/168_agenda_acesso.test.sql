-- T012 (feature 024): QUEM LÊ a agenda (matriz A1, A2, A3 e A5). Prova no banco, COMO cada pessoa. Controle positivo em cada negação.
-- Só dados fictícios. Massa: fixtures/agenda_massa.inc.
begin;
create extension if not exists pgtap with schema extensions;
select plan(38);

\ir fixtures/agenda_massa.inc

select ok(pg_temp.agenda_ok(), 'a massa de teste da agenda existe');

-- A1: visitante e conta pendente não leem nada -----------------------------------------------------------------------------------------------------------
select is(pg_temp.ve('ANO', 'EV1'), 'negado_banco', 'visitante (anon): sem permissão de ler a agenda');
select is(pg_temp.exec('ANO', 'select count(*) from public.eventos'), 'negado_banco', 'visitante: sem permissão em eventos');
select is(pg_temp.exec('ANO', 'select count(*) from public.ocorrencias_evento'), 'negado_banco', 'visitante: sem permissão em ocorrencias_evento');
select is(pg_temp.ve('PEN', 'EV1'), 'ok:0', 'conta pendente não vê evento comum');
select is(pg_temp.ve('PEN', 'EV2'), 'ok:0', 'conta pendente não vê evento de ministério (mesmo constando como participante)');
select is(pg_temp.exec('PEN', 'select count(*) from public.eventos'), 'ok:0', 'conta pendente: 0 linhas em eventos');
select is(pg_temp.ve('REC', 'EV1'), 'ok:0', 'conta com acesso removido não vê nada (mesmo constando como líder)');
select is(pg_temp.ve('REC', 'EV3'), 'ok:0', 'conta com acesso removido não vê evento só liderança');
select is(pg_temp.ve('NM', 'EV1'), 'ok:1', 'controle positivo: membro sem ministério vê evento comum');

-- A2: evento comum de ministério é visto por qualquer conta aprovada -------------------------------------------------------------------------------------
select is(pg_temp.ve('NM', 'EV2'), 'ok:1', 'membro de fora vê evento comum do ministério X');
select is(pg_temp.ve('PY', 'EV2'), 'ok:1', 'participante de Y vê evento comum de X');
select is(pg_temp.ve('PX', 'EV2'), 'ok:1', 'participante de X vê evento de X');
select is(pg_temp.ve('PX', 'EV5'), 'ok:1', 'participante de X vê evento comum de Y');
select is(pg_temp.ve('LY', 'EV1'), 'ok:1', 'líder vê evento da igreja toda');
select is(pg_temp.ve('ADM', 'EV7'), 'ok:1', 'administrador vê evento com reações desligadas');
select is(pg_temp.ve('NM', 'EV6'), 'ok:1', 'evento cancelado continua visível');
select is(pg_temp.ve('NM', 'EV8'), 'ok:5', 'as 5 ocorrências do evento semanal são visíveis');

-- A3: "só liderança" --------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.ve('NM', 'EV3'), 'ok:0', 'membro NÃO vê evento só liderança de ministério');
select is(pg_temp.ve('PX', 'EV3'), 'ok:0', 'participante NÃO vê evento só liderança do próprio ministério');
select is(pg_temp.ve('PY', 'EV4'), 'ok:0', 'participante NÃO vê evento só liderança da igreja toda');
select is(pg_temp.ve('LX', 'EV3'), 'ok:1', 'controle positivo: líder de X vê só liderança de X');
select is(pg_temp.ve('LY', 'EV3'), 'ok:1', 'líder de OUTRO ministério também vê só liderança (qualquer líder)');
select is(pg_temp.ve('LY', 'EV4'), 'ok:1', 'líder vê só liderança da igreja toda');
select is(pg_temp.ve('LXY', 'EV4'), 'ok:1', 'líder de dois ministérios vê só liderança');
select is(pg_temp.ve('ADM', 'EV3'), 'ok:1', 'administrador vê só liderança');
select is(pg_temp.ve('LZ', 'EV3'), 'ok:0', 'líder de ministério DESATIVADO não conta como líder para ver só liderança');
-- a mesma regra na tabela e na lista de eventos (não só na visão)
select is(pg_temp.exec('NM', format('select count(*) from public.eventos where id = %L', pg_temp.ev('EV4'))), 'ok:0', 'membro: evento só liderança some também da tabela eventos');
select is(pg_temp.exec('NM', 'select count(*) from public.ocorrencias_evento'), 'ok:10', 'membro lê 10 das 12 ocorrências (as 2 de só liderança somem)');

-- Perder a liderança vale NA HORA
reset role;
update public.participacoes_ministerio set papel = 'participante' where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('LX');
select is(pg_temp.ve('LX', 'EV3'), 'ok:0', 'ex-líder (agora só participante) deixa de ver só liderança NA HORA');
reset role;
update public.participacoes_ministerio set papel = 'lider' where ministerio_id = pg_temp.mi('X') and perfil_id = pg_temp.ator('LX');
select is(pg_temp.ve('LX', 'EV3'), 'ok:1', 'controle positivo: liderança devolvida, visão devolvida');
reset role;

-- A5: ninguém escreve direto, nem lê o que é fechado -----------------------------------------------------------------------------------------------------
select is((select count(*) from (values ('eventos'), ('ocorrencias_evento'), ('reacoes_evento'), ('presencas_evento')) t (n)
            where has_table_privilege('authenticated', 'public.' || n, 'insert')
               or has_table_privilege('authenticated', 'public.' || n, 'update')
               or has_table_privilege('authenticated', 'public.' || n, 'delete')
               or has_table_privilege('anon', 'public.' || n, 'select')
               or has_table_privilege('anon', 'public.' || n, 'insert'))::integer, 0,
          'authenticated não escreve e anon não lê nenhuma das 4 tabelas');
select is(pg_temp.exec('ADM', format('insert into public.eventos (titulo, tipo, primeira_data) values (%L, %L, %L)', 'X', 'culto', '2026-12-30')), 'negado_banco',
          'nem o administrador insere direto em eventos pela API');
select is(pg_temp.exec('ADM', 'update public.eventos set titulo = ''x'''), 'negado_banco', 'nem o administrador altera eventos direto');
select is(pg_temp.exec('ADM', 'delete from public.ocorrencias_evento'), 'negado_banco', 'nem o administrador apaga ocorrências direto');
select is(pg_temp.exec('ADM', 'select count(*) from public.reacoes_evento'), 'negado_banco', 'ninguém lê reacoes_evento direto (só pelas funções)');
select is(pg_temp.exec('ADM', 'select count(*) from public.presencas_evento'), 'negado_banco', 'ninguém lê presencas_evento direto (só pelas funções)');
select is(pg_temp.exec('ADM', 'select criado_por from public.eventos limit 1'), 'negado_banco', 'nem o administrador lê criado_por direto (autoria de gestão)');

select * from finish();
rollback;
