-- Feature 030 (T009): estado pessoal da Bíblia (versão padrão, posição de leitura e marcações). Contrato: contracts/banco-e-sincronizacao.md; modelo: data-model.md §2.
-- Dado religioso SENSÍVEL (LGPD art. 5º, II; ADR 0039/0040).
--   * Só a própria pessoa lê (RLS `pessoa_id = auth.uid()`); liderança e administração do app não têm política de leitura alheia.
--   * Escrita direta NEGADA a anon, authenticated e service_role (privilégios revogados e RLS sem política de escrita). Quem grava são as RPCs da T010
--     (`biblia_aplicar_operacoes`, `biblia_limpar_meus_dados`), SECURITY DEFINER, sem receber id de pessoa.
--   * SEM gatilhos de histórico, log ou telemetria; NENHUM texto bíblico (só identidade canônica do versículo). Não entra em `historico_atividades`.
--   * Esta migração não cria linha alguma: a linha da pessoa nasce na primeira sincronização autorizada (T010), nunca ao visitar a página.
-- Testes: `supabase/tests/186_biblia_estado_pessoal.test.sql`. Escritos sem rodar o banco; execução pendente (npm run test:db).

-- Uma linha por pessoa. `geracao` muda ao limpar os dados (impede ressurreição por fila antiga); `revisao` conta as alterações aceitas.
create table public.biblia_estado_pessoal (
  pessoa_id            uuid primary key references public.perfis (id) on delete cascade,
  geracao              uuid not null default gen_random_uuid(),
  revisao              bigint not null default 0 check (revisao >= 0),
  -- Versão padrão escolhida de forma explícita; null = não escolheu (o efetivo é a BLIVRE). Referência lógica ao catálogo: a RPC valida contra versão publicada.
  versao_padrao        text check (versao_padrao ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(versao_padrao) <= 60),
  preferencia_momento   timestamptz,
  preferencia_sequencia bigint check (preferencia_sequencia >= 0),
  preferencia_operacao  uuid,
  -- Posição = capítulo (nunca histórico de leitura nem rolagem). Referência lógica ao catálogo, validada pela RPC.
  posicao_versao       text check (posicao_versao ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(posicao_versao) <= 60),
  posicao_livro        text check (posicao_livro ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(posicao_livro) <= 40),
  posicao_capitulo     integer check (posicao_capitulo between 1 and 999),
  posicao_momento      timestamptz,
  posicao_sequencia    bigint check (posicao_sequencia >= 0),
  posicao_operacao     uuid,
  -- Relógio da preferência: todo nulo ou todo preenchido, e preenchido exatamente quando há versão padrão.
  constraint biblia_estado_preferencia_completa check (
    (versao_padrao is null and preferencia_momento is null and preferencia_sequencia is null and preferencia_operacao is null)
    or (versao_padrao is not null and preferencia_momento is not null and preferencia_sequencia is not null and preferencia_operacao is not null)
  ),
  -- Posição e seu relógio próprio: todos nulos ou todos preenchidos.
  constraint biblia_estado_posicao_completa check (
    (posicao_versao is null and posicao_livro is null and posicao_capitulo is null
       and posicao_momento is null and posicao_sequencia is null and posicao_operacao is null)
    or (posicao_versao is not null and posicao_livro is not null and posicao_capitulo is not null
       and posicao_momento is not null and posicao_sequencia is not null and posicao_operacao is not null)
  )
);

-- Marcação de versículo. `marcada = false` é tombstone (desmarcação retida para um aparelho antigo não ressuscitar a marca); não é linha publicável.
-- A cor é única (token visual), por isso não há coluna de cor. Segmentos de um mesmo número compartilham a marca.
create table public.biblia_marcacoes (
  pessoa_id   uuid not null references public.biblia_estado_pessoal (pessoa_id) on delete cascade,
  versao      text not null check (versao ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(versao) <= 60),
  livro       text not null check (livro ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(livro) <= 40),
  capitulo    integer not null check (capitulo between 1 and 999),
  versiculo   integer not null check (versiculo between 1 and 999),
  marcada     boolean not null,
  momento     timestamptz not null,
  sequencia   bigint not null check (sequencia >= 0),
  operacao_id uuid not null,
  revisao     bigint not null check (revisao >= 1),
  primary key (pessoa_id, versao, livro, capitulo, versiculo)
);
-- Sincronização incremental: `revisao > p_desde`, ordenada por revisão e chave (cursor validado no servidor). A PK atende a leitura por capítulo.
create index biblia_marcacoes_sincronizar on public.biblia_marcacoes (pessoa_id, revisao, versao, livro, capitulo, versiculo);

alter table public.biblia_estado_pessoal enable row level security;
alter table public.biblia_marcacoes enable row level security;

-- Única política de cada tabela: ler o que é seu. Sem política de escrita e sem exceção administrativa.
create policy biblia_estado_pessoal_leitura_propria on public.biblia_estado_pessoal
  for select to authenticated
  using (pessoa_id = (select auth.uid()));
create policy biblia_marcacoes_leitura_propria on public.biblia_marcacoes
  for select to authenticated
  using (pessoa_id = (select auth.uid()));

-- Nenhum papel da API escreve direto; service_role (que ignora RLS) também perde o acesso: nenhum endpoint o usa para dado pessoal.
revoke all on public.biblia_estado_pessoal from public, anon, authenticated, service_role;
revoke all on public.biblia_marcacoes from public, anon, authenticated, service_role;
grant select on public.biblia_estado_pessoal to authenticated;
grant select on public.biblia_marcacoes to authenticated;
