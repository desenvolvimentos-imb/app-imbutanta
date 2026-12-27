-- Feature 033: repertório de músicas (biblioteca, músicas de cada culto e histórico de uso). Sem letra nem cifra: direito autoral (docs/folha-de-culto.md).
-- O Louvor é reconhecido pelo nome normalizado, como na 005 (`semear_regras_do_louvor_ao_mudar`).

create table public.musicas (
  id        uuid primary key default gen_random_uuid(),
  titulo    text not null check (char_length(titulo) between 1 and 120),
  autor     text not null default '' check (char_length(autor) <= 120),
  tom       text not null default '' check (tom ~ '^([A-G](#|b)?m?)?$'),
  link      text not null default '' check (link = '' or (char_length(link) <= 500 and link ~ '^https?://[^[:space:]]+$')),
  arquivada boolean not null default false
);
create unique index musicas_titulo_autor_unico on public.musicas (public.normalizar_nome_ministerio(titulo), public.normalizar_nome_ministerio(autor));

create table public.musicas_culto (
  id            uuid primary key default gen_random_uuid(),
  ocorrencia_id uuid not null references public.folhas_culto (ocorrencia_id) on delete cascade,
  musica_id     uuid not null references public.musicas (id) on delete restrict,
  momento_id    uuid references public.momentos_culto (id) on delete set null,
  ordem         integer not null,
  tom           text not null default '' check (tom ~ '^([A-G](#|b)?m?)?$'),
  observacao    text not null default '' check (char_length(observacao) <= 200)
);
create index musicas_culto_ocorrencia_idx on public.musicas_culto (ocorrencia_id, ordem);
create index musicas_culto_musica_idx on public.musicas_culto (musica_id);
create index musicas_culto_momento_idx on public.musicas_culto (momento_id) where momento_id is not null;

-- Versão própria: quem escolhe músicas não atrapalha quem está montando a ordem.
alter table public.folhas_culto add column versao_musicas integer not null default 0;

alter table public.musicas enable row level security;
alter table public.musicas_culto enable row level security;
revoke all on public.musicas, public.musicas_culto from anon, authenticated;

select public.historico_cobrir('folhas_culto', '{"area":"agenda","tipo":"culto","id":"ocorrencia_id","acao_fixa":"alterou","ocultas":["pregador_nome"],"pessoas":["pregador_id"],
  "ignorar":["versao","versao_musicas","alterada_em"],"via":{"tabela":"ocorrencias_evento","fk":"ocorrencia_id","pk":"id","nome":"Culto de {data}"}}');
select public.historico_cobrir('musicas', '{"area":"louvor","tipo":"musica","nome":"{titulo}","transicoes":{"arquivada":{"true":"arquivou"}}}');
select public.historico_cobrir_filho('musicas_culto', '{"area":"agenda","tipo":"culto","campo":"músicas","fk":"ocorrencia_id",
  "pai":{"tabela":"folhas_culto","pk":"ocorrencia_id","via":{"tabela":"ocorrencias_evento","fk":"ocorrencia_id","pk":"id","nome":"Culto de {data}"}}}');

-- Cuidam da biblioteca: administradores e líderes do Louvor.
create function public.cuido_das_musicas()
returns boolean language sql stable security definer set search_path = public
as $$
  select coalesce(public.papel_aprovado_atual() = 'administrador', false)
      or exists (select 1 from public.ministerios_que_lidero() l where public.normalizar_nome_ministerio(l.nome) = 'louvor');
$$;

-- Leem a biblioteca: quem cuida dela, quem participa do Louvor e quem organiza cultos.
create function public.vejo_as_musicas()
returns boolean language sql stable security definer set search_path = public
as $$
  select public.papel_aprovado_atual() is not null and (
    public.cuido_das_musicas() or public.organizo_cultos()
    or exists (select 1 from public.participacoes_ministerio pm join public.ministerios m on m.id = pm.ministerio_id
                where pm.perfil_id = auth.uid() and m.ativo and public.normalizar_nome_ministerio(m.nome) = 'louvor'));
$$;

