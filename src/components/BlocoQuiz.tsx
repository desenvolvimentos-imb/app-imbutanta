// O bloco "Quiz" no fim do estudo: quantidade de perguntas e a última e a melhor pontuação de QUEM lê (só dela mesma). Sem ranking, sem
// comparação, sem tempo. O botão "Fazer quiz" / "Refazer quiz" não está aqui: ele fica na barra fixa de ação da leitura (021).
// Visual do destaque suave da leitura (fundo `marca-clara`, rótulo pequeno em maiúsculas).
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
    <section aria-labelledby="titulo-quiz" className="flex flex-col gap-2.5 rounded-cartao bg-marca-clara px-4 py-4 text-tinta" data-testid="bloco-quiz">
      <h2 id="titulo-quiz" className="font-corpo text-xs font-bold uppercase tracking-[0.08em] text-marca">
        Quiz
      </h2>
      <p className="font-semibold">{perguntas === 1 ? "1 pergunta" : `${perguntas} perguntas`}</p>
      {pontuacoes && (
        <dl className="flex flex-col gap-1 text-base" data-testid="pontuacoes-quiz">
          <div>
            <dt className="inline font-bold">Última tentativa: </dt>
            <dd className="inline">{descreverPontuacao(pontuacoes.ultima)}</dd>
          </div>
          <div>
            <dt className="inline font-bold">Melhor: </dt>
            <dd className="inline">{descreverPontuacao(pontuacoes.melhor)}</dd>
          </div>
        </dl>
      )}
      <ContinuarQuiz estudoId={estudoId} quizId={quizId} versao={versao} pessoaId={pessoaId} />
    </section>
  );
}
