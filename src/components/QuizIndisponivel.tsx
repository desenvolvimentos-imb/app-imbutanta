// A MESMA tela para quiz que não existe, está em rascunho ou que a pessoa não pode ver: nada além disso é revelado.
// Por isso este texto e esta estrutura não variam conforme o caso.
import Link from "next/link";

export function QuizIndisponivel() {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-blue-950">Quiz não disponível</h1>
      <p className="text-lg text-slate-800">Quiz não disponível. Ele pode ter sido retirado ou você pode não ter acesso.</p>
      <Link
        href="/estudos"
        className="inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-lg font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
      >
        Ver todos os estudos
      </Link>
    </section>
  );
}
