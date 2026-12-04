-- Quiz dos estudos (feature 011): acesso de LEITURA por linha (RLS) e permissões. O quiz herda a regra do estudo SEM repetir a
-- regra de ministério: a política de `quizzes` pergunta ao banco "essa pessoa enxerga o estudo?" (uma subconsulta em `estudos`, que
-- passa por `estudos_ler` e `pode_ler_estudo`, da 010) e acrescenta só o que é do quiz: estar publicado, ou a pessoa gerenciar o
-- estudo. Perguntas e alternativas herdam por `exists` sobre `quizzes`. Matriz e testes: contracts/matriz-permissoes.md (107).
--
-- D1: `gabaritos_quiz` NÃO recebe nenhum `grant`. A alternativa correta e a explicação (que costuma entregar a resposta) só saem
-- por funções `security definer` (correção ao enviar, leitura para edição). Assim nenhuma consulta, visão ou permissão por coluna
-- pode entregar o gabarito sem querer.
-- D10: ninguém escreve direto. Não há política nem permissão de insert/update/delete: só as funções das migrações seguintes.

-- Quem enxerga um quiz: enxerga o estudo (a subconsulta passa pela RLS de `estudos`) E (o quiz está publicado OU a pessoa gerencia
-- o estudo). Quem gerencia vê o quiz em rascunho e também o publicado de um estudo em rascunho (RF-007); quem só lê, não.
create policy quiz_ler on public.quizzes
  for select to authenticated
  using (
    exists (
      select 1 from public.estudos e
       where e.id = quizzes.estudo_id
         and (quizzes.situacao = 'publicado' or public.pode_gerir_estudo(e.ministerio_id)))
  );

-- Pergunta e alternativa seguem a linha do quiz: quem não vê o quiz não vê pergunta nem alternativa (a subconsulta passa pela
-- política de `quizzes`). Não têm gabarito nem explicação: essas colunas nem existem aqui.
create policy perguntas_quiz_ler on public.perguntas_quiz
  for select to authenticated
  using (exists (select 1 from public.quizzes q where q.id = quiz_id));

create policy alternativas_quiz_ler on public.alternativas_quiz
  for select to authenticated
  using (exists (select 1 from public.perguntas_quiz p where p.id = pergunta_id));

-- Tentativa: SÓ a dona lê (RF-031). Nem administrador, nem líder, nem quem gerencia o estudo: o resumo (migração própria) é por
-- função e só devolve números agregados.
create policy tentativas_quiz_ler on public.tentativas_quiz
  for select to authenticated
  using (pessoa_id = auth.uid());

-- Permissões. Começa de zero (a migração 001 já revogou) e concede só o necessário. `quizzes` sem `criado_por`.
grant select (id, estudo_id, situacao, versao, atualizado_em) on public.quizzes to authenticated;
grant select on public.perguntas_quiz to authenticated;
grant select on public.alternativas_quiz to authenticated;
grant select on public.tentativas_quiz to authenticated;
-- gabaritos_quiz: nenhum grant, de propósito (D1).
