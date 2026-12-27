-- Feature 035 (ADR 0047): o que cada ministério faz no culto é uma configuração dele, e a aba Cultos mostra a cada equipe o que lhe cabe.
-- `serve_no_culto` e `organiza_culto` já existiam (031). Aqui entram: quem cuida das músicas (antes, o ministério de nome "Louvor") e se, no
-- ministério que monta a ordem, só os líderes editam.

alter table public.ministerios add column cuida_das_musicas boolean not null default false;
alter table public.ministerios add column so_lideres_organizam boolean not null default false;
create unique index ministerios_um_cuida_das_musicas on public.ministerios (cuida_das_musicas) where cuida_das_musicas;

-- Ninguém perde nada: o Louvor de hoje continua cuidando das músicas. Daqui em diante, o nome não dá nem tira a função.
select set_config('historico.lote', 'migracao', true);
update public.ministerios set cuida_das_musicas = true
 where id = (select id from public.ministerios where ativo and public.normalizar_nome_ministerio(nome) = 'louvor' order by id limit 1);
select set_config('historico.lote', '', true);

-- ─── Ver e editar deixam de ser a mesma coisa ───
-- Participa do ministério que monta a ordem (ou administra): VÊ as folhas, mesmo quando só os líderes editam.
create function public.acompanho_cultos()
returns boolean language sql stable security definer set search_path = public
as $$
  select coalesce(public.papel_aprovado_atual() = 'administrador', false)
      or exists (select 1 from public.participacoes_ministerio pm
                   join public.ministerios m on m.id = pm.ministerio_id and m.ativo and m.organiza_culto
                   join public.perfis p on p.id = pm.perfil_id and p.situacao = 'aprovado'
                  where pm.perfil_id = auth.uid());
$$;

-- EDITA a ordem, a pregação e o resto do que o ministério responsável faz.
create or replace function public.organizo_cultos()
returns boolean language sql stable security definer set search_path = public
as $$
  select coalesce(public.papel_aprovado_atual() = 'administrador', false)
      or exists (select 1 from public.participacoes_ministerio pm
                   join public.ministerios m on m.id = pm.ministerio_id and m.ativo and m.organiza_culto
                   join public.perfis p on p.id = pm.perfil_id and p.situacao = 'aprovado'
                  where pm.perfil_id = auth.uid() and (pm.papel = 'lider' or not m.so_lideres_organizam));
$$;

