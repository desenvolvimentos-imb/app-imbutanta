-- Feature 015: envio ao aparelho e agendador. Quem chama `reservar_entregas_aviso` e `remover_aparelhos_inalcancaveis` é SÓ a rota do servidor de envio (service_role).
-- O agendador (`pg_cron`) roda dentro do banco: lembretes e limpeza são SQL puro; o envio chama a rota por `pg_net` só quando há entrega vencida.

-- Reserva (uma vez por aparelho): numa só instrução marca `enviada_em` das entregas vencidas e devolve, para cada uma, os aparelhos ATIVOS que existiam quando o aviso nasceu,
-- de contas ainda aprovadas e com "No aparelho" ainda ligado. Quem reserva é o único a enviar (`for update skip locked`): duas chamadas simultâneas nunca enviam o mesmo aviso.
-- Devolve só o necessário para enviar: o tipo (de onde sai o texto genérico), o aviso e os dados técnicos do aparelho. Nenhum título, dado nem mensagem.
create function public.reservar_entregas_aviso(p_limite integer default 50)
returns table (aviso_id uuid, tipo public.tipo_aviso, aparelho_id uuid, endpoint text, chave_p256dh text, chave_auth text)
language sql
security definer
set search_path = public
as $$
  with reservadas as (
    update public.entregas_aviso e
       set enviada_em = public.agora_sp()
     where (e.aviso_id, e.canal) in (
             select e2.aviso_id, e2.canal
               from public.entregas_aviso e2
              where e2.enviada_em is null and e2.canal = 'aparelho' and e2.enviar_apos <= public.agora_sp()
              order by e2.enviar_apos, e2.aviso_id
              limit greatest(least(coalesce(p_limite, 50), 200), 1)
                for update skip locked)
    returning e.aviso_id
  )
  select a.id, a.tipo, d.id, d.endpoint, d.chave_p256dh, d.chave_auth
    from reservadas r
    join public.avisos a on a.id = r.aviso_id
    join public.perfis p on p.id = a.perfil_id and p.situacao = 'aprovado'
    join public.aparelhos_aviso d on d.perfil_id = a.perfil_id and d.estado = 'ativo' and d.ativado_em <= a.criado_em
   where public.preferencia_efetiva(a.perfil_id, a.categoria, 'aparelho')
   order by a.criado_em, a.id, d.id;
$$;

-- Aparelhos que o serviço de entrega disse não existirem mais (404 ou 410): saem da lista (RF-039). Só os ids dados.
create function public.remover_aparelhos_inalcancaveis(p_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_removidos integer;
begin
  delete from public.aparelhos_aviso where id = any (coalesce(p_ids, '{}'::uuid[]));
  get diagnostics v_removidos = row_count;
  return v_removidos;
end;
$$;

revoke execute on function public.reservar_entregas_aviso(integer) from public, anon, authenticated;
revoke execute on function public.remover_aparelhos_inalcancaveis(uuid[]) from public, anon, authenticated;
grant execute on function public.reservar_entregas_aviso(integer) to service_role;
grant execute on function public.remover_aparelhos_inalcancaveis(uuid[]) to service_role;

-- Agendador ------------------------------------------------------------------------------------------------------------------------------------------------------
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- Chama a rota de envio SÓ se há entrega vencida e o Vault tem o endereço e o segredo (configurados à mão, uma vez por ambiente; nunca em migração). Sem o Vault
-- (banco local, CI), não faz nada. A chamada é assíncrona e tem tempo limite de 30 s.
create function public.disparar_envio_avisos()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_url     text;
  v_segredo text;
begin
  if not exists (select 1 from public.entregas_aviso e where e.enviada_em is null and e.canal = 'aparelho' and e.enviar_apos <= public.agora_sp()) then
    return;
  end if;
  select ds.decrypted_secret into v_url from vault.decrypted_secrets ds where ds.name = 'url_envio_avisos';
  select ds.decrypted_secret into v_segredo from vault.decrypted_secrets ds where ds.name = 'segredo_envio_avisos';
  if coalesce(v_url, '') = '' or coalesce(v_segredo, '') = '' then
    return;
  end if;
  perform net.http_post(url := v_url, headers := jsonb_build_object('Authorization', 'Bearer ' || v_segredo, 'Content-Type', 'application/json'),
                        body := '{}'::jsonb, timeout_milliseconds := 30000);
end;
$$;

revoke execute on function public.disparar_envio_avisos() from public, anon, authenticated;

-- Os três trabalhos (nome fixo: rodar a migração de novo atualiza em vez de duplicar). Horários do `pg_cron` são UTC: 3h de São Paulo = 6h UTC.
select cron.schedule('enviar-avisos', '*/2 * * * *', 'select public.disparar_envio_avisos()');
select cron.schedule('gerar-lembretes', '*/30 * * * *', 'select public.gerar_lembretes()');
select cron.schedule('limpar-avisos', '0 6 * * *', 'select public.limpar_avisos_antigos()');
