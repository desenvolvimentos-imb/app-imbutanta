import type { Metadata } from "next";
import { AcoesQuiz } from "@/components/AcoesQuiz";
import { ResumoQuiz } from "@/components/ResumoQuiz";
import { EditorQuiz } from "@/components/EditorQuiz";
import { EstudoIndisponivel } from "@/components/EstudoIndisponivel";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerEstudoParaGestao } from "@/lib/estudos/consultas";
import { deServidor, novoQuiz } from "@/lib/quiz/editor";
import { lerQuizParaEdicao, lerResumoQuiz } from "@/lib/quiz/consultas";
import { validarId } from "@/lib/quiz/validacao";

export const metadata: Metadata = { title: "Quiz do estudo" };

// Editor do quiz. Quem não gerencia o estudo (ou estudo inexistente) recebe a MESMA tela de "não disponível": o banco recusa
// nos dois casos. Sem quiz ainda, abre o editor com uma pergunta de duas alternativas.
export default async function PaginaQuizDoEstudo({ params }: { params: Promise<{ id: string }> }) {
  await exigirAcesso("/estudos/gerenciar");
  const { id } = await params;
  const valido = validarId(id);
  const dados = valido.ok ? await lerEstudoParaGestao(valido.valor) : null;
  if (!valido.ok || !dados) return <EstudoIndisponivel />;
  const quiz = await lerQuizParaEdicao(valido.valor);
  const resumo = quiz ? await lerResumoQuiz(valido.valor) : null;
  return (
    <section className="flex flex-col gap-4">
      <h1 className="break-words text-[28px] leading-tight">Quiz: {dados.estudo.titulo}</h1>
      {resumo && <ResumoQuiz resumo={resumo} />}
      <EditorQuiz
        key={quiz?.versao ?? "novo"}
        estudoId={valido.valor}
        inicial={quiz ? deServidor(quiz.perguntas) : novoQuiz()}
        situacao={quiz?.situacao ?? null}
        existe={quiz !== null}
      />
      {quiz && <AcoesQuiz estudoId={valido.valor} situacao={quiz.situacao} />}
    </section>
  );
}
