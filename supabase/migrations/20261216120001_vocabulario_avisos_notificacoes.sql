-- 026: vocabulário único. O que a igreja publica passa a se chamar "aviso" (antes "informativo") e o que chega à pessoa (item do sino e mensagem no
-- celular) passa a se chamar "notificação" (antes "aviso"). Só nomes: nenhuma regra, nenhum dado e nenhuma permissão muda (ADR 0036).
--
-- Como: uma migração NOVA que renomeia (as migrações antigas não são reescritas), em três rodadas na ORDEM que libera o nome "aviso" para o conteúdo:
--   A) o terceiro sentido de "aviso" no banco (alerta ao líder ao escalar): avisos_da_vaga/avisos_para_vaga e quem os chama viram "alertas_*";
--   N) aviso -> notificacao (tipos, valores, tabelas, colunas, restrições, índices, gatilhos, políticas, visões, funções e o corpo delas, trabalhos
--      agendados, nomes de segredos e os dados que guardam nomes: `link` e `chave`);
--   C) informativo -> aviso (o mesmo, depois que o nome "aviso" ficou livre).
-- Cada rodada percorre o catálogo do banco (nada escrito à mão objeto por objeto) e usa a MESMA substituição de palavra inteira. Tudo na mesma transação:
-- se algo falhar, nada muda. No fim confere que nenhum registro se perdeu.

create function pg_temp.mapa(p_texto text, p_rodada text) returns text
language plpgsql immutable as $$
begin
  if p_texto is null then return null; end if;
  if p_rodada = 'A' then
    return regexp_replace(regexp_replace(p_texto, '(?<![a-z])avisos(?![a-z])', 'alertas', 'g'), '(?<![a-z])aviso(?![a-z])', 'alerta', 'g');
  elsif p_rodada = 'N' then
    return regexp_replace(regexp_replace(p_texto, '(?<![a-z])avisos(?![a-z])', 'notificacoes', 'g'), '(?<![a-z])aviso(?![a-z])', 'notificacao', 'g');
  else
    return regexp_replace(regexp_replace(p_texto, '(?<![a-z])informativos(?![a-z])', 'avisos', 'g'), '(?<![a-z])informativo(?![a-z])', 'aviso', 'g');
  end if;
end;
$$;

-- Renomeia (ou recria) uma função e reescreve o corpo. Preserva as permissões de execução quando é preciso recriar (nome de parâmetro ou de coluna de retorno muda).
create procedure pg_temp.reescrever_funcao(p_oid oid, p_rodada text)
language plpgsql as $$
declare
  v_nome       text;
  v_identidade text;
  v_def        text := pg_get_functiondef(p_oid);
  v_novadef    text;
  v_cabecalho  text;
  v_acl        aclitem[];
  r            record;
begin
  v_novadef := pg_temp.mapa(v_def, p_rodada);
  if v_novadef = v_def then return; end if;
  select p.proname, pg_get_function_identity_arguments(p.oid), pg_get_function_arguments(p.oid) || ' -> ' || pg_get_function_result(p.oid), p.proacl
    into v_nome, v_identidade, v_cabecalho, v_acl from pg_proc p where p.oid = p_oid;
  if pg_temp.mapa(v_cabecalho, p_rodada) = v_cabecalho then
    -- só o nome e/ou o corpo mudam: renomear mantém as permissões; depois reescreve o corpo.
    if pg_temp.mapa(v_nome, p_rodada) <> v_nome then
      execute format('alter function public.%I(%s) rename to %I', v_nome, v_identidade, pg_temp.mapa(v_nome, p_rodada));
    end if;
    execute v_novadef;
  else
    -- nome de parâmetro ou de coluna de retorno muda: o Postgres exige recriar; as permissões são refeitas a partir das que existiam.
    execute format('drop function public.%I(%s)', v_nome, v_identidade);
    execute v_novadef;
    if v_acl is not null then
      select p.oid, p.proname, pg_get_function_identity_arguments(p.oid) into r from pg_proc p
       where p.pronamespace = 'public'::regnamespace and p.proname = pg_temp.mapa(v_nome, p_rodada)
         and pg_get_function_identity_arguments(p.oid) = pg_temp.mapa(v_identidade, p_rodada);
      execute format('revoke all on function public.%I(%s) from public, anon, authenticated, service_role', r.proname, r.pg_get_function_identity_arguments);
      for r in
        select pg_temp.mapa(v_nome, p_rodada) as nome, pg_temp.mapa(v_identidade, p_rodada) as ident, case when a.grantee = 0 then 'public' else quote_ident(pg_get_userbyid(a.grantee)) end as quem
          from aclexplode(v_acl) a where a.privilege_type = 'EXECUTE'
      loop
        execute format('grant execute on function public.%I(%s) to %s', r.nome, r.ident, r.quem);
      end loop;
    end if;
  end if;
end;
$$;

create procedure pg_temp.renomear_rodada(p_rodada text)
language plpgsql as $$
declare
  r record;
  v_novo text;
