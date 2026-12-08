-- Feature 015: avisos que pedem uma ação ficam "resolvidos" quando a pessoa age (RF-006; contratos banco-rpc.md §3, linhas "resolve"). Só tipos que pedem
-- ação (src/lib/avisos/tipos.ts, PEDE_ACAO), só da pessoa certa e só do mesmo conteúdo. Os gatilhos rodam como dono do banco porque `avisos` é fechada
-- para quem está logado; nenhum deles cria aviso (a criação é da próxima migração).

-- Responder a uma escala (confirmar, recusar ou mudar a resposta) resolve os avisos daquela escala dirigidos a quem respondeu.
create function public.avisos_resolver_resposta_escala()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.avisos
     set resolvido_em = now()
   where perfil_id = new.perfil_id
     and escala_id = new.escala_id
     and tipo in ('escala_incluida', 'escala_alterada', 'lembrete_escala_resposta')
     and resolvido_em is null;
  return null;
end;
$$;

create trigger avisos_resolver_resposta_escala
  after insert or update on public.respostas_escala
  for each row execute function public.avisos_resolver_resposta_escala();

-- Pedido de troca que sai de uma etapa de espera: a indicada respondeu (resolve "troca pedida") ou o líder decidiu (resolve "troca para aprovar", de
-- todos que decidem: quando um decide, o pedido deixa de esperar os outros).
create function public.avisos_resolver_pedido_troca()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.situacao is distinct from old.situacao then
    if old.situacao = 'aguardando_indicada' then
      update public.avisos set resolvido_em = now()
       where pedido_troca_id = new.id and tipo = 'troca_pedida' and resolvido_em is null;
    elsif old.situacao = 'aguardando_lider' then
      update public.avisos set resolvido_em = now()
       where pedido_troca_id = new.id and tipo = 'troca_para_aprovar' and resolvido_em is null;
    end if;
  end if;
  return null;
end;
$$;

create trigger avisos_resolver_pedido_troca
  after update of situacao on public.pedidos_troca
  for each row execute function public.avisos_resolver_pedido_troca();

-- Responder a qualquer data da consulta resolve os avisos da consulta de quem é dono da resposta (também quando o líder preencheu por ela).
create function public.avisos_resolver_resposta_disponibilidade()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.avisos a
     set resolvido_em = now()
   where a.perfil_id = new.perfil_id
     and a.consulta_id = (select d.consulta_id from public.datas_consulta d where d.id = new.data_id)
     and a.tipo in ('consulta_aberta', 'lembrete_consulta_prazo')
     and a.resolvido_em is null;
  return null;
end;
$$;

create trigger avisos_resolver_resposta_disponibilidade
  after insert on public.respostas_disponibilidade
  for each row execute function public.avisos_resolver_resposta_disponibilidade();

revoke execute on function public.avisos_resolver_resposta_escala() from public, anon, authenticated;
revoke execute on function public.avisos_resolver_pedido_troca() from public, anon, authenticated;
revoke execute on function public.avisos_resolver_resposta_disponibilidade() from public, anon, authenticated;
