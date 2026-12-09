-- Quiz com imagens (feature 016): tabelas, RLS e permissões. Tudo nasce FECHADO; a escrita só acontece por funções
-- `security definer` (migração 20261210120002) e os bytes só saem por `ler_imagem_quiz` (20261210120003).
-- Desenho e motivos: specs/016-quiz-com-imagens/data-model.md e research.md (D1 a D7).

-- Imagens da pergunta (`alternativa_id` nulo) e das alternativas. Ligadas ao QUIZ por chave estrangeira (excluir o quiz ou o
-- estudo apaga tudo em cascata, RF-025) e à pergunta/alternativa SÓ POR ID, sem chave estrangeira (D2): `salvar_quiz` apaga e
-- regrava as perguntas na mesma transação, e uma chave estrangeira levaria as imagens junto. A coerência é garantida dentro
-- dessa função, que é o único escritor, e que apaga o que deixou de ser citado (nada fica órfão, RF-006).
create table public.imagens_quiz (
  -- Identifica a VERSÃO da imagem: imagem nova = linha nova, então o cache do navegador pode ser imutável. Aleatório e
  -- sem relação com o id da alternativa: o id não pode servir de pista do gabarito (RF-023).
  id             uuid primary key default gen_random_uuid(),
  quiz_id        uuid not null references public.quizzes (id) on delete cascade,
  pergunta_id    uuid not null,
  alternativa_id uuid,
  -- Texto alternativo obrigatório (RF-002): lido por leitores de tela e mostrado quando a imagem não carrega.
  descricao      text not null check (char_length(btrim(descricao)) between 1 and 150),
  -- Dimensões em pixels: o navegador reserva o espaço e a tela não "pula" quando a imagem chega.
  largura        integer not null check (largura between 1 and 4000),
  altura         integer not null check (altura between 1 and 4000),
  -- Sempre JPEG (assinatura FF D8 FF), já reduzido no navegador. Teto de 500 KB; a miniatura (320 px) até 60 KB.
  leitura        bytea not null check (substring(leitura from 1 for 3) = '\xffd8ff' and octet_length(leitura) <= 512000),
  miniatura      bytea not null check (substring(miniatura from 1 for 3) = '\xffd8ff' and octet_length(miniatura) <= 61440),
  criado_em      timestamptz not null default now()
);

-- Uma imagem por pergunta e uma por alternativa (RF-001).
create unique index imagens_quiz_pergunta_un on public.imagens_quiz (pergunta_id) where alternativa_id is null;
create unique index imagens_quiz_alternativa_un on public.imagens_quiz (alternativa_id) where alternativa_id is not null;
create index imagens_quiz_quiz_idx on public.imagens_quiz (quiz_id);

comment on table public.imagens_quiz is
  'Imagens das perguntas e das alternativas dos quizzes (JPEG). Sem escrita direta: só as funções. Nenhuma coluna indica a alternativa correta.';
comment on column public.imagens_quiz.criado_em is
  'Sem permissão de leitura: a ordem de envio não pode servir de pista do gabarito.';

-- Área de espera: o navegador envia UMA imagem por vez (o corpo de uma Server Action tem ~1 MB) e `salvar_quiz` move as citadas
-- para `imagens_quiz` na mesma transação que grava o quiz. Sem política e sem permissão: só as funções. Pendentes de mais de
-- 24 h são apagadas pelas funções de escrita (sem tarefa agendada).
create table public.imagens_pendentes_quiz (
  id         uuid primary key default gen_random_uuid(),
  criado_por uuid not null references public.perfis (id) on delete cascade,
  largura    integer not null check (largura between 1 and 4000),
  altura     integer not null check (altura between 1 and 4000),
  leitura    bytea not null check (substring(leitura from 1 for 3) = '\xffd8ff' and octet_length(leitura) <= 512000),
  miniatura  bytea not null check (substring(miniatura from 1 for 3) = '\xffd8ff' and octet_length(miniatura) <= 61440),
  criado_em  timestamptz not null default now()
);

create index imagens_pendentes_quiz_dono_idx on public.imagens_pendentes_quiz (criado_por, criado_em);

comment on table public.imagens_pendentes_quiz is
  'Área de espera das imagens do quiz enviadas antes de salvar. Sem acesso para ninguém: só as funções.';

alter table public.imagens_quiz enable row level security;
alter table public.imagens_pendentes_quiz enable row level security;

revoke all on public.imagens_quiz, public.imagens_pendentes_quiz from public, anon, authenticated;

-- A imagem segue a linha do quiz: quem não vê o quiz não vê a imagem (a subconsulta passa pela política de `quizzes`, que
-- passa pela de `estudos`). Rascunho: só quem gerencia. Quiz despublicado, estudo em rascunho ou arquivado: a regra do quiz.
create policy imagens_quiz_ler on public.imagens_quiz
  for select to authenticated
  using (exists (select 1 from public.quizzes q where q.id = quiz_id));

-- Permissão por coluna: nunca `criado_em` (a ordem de envio não pode servir de pista do gabarito). Os bytes entram na permissão
-- porque a RLS os limita às MESMAS linhas que o leitor já vê (como em `imagens_estudo`) e `ler_imagem_quiz` roda com a
-- identidade de quem chama; as telas e listas pedem colunas explícitas e só a rota de imagem lê os bytes.
grant select (id, quiz_id, pergunta_id, alternativa_id, descricao, largura, altura, leitura, miniatura) on public.imagens_quiz to authenticated;
-- `imagens_pendentes_quiz`: nenhum grant, de propósito.
