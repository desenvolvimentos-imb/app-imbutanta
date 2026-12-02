// A MESMA tela para um informativo que não existe e para um que a pessoa não pode ler: nada além disso
// é revelado (RF-039). Por isso este texto não pode variar conforme o caso.
import Link from "next/link";

export function InformativoNaoEncontrado() {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-blue-950">Informativo não encontrado</h1>
      <p className="text-lg text-slate-800">Este informativo não existe ou não está mais disponível.</p>
      <Link
        href="/informativos"
        className="inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-lg font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
      >
        Ver todos os informativos
      </Link>
    </section>
  );
}
