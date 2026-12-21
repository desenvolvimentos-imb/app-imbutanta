-- Todos os recursos e contas usam o prefixo 03100000. X e Y são domingos da mesma série.
-- Pessoas 01/02 servem em A/B; 03 serve só em Y; 04 não tem vaga; 05 só em rascunho;
-- 06 recusou em X; 07 tem duas vagas em X; 08 só em escala cancelada.
create function pg_temp.folha_id(p_numero integer) returns uuid language sql immutable as $$
  select ('03100000-0000-0000-0000-' || lpad(p_numero::text, 12, '0'))::uuid
$$;

create function pg_temp.folha_data(p_semanas integer) returns date language sql stable as $$
  select date_trunc('week', public.hoje_sp())::date + 6 + 7 * p_semanas
$$;

insert into auth.users (instance_id, id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at,
                        confirmation_token, recovery_token, email_change, email_change_token_new)
select '00000000-0000-0000-0000-000000000000', pg_temp.folha_id(n),
       'folha-' || n || '@teste.local', extensions.crypt('FolhaTeste1234', extensions.gen_salt('bf')),
       now(), '{"provider":"email","providers":["email"]}', jsonb_build_object(
         'nome', 'Pessoa ' || lpad(n::text, 2, '0'), 'email_verified', true,
         'sexo', 'masculino', 'telefone', '+5511956730002', 'telefone_pais', 'BR', 'maioridade', true
       ), 'authenticated', 'authenticated', now(), now(), '', '', '', ''
from generate_series(1, 14) n;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), id, id::text, jsonb_build_object('sub', id, 'email', email, 'email_verified', true),
       'email', now(), now(), now()
from auth.users where id::text like '03100000-%';

update public.perfis p
set situacao = case n when 12 then 'pendente' when 13 then 'recusado' when 14 then 'acesso_removido' else 'aprovado' end::public.situacao_conta,
    papel = case when n = 9 then 'administrador' else 'membro' end::public.papel_usuario
from generate_series(1, 14) n where p.id = pg_temp.folha_id(n);

insert into public.ministerios (id, nome, descricao) values
  (pg_temp.folha_id(21), 'Ministério Folha A', ''),
  (pg_temp.folha_id(22), 'Ministério Folha B', '');

insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel)
select pg_temp.folha_id(m), pg_temp.folha_id(n), papel::public.papel_ministerio
from (values (21,1,'participante'), (22,2,'participante'), (21,3,'participante'), (21,5,'participante'),
             (21,6,'participante'), (21,7,'participante'), (22,7,'participante'), (21,8,'participante'),
             (21,10,'lider'), (22,11,'lider')) v(m,n,papel);

insert into public.funcoes_ministerio (id, ministerio_id, nome) values
  (pg_temp.folha_id(31), pg_temp.folha_id(21), 'Recepção'),
  (pg_temp.folha_id(32), pg_temp.folha_id(22), 'Leitura');

insert into public.eventos (id, titulo, tipo, primeira_data, repete_ate, repeticao, so_lideranca, criado_por, descricao)
select pg_temp.folha_id(n), titulo, tipo::public.tipo_evento, pg_temp.folha_data(semana),
       case when n = 41 then pg_temp.folha_data(2) end,
       (case when n = 41 then 'semanal' else 'nao_repete' end)::public.repeticao_evento,
       n = 42, pg_temp.folha_id(9), 'Descrição privada da fixture'
from (values (41,'Culto semanal','culto',1), (42,'Culto restrito','culto',2),
             (43,'Culto passado','culto',-2), (44,'Culto cancelado','culto',3), (45,'Reunião','reuniao',1),
             (46,'Culto sem escalas','culto',3), (47,'Outro culto sem escalas','culto',4)) v(n,titulo,tipo,semana);

insert into public.ocorrencias_evento (id, evento_id, data, hora_inicio, hora_fim, cancelada, dia_inteiro)
select pg_temp.folha_id(n), pg_temp.folha_id(evt), pg_temp.folha_data(semana),
       '19:00', '20:00', n = 55, false
from (values (51,41,1),(52,41,2),(53,42,2),(54,43,-2),(55,44,3),(56,45,1),(57,46,3),(58,47,4)) v(n,evt,semana);

insert into public.escalas (id, ministerio_id, evento, data, horario, situacao, observacao, cancelada_em)
select pg_temp.folha_id(n), pg_temp.folha_id(m), 'Escala fictícia ' || n, pg_temp.folha_data(semana), '19:00',
       situacao::public.situacao_escala, 'Observação privada da escala',
       case when situacao = 'cancelada' then now() end
from (values (61,21,1,'publicada'), (62,22,1,'publicada'), (63,21,1,'rascunho'),
             (64,21,1,'cancelada'), (65,21,2,'publicada'), (66,21,2,'publicada'),
             (67,22,-2,'publicada')) v(n,m,semana,situacao);

-- A massa também roda na etapa vermelha, antes de existir a coluna.
do $$
begin
  if exists (select 1 from pg_attribute where attrelid = 'public.escalas'::regclass
             and attname = 'culto_ocorrencia_id' and not attisdropped) then
    update public.escalas e set culto_ocorrencia_id = pg_temp.folha_id(o)
    from (values (61,51),(62,51),(63,51),(64,51),(65,52),(66,53),(67,54)) v(n,o)
    where e.id = pg_temp.folha_id(n);
  end if;
end $$;

insert into public.vagas_escala (id, escala_id, funcao_id, perfil_id, ordem)
select pg_temp.folha_id(n), pg_temp.folha_id(e), pg_temp.folha_id(f), pg_temp.folha_id(p), n
from (values (71,61,31,1),(72,62,32,2),(73,65,31,3),(75,63,31,5),
             (76,61,31,6),(77,61,31,7),(78,62,32,7),(79,64,31,8),
             (80,66,31,1),(81,67,32,2)) v(n,e,f,p);

insert into public.respostas_escala (escala_id, perfil_id, resposta, motivo)
values (pg_temp.folha_id(61), pg_temp.folha_id(6), 'recusado', 'Motivo privado da fixture');

-- Roda a consulta com o papel real e captura o resultado ou erro para comparar com pgTAP.
create function pg_temp.folha_como(p_pessoa integer, p_sql text) returns text language plpgsql as $$
declare
  v_resultado text;
begin
  if p_pessoa = 0 then
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
    set local role anon;
  else
    perform set_config('request.jwt.claims', jsonb_build_object('sub', pg_temp.folha_id(p_pessoa), 'role', 'authenticated')::text, true);
    set local role authenticated;
  end if;
  begin
    execute p_sql into v_resultado;
  exception
    when insufficient_privilege then v_resultado := 'negado_banco';
    when others then v_resultado := sqlerrm;
  end;
  reset role;
  perform set_config('request.jwt.claims', '{}', true);
  return v_resultado;
end $$;

create function pg_temp.ler_folha(p_pessoa integer, p_culto integer) returns text language sql as $$
  select pg_temp.folha_como(p_pessoa, format('select public.ler_folha_culto(%L)', pg_temp.folha_id(p_culto)))
$$;

create function pg_temp.ler_folha_json(p_pessoa integer, p_culto integer) returns jsonb language sql as $$
  select case when left(valor, 1) = '{' then valor::jsonb end
  from (select pg_temp.ler_folha(p_pessoa, p_culto) valor) resposta
$$;
