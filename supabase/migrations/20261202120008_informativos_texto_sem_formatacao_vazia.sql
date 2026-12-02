-- O texto só com formatação vazia ("**  **", "-", lista sem itens, link sem texto) vale como texto VAZIO
-- (RF-008, Casos Limite). A tela já recusa; aqui o banco também, como rede de proteção, e a restrição da
-- tabela passa a usar a MESMA função que as funções de escrita (uma regra só, sem duas cópias).
create or replace function public.texto_informativo_valido(p_texto text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_texto is not null
         and char_length(btrim(p_texto)) between 1 and 10000
         and p_texto !~ '<[A-Za-z/!?]'
         and p_texto !~* '\]\(\s*(javascript|data|vbscript|file)\s*:'
         -- sobra algo para LER depois de tirar: endereço de link, marcador de lista sem item e `*`, `[`, `]`, espaços
         and char_length(
               regexp_replace(
                 regexp_replace(
                   regexp_replace(p_texto, '\]\([^)]*\)', '', 'g'),
                   '(^|\n)[ ]*(-|[0-9]+\.)(?=[ \n]|$)', '\1', 'g'),
                 '[*\[\]\s]', '', 'g')) > 0;
$$;

alter table public.informativos drop constraint informativos_texto_check;
alter table public.informativos
  add constraint informativos_texto_check check (public.texto_informativo_valido(texto));
