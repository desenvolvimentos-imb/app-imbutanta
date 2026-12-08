-- Feature 015 (avisos, lembretes e avisos no aparelho): tipos, tabelas, índices e regras de acesso.
-- Modelo: specs/015-notificacoes-avisos/data-model.md. Decisões: ADR 0024 e research.md D1 a D17.
--
-- Regra de ouro: NINGUÉM escreve nestas tabelas direto. Os avisos nascem por `criar_aviso` (gatilhos), as preferências e os aparelhos por funções
-- `security definer`. A pessoa só LÊ (por política de linha) os avisos, as preferências e a configuração que são dela. As tabelas de aparelhos e de
-- entregas são FECHADAS (guardam endereço e chaves técnicas), como `dados_pessoais` (ADR 0021).

create type public.categoria_aviso as enum ('escalas_trocas', 'disponibilidade', 'informativos', 'estudos', 'gestao');

-- Canal = por onde o aviso chega. "app" é a própria lista de avisos; "aparelho" é o aviso na tela do aparelho (Web Push).
-- Acrescentar o WhatsApp no futuro é acrescentar um valor aqui e um enviador (RF-041), sem mudar o que a pessoa vê.
create type public.canal_aviso as enum ('app', 'aparelho');

create type public.tipo_aviso as enum (
  'escala_incluida', 'escala_alterada', 'escala_cancelada', 'escala_retirada',
  'troca_pedida', 'troca_resultado', 'troca_para_aprovar',
  'lembrete_escala_vespera', 'lembrete_escala_resposta',
  'consulta_aberta', 'lembrete_consulta_prazo',
  'informativo_novo', 'estudo_novo',
  'pedido_entrada', 'conta_nova'
);

-- Um aviso é uma mensagem curta para UMA pessoa. A frase que ela lê é montada no app a partir de `tipo` e `dados` (src/lib/avisos/mensagem.ts);
-- aqui só ficam fatos mínimos, NUNCA nome de pessoa, sexo nem telefone (RF-045): o `check` abaixo recusa qualquer outro campo em `dados`.
create table public.avisos (
  id             uuid primary key default gen_random_uuid(),
  perfil_id      uuid not null references public.perfis (id) on delete cascade,
  categoria      public.categoria_aviso not null,
  tipo           public.tipo_aviso not null,
  dados          jsonb not null default '{}'
                 check (jsonb_typeof(dados) = 'object'
                        and octet_length(dados::text) <= 500
                        and (dados - array['evento', 'data', 'horario', 'ministerio', 'titulo']) = '{}'::jsonb),
  -- Só caminho interno do app (nunca endereço de outro site).
  link           text not null check (link ~ '^/[A-Za-z0-9/_-]*$'),
  -- Escopo de leitura: aviso de ministério só aparece a quem ainda participa dele (D16).
  ministerio_id  uuid references public.ministerios (id) on delete restrict,
  -- Conteúdo de origem, com cascata: excluir a escala, a consulta, o informativo, o estudo ou o pedido remove o aviso (RF-044), sem gatilho.
  escala_id         uuid references public.escalas (id) on delete cascade,
  consulta_id       uuid references public.consultas_disponibilidade (id) on delete cascade,
  informativo_id    uuid references public.informativos (id) on delete cascade,
  estudo_id         uuid references public.estudos (id) on delete cascade,
  pedido_troca_id   uuid references public.pedidos_troca (id) on delete cascade,
  pedido_entrada_id uuid references public.pedidos_entrada_ministerio (id) on delete cascade,
  check (num_nonnulls(escala_id, consulta_id, informativo_id, estudo_id, pedido_troca_id, pedido_entrada_id) <= 1),
  -- Descreve o ACONTECIMENTO (por exemplo `escala-incluida:<escala>`): a mesma chave nunca gera dois avisos à mesma pessoa (D3).
  chave          text not null check (char_length(chave) between 1 and 200),
  criado_em      timestamptz not null default now(),
  -- Só se guarda se foi lido e quando (RF-048). Nada de tempo de leitura nem outros hábitos.
  lido_em        timestamptz,
  -- Só tipos que pedem ação ficam resolvidos (a pessoa fez a ação).
  resolvido_em   timestamptz,
  unique (perfil_id, chave)
);