create or replace function public.pode_ver_culto(p_ocorrencia uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select coalesce(
    public.papel_aprovado_atual() is not null
    and public.eh_culto(p_ocorrencia)
    and (
      public.acompanho_cultos()
      or public.escalado_no_culto(p_ocorrencia, auth.uid())
      or public.serve_na_folha(p_ocorrencia, auth.uid())
      or exists (select 1 from public.ministerios_que_lidero() l
                   join public.ministerios m on m.id = l.id
                  where m.serve_no_culto
                     or exists (select 1 from public.escalas e where e.ocorrencia_id = p_ocorrencia and e.ministerio_id = m.id and e.situacao <> 'cancelada'))
    ), false);
$$;

-- ─── Músicas: pela função do ministério, não pelo nome ───
create or replace function public.cuido_das_musicas()
returns boolean language sql stable security definer set search_path = public
as $$
  select coalesce(public.papel_aprovado_atual() = 'administrador', false)
      or exists (select 1 from public.ministerios_que_lidero() l join public.ministerios m on m.id = l.id where m.ativo and m.cuida_das_musicas);
$$;

create or replace function public.vejo_as_musicas()
returns boolean language sql stable security definer set search_path = public
as $$
  select public.papel_aprovado_atual() is not null and (
    public.cuido_das_musicas() or public.acompanho_cultos()
    or exists (select 1 from public.participacoes_ministerio pm join public.ministerios m on m.id = pm.ministerio_id
                where pm.perfil_id = auth.uid() and m.ativo and m.cuida_das_musicas));
$$;

-- Quem está escalado no culto, pelo ministério que cuida das músicas, em função que começa com "Ministro" ou "Ministra", sem ter recusado. Interna.
create function public.ministros_do_culto(p_ocorrencia uuid)
returns table (perfil_id uuid, nome text) language sql stable security definer set search_path = public
as $$
  select distinct p.id, p.nome
    from public.escalas e
    join public.ministerios m on m.id = e.ministerio_id and m.ativo and m.cuida_das_musicas
    join public.vagas_escala v on v.escala_id = e.id
    join public.perfis p on p.id = v.perfil_id
    join public.funcoes_ministerio f on f.id = v.funcao_id
   where e.ocorrencia_id = p_ocorrencia and e.situacao = 'publicada'
     and (public.normalizar_nome_ministerio(f.nome) ~ '^ministr[oa]( |$)' or public.normalizar_nome_ministerio(v.rotulo) ~ '^ministr[oa]( |$)')
     and not exists (select 1 from public.respostas_escala r where r.escala_id = e.id and r.perfil_id = v.perfil_id and r.resposta = 'recusado');
$$;

create or replace function public.escolho_musicas(p_ocorrencia uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select public.pode_ver_culto(p_ocorrencia)
     and (public.cuido_das_musicas() or exists (select 1 from public.ministros_do_culto(p_ocorrencia) x where x.perfil_id = auth.uid()));
$$;

-- ─── Configurar: só administrador, um ministério por vez ───
-- "Monta a ordem" e "Cuida das músicas" pertencem a um só: ao ligar aqui, saem de onde estavam.
create function public.configurar_funcoes_ministerio(p_ministerio uuid, p_serve boolean, p_organiza boolean, p_so_lideres boolean, p_musicas boolean)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null or public.papel_aprovado_atual() is distinct from 'administrador' then
    raise exception 'sem_permissao';
  end if;
  if p_serve is null or p_organiza is null or p_so_lideres is null or p_musicas is null
     or not exists (select 1 from public.ministerios where id = p_ministerio and ativo) then
    raise exception 'dados_invalidos';
  end if;
  -- Primeiro sai de quem tinha (os índices únicos não admitem dois nem por um instante).
  if p_organiza then
    update public.ministerios set organiza_culto = false, so_lideres_organizam = false where organiza_culto and id <> p_ministerio;
  end if;
  if p_musicas then
    update public.ministerios set cuida_das_musicas = false where cuida_das_musicas and id <> p_ministerio;
  end if;
  update public.ministerios
     set serve_no_culto = p_serve, organiza_culto = p_organiza, so_lideres_organizam = p_organiza and p_so_lideres, cuida_das_musicas = p_musicas
   where id = p_ministerio
     and (serve_no_culto, organiza_culto, so_lideres_organizam, cuida_das_musicas) is distinct from (p_serve, p_organiza, p_organiza and p_so_lideres, p_musicas);
end;
$$;

-- ─── A aba Cultos ───
-- Os cultos das próximas cinco semanas (e os mais adiante que já têm escala do ministério), com o que cabe a ESTE ministério. Quem não participa nem
-- gere recebe nulo. Rascunho só aparece para quem gere; para os demais, é como se a escala não existisse.
create function public.cultos_do_ministerio(p_ministerio uuid)
returns jsonb language plpgsql stable security definer set search_path = public
as $$
declare
  v_m public.ministerios;
  v_gere boolean;
  v_hoje date := public.hoje_sp();
begin
  if auth.uid() is null or public.papel_aprovado_atual() is null then
    return null;
  end if;
  select * into v_m from public.ministerios where id = p_ministerio and ativo;
  v_gere := public.eh_gestor_de(p_ministerio);
  if v_m.id is null or not (v_gere or public.eh_participante_de(p_ministerio)) then
    return null;
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'ocorrencia_id', o.id, 'titulo', ev.titulo, 'data', o.data, 'hora_inicio', o.hora_inicio, 'cancelado', o.cancelada,
             'pode_ver', public.pode_ver_culto(o.id),
             'nao_serve', exists (select 1 from public.equipes_fora_do_culto x where x.ocorrencia_id = o.id and x.ministerio_id = v_m.id),
             'escala', case when es.id is not null then jsonb_build_object(
               'id', es.id, 'situacao', es.situacao,
               'pessoas', (select count(distinct v.perfil_id) from public.vagas_escala v where v.escala_id = es.id),
               'vagas_abertas', (select count(*) from public.vagas_escala v where v.escala_id = es.id
                                   and (v.perfil_id is null or (v_gere and exists (select 1 from public.respostas_escala r
                                          where r.escala_id = es.id and r.perfil_id = v.perfil_id and r.resposta = 'recusado')))),
               'sem_resposta', case when v_gere and es.situacao = 'publicada' then
                 (select count(distinct v.perfil_id) from public.vagas_escala v where v.escala_id = es.id and v.perfil_id is not null
                     and not exists (select 1 from public.respostas_escala r where r.escala_id = es.id and r.perfil_id = v.perfil_id)) else 0 end) end,
             'folha', case when v_m.organiza_culto then jsonb_build_object(
               'edito', public.organizo_cultos(),
               'momentos', (select count(*) from public.momentos_culto mo where mo.ocorrencia_id = o.id),
               'pregador', coalesce((select nome from public.perfis where id = f.pregador_id), nullif(f.pregador_nome, '')),
               'tema', coalesce(nullif(f.tema, ''), nullif(f.texto_base, '')),
               'equipes', coalesce((
                 select jsonb_agg(jsonb_build_object('nome', t.nome, 'sem_escala', t.escala_id is null, 'vagas_vazias', t.vazias) order by t.nome)
                   from (select q.nome, q.escala_id,
                                (select count(*) from public.vagas_escala v where v.escala_id = q.escala_id
                                    and (v.perfil_id is null or exists (select 1 from public.respostas_escala r
                                          where r.escala_id = v.escala_id and r.perfil_id = v.perfil_id and r.resposta = 'recusado'))) as vazias
                           from public.equipes_do_culto(o.id) q
                          where q.situacao <> 'nao_serve' and q.ministerio_id <> v_m.id) t
                  where t.escala_id is null or t.vazias > 0), '[]'::jsonb),
               'outras_equipes', (select count(*) from public.equipes_do_culto(o.id) q where q.situacao <> 'nao_serve' and q.ministerio_id <> v_m.id)) end,
             'musicas', case when v_m.cuida_das_musicas then jsonb_build_object(
               'edito', public.escolho_musicas(o.id),
               'quantas', (select count(*) from public.musicas_culto mc where mc.ocorrencia_id = o.id),
               'ministros', coalesce((select jsonb_agg(x.nome order by x.nome) from public.ministros_do_culto(o.id) x), '[]'::jsonb)) end)
           order by o.data, coalesce(o.hora_inicio, '00:00'::time), o.id)
      from public.ocorrencias_evento o
      join public.eventos ev on ev.id = o.evento_id and ev.tipo = 'culto'
      left join public.folhas_culto f on f.ocorrencia_id = o.id
      left join public.escalas es on es.ocorrencia_id = o.id and es.ministerio_id = v_m.id and (es.situacao = 'publicada' or (v_gere and es.situacao = 'rascunho'))
     where o.data >= v_hoje and (o.data <= v_hoje + 35 or es.id is not null)), '[]'::jsonb);
