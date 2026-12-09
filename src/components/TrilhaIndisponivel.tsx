// A MESMA tela para uma trilha que não existe e para uma que a pessoa não pode ler: nada além disso é revelado (feature 019, RF-021).
import Link from "next/link";

export function TrilhaIndisponivel() {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-blue-950">Trilha não disponível</h1>
      <p className="text-lg text-slate-800">Trilha não disponível. Ela pode ter sido retirada ou você pode não ter acesso.</p>
      <Link
        href="/estudos/trilhas"
        className="inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-lg font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
      >
        Ver as trilhas
      </Link>
    </section>
  );
}
