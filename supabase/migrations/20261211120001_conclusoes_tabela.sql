-- Conclusão e progresso dos estudos (feature 017): a TABELA das conclusões. Nasce fechada: RLS ligada, só a dona lê, ninguém escreve
-- direto (a escrita é por funções, na migração seguinte). Modelo e porquês: specs/017-conclusao-progresso-estudos/data-model.md.
--
-- É dado pessoal (o que alguém estudou pode sugerir sua vida de fé): visível só para a própria pessoa, nunca para líder nem administrador.

create table public.conclusoes_estudo (
  -- Excluir o estudo apaga as conclusões dele.
  estudo_id    uuid not null references public.estudos (id) on delete cascade,
  -- Excluir a conta apaga as conclusões dela.
  pessoa_id    uuid not null references public.perfis (id) on delete cascade,
  -- A PRIMEIRA data vale: marcar de novo não a muda.
  concluido_em timestamptz not null default now(),
  -- No máximo uma conclusão por pessoa e estudo: toque duplo e dois aparelhos viram uma só.
  primary key (estudo_id, pessoa_id)
);

comment on table public.conclusoes_estudo is
  'Estudos que cada pessoa marcou como concluídos (e quando). Dado pessoal: só a dona lê. Sem escrita direta: só as funções.';

-- "Meu progresso" e os filtros da lista leem por pessoa, do mais recente ao mais antigo.
create index conclusoes_estudo_pessoa_idx on public.conclusoes_estudo (pessoa_id, concluido_em desc);

alter table public.conclusoes_estudo enable row level security;
revoke all on public.conclusoes_estudo from public, anon, authenticated;
grant select on public.conclusoes_estudo to authenticated;

-- Só a dona. Sem exceção para administrador ou líder (RF-022): a liderança vê apenas totais, por função própria.
create policy conclusoes_estudo_ler on public.conclusoes_estudo
  for select to authenticated
  using (pessoa_id = auth.uid());
