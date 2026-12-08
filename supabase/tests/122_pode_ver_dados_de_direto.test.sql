-- Feature 013, T066 (sabotagens S2 e S3): prova a regra única `pode_ver_dados_de` CHAMADA DIRETO, sem passar pelos filtros próprios das funções de lista.
-- Motivo: as listas já filtram por conta própria (defesa em profundidade), então um teste só pelas listas não notaria se a regra central perdesse
-- "alvo aprovado" ou "ministério ativo". Aqui a regra é exercida sozinha, como cada ator (identidade dele, depois volta ao dono do banco para poder chamá-la).
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

\ir fixtures/perfil_matriz.inc

create function pg_temp.pode(p_ator text, p_alvo text) returns boolean language plpgsql as $$
declare v boolean;
begin
  perform pg_temp.como(p_ator);
  reset role;
  select public.pode_ver_dados_de(pg_temp.ator(p_alvo)) into v;
  return v;
end $$;

select is(pg_temp.pode('PEN', 'PEN'), true,  'a própria pessoa sempre pode (mesmo pendente)');
select is(pg_temp.pode('ADM', 'PX'),  true,  'ADM pode ver pessoa aprovada');
select is(pg_temp.pode('ADM', 'PEN'), false, 'ADM não pode ver pessoa pendente (S2)');
select is(pg_temp.pode('ADM', 'REC'), false, 'ADM não pode ver pessoa com acesso removido (S2)');
select is(pg_temp.pode('LX', 'PEN'),  false, 'líder não pode ver pendente, mesmo participando do ministério dele (S2)');
select is(pg_temp.pode('LX', 'PX'),   true,  'líder de X pode ver participante aprovado de X');
select is(pg_temp.pode('LX', 'PY'),   false, 'líder de X não pode ver participante só de Y');
select is(pg_temp.pode('PX', 'LX'),   false, 'participante comum não pode ver ninguém');
select is(pg_temp.pode('NM', 'PX'),   false, 'membro sem ministério não pode ver ninguém');
select is(pg_temp.pode('LZ', 'PZ'),   false, 'líder de ministério desativado não pode ver participante dele (S3)');
select is(pg_temp.pode('ADM', 'PZ'),  true,  'ADM continua vendo participante de ministério desativado');

select * from finish();
rollback;
