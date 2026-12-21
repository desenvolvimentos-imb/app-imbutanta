-- Bíblia (030, PR 3, T029): anotações editoriais das referências bíblicas de cada BLOCO DE TEXTO de um estudo.
-- Mesmo desenho do aviso (PR 2): coluna JSONB com padrão vazio no próprio bloco ("Manter como texto" e referência explícita);
-- estudos antigos seguem com a detecção automática. O banco confere só a FORMA; a conferência de que cada anotação bate com o texto
-- (UTF-16) é do servidor do app, e na leitura toda anotação que não confere com o texto atual é descartada (link nunca enganoso).
-- `salvar_estudo` não muda: o `on conflict (id) do update` dele não toca esta coluna, então as anotações sobrevivem a cada gravação.
-- Anotações NÃO são dado pessoal: posições no texto e um alvo canônico (livro/capítulo/versículos), nunca texto bíblico.

alter table public.blocos_estudo
  add column referencias_biblicas jsonb not null default '[]'::jsonb;

alter table public.blocos_estudo
  add constraint blocos_estudo_referencias_biblicas_forma check (
    jsonb_typeof(referencias_biblicas) = 'array'
    and jsonb_array_length(referencias_biblicas) <= 50
    and octet_length(referencias_biblicas::text) <= 20000
  );

-- Quem lê o bloco (política `blocos_estudo_ler`) lê as anotações dele; o `GRANT` é por coluna nesta tabela.
grant select (referencias_biblicas) on public.blocos_estudo to authenticated;

-- Grava as anotações de VÁRIOS blocos de texto do mesmo estudo, de uma vez: `p_blocos` é uma lista de
-- `{ "bloco_id": uuid, "referencias": [anotação…] }`. Só quem gere o estudo (a mesma regra de editar). Não mexe em `editado_em`:
-- decidir que uma referência fica como texto não é edição do conteúdo.
create function public.salvar_referencias_estudo(p_id uuid, p_blocos jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lista jsonb := coalesce(p_blocos, '[]'::jsonb);
  v_entrada jsonb;
  v_bloco uuid;
  v_refs jsonb;
  v_item jsonb;
  v_vistos uuid[] := '{}';
begin
  perform public.exigir_gestor_estudo(p_id);
  if jsonb_typeof(v_lista) <> 'array' or jsonb_array_length(v_lista) > 200 then
    raise exception 'referencias_invalidas';
  end if;
  for v_entrada in select * from jsonb_array_elements(v_lista) loop
    if jsonb_typeof(v_entrada) <> 'object' or not public.chaves_json_ok(v_entrada, array['bloco_id', 'referencias']) then
      raise exception 'referencias_invalidas';
    end if;
    v_bloco := public.uuid_ou_nulo(v_entrada ->> 'bloco_id');
    v_refs := v_entrada -> 'referencias';
    if v_bloco is null or v_bloco = any (v_vistos)
       or jsonb_typeof(v_refs) is distinct from 'array' or jsonb_array_length(v_refs) > 50 or octet_length(v_refs::text) > 20000 then
      raise exception 'referencias_invalidas';
    end if;
    v_vistos := v_vistos || v_bloco;
    -- O bloco tem de ser de TEXTO e deste estudo.
    if not exists (select 1 from public.blocos_estudo b where b.id = v_bloco and b.estudo_id = p_id and b.tipo = 'texto') then
      raise exception 'referencias_invalidas';
    end if;
    for v_item in select * from jsonb_array_elements(v_refs) loop
      if jsonb_typeof(v_item) <> 'object'
         or coalesce(v_item ->> 'tipo', '') not in ('ignorar', 'referencia')
         or jsonb_typeof(v_item -> 'inicio') <> 'number'
         or jsonb_typeof(v_item -> 'fim') <> 'number'
         or jsonb_typeof(v_item -> 'texto_esperado') <> 'string'
         or (v_item ->> 'tipo' = 'referencia' and jsonb_typeof(v_item -> 'referencia') <> 'object')
         or (v_item ->> 'tipo' = 'ignorar' and v_item ? 'referencia') then
        raise exception 'referencias_invalidas';
      end if;
      if (v_item ->> 'inicio')::numeric < 0 or (v_item ->> 'fim')::numeric <= (v_item ->> 'inicio')::numeric then
        raise exception 'referencias_invalidas';
      end if;
    end loop;
    update public.blocos_estudo set referencias_biblicas = v_refs where id = v_bloco;
  end loop;
end;
$$;

revoke execute on function public.salvar_referencias_estudo(uuid, jsonb) from public, anon;
grant execute on function public.salvar_referencias_estudo(uuid, jsonb) to authenticated;
