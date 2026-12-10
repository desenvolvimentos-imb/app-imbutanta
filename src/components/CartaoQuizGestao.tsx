// O cartão "Quiz" na tela de gestão do estudo: estado (ícone + texto, nunca só cor), número de perguntas e a ação
// Adicionar quiz / Editar quiz, mais o link da prévia quando há quiz. Componente de servidor.
import Link from "next/link";
import { classesCartao } from "@/components/base/Cartao";
import { Etiqueta } from "@/components/base/Etiqueta";
import { classesBotao } from "@/components/estilos-botao";

const LINK = classesBotao("secundario");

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
  const estado =
    quiz === null
      ? { tom: "neutra" as const, icone: "informacao" as const, texto: "Sem quiz" }
      : quiz.situacao === "publicado"
        ? { tom: "sucesso" as const, icone: "confirmar" as const, texto: "Publicado" }
        : { tom: "neutra" as const, icone: "informacao" as const, texto: "Rascunho" };
  return (
    <section aria-labelledby="titulo-cartao-quiz" className={`${classesCartao("padrao")} flex flex-col gap-3`} data-testid="cartao-quiz">
      <h2 id="titulo-cartao-quiz" className="text-lg text-tinta">
        Quiz
      </h2>
      <p className="flex flex-wrap items-center gap-2 text-base text-tinta" data-testid="estado-cartao-quiz">
        <Etiqueta tom={estado.tom} icone={estado.icone}>
          {estado.texto}
        </Etiqueta>
        {quiz && <span>{quiz.perguntas === 1 ? "1 pergunta" : `${quiz.perguntas} perguntas`}</span>}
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
