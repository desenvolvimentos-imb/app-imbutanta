-- Massa de teste do CULTO COMO CENTRO (feature 031). Parte de `agenda_massa.inc` (todos os eventos são do tipo culto; hoje = 2026-12-10).
-- Ministérios X e Y são equipes; funções FX (de X) e FY (de Y) com todos os participantes aptos.
-- Auxiliares: `fx()`, `fy()`, `escala(min)` cria como o líder uma escala no culto EV1 e devolve o id.
\ir agenda_massa.inc

create function pg_temp.fx() returns uuid language sql immutable as $$ select '00000000-0000-0000-0000-00000031f001'::uuid $$;
create function pg_temp.fy() returns uuid language sql immutable as $$ select '00000000-0000-0000-0000-00000031f002'::uuid $$;
insert into public.funcoes_ministerio (id, ministerio_id, nome) values (pg_temp.fx(), pg_temp.mi('X'), 'Funcao X 031'), (pg_temp.fy(), pg_temp.mi('Y'), 'Funcao Y 031');
insert into public.aptidoes (funcao_id, perfil_id, tipo)
select case when pm.ministerio_id = pg_temp.mi('X') then pg_temp.fx() else pg_temp.fy() end, pm.perfil_id, 'principal'
  from public.participacoes_ministerio pm where pm.ministerio_id in (pg_temp.mi('X'), pg_temp.mi('Y'));
update public.ministerios set serve_no_culto = false, organiza_culto = false, so_lideres_organizam = false, cuida_das_musicas = false;
update public.ministerios set serve_no_culto = true where id in (pg_temp.mi('X'), pg_temp.mi('Y'));

create temp table t_escala (nome text primary key, id uuid);
grant select, insert on t_escala to public;
-- Cria (como o ator) uma escala de culto e guarda o id com um nome.
create function pg_temp.nova(p_ator text, p_nome text, p_min text, p_oc uuid) returns text language plpgsql as $$
declare
  r text;
begin
  r := pg_temp.exec(p_ator, format('select id::text from public.criar_escala_de_culto(%L, %L)', pg_temp.mi(p_min), p_oc));
  if r like 'ok:%' then
    insert into t_escala values (p_nome, substr(r, 4)::uuid);
    return 'ok';
  end if;
  return r;
end $$;
create function pg_temp.es(p_nome text) returns uuid language sql as $$ select id from t_escala where nome = p_nome $$;
-- Vaga na escala para a pessoa, já ciente dos alertas; devolve 'salvo' e os tipos de alerta.
create function pg_temp.vaga(p_ator text, p_nome text, p_pessoa text, p_funcao uuid, p_ciente boolean default true) returns text language sql as $$
  select pg_temp.ler(p_ator, format(
    'select (r ->> ''salvo'') || '':'' || coalesce((select string_agg(a ->> ''tipo'', '','' order by a ->> ''tipo'') from jsonb_array_elements(r -> ''alertas'') a), '''') from public.salvar_vaga(%L, null, %L, '''', %L, %L) r',
    pg_temp.es(p_nome), p_funcao, pg_temp.ator(p_pessoa), p_ciente))
$$;
create function pg_temp.publica(p_ator text, p_nome text) returns text language sql as $$
  select pg_temp.ler(p_ator, format('select situacao::text from public.publicar_escala(%L)', pg_temp.es(p_nome)))
$$;
reset role;
