-- Feature 030 (ADR 0042): corpus das versões de entrega (NVI e NTLH) no Supabase, em vez de arquivos estáticos em `public/biblia/`.
-- ESTA TABELA É CRIADA FECHADA E VAZIA. Nenhum texto bíblico real está nesta migração nem no Git (o repositório é público).
--   * RLS ligada e SEM política de leitura: nem `anon` nem `authenticated` leem. A exposição do texto integral à API é decisão de produto e de licença
--     (Biblica e SBB exigem licença escrita para texto integral em aplicativo): só abrir depois do gate G-NVI-NTLH (ADR 0042) e da escolha de leitura.
--   * Escrita só por `service_role` (rotina local `scripts/biblia/importar-supabase.ts`, que exige autorização escrita registrada). Sem gatilhos, sem histórico.
--   * Sem FK para o catálogo: a importação pode preceder a publicação do catálogo (feita em migração própria, `publicada`).
create table public.biblia_versiculos (
  versao   text not null check (versao ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(versao) <= 60),
  revisao  text not null check (revisao ~ '^[A-Za-z0-9._-]{1,40}$'),
  livro    text not null check (livro ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(livro) <= 40),
  capitulo integer not null check (capitulo between 1 and 999),
  numero   integer not null check (numero between 1 and 999),
  texto    text not null check (length(btrim(texto)) > 0 and length(texto) <= 5000),
  primary key (versao, revisao, livro, capitulo, numero)
);

alter table public.biblia_versiculos enable row level security;

revoke all on public.biblia_versiculos from public, anon, authenticated, service_role;
grant select, insert, delete on public.biblia_versiculos to service_role;