begin
  -- Tipos enumerados e seus valores.
  for r in select t.typname from pg_type t where t.typnamespace = 'public'::regnamespace and t.typtype = 'e' and pg_temp.mapa(t.typname, p_rodada) <> t.typname loop
    execute format('alter type public.%I rename to %I', r.typname, pg_temp.mapa(r.typname, p_rodada));
  end loop;
  for r in select t.typname, e.enumlabel from pg_enum e join pg_type t on t.oid = e.enumtypid
            where t.typnamespace = 'public'::regnamespace and pg_temp.mapa(e.enumlabel, p_rodada) <> e.enumlabel loop
    execute format('alter type public.%I rename value %L to %L', r.typname, r.enumlabel, pg_temp.mapa(r.enumlabel, p_rodada));
  end loop;

  -- Tabelas e visões.
  for r in select c.relname, c.relkind from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v') and pg_temp.mapa(c.relname, p_rodada) <> c.relname loop
    execute format('alter %s public.%I rename to %I', case when r.relkind = 'v' then 'view' else 'table' end, r.relname, pg_temp.mapa(r.relname, p_rodada));
  end loop;

  -- Colunas.
  for r in select c.relname, c.relkind, a.attname from pg_attribute a join pg_class c on c.oid = a.attrelid
            where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v') and a.attnum > 0 and not a.attisdropped and pg_temp.mapa(a.attname, p_rodada) <> a.attname loop
    execute format('alter %s public.%I rename column %I to %I', case when r.relkind = 'v' then 'view' else 'table' end, r.relname, r.attname, pg_temp.mapa(r.attname, p_rodada));
  end loop;

  -- Restrições (o índice que a sustenta é renomeado junto), depois os demais índices.
  for r in select c.relname, k.conname from pg_constraint k join pg_class c on c.oid = k.conrelid
            where k.connamespace = 'public'::regnamespace and pg_temp.mapa(k.conname, p_rodada) <> k.conname loop
    execute format('alter table public.%I rename constraint %I to %I', r.relname, r.conname, pg_temp.mapa(r.conname, p_rodada));
  end loop;
  for r in select i.indexname from pg_indexes i where i.schemaname = 'public' and pg_temp.mapa(i.indexname, p_rodada) <> i.indexname loop
    execute format('alter index public.%I rename to %I', r.indexname, pg_temp.mapa(r.indexname, p_rodada));
  end loop;

  -- Gatilhos e políticas.
  for r in select g.tgname, c.relname from pg_trigger g join pg_class c on c.oid = g.tgrelid
            where not g.tgisinternal and c.relnamespace = 'public'::regnamespace and pg_temp.mapa(g.tgname, p_rodada) <> g.tgname loop
    execute format('alter trigger %I on public.%I rename to %I', r.tgname, r.relname, pg_temp.mapa(r.tgname, p_rodada));
  end loop;
  for r in select p.policyname, p.tablename from pg_policies p where p.schemaname = 'public' and pg_temp.mapa(p.policyname, p_rodada) <> p.policyname loop
    execute format('alter policy %I on public.%I rename to %I', r.policyname, r.tablename, pg_temp.mapa(r.policyname, p_rodada));
  end loop;

  -- Funções (nome e corpo).
  for r in select p.oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f' order by p.oid loop
    call pg_temp.reescrever_funcao(r.oid, p_rodada);
  end loop;

  -- Dados que guardam nomes: o destino da tela e a chave que impede notificação repetida.
  if p_rodada in ('N', 'C') then
    execute format('update public.notificacoes set link = %s, chave = %s where link ~ %L or chave ~ %L',
                   'pg_temp.mapa(link, ' || quote_literal(p_rodada) || ')', 'pg_temp.mapa(chave, ' || quote_literal(p_rodada) || ')',
                   '(aviso|informativo)', '(aviso|informativo)');
  end if;

  -- Trabalhos agendados.
  for r in select j.jobid, j.jobname, j.schedule, j.command from cron.job j
            where pg_temp.mapa(j.jobname, p_rodada) <> j.jobname or pg_temp.mapa(j.command, p_rodada) <> j.command loop
    perform cron.unschedule(r.jobid);
    perform cron.schedule(pg_temp.mapa(r.jobname, p_rodada), r.schedule, pg_temp.mapa(r.command, p_rodada));
  end loop;

  -- Nomes dos segredos do Vault (o VALOR da URL de envio é do ambiente: ver ADR 0036). Sem permissão, segue sem renomear.
  begin
    for r in select s.id, s.name from vault.secrets s where pg_temp.mapa(s.name, p_rodada) <> s.name loop
      update vault.secrets set name = pg_temp.mapa(r.name, p_rodada) where id = r.id;
    end loop;
  exception when others then
    raise notice 'segredos do Vault não renomeados (%): renomeie à mão, ver ADR 0036', sqlerrm;
  end;
end;
$$;

do $migracao$
declare
  r record;
  v_antes  bigint[];
  v_depois bigint[];
begin
  -- Contagens de antes, na ordem: conteúdo (informativos), notificações (avisos), imagens, preferências, aparelhos, entregas, configurações.
  v_antes := array[
    (select count(*) from public.informativos), (select count(*) from public.avisos), (select count(*) from public.imagens_informativo),
    (select count(*) from public.preferencias_aviso), (select count(*) from public.aparelhos_aviso), (select count(*) from public.entregas_aviso),
    (select count(*) from public.configuracoes_aviso)];

  -- Rodada A: alertas ao líder ao escalar (as duas funções que calculam e quem as chama).
  for r in select p.oid, p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace
            and (p.proname in ('avisos_da_vaga', 'avisos_para_vaga', 'salvar_vaga', 'decidir_troca_lider')) loop
    call pg_temp.reescrever_funcao(r.oid, 'A');
  end loop;

  call pg_temp.renomear_rodada('N');
  call pg_temp.renomear_rodada('C');

  v_depois := array[
    (select count(*) from public.avisos), (select count(*) from public.notificacoes), (select count(*) from public.imagens_aviso),
    (select count(*) from public.preferencias_notificacao), (select count(*) from public.aparelhos_notificacao), (select count(*) from public.entregas_notificacao),
    (select count(*) from public.configuracoes_notificacao)];
  if v_antes is distinct from v_depois then
    raise exception 'vocabulário: contagens diferentes depois da troca (antes %, depois %)', v_antes, v_depois;
  end if;
end;
$migracao$;