-- Lista paginada por cursor (criado_em, id) e contagem do sino (não lidos e não resolvidos).
create index avisos_lista_idx on public.avisos (perfil_id, criado_em desc, id desc);
create index avisos_nao_lidos_idx on public.avisos (perfil_id) where lido_em is null and resolvido_em is null;
-- Cascata sem varredura da tabela inteira.
create index avisos_escala_idx on public.avisos (escala_id) where escala_id is not null;
create index avisos_consulta_idx on public.avisos (consulta_id) where consulta_id is not null;
create index avisos_informativo_idx on public.avisos (informativo_id) where informativo_id is not null;
create index avisos_estudo_idx on public.avisos (estudo_id) where estudo_id is not null;
create index avisos_pedido_troca_idx on public.avisos (pedido_troca_id) where pedido_troca_id is not null;
create index avisos_pedido_entrada_idx on public.avisos (pedido_entrada_id) where pedido_entrada_id is not null;
-- Retenção de 90 dias (limpeza diária).
create index avisos_criado_em_idx on public.avisos (criado_em);

-- Só guarda o que a pessoa MUDOU: ausência de linha = padrão (função `preferencia_efetiva`). Assim ligar de novo não recria nada.
create table public.preferencias_aviso (
  perfil_id uuid not null references public.perfis (id) on delete cascade,
  categoria public.categoria_aviso not null,
  canal     public.canal_aviso not null,
  ligado    boolean not null,
  primary key (perfil_id, categoria, canal)
);

create table public.configuracoes_aviso (
  perfil_id             uuid primary key references public.perfis (id) on delete cascade,
  -- Quando a pessoa quer o lembrete de escala: véspera, três dias antes (só se ainda não respondeu) ou os dois.
  lembrete_escala       text not null default 'ambos' check (lembrete_escala in ('vespera', 'tres_dias', 'ambos')),
  convite_dispensado_em timestamptz,
  convite_recusado      boolean not null default false
);

-- Aparelho ativado. FECHADA: `endpoint`, `chave_p256dh` e `chave_auth` são dados técnicos de contato do aparelho; nenhuma tela nem a cópia os mostra (RF-047).
create table public.aparelhos_aviso (
  id              uuid primary key default gen_random_uuid(),
  perfil_id       uuid not null references public.perfis (id) on delete cascade,
  nome            text not null check (char_length(btrim(nome)) between 1 and 60),
  ativado_em      timestamptz not null default now(),
  estado          text not null default 'ativo' check (estado in ('ativo', 'desativado')),
  endpoint        text not null unique check (endpoint ~ '^https://'),
  chave_p256dh    text not null,
  chave_auth      text not null,
  ultimo_teste_em timestamptz
);
create index aparelhos_aviso_perfil_idx on public.aparelhos_aviso (perfil_id);

-- Uma linha por aviso e canal fora do app: o que ainda falta enviar e a partir de quando (silêncio de 22h às 7h). FECHADA.
create table public.entregas_aviso (
  aviso_id    uuid not null references public.avisos (id) on delete cascade,
  canal       public.canal_aviso not null check (canal <> 'app'),
  enviar_apos timestamptz not null,
  enviada_em  timestamptz,
  primary key (aviso_id, canal)
);
create index entregas_aviso_pendentes_idx on public.entregas_aviso (enviar_apos) where enviada_em is null;

-- Acesso ----------------------------------------------------------------------------------------------------------------------------------
alter table public.avisos enable row level security;
alter table public.preferencias_aviso enable row level security;
alter table public.configuracoes_aviso enable row level security;
alter table public.aparelhos_aviso enable row level security;
alter table public.entregas_aviso enable row level security;

revoke all on public.avisos from anon, authenticated;
revoke all on public.preferencias_aviso from anon, authenticated;
revoke all on public.configuracoes_aviso from anon, authenticated;
revoke all on public.aparelhos_aviso from anon, authenticated;
revoke all on public.entregas_aviso from anon, authenticated;

-- Leitura própria, e só. A política vale também para a contagem do sino e para a lista. Aviso de ministério só aparece a quem ainda participa dele.
grant select on public.avisos to authenticated;
create policy avisos_ler_proprio on public.avisos
  for select to authenticated
  using (perfil_id = auth.uid() and (ministerio_id is null or public.eh_participante_de(ministerio_id)));

grant select on public.preferencias_aviso to authenticated;
create policy preferencias_aviso_ler_proprio on public.preferencias_aviso
  for select to authenticated
  using (perfil_id = auth.uid());

grant select on public.configuracoes_aviso to authenticated;
create policy configuracoes_aviso_ler_proprio on public.configuracoes_aviso
  for select to authenticated
  using (perfil_id = auth.uid());
