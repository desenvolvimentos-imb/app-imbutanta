-- Estudos da igreja e dos ministérios (specs/010-estudos-texto-video-fotos): tipos, tabelas e restrições.
-- Nenhuma tabela aceita acesso direto ainda: o acesso de leitura entra na migração seguinte
-- (20261204120002) e toda ESCRITA passa por funções (migrações posteriores).
-- Detalhes e o porquê de cada campo: specs/010-estudos-texto-video-fotos/data-model.md.
--
-- IMPORTANTE (repositório público, ADR 0004): estas migrações trazem só estrutura; nenhum conteúdo real.

-- Situação do estudo. Tipo PRÓPRIO (e não o `situacao_informativo`): estudo não tem validade, então não
-- existe "situação efetiva" a calcular, e os dois assuntos podem mudar de forma independente.
create type public.situacao_estudo as enum ('rascunho', 'publicado', 'arquivado');
create type public.tipo_bloco_estudo as enum ('texto', 'video', 'fotos');
-- Papel de uma imagem dentro do estudo: capa (da lista e do topo), foto (de um bloco de fotos) e
-- pré-visualização de um bloco de vídeo (guardada pelo app para ler o estudo sem contatar o YouTube).
create type public.papel_imagem_estudo as enum ('capa', 'foto', 'previa_video');

