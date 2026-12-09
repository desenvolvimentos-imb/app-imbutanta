// Busca por parte do título: formulário `GET` (funciona sem JavaScript), com rótulo sempre visível. Mantém o
// filtro escolhido num campo escondido; a paginação volta a 10 a cada busca nova.
import { MAX_BUSCA, type FiltroLista } from "@/lib/estudos/validacao";
import type { FiltroConclusao } from "@/lib/progresso/filtro";

export function BuscaEstudos({ base, filtro, busca, conclusao = "todos" }: { base: string; filtro: FiltroLista; busca: string; conclusao?: FiltroConclusao }) {
  const f = filtro.tipo === "igreja" ? "igreja" : filtro.tipo === "ministerio" ? filtro.id : null;
  return (
    <form action={base} method="get" role="search" className="flex flex-col gap-2">
      <label htmlFor="busca-estudos" className="text-base font-semibold text-slate-900">
        Buscar por título
      </label>
      {f && <input type="hidden" name="f" value={f} />}
      {conclusao !== "todos" && <input type="hidden" name="c" value={conclusao} />}
      <div className="flex gap-2">
        <input
          id="busca-estudos"
          name="q"
          type="search"
          defaultValue={busca}
          maxLength={MAX_BUSCA}
          autoComplete="off"
          className="min-h-12 min-w-0 flex-1 rounded-lg border-2 border-slate-600 px-3 text-lg focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
        />
        <button
          type="submit"
          className="inline-flex min-h-12 items-center justify-center rounded-lg bg-blue-900 px-5 text-lg font-semibold text-white hover:bg-blue-950 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
        >
          Buscar
        </button>
      </div>
    </form>
  );
}