-- Escolhem as músicas de um culto: quem cuida da biblioteca e quem está escalado nele como ministro(a) do Louvor, sem ter recusado.
create function public.escolho_musicas(p_ocorrencia uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select public.pode_ver_culto(p_ocorrencia) and (
    public.cuido_das_musicas()
    or exists (
      select 1 from public.escalas e
        join public.ministerios m on m.id = e.ministerio_id and m.ativo and public.normalizar_nome_ministerio(m.nome) = 'louvor'
        join public.vagas_escala v on v.escala_id = e.id and v.perfil_id = auth.uid()
        join public.funcoes_ministerio f on f.id = v.funcao_id
       where e.ocorrencia_id = p_ocorrencia and e.situacao = 'publicada'
         and (public.normalizar_nome_ministerio(f.nome) ~ '^ministr[oa]( |$)' or public.normalizar_nome_ministerio(v.rotulo) ~ '^ministr[oa]( |$)')
         and not exists (select 1 from public.respostas_escala r where r.escala_id = e.id and r.perfil_id = v.perfil_id and r.resposta = 'recusado')));
$$;

-- Biblioteca com o uso de cada música: última vez, próxima e quantas vezes nos últimos 12 meses (cultos não cancelados).
create function public.listar_musicas(p_busca text default '', p_arquivadas boolean default false, p_limite integer default 2000)
returns jsonb language plpgsql stable security definer set search_path = public
as $$
declare
  v_busca text := public.normalizar_nome_ministerio(coalesce(p_busca, ''));
  v_hoje date := public.hoje_sp();
begin
  if auth.uid() is null or not public.vejo_as_musicas() then
    return null;
  end if;
  return (
    with achadas as (
      select m.* from public.musicas m
       where m.arquivada = coalesce(p_arquivadas, false)
         and (v_busca = '' or position(v_busca in public.normalizar_nome_ministerio(m.titulo || ' ' || m.autor)) > 0)
    ), pagina as (
      select a.* from achadas a order by public.normalizar_nome_ministerio(a.titulo), a.id limit least(greatest(coalesce(p_limite, 2000), 1), 2000)
    ), usos as (
      select mc.musica_id, max(o.data) filter (where o.data <= v_hoje) as ultima, min(o.data) filter (where o.data > v_hoje) as proxima,
             count(distinct o.id) filter (where o.data <= v_hoje and o.data > v_hoje - interval '12 months') as vezes
        from public.musicas_culto mc join public.ocorrencias_evento o on o.id = mc.ocorrencia_id and not o.cancelada
       where mc.musica_id in (select id from pagina)
       group by mc.musica_id
    )
    select jsonb_build_object(
      'cuido', public.cuido_das_musicas(), 'total', (select count(*) from achadas),
      'itens', coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'titulo', p.titulo, 'autor', p.autor, 'tom', p.tom, 'link', p.link, 'arquivada', p.arquivada,
                 'ultima', u.ultima, 'proxima', u.proxima, 'vezes', coalesce(u.vezes, 0)) order by public.normalizar_nome_ministerio(p.titulo), p.id), '[]'::jsonb))
      from pagina p left join usos u on u.musica_id = p.id);
end;
$$;