end;
$$;

-- ─── Lembretes do Início ───
-- O que falta nos cultos dos próximos sete dias e cabe a ESTA pessoa: líderes do ministério com a função e quem ele escalou no culto (se puder
-- editar). Sem ministério com a função, os administradores. Todos da equipe podem editar, mas lembrar a todos é não lembrar ninguém.
create function public.lembretes_dos_cultos()
returns jsonb language plpgsql stable security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_admin boolean := coalesce(public.papel_aprovado_atual() = 'administrador', false);
  v_hoje date := public.hoje_sp();
  v_ordem uuid := (select id from public.ministerios where ativo and organiza_culto);
  v_musicas uuid := (select id from public.ministerios where ativo and cuida_das_musicas);
  v_lidero_ordem boolean;
  v_lidero_musicas boolean;
  v_organizo boolean := public.organizo_cultos();
begin
  if v_uid is null or public.papel_aprovado_atual() is null then
    return '[]'::jsonb;
  end if;
  v_lidero_ordem := case when v_ordem is null then v_admin else exists (select 1 from public.ministerios_que_lidero() l where l.id = v_ordem) end;
  v_lidero_musicas := case when v_musicas is null then v_admin else exists (select 1 from public.ministerios_que_lidero() l where l.id = v_musicas) end;
  return coalesce((
    select jsonb_agg(jsonb_build_object('ocorrencia_id', t.id, 'data', t.data, 'ordem_ministerio', v_ordem, 'musicas_ministerio', v_musicas,
                                        'sem_ordem', t.sem_ordem, 'sem_pregador', t.sem_pregador, 'sem_musicas', t.sem_musicas)
                     order by t.data, t.hora_inicio, t.id)
      from (
        select o.id, o.data, coalesce(o.hora_inicio, '00:00'::time) as hora_inicio,
               c.ordem and not exists (select 1 from public.momentos_culto m where m.ocorrencia_id = o.id) as sem_ordem,
               c.ordem and not exists (select 1 from public.folhas_culto f where f.ocorrencia_id = o.id and (f.pregador_id is not null or f.pregador_nome <> '')) as sem_pregador,
               c.musicas and not exists (select 1 from public.musicas_culto m where m.ocorrencia_id = o.id) as sem_musicas
          from public.ocorrencias_evento o
          join public.eventos ev on ev.id = o.evento_id and ev.tipo = 'culto'
          cross join lateral (select
            v_lidero_ordem or (v_organizo and exists (
              select 1 from public.escalas e join public.vagas_escala v on v.escala_id = e.id and v.perfil_id = v_uid
               where e.ocorrencia_id = o.id and e.ministerio_id = v_ordem and e.situacao = 'publicada'
                 and not exists (select 1 from public.respostas_escala r where r.escala_id = e.id and r.perfil_id = v_uid and r.resposta = 'recusado'))) as ordem,
            v_lidero_musicas or exists (select 1 from public.ministros_do_culto(o.id) x where x.perfil_id = v_uid) as musicas) c
         where not o.cancelada and o.data between v_hoje and v_hoje + 7
      ) t
     where t.sem_ordem or t.sem_pregador or t.sem_musicas), '[]'::jsonb);
end;
$$;

revoke execute on function public.acompanho_cultos(), public.ministros_do_culto(uuid), public.cultos_do_ministerio(uuid), public.lembretes_dos_cultos(),
  public.configurar_funcoes_ministerio(uuid, boolean, boolean, boolean, boolean) from public, anon, authenticated;
grant execute on function public.cultos_do_ministerio(uuid), public.lembretes_dos_cultos(),
  public.configurar_funcoes_ministerio(uuid, boolean, boolean, boolean, boolean) to authenticated;
