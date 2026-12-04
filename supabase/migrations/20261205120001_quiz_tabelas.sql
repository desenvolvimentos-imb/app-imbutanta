-- Quiz dos estudos (feature 011): tipo, tabelas e restrições. Tudo nasce FECHADO (RLS ligada e nenhuma permissão):
-- o acesso de leitura entra em 20261205120002 e a escrita só acontece por funções `security definer` das migrações
-- seguintes. Desenho e motivos: specs/011-quiz-estudos/data-model.md e research.md (D1 a D14).

create type public.situacao_quiz as enum ('rascunho', 'publicado');

-- Um quiz por estudo (RF-001). Excluir o estudo apaga o quiz e, em cascata, tudo o que depende dele (RF-008).
create table public.quizzes (
  id            uuid primary key default gen_random_uuid(),
  estudo_id     uuid not null unique references public.estudos (id) on delete cascade,
  situacao      public.situacao_quiz not null default 'rascunho',
  -- Identifica "qual quiz" a pessoa está respondendo (D3): muda a cada salvamento, publicação e despublicação.
  -- O envio compara a versão; diferente = "o quiz mudou" e nada é contado (RF-021). Não é relógio de propósito:
  -- dois salvamentos no mesmo instante teriam o mesmo carimbo.
  versao        uuid not null default gen_random_uuid(),
  -- Autor: só referência (LGPD). Excluir a conta deixa nulo; o quiz é do estudo, não da pessoa.
  criado_por    uuid references public.perfis (id) on delete set null,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

comment on table public.quizzes is
  'Quiz de um estudo (no máximo um). Sem escrita direta: só as funções.';
comment on column public.quizzes.versao is
  'Muda a cada salvar, publicar e despublicar. O envio de tentativa compara; diferente = quiz_mudou.';
comment on column public.quizzes.criado_por is
  'Autor. Fica nulo se a conta for excluída. Não é legível pelos leitores.';

-- Perguntas na ordem do quiz. O identificador vem do editor (uuid gerado no cliente), para a correção citar a pergunta.
-- O enunciado PODE ser vazio no rascunho: a completude só é exigida ao publicar (RF-026).
create table public.perguntas_quiz (
  id        uuid primary key default gen_random_uuid(),
  quiz_id   uuid not null references public.quizzes (id) on delete cascade,
  posicao   smallint not null check (posicao between 1 and 20),
  enunciado text not null check (char_length(enunciado) <= 300),
  unique (quiz_id, posicao)
);

-- Alternativas. NÃO existe coluna "correta" aqui, de propósito (D1): a resposta certa mora em `gabaritos_quiz`, que
-- ninguém lê direto. Assim nenhuma consulta, visão ou permissão por coluna pode entregar o gabarito sem querer.
create table public.alternativas_quiz (
  id          uuid primary key default gen_random_uuid(),
  pergunta_id uuid not null references public.perguntas_quiz (id) on delete cascade,
  posicao     smallint not null check (posicao between 1 and 5),
  texto       text not null check (char_length(texto) <= 150),
  unique (pergunta_id, posicao),
  -- Alvo da chave estrangeira composta do gabarito: garante que a alternativa marcada é DA MESMA pergunta.
  unique (pergunta_id, id)
);

-- O gabarito: a alternativa correta e a explicação (que costuma entregar a resposta, por isso também fica aqui).
-- `alternativa_id` nulo = "ainda não marcou a correta" (rascunho). Remover a alternativa correta deixa a pergunta
-- sem correta, e a publicação recusa. A lista de colunas em `set null (alternativa_id)` é obrigatória: sem ela o
-- Postgres tentaria anular também `pergunta_id`, que é a chave primária (Postgres 15 ou mais; o projeto usa o 17).
create table public.gabaritos_quiz (
  pergunta_id    uuid primary key references public.perguntas_quiz (id) on delete cascade,
  alternativa_id uuid,
  explicacao     text check (explicacao is null or char_length(explicacao) <= 500),
  foreign key (pergunta_id, alternativa_id)
    references public.alternativas_quiz (pergunta_id, id) on delete set null (alternativa_id)
);

comment on table public.gabaritos_quiz is
  'Alternativa correta e explicação de cada pergunta. SEM nenhuma permissão para anon e authenticated: só funções security definer leem.';

-- Uma tentativa: só a PONTUAÇÃO, a data e a dona (RF-033). Nenhuma coluna guarda alternativa marcada.
-- O `id` é gerado no aparelho antes do envio e é a chave de idempotência: reenviar o mesmo id conta uma vez (D6).
create table public.tentativas_quiz (
  id        uuid primary key,
  quiz_id   uuid not null references public.quizzes (id) on delete cascade,
  -- Excluir a conta apaga os resultados dela (RF-034).
  pessoa_id uuid not null references public.perfis (id) on delete cascade,
  -- Versão do quiz que foi respondida (o resumo considera só a versão atual, D14).
  versao    uuid not null,
  acertos   smallint not null,
  total     smallint not null check (total between 1 and 20),
  criado_em timestamptz not null default now(),
  check (acertos between 0 and total)
);

comment on table public.tentativas_quiz is
  'Pontuação de cada tentativa (acertos, total, data) e a pessoa dona. NÃO guarda as alternativas marcadas. Só a dona lê.';

-- Pontuação "última e melhor" de uma pessoa em um quiz, e o resumo por versão.
create index tentativas_quiz_pessoa_idx on public.tentativas_quiz (quiz_id, pessoa_id, criado_em desc);

-- Tudo fechado até a migração de acesso.
alter table public.quizzes enable row level security;
alter table public.perguntas_quiz enable row level security;
alter table public.alternativas_quiz enable row level security;
alter table public.gabaritos_quiz enable row level security;
alter table public.tentativas_quiz enable row level security;

revoke all on public.quizzes, public.perguntas_quiz, public.alternativas_quiz, public.gabaritos_quiz,
  public.tentativas_quiz from public, anon, authenticated;