create function public.ler_musica(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or not public.vejo_as_musicas() then
    return null;
  end if;
  return (
    select jsonb_build_object(
      'id', m.id, 'titulo', m.titulo, 'autor', m.autor, 'tom', m.tom, 'link', m.link, 'arquivada', m.arquivada, 'cuido', public.cuido_das_musicas(),
      'usos', coalesce((
        select jsonb_agg(jsonb_build_object('ocorrencia_id', t.id, 'titulo', t.titulo, 'data', t.data, 'tom', t.tom, 'pode_ver', public.pode_ver_culto(t.id)) order by t.data desc, t.id)
          from (select o.id, e.titulo, o.data, coalesce(nullif(mc.tom, ''), m.tom) as tom
                  from public.musicas_culto mc
                  join public.ocorrencias_evento o on o.id = mc.ocorrencia_id and not o.cancelada
                  join public.eventos e on e.id = o.evento_id
                 where mc.musica_id = m.id order by o.data desc, o.id limit 30) t), '[]'::jsonb))
      from public.musicas m where m.id = p_id);
end;
$$;

create function public.salvar_musica(p_id uuid, p_titulo text, p_autor text, p_tom text, p_link text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null or not public.cuido_das_musicas() then
    raise exception 'sem_permissao';
  end if;
  if p_id is null then
    insert into public.musicas (titulo, autor, tom, link)
    values (btrim(coalesce(p_titulo, '')), btrim(coalesce(p_autor, '')), coalesce(p_tom, ''), btrim(coalesce(p_link, ''))) returning id into v_id;
  else
    update public.musicas set titulo = btrim(coalesce(p_titulo, '')), autor = btrim(coalesce(p_autor, '')), tom = coalesce(p_tom, ''), link = btrim(coalesce(p_link, ''))
     where id = p_id returning id into v_id;
    if v_id is null then
      raise exception 'musica_nao_encontrada';
    end if;
  end if;
  return v_id;
exception
  when unique_violation then raise exception 'musica_duplicada';
  when check_violation then raise exception 'dados_invalidos';
end;
$$;

-- Nada se apaga: a música arquivada sai da escolha, mas continua nos cultos em que foi usada.
create function public.arquivar_musica(p_id uuid, p_arquivar boolean)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null or not public.cuido_das_musicas() then
    raise exception 'sem_permissao';
  end if;
  update public.musicas set arquivada = coalesce(p_arquivar, true) where id = p_id;
  if not found then
    raise exception 'musica_nao_encontrada';
  end if;
end;
$$;

create function public.ler_musicas_culto(p_ocorrencia uuid)
returns jsonb language plpgsql stable security definer set search_path = public
as $$
begin
  if auth.uid() is null or not public.pode_ver_culto(p_ocorrencia) then
    return null;
  end if;
  return jsonb_build_object(
    'versao', coalesce((select versao_musicas from public.folhas_culto where ocorrencia_id = p_ocorrencia), 0),
    'escolho', public.escolho_musicas(p_ocorrencia),
    'itens', coalesce((
      select jsonb_agg(jsonb_build_object('id', mc.id, 'musica_id', m.id, 'titulo', m.titulo, 'autor', m.autor, 'link', m.link, 'tom_original', m.tom,
                                          'tom', mc.tom, 'observacao', mc.observacao, 'momento_id', mc.momento_id) order by mc.ordem, mc.id)
        from public.musicas_culto mc join public.musicas m on m.id = mc.musica_id
       where mc.ocorrencia_id = p_ocorrencia), '[]'::jsonb));
end;
$$;

-- Substitui a lista de músicas do culto. Música arquivada só fica se já estava.
create function public.salvar_musicas_culto(p_ocorrencia uuid, p_versao integer, p_itens jsonb)
returns integer language plpgsql security definer set search_path = public
as $$
declare
  v_f public.folhas_culto;
  v_antigas uuid[];
begin
  if auth.uid() is null or not public.escolho_musicas(p_ocorrencia) then
    raise exception 'sem_permissao';
  end if;
  if jsonb_typeof(p_itens) is distinct from 'array' or jsonb_array_length(p_itens) > 30 then
    raise exception 'dados_invalidos';
  end if;
  v_f := public.travar_folha(p_ocorrencia);
  if v_f.versao_musicas is distinct from p_versao then
    raise exception 'folha_mudou';
  end if;
  select coalesce(array_agg(musica_id), '{}') into v_antigas from public.musicas_culto where ocorrencia_id = p_ocorrencia;
  if exists (select 1 from jsonb_array_elements(p_itens) x
              where not exists (select 1 from public.musicas m where m.id::text = x ->> 'musica_id' and (not m.arquivada or m.id = any (v_antigas)))) then
    raise exception 'musica_nao_encontrada';
  end if;
  begin
    delete from public.musicas_culto where ocorrencia_id = p_ocorrencia;
    -- Momento que saiu da ordem enquanto a pessoa escolhia vira "sem momento".
    insert into public.musicas_culto (ocorrencia_id, musica_id, momento_id, ordem, tom, observacao)
    select p_ocorrencia, (x ->> 'musica_id')::uuid, (select mo.id from public.momentos_culto mo where mo.ocorrencia_id = p_ocorrencia and mo.id::text = x ->> 'momento_id'),
           n, coalesce(x ->> 'tom', ''), btrim(coalesce(x ->> 'observacao', ''))
      from jsonb_array_elements(p_itens) with ordinality t (x, n);
  exception when check_violation then
    raise exception 'dados_invalidos';
  end;
  update public.folhas_culto set versao_musicas = versao_musicas + 1, alterada_em = clock_timestamp() where ocorrencia_id = p_ocorrencia;
  return v_f.versao_musicas + 1;
end;
$$;

revoke execute on function public.cuido_das_musicas(), public.vejo_as_musicas(), public.escolho_musicas(uuid), public.listar_musicas(text, boolean, integer),
  public.ler_musica(uuid), public.salvar_musica(uuid, text, text, text, text), public.arquivar_musica(uuid, boolean), public.ler_musicas_culto(uuid),
  public.salvar_musicas_culto(uuid, integer, jsonb) from public, anon, authenticated;
grant execute on function public.cuido_das_musicas(), public.vejo_as_musicas(), public.listar_musicas(text, boolean, integer), public.ler_musica(uuid),
  public.salvar_musica(uuid, text, text, text, text), public.arquivar_musica(uuid, boolean), public.ler_musicas_culto(uuid),
  public.salvar_musicas_culto(uuid, integer, jsonb) to authenticated;
