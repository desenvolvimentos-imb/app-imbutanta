-- Auxiliares para testar a ESCRITA dos estudos (feature 010), usados depois de `estudos_matriz.inc` (que traz `como`,
-- `mapa_tenta` etc.). Mesma extensão `.inc` de propósito (`supabase test db` executa todo `.sql` como se fosse teste).
-- Tudo em `pg_temp` (some com a sessão).

-- Roda `salvar_estudo` COMO o ator e devolve o id (texto) ou o texto do erro. Um erro desfaz só aquela chamada.
create function pg_temp.salvar(p_ator text, p_id uuid, p_min uuid, p_titulo text, p_resumo text, p_capa jsonb, p_blocos jsonb)
returns text language plpgsql as $$
declare
  v text;
begin
  perform pg_temp.como(p_ator);
  begin
    v := public.salvar_estudo(p_id, p_min, p_titulo, p_resumo, p_capa, p_blocos)::text;
  exception when others then
    v := sqlerrm;
  end;
  reset role;
  return v;
end $$;

-- Atalho: o ADM salva (título e blocos; resumo fixo, sem capa).
create function pg_temp.salvar_adm(p_id uuid, p_titulo text, p_blocos jsonb) returns text language sql as $$
  select pg_temp.salvar('ADM', p_id, null, p_titulo, 'Resumo', null, p_blocos)
$$;

-- Roda `guardar_imagem_pendente_estudo` COMO o ator e devolve o id (texto) ou o texto do erro.
create function pg_temp.guardar(p_ator text, p_papel text, p_largura integer, p_altura integer, p_leitura bytea, p_miniatura bytea)
returns text language plpgsql as $$
declare
  v text;
begin
  perform pg_temp.como(p_ator);
  begin
    v := public.guardar_imagem_pendente_estudo(p_papel::public.papel_imagem_estudo, p_largura, p_altura, p_leitura, p_miniatura)::text;
  exception when others then
    v := sqlerrm;
  end;
  reset role;
  return v;
end $$;

-- Identificador fixo de blocos novos e os três tipos de bloco, em JSON.
create function pg_temp.u(n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-b0000000' || lpad(n::text, 4, '0'))::uuid
$$;
create function pg_temp.bt(n integer, p_texto text) returns jsonb language sql immutable as $$
  select jsonb_build_object('id', pg_temp.u(n), 'tipo', 'texto', 'texto', p_texto)
$$;
create function pg_temp.bv(n integer, p_video text, p_titulo text, p_previa uuid default null) returns jsonb language sql immutable as $$
  select jsonb_build_object('id', pg_temp.u(n), 'tipo', 'video', 'video_id', p_video, 'titulo', p_titulo)
         || case when p_previa is null then '{}'::jsonb else jsonb_build_object('previa_id', p_previa) end
$$;
-- Bloco de fotos a partir de uma lista de (imagem_id, descricao, legenda).
create function pg_temp.bf(n integer, p_fotos jsonb) returns jsonb language sql immutable as $$
  select jsonb_build_object('id', pg_temp.u(n), 'tipo', 'fotos', 'fotos', p_fotos)
$$;
create function pg_temp.foto(p_imagem uuid, p_descricao text, p_legenda text default null) returns jsonb language sql immutable as $$
  select jsonb_build_object('imagem_id', p_imagem, 'descricao', p_descricao, 'legenda', p_legenda)
$$;

-- JPEG de tamanho exato (o mínimo válido mais zeros), para testar os tetos.
create function pg_temp.jpeg_de(p_bytes integer) returns bytea language sql immutable as $$
  select pg_temp.jpeg() || decode(repeat('00', greatest(p_bytes - octet_length(pg_temp.jpeg()), 0)), 'hex')
$$;

-- Uma pendente guardada direto (dono do banco), para montar cenários sem passar pela função.
create function pg_temp.pendente_direta(p_dono text, p_papel text, p_criado_em timestamptz default now()) returns uuid language plpgsql as $$
declare
  v uuid;
begin
  insert into public.imagens_pendentes_estudo (criado_por, papel, largura, altura, leitura, miniatura, criado_em)
  values (pg_temp.ator(p_dono), p_papel::public.papel_imagem_estudo, 1, 1, pg_temp.jpeg(),
          case when p_papel = 'capa' then pg_temp.jpeg() end, p_criado_em)
  returning id into v;
  return v;
end $$;

reset role;