-- O texto de um bloco é aceitável? Mesmas regras do informativo (1 a 10.000 caracteres, sem marcas de HTML,
-- sem links com esquema executável, com algo para LER depois de tirar as marcas de formatação) mais o
-- título vazio ("## " sem texto), que o estudo aceita como formatação e que, sozinho, vale como vazio.
-- É a ÚNICA cópia da regra no banco: a restrição da tabela e `salvar_estudo` usam esta função.
create function public.texto_estudo_valido(p_texto text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select p_texto is not null
         and char_length(btrim(p_texto)) between 1 and 10000
         and p_texto !~ '<[A-Za-z/!?]'
         and p_texto !~* '\]\(\s*(javascript|data|vbscript|file)\s*:'
         -- sobra algo para LER depois de tirar: endereço de link, marcador de lista sem item, título vazio
         -- e `*`, `[`, `]`, espaços
         and char_length(
               regexp_replace(
                 regexp_replace(
                   regexp_replace(
                     regexp_replace(p_texto, '\]\([^)]*\)', '', 'g'),
                     '(^|\n)[ ]*(-|[0-9]+\.)(?=[ \n]|$)', '\1', 'g'),
                   '(^|\n)##[ ]*(?=\n|$)', '\1', 'g'),
                 '[*\[\]\s]', '', 'g')) > 0;
$$;

-- Um estudo geral (ministerio_id nulo) ou de um ministério.
create table public.estudos (
  id            uuid primary key default gen_random_uuid(),
  -- Ministério nunca é apagado (só desativado): `restrict` impede perder estudos por acidente.
  ministerio_id uuid references public.ministerios (id) on delete restrict,
  titulo        text not null check (char_length(btrim(titulo)) between 1 and 120),
  -- Título sem acento e em minúsculas, só para a busca ("acao" acha "Ação"). A tabela de letras é a
  -- mesma de `src/lib/estudos/busca.ts` (risco R9): quem mudar uma, muda a outra e os testes 103 e busca-estudos.
  titulo_busca  text generated always as (
                  lower(translate(titulo,
                    'áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ',
                    'aaaaaeeeeiiiiooooouuuucnAAAAAEEEEIIIIOOOOOUUUUCN'))
                ) stored,
  -- Texto simples (sem formatação): o que a pessoa digitar aparece como está.
  resumo        text not null check (char_length(btrim(resumo)) between 1 and 300),
  situacao      public.situacao_estudo not null default 'rascunho',
  -- PRIMEIRA publicação. Obrigatório em publicado e arquivado; MANTIDO ao despublicar (voltar a rascunho
  -- não apaga a data, então rascunho pode ou não ter a data).
  publicado_em  timestamptz,
  -- Última edição de CONTEÚDO depois da primeira publicação (RF-035).
  editado_em    timestamptz,
  -- Cópia da capa para a lista mostrar a imagem sem uma segunda consulta com RLS por item (decisão 2 do
  -- research). Sem chave estrangeira: `salvar_estudo` mantém os dois lados juntos, na mesma transação.
  capa_id       uuid,
  capa_alt      text check (capa_alt is null or char_length(btrim(capa_alt)) between 1 and 200),
  -- Autor: só referência (LGPD). Excluir a conta deixa nulo; o estudo é da igreja (RF-046).
  criado_por    uuid references public.perfis (id) on delete set null,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint estudos_publicado_em_ck
    check (situacao = 'rascunho' or publicado_em is not null),
  constraint estudos_capa_ck
    check ((capa_id is null) = (capa_alt is null))
);

comment on table public.estudos is
  'Estudos gerais (ministerio_id nulo) ou de um ministério, compostos por blocos. Sem escrita direta: só as funções.';
comment on column public.estudos.ministerio_id is
  'Escopo. Imutável depois de criado (gatilho): para mudar o escopo, cria-se outro estudo.';
comment on column public.estudos.publicado_em is
  'Data e hora da PRIMEIRA publicação; obrigatória em publicado e arquivado e mantida ao despublicar.';
comment on column public.estudos.capa_id is
  'Cópia do id da imagem de papel capa (imagens_estudo), para a lista; mantida por salvar_estudo.';
comment on column public.estudos.criado_por is
  'Autor. Fica nulo se a conta for excluída (o estudo permanece). Não é legível pelos leitores.';

-- Listas por escopo e situação, com os mais recentes primeiro.
create index estudos_lista_idx on public.estudos (ministerio_id, situacao, publicado_em desc);
create index estudos_situacao_idx on public.estudos (situacao, publicado_em desc);

-- Blocos de um estudo, na ordem em que o leitor os vê.
create table public.blocos_estudo (
  -- Gerado pelo navegador e mantido ao salvar: a imagem e a pré-visualização apontam para este id.
  id           uuid primary key,
  estudo_id    uuid not null references public.estudos (id) on delete cascade,
  posicao      integer not null check (posicao >= 1),
  tipo         public.tipo_bloco_estudo not null,
  texto        text,
  video_id     text,
  video_titulo text,
  -- Posições 1, 2, 3... por estudo. ADIÁVEL: `salvar_estudo` troca posições dentro da mesma transação e
  -- nenhum estado intermediário pode dar erro; fora dela a conferência é imediata, a cada comando.
  constraint blocos_estudo_posicao_un unique (estudo_id, posicao) deferrable initially immediate,
  -- Cada tipo guarda só os seus campos. `coalesce(..., false)` é necessário: uma condição nula passaria
  -- numa `check` e deixaria entrar bloco sem vídeo ou com texto vazio.
  constraint blocos_estudo_tipo_ck check (
    case tipo
      when 'texto' then coalesce(public.texto_estudo_valido(texto), false)
                        and video_id is null and video_titulo is null
      when 'video' then texto is null
                        and coalesce(video_id ~ '^[A-Za-z0-9_-]{11}$', false)
                        and coalesce(char_length(btrim(video_titulo)) between 1 and 100, false)
      when 'fotos' then texto is null and video_id is null and video_titulo is null
    end
  )
);

comment on table public.blocos_estudo is
  'Blocos de um estudo (texto, vídeo do YouTube ou fotos). O vídeo em si nunca é guardado: só o identificador.';

-- Imagens do estudo: capa, fotos dos blocos de fotos e pré-visualização dos blocos de vídeo. Separadas do
-- estudo para as listas nunca carregarem bytes. Guardadas no Postgres (e não no Storage) por simplicidade e
-- para o CI não depender da storage-api (research, decisão 4; plano B com gatilho de ~300 MB no plano).
create table public.imagens_estudo (
  -- Identificador da VERSÃO: imagem nova = linha nova, por isso o cache do navegador pode ser imutável.
  id         uuid primary key default gen_random_uuid(),
  estudo_id  uuid not null references public.estudos (id) on delete cascade,
  bloco_id   uuid references public.blocos_estudo (id) on delete cascade,
  papel      public.papel_imagem_estudo not null,
  -- Posição da foto dentro do bloco (1...); 1 nas demais.
  posicao    integer not null default 1 check (posicao >= 1),
  -- Texto alternativo (obrigatório): na pré-visualização do vídeo é o título do vídeo.
  descricao  text check (descricao is null or char_length(btrim(descricao)) between 1 and 200),
  legenda    text check (legenda is null or char_length(btrim(legenda)) between 1 and 150),
  -- Dimensões em pixels: o navegador reserva o espaço e a página não pula quando a foto chega.
  largura    integer not null check (largura between 1 and 4000),
  altura     integer not null check (altura between 1 and 4000),
  -- Sempre JPEG (assinatura FF D8 FF). Até 500 KB (CS-005); a pré-visualização do vídeo, até 150 KB.
  leitura    bytea not null check (
               substring(leitura from 1 for 3) = '\xffd8ff'
               and octet_length(leitura) <= case papel when 'previa_video' then 153600 else 512000 end),
  -- Só a capa tem miniatura (até 60 KB), para a lista.
  miniatura  bytea check (
               miniatura is null
               or (substring(miniatura from 1 for 3) = '\xffd8ff' and octet_length(miniatura) <= 61440)),
  criado_em  timestamptz not null default now(),
  -- Cada papel guarda só os seus campos.
  constraint imagens_estudo_papel_ck check (
    case papel
      when 'capa' then bloco_id is null and descricao is not null and legenda is null and miniatura is not null
      when 'foto' then bloco_id is not null and descricao is not null and miniatura is null
      when 'previa_video' then bloco_id is not null and descricao is not null and legenda is null and miniatura is null
    end
  ),
  -- Posições das fotos de um bloco. Capa (sem bloco) nunca colide: nulos são distintos. Adiável pelo
  -- mesmo motivo das posições dos blocos (reordenar fotos na mesma transação).
  constraint imagens_estudo_posicao_un unique (bloco_id, posicao) deferrable initially immediate
);

-- Uma capa por estudo e uma pré-visualização por bloco de vídeo.
create unique index imagens_estudo_capa_un on public.imagens_estudo (estudo_id) where papel = 'capa';
create unique index imagens_estudo_previa_un on public.imagens_estudo (bloco_id) where papel = 'previa_video';
create index imagens_estudo_estudo_idx on public.imagens_estudo (estudo_id);

comment on table public.imagens_estudo is
  'Capa, fotos e pré-visualização de vídeo dos estudos (JPEG). Sem escrita direta: só as funções.';

-- Área de espera: o navegador envia UMA imagem por vez (o corpo de uma Server Action tem ~1 MB) e
-- `salvar_estudo` move as citadas para `imagens_estudo` na mesma transação que grava o estudo. Assim
-- "salvar por inteiro ou não salvar" (RF-037) vale sem criar estudo pela metade. Sem política e sem
-- permissão para ninguém: só as funções `security definer` a tocam. Pendentes de mais de 24 h são apagadas
-- por `guardar_imagem_pendente_estudo` e por `salvar_estudo` (sem tarefa agendada).
create table public.imagens_pendentes_estudo (
  id         uuid primary key default gen_random_uuid(),
  criado_por uuid not null references public.perfis (id) on delete cascade,
  papel      public.papel_imagem_estudo not null,
  largura    integer not null check (largura between 1 and 4000),
  altura     integer not null check (altura between 1 and 4000),
  leitura    bytea not null check (
               substring(leitura from 1 for 3) = '\xffd8ff'
               and octet_length(leitura) <= case papel when 'previa_video' then 153600 else 512000 end),
  miniatura  bytea check (
               miniatura is null
               or (substring(miniatura from 1 for 3) = '\xffd8ff' and octet_length(miniatura) <= 61440)),
  criado_em  timestamptz not null default now(),
  -- A capa precisa da miniatura; foto e pré-visualização não a têm.
  constraint imagens_pendentes_estudo_miniatura_ck check ((papel = 'capa') = (miniatura is not null))
);

create index imagens_pendentes_estudo_dono_idx on public.imagens_pendentes_estudo (criado_por, criado_em);

comment on table public.imagens_pendentes_estudo is
  'Área de espera das imagens enviadas antes de salvar o estudo. Sem acesso para ninguém: só as funções.';

-- O escopo é definido na criação e não muda (RF-001). Vale até para o dono do banco.
-- Também mantém `atualizado_em` em toda alteração.
create function public.estudos_antes_de_alterar()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.ministerio_id is distinct from old.ministerio_id then
    raise exception 'escopo_imutavel';
  end if;
  new.atualizado_em := clock_timestamp();
  return new;
end;
$$;

create trigger estudos_antes_de_alterar
  before update on public.estudos
  for each row execute function public.estudos_antes_de_alterar();

-- Nenhum acesso direto até a migração de acesso (RLS + permissões por coluna). A área de espera nunca
-- recebe permissão: nem política, nem `grant`.
alter table public.estudos enable row level security;
alter table public.blocos_estudo enable row level security;
alter table public.imagens_estudo enable row level security;
alter table public.imagens_pendentes_estudo enable row level security;
revoke all on public.estudos from anon, authenticated;
revoke all on public.blocos_estudo from anon, authenticated;
revoke all on public.imagens_estudo from anon, authenticated;
revoke all on public.imagens_pendentes_estudo from anon, authenticated;
revoke execute on function public.texto_estudo_valido(text) from public, anon, authenticated;
revoke execute on function public.estudos_antes_de_alterar() from public, anon, authenticated;
