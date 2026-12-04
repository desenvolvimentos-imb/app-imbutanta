"use client";
// Se há respostas em andamento neste aparelho, o bloco do quiz oferece "Continuar quiz" ("Você parou na pergunta N") e
// "Começar de novo" (apaga as respostas do aparelho). O rascunho só existe no navegador, por isso a leitura vem depois da primeira
// pintura (e nunca no servidor).
import Link from "next/link";
import { useEffect, useState } from "react";
import { disponivel, lerRascunho, limpar } from "@/lib/quiz/rascunho-local";

export function ContinuarQuiz({ estudoId, quizId, versao, pessoaId }: { estudoId: string; quizId: string; versao: string; pessoaId: string }) {
  const [parouEm, setParouEm] = useState<number | null>(null);

  useEffect(() => {
    const ler = () => {
      if (!disponivel()) return;
      const r = lerRascunho(pessoaId, quizId, versao);
      if (r && r.respostas.length > 0) setParouEm(Math.max(r.indice, 0) + 1);
    };
    const t = setTimeout(ler, 0);
    return () => clearTimeout(t);
  }, [pessoaId, quizId, versao]);

  if (parouEm === null) return null;
  return (
    <div className="flex flex-col gap-2" data-testid="continuar-quiz">
      <p role="status" className="text-lg text-slate-900">
        Você parou na pergunta {parouEm}.
      </p>
      <Link
        href={`/estudos/${estudoId}/quiz`}
        className="inline-flex min-h-12 items-center justify-center rounded-lg bg-blue-900 px-4 text-lg font-semibold text-white hover:bg-blue-800 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
      >
        Continuar quiz
      </Link>
      <button
        type="button"
        className="inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-base font-semibold text-blue-900 hover:bg-blue-100 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
        onClick={() => {
          limpar(pessoaId, quizId);
          setParouEm(null);
        }}
      >
        Começar de novo
      </button>
    </div>
  );
}
