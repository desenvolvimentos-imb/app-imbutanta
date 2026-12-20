-- Feature 030 (T008): catálogo ESTRUTURAL das versões da Bíblia. NENHUM texto bíblico: só metadados, licença e a estrutura (livros, capítulos, números de
-- unidades existentes) que as RPCs de gravação usarão para validar referências (nunca contagens vindas do cliente). Contrato: banco-e-sincronizacao.md.
--   * Leitura pública (anon e authenticated) SÓ de versões `publicada`. Rascunho é invisível para a API, inclusive para o administrador do app.
--   * Escrita SÓ por migração/rotina do mantenedor (dono do banco): sem política de escrita e sem privilégio de escrita para anon/authenticated/service_role.
--   * Esta migração NÃO insere versão alguma (nenhuma versão real publicada; B-02/gate de conteúdo). Os testes inserem catálogos fictícios na transação.
-- Testes: `supabase/tests/185_biblia_catalogo_e_rls.test.sql` (T016). Escritos sem banco local e ainda NÃO EXECUTADOS; execução pendente (npm run test:db).

-- Valida o formato de `estrutura` (mesmo do índice do pacote público, sem versao/revisao, que são colunas):
--   {"esquema": 1, "livros": [{"livro": "<id>", "capitulos": [{"capitulo": n, "numeros": [n, ...]}]}]}
-- n inteiro de 1 a 999; ids de livro únicos e em kebab-case; capítulos e números únicos e não vazios; NENHUMA outra chave (barra campo de texto).
create function public.biblia_estrutura_valida(p_estrutura jsonb)
returns boolean
language plpgsql
immutable
set search_path = public
as $$
declare
  v_livro jsonb;
  v_cap jsonb;
  v_ids text[] := '{}';
  v_caps integer[];
  v_nums jsonb;
  v_n jsonb;
  v_vistos integer[];
begin
  if p_estrutura is null or jsonb_typeof(p_estrutura) <> 'object' then return false; end if;
  if (select array_agg(k order by k) from jsonb_object_keys(p_estrutura) k) is distinct from array['esquema', 'livros'] then return false; end if;
  if p_estrutura -> 'esquema' <> '1'::jsonb then return false; end if;
  if jsonb_typeof(p_estrutura -> 'livros') <> 'array' or jsonb_array_length(p_estrutura -> 'livros') = 0 then return false; end if;

  for v_livro in select * from jsonb_array_elements(p_estrutura -> 'livros') loop
    if jsonb_typeof(v_livro) <> 'object' then return false; end if;
    if (select array_agg(k order by k) from jsonb_object_keys(v_livro) k) is distinct from array['capitulos', 'livro'] then return false; end if;
    if jsonb_typeof(v_livro -> 'livro') <> 'string'
       or (v_livro ->> 'livro') !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(v_livro ->> 'livro') > 40
       or (v_livro ->> 'livro') = any (v_ids) then
      return false;
    end if;
    v_ids := v_ids || (v_livro ->> 'livro');
    if jsonb_typeof(v_livro -> 'capitulos') <> 'array'
       or jsonb_array_length(v_livro -> 'capitulos') = 0 or jsonb_array_length(v_livro -> 'capitulos') > 200 then
      return false;
    end if;

    v_caps := '{}';
    for v_cap in select * from jsonb_array_elements(v_livro -> 'capitulos') loop
      if jsonb_typeof(v_cap) <> 'object' then return false; end if;
      if (select array_agg(k order by k) from jsonb_object_keys(v_cap) k) is distinct from array['capitulo', 'numeros'] then return false; end if;
      if jsonb_typeof(v_cap -> 'capitulo') <> 'number' or (v_cap ->> 'capitulo') !~ '^[1-9][0-9]{0,2}$'
         or (v_cap ->> 'capitulo')::integer = any (v_caps) then
        return false;
      end if;
      v_caps := v_caps || (v_cap ->> 'capitulo')::integer;
      v_nums := v_cap -> 'numeros';
      if jsonb_typeof(v_nums) <> 'array' or jsonb_array_length(v_nums) = 0 or jsonb_array_length(v_nums) > 999 then return false; end if;
      v_vistos := '{}';
      for v_n in select * from jsonb_array_elements(v_nums) loop
        if jsonb_typeof(v_n) <> 'number' or (v_n #>> '{}') !~ '^[1-9][0-9]{0,2}$' or (v_n #>> '{}')::integer = any (v_vistos) then
          return false;
        end if;
        v_vistos := v_vistos || (v_n #>> '{}')::integer;
      end loop;
    end loop;
  end loop;
  return true;
end;
$$;

create table public.biblia_catalogos (
  versao        text not null check (versao ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(versao) <= 60),
  revisao       text not null check (length(btrim(revisao)) between 1 and 60),
  nome          text not null check (length(btrim(nome)) > 0),
  edicao        text not null check (length(btrim(edicao)) > 0),
  variante      text not null check (length(btrim(variante)) > 0),
  licenca       text not null check (length(btrim(licenca)) > 0),
  fonte         text not null check (length(btrim(fonte)) > 0),
  verificado_em date not null,
  atribuicao    text not null check (length(btrim(atribuicao)) > 0),
  estrutura     jsonb not null check (public.biblia_estrutura_valida(estrutura)),
  publicada     boolean not null default false,
  criada_em     timestamptz not null default now(),
  primary key (versao, revisao)
);
-- No máximo uma revisão publicada por versão (a vigente).
create unique index biblia_catalogos_uma_publicada on public.biblia_catalogos (versao) where publicada;

-- A identidade e a estrutura de uma revisão publicada não mudam (numeração diferente = nova revisão, nunca remapear marcações em silêncio);
-- revisão publicada não é apagada. Vale também para o dono do banco; uma correção exige migração que trate isso de forma explícita.
create function public.biblia_catalogo_imutavel()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    if old.publicada then raise exception 'catalogo_publicado_imutavel'; end if;
    return old;
  end if;
  if old.publicada and (new.versao, new.revisao, new.estrutura) is distinct from (old.versao, old.revisao, old.estrutura) then
    raise exception 'catalogo_publicado_imutavel';
  end if;
  return new;
end;
$$;
create trigger biblia_catalogos_imutavel before update or delete on public.biblia_catalogos
  for each row execute function public.biblia_catalogo_imutavel();

alter table public.biblia_catalogos enable row level security;

-- Única política: leitura de versões publicadas. Não há política de escrita: a API não escreve (privilégios revogados abaixo, RLS nega o resto).
create policy biblia_catalogos_leitura_publicada on public.biblia_catalogos
  for select to anon, authenticated
  using (publicada);

revoke all on public.biblia_catalogos from public, anon, authenticated, service_role;
grant select on public.biblia_catalogos to anon, authenticated;

revoke execute on function public.biblia_estrutura_valida(jsonb) from public, anon, authenticated;
revoke execute on function public.biblia_catalogo_imutavel() from public, anon, authenticated;
