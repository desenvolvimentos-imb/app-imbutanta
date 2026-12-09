import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EstudoIndisponivel } from "@/components/EstudoIndisponivel";
import { QuizResponder } from "@/components/QuizResponder";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerEstudoParaGestao } from "@/lib/estudos/consultas";
import { lerQuizParaEdicao } from "@/lib/quiz/consultas";
import { validarId } from "@/lib/quiz/validacao";
import { corrigirPrevia } from "../acoes";

export const metadata: Metadata = { title: "Prévia do quiz" };

// A prévia: quem gerencia responde como o leitor, com os MESMOS componentes, sem contar a tentativa e sem guardar nada no
// aparelho. O gabarito vem do banco só para a correção; a tela recebe as perguntas SEM ele.
export default async function PaginaPreviaQuiz({ params }: { params: Promise<{ id: string }> }) {
  const perfil = await exigirAcesso("/estudos/gerenciar");
  const { id } = await params;
  const valido = validarId(id);
  const dados = valido.ok ? await lerEstudoParaGestao(valido.valor) : null;
  if (!valido.ok || !dados) return <EstudoIndisponivel />;
  const quiz = await lerQuizParaEdicao(valido.valor);
  if (!quiz || quiz.perguntas.length === 0) redirect(`/estudos/gerenciar/${valido.valor}/quiz`);
  return (
    <QuizResponder
      estudoId={valido.valor}
      quizId={quiz.quizId}
      versao={quiz.versao}
      pessoaId={perfil.id}
      modo="previa"
      perguntas={quiz.perguntas.map((p) => ({ id: p.id, enunciado: p.enunciado, imagem: p.imagem, alternativas: p.alternativas }))}
      enviar={corrigirPrevia.bind(null, valido.valor)}
      voltarHref={`/estudos/gerenciar/${valido.valor}/quiz`}
      voltarTexto="Voltar a editar"
    />
  );
}
