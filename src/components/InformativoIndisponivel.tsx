// A MESMA tela para qualquer informativo que não esteja público: nunca existiu, é rascunho, de ministério, não
// marcado como público, arquivado, vencido ou excluído. Nada além disso é revelado (RF-013), por isso este
// texto NÃO pode variar conforme o caso.
import Link from "next/link";

export function InformativoIndisponivel() {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-blue-950">Informativo não disponível</h1>
      <p className="text-lg text-slate-800">Este informativo não está disponível no momento.</p>
      <Link
        href="/informativos-publicos"
        className="inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-lg font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
      >
        Ver informativos públicos
      </Link>
    </section>
  );
}
