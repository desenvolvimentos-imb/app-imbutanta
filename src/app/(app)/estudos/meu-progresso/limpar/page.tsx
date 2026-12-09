import type { Metadata } from "next";
import Link from "next/link";
import { Pagina } from "@/components/padroes/Pagina";
import { exigirAcesso } from "@/lib/auth/sessao";
import { limparProgresso } from "./acoes";

export const metadata: Metadata = { title: "Limpar meu progresso" };

// Confirmação (feature 017, RF-024): sem confirmar, nada é apagado. Funciona sem JavaScript (formulário com ação de servidor).
export default async function PaginaLimparProgresso() {
  await exigirAcesso("/estudos");
  return (
    <Pagina variante="estreita">
      <h1 className="text-2xl font-bold">Limpar meu progresso?</h1>
      <p className="text-lg text-slate-900">
        Isto apaga <strong>todas</strong> as suas marcas de estudos concluídos. Os estudos continuam disponíveis e você pode marcá-los de novo
        quando quiser. Não dá para desfazer.
      </p>
      <form action={limparProgresso} className="flex flex-col gap-3 sm:flex-row">
        <button
          type="submit"
          className="inline-flex min-h-14 items-center justify-center rounded-lg bg-red-800 px-5 text-lg font-semibold text-white hover:bg-red-900 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
        >
          Sim, limpar meu progresso
        </button>
        <Link
          href="/estudos/meu-progresso"
          className="inline-flex min-h-14 items-center justify-center rounded-lg border-2 border-blue-900 px-5 text-lg font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
        >
          Cancelar
        </Link>
      </form>
    </Pagina>
  );
}
