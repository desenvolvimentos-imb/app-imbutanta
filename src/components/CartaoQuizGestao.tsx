// O cartão "Quiz" na tela de gestão do estudo: estado (ícone + texto, nunca só cor), número de perguntas e a ação
// Adicionar quiz / Editar quiz, mais o link da prévia quando há quiz. Componente de servidor.
import Link from "next/link";

const LINK =
  "inline-flex min-h-12 w-full items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-base font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700";

export function CartaoQuizGestao({
  estudoId,
  quiz,
  children,
}: {
  estudoId: string;
  quiz: { situacao: "rascunho" | "publicado"; perguntas: number } | null;
  /** O resumo (US5) entra aqui quando existir. */
  children?: React.ReactNode;
}) {
  const estado = quiz === null ? { simbolo: "○", texto: "Sem quiz" } : quiz.situacao === "publicado" ? { simbolo: "●", texto: "Publicado" } : { simbolo: "◐", texto: "Rascunho" };
  return (
    <section aria-labelledby="titulo-cartao-quiz" className="flex flex-col gap-3 rounded-lg border-2 border-slate-400 p-4" data-testid="cartao-quiz">
      <h2 id="titulo-cartao-quiz" className="text-lg font-semibold text-slate-900">
        Quiz
      </h2>
      <p className="text-base text-slate-900" data-testid="estado-cartao-quiz">
        <span aria-hidden="true">{estado.simbolo}</span> {estado.texto}
        {quiz && <> · {quiz.perguntas === 1 ? "1 pergunta" : `${quiz.perguntas} perguntas`}</>}
      </p>
      {children}
      <Link href={`/estudos/gerenciar/${estudoId}/quiz`} className={LINK}>
        {quiz ? "Editar quiz" : "Adicionar quiz"}
      </Link>
      {quiz && quiz.perguntas > 0 && (
        <Link href={`/estudos/gerenciar/${estudoId}/quiz/previa`} className={LINK}>
          Prévia do quiz
        </Link>
      )}
    </section>
  );
}
