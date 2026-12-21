-- Bíblia (030, PR 2, T029): anotações editoriais das referências bíblicas do TEXTO de um aviso.
-- "Manter como texto" (supressão do link automático) e referência explícita ficam junto do campo, numa coluna JSONB com
-- padrão vazio: avisos antigos continuam com a detecção automática normal. O banco confere só a FORMA (lista pequena de
-- objetos com os campos esperados); a conferência de que cada anotação bate com o texto (UTF-16) é do servidor do app e,
-- na leitura, toda anotação que não confere com o texto atual é descartada (link nunca enganoso).
-- Anotações NÃO são dado pessoal: guardam posições no texto e um alvo canônico (livro/capítulo/versículos), nunca texto bíblico.

alter table public.avisos
  add column referencias_biblicas jsonb not null default '[]'::jsonb;

alter table public.avisos
  add constraint avisos_referencias_biblicas_forma check (
    jsonb_typeof(referencias_biblicas) = 'array'
    and jsonb_array_length(referencias_biblicas) <= 50
    and octet_length(referencias_biblicas::text) <= 20000
  );

-- Quem lê o aviso lê as anotações dele (a política `avisos_ler` já decide quais linhas); o `GRANT` é por coluna nesta tabela.
grant select (referencias_biblicas) on public.avisos to authenticated;

-- A leitura (visão com `security_invoker`) passa a trazer as anotações, no fim da lista de colunas.
create or replace view public.avisos_leitura with (security_invoker = true) as
 select id,
    ministerio_id,
    nome_do_ministerio(ministerio_id) as ministerio_nome,
    titulo,
    texto,
    "left"(texto, 400) as trecho,
    situacao,
    situacao_efetiva_aviso(situacao, validade) as situacao_efetiva,
    fixado,
    validade,
    publicado_em,
    editado_em,
    aviso_novo(publicado_em) as novo,
    imagem_alt,
    imagem_versao,
    referencias_biblicas
   from public.avisos i;

-- Grava as anotações do texto de UM aviso. Só quem gere o aviso (a mesma regra de editar). Não mexe em `editado_em`: decidir
-- que uma referência fica como texto não é edição do conteúdo e não deve aparecer como "Editado em" para os leitores.
create function public.salvar_referencias_aviso(p_id uuid, p_referencias jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lista jsonb := coalesce(p_referencias, '[]'::jsonb);
  v_item jsonb;
begin
  perform public.exigir_gestor_aviso(p_id);
  if jsonb_typeof(v_lista) <> 'array' or jsonb_array_length(v_lista) > 50 or octet_length(v_lista::text) > 20000 then
    raise exception 'referencias_invalidas';
  end if;
  for v_item in select * from jsonb_array_elements(v_lista) loop
    if jsonb_typeof(v_item) <> 'object'
       or coalesce(v_item->>'tipo', '') not in ('ignorar', 'referencia')
       or jsonb_typeof(v_item->'inicio') <> 'number'
       or jsonb_typeof(v_item->'fim') <> 'number'
       or jsonb_typeof(v_item->'texto_esperado') <> 'string'
       or (v_item->>'tipo' = 'referencia' and jsonb_typeof(v_item->'referencia') <> 'object')
       or (v_item->>'tipo' = 'ignorar' and v_item ? 'referencia') then
      raise exception 'referencias_invalidas';
    end if;
    if (v_item->>'inicio')::numeric < 0 or (v_item->>'fim')::numeric <= (v_item->>'inicio')::numeric then
      raise exception 'referencias_invalidas';
    end if;
  end loop;
  update public.avisos set referencias_biblicas = v_lista where id = p_id;
end;
$$;

revoke execute on function public.salvar_referencias_aviso(uuid, jsonb) from public, anon;
grant execute on function public.salvar_referencias_aviso(uuid, jsonb) to authenticated;
