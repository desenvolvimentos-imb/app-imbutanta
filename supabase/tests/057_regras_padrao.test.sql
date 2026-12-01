-- T010: regras padrão do Louvor, gatilho em `ministerios`, `listar_regras` e `ministerio_tem_geracao`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

-- 006: as regras agora pertencem a uma VERSÃO e as publicadas são imutáveis por gatilho. Este teste muda
-- regras direto na tabela só para simular situações, então desliga o gatilho nesta transação (revertida).
alter table public.regras_ministerio disable trigger regras_versao_publicada_imutavel;

-- 5701 líder do Louvor de teste (B), 5702 participante comum, 5703 administrador,
-- 5704 líder de um ministério sem regras (C)
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
select ('00000000-0000-0000-0000-0000000057' || lpad(n::text, 2, '0'))::uuid, 'u' || n || '.57@exemplo.com', now(),
       jsonb_build_object('nome', 'Pessoa ' || n), 'authenticated', 'authenticated'
  from unnest(array[1, 2, 3, 4]) as n;
update public.perfis set situacao = 'aprovado' where id::text like '00000000-0000-0000-0000-0000000057%';
update public.perfis set papel = 'administrador' where id = '00000000-0000-0000-0000-000000005703';

-- O seed já tem um "Louvor" ativo (com as regras); só um ministério ativo pode ter esse nome, então
-- o desativamos aqui para criar os nossos.
update public.ministerios set ativo = false, desativado_em = now() where id = '22222222-2222-2222-2222-222222222201';

-- O gatilho cadastra as regras ao criar um ministério chamado "Louvor" (com espaços/caixa também).
insert into public.ministerios (id, nome, descricao) values
  ('00000000-0000-0000-0000-00000057000a', '  louvor  ', ''),
  ('00000000-0000-0000-0000-00000057000b', 'Recepção 57', ''),
  ('00000000-0000-0000-0000-00000057000c', 'Teatro 57', '');
select is((select count(*)::int from public.regras_ministerio where ministerio_id = '00000000-0000-0000-0000-00000057000a'),
          12, 'ministério "  louvor  " recebe as 12 regras padrão');
select is((select count(*)::int from public.regras_ministerio where ministerio_id = '00000000-0000-0000-0000-00000057000b'),
          0, 'ministério com outro nome não recebe regra nenhuma');

-- Renomear um ministério para "Louvor" cadastra as regras (o antigo Louvor é desativado antes).
update public.ministerios set nome = 'Outro nome 57' where id = '00000000-0000-0000-0000-00000057000b';
select is((select count(*)::int from public.regras_ministerio where ministerio_id = '00000000-0000-0000-0000-00000057000b'),
          0, 'renomear para outro nome continua sem regras');
update public.ministerios set ativo = false, desativado_em = now() where id = '00000000-0000-0000-0000-00000057000a';
update public.ministerios set nome = 'Louvor' where id = '00000000-0000-0000-0000-00000057000b';
select is((select count(*)::int from public.regras_ministerio where ministerio_id = '00000000-0000-0000-0000-00000057000b'),
          12, 'renomear um ministério ativo para "Louvor" cadastra as regras');

-- Semear de novo não duplica nem altera regra existente
update public.regras_ministerio set parametros = '{"alterada": true}'::jsonb
 where ministerio_id = '00000000-0000-0000-0000-00000057000b' and codigo = 'limite_mensal';
select public.semear_regras_louvor('00000000-0000-0000-0000-00000057000b');
select is((select count(*)::int from public.regras_ministerio where ministerio_id = '00000000-0000-0000-0000-00000057000b'),
          12, 'semear duas vezes não duplica');
select is((select parametros ->> 'alterada' from public.regras_ministerio
            where ministerio_id = '00000000-0000-0000-0000-00000057000b' and codigo = 'limite_mensal'),
          'true', 'semear não altera regra que já existe');
update public.regras_ministerio set parametros = '{"escopo":"pessoa","preferido":2}'::jsonb
 where ministerio_id = '00000000-0000-0000-0000-00000057000b' and codigo = 'limite_mensal';

-- Conteúdo: classificações esperadas
select is((select count(*)::int from public.regras_ministerio
            where ministerio_id = '00000000-0000-0000-0000-00000057000b' and classificacao = 'obrigatoria'),
          6, '6 regras obrigatórias (elegibilidade, composição, Vocal 3, uma função, dependência, ordem)');
select is((select count(*)::int from public.regras_ministerio
            where ministerio_id = '00000000-0000-0000-0000-00000057000b' and classificacao = 'preferencia'),
          6, '6 regras de preferência');

-- Liderança de teste
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000057000b', '00000000-0000-0000-0000-000000005701', 'lider'),
  ('00000000-0000-0000-0000-00000057000b', '00000000-0000-0000-0000-000000005702', 'participante'),
  ('00000000-0000-0000-0000-00000057000c', '00000000-0000-0000-0000-000000005704', 'lider');
update public.regras_ministerio set ativa = false
 where ministerio_id = '00000000-0000-0000-0000-00000057000b' and codigo = 'afinidade_familiar';

-- listar_regras / ministerio_tem_geracao ---------------------------------------------------------
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005701", "role": "authenticated"}', true);
set local role authenticated;
select is(jsonb_array_length(public.listar_regras('00000000-0000-0000-0000-00000057000b')), 11, 'líder lê só as regras ATIVAS (11 de 12)');
select is(public.listar_regras('00000000-0000-0000-0000-00000057000b') -> 0 ->> 'codigo', 'elegibilidade', 'em ordem: a primeira é a elegibilidade');
select is(public.ministerio_tem_geracao('00000000-0000-0000-0000-00000057000b'), true, 'líder: ministério com regras tem geração');
reset role;

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005704", "role": "authenticated"}', true);
set local role authenticated;
select is(public.ministerio_tem_geracao('00000000-0000-0000-0000-00000057000c'), false, 'líder de ministério sem regras: sem geração');
select is(public.listar_regras('00000000-0000-0000-0000-00000057000b'), null, 'líder de outro ministério não lê as regras');
reset role;

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005702", "role": "authenticated"}', true);
set local role authenticated;
select is(public.listar_regras('00000000-0000-0000-0000-00000057000b'), null, 'participante comum não lê as regras');
reset role;

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000005703", "role": "authenticated"}', true);
set local role authenticated;
select is(jsonb_array_length(public.listar_regras('00000000-0000-0000-0000-00000057000b')), 11, 'administrador lê as regras');
reset role;

select * from finish();
rollback;
