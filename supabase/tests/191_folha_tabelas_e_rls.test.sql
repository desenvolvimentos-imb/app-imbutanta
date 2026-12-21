begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

select has_type('public', 'situacao_ordem_culto', 'Existe o tipo da ordem');
select has_table('public', t, 'Existe ' || t) from unnest(array['ordens_culto','momentos_culto']) t;
select has_column('public','escalas','culto_ocorrencia_id','A escala tem vínculo opcional');
select ok(coalesce((select relrowsecurity from pg_class where oid = to_regclass('public.' || t)), false), t || ' usa RLS')
from unnest(array['ordens_culto','momentos_culto']) t;
select is((select count(*) from pg_policies where schemaname = 'public' and tablename = t), 0::bigint, t || ' sem políticas')
from unnest(array['ordens_culto','momentos_culto']) t;

select is(coalesce(bool_or(
  case when papel = 'public' then exists (
    select 1 from aclexplode(c.relacl) a where a.grantee = 0 and a.privilege_type = privilegio
  ) else has_table_privilege(papel, c.oid, privilegio) end
), true), false, t || ' sem ' || privilegio || ' para ' || papel)
from unnest(array['ordens_culto','momentos_culto']) t
cross join unnest(array['public','anon','authenticated','service_role']) papel
cross join unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) privilegio
left join pg_class c on c.oid = to_regclass('public.' || t)
group by t, papel, privilegio;

select is(
  case when f.oid is null then null
       when papel = 'public' then exists (
         select 1 from aclexplode(coalesce(f.proacl, acldefault('f', f.proowner))) a
         where a.grantee = 0 and a.privilege_type = 'EXECUTE'
       ) else has_function_privilege(papel, f.oid, 'EXECUTE') end,
  papel = 'authenticated' and assinatura <> 'eh_culto(uuid)',
  'Execute de ' || assinatura || ' para ' || papel)
from unnest(array[
  'eh_culto(uuid)','pode_ver_folha(uuid)','ler_folha_culto(uuid)','culto_da_escala(uuid)',
  'divergencias_do_ministerio(uuid)','cultos_das_minhas_escalas()','listar_cultos_para_escala(uuid)',
  'listar_ordens_para_copiar()','salvar_ordem_culto(uuid,integer,jsonb)','publicar_ordem_culto(uuid,integer,boolean)',
  'copiar_ordem_culto(uuid,uuid,integer,boolean)','ligar_escala_culto(uuid,uuid)'
]) assinatura
cross join unnest(array['public','anon','authenticated','service_role']) papel
left join pg_proc f on f.oid = to_regprocedure('public.' || assinatura);

select * from finish();
rollback;
