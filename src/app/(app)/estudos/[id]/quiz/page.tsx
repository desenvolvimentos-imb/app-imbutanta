import type { Metadata } from "next";
import { QuizIndisponivel } from "@/components/QuizIndisponivel";
import { QuizResponder } from "@/components/QuizResponder";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerQuizParaResponder } from "@/lib/quiz/consultas";
import { validarId } from "@/lib/quiz/validacao";
import { enviarTentativa } from "./acoes";

export const metadata: Metadata = { title: "Quiz" };

// Quiz que não existe, está em rascunho, é de outro ministério ou de estudo que a pessoa não pode ler: a MESMA tela. O banco
// devolve 0 linhas nos casos e o gabarito nunca chega aqui (a consulta nem pede essas colunas).
export default async function PaginaQuiz({ params }: { params: Promise<{ id: string }> }) {
  const perfil = await exigirAcesso("/estudos");
  const { id } = await params;
  const valido = validarId(id);
  const quiz = valido.ok ? await lerQuizParaResponder(valido.valor) : null;
  if (!valido.ok || !quiz) return <QuizIndisponivel />;
  return (
    <QuizResponder
      estudoId={valido.valor}
      quizId={quiz.quizId}
      versao={quiz.versao}
      pessoaId={perfil.id}
      perguntas={quiz.perguntas}
      enviar={enviarTentativa.bind(null, quiz.quizId, quiz.versao)}
    />
  );
}
