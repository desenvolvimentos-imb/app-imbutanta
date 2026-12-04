// O bloco "Quiz" no fim do estudo: quantidade de perguntas, a última e a melhor pontuação de QUEM lê (só dela mesma) e o botão
// (Fazer quiz, ou Refazer quiz depois da primeira tentativa). Sem ranking, sem comparação, sem tempo.
import Link from "next/link";
import { ContinuarQuiz } from "@/components/ContinuarQuiz";
import type { PontuacoesProprias } from "@/lib/quiz/consultas";
import { descreverPontuacao } from "@/lib/quiz/pontuacao";

export function BlocoQuiz({
  estudoId,
  quizId,
  versao,
  pessoaId,
  perguntas,
  pontuacoes,
}: {
  estudoId: string;
  quizId: string;
  versao: string;
  pessoaId: string;
  perguntas: number;
  pontuacoes: PontuacoesProprias | null;
}) {
  return (
    <section aria-labelledby="titulo-quiz" className="flex flex-col gap-3 rounded-lg border-2 border-blue-900 bg-blue-50 p-4" data-testid="bloco-quiz">
      <h2 id="titulo-quiz" className="text-xl font-bold text-blue-950">
        Quiz
      </h2>
      <p className="text-lg text-slate-900">{perguntas === 1 ? "1 pergunta" : `${perguntas} perguntas`}</p>
      {pontuacoes && (
        <dl className="flex flex-col gap-1 text-lg text-slate-900" data-testid="pontuacoes-quiz">
          <div>
            <dt className="inline font-semibold">Última tentativa: </dt>
            <dd className="inline">{descreverPontuacao(pontuacoes.ultima)}</dd>
          </div>
          <div>
            <dt className="inline font-semibold">Melhor: </dt>
            <dd className="inline">{descreverPontuacao(pontuacoes.melhor)}</dd>
          </div>
        </dl>
      )}
      <ContinuarQuiz estudoId={estudoId} quizId={quizId} versao={versao} pessoaId={pessoaId} />
      <Link
        href={`/estudos/${estudoId}/quiz`}
        className="inline-flex min-h-12 items-center justify-center rounded-lg bg-blue-900 px-4 text-lg font-semibold text-white hover:bg-blue-800 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
      >
        {pontuacoes ? "Refazer quiz" : "Fazer quiz"}
      </Link>
    </section>
  );
}
