// Busca por parte do título: formulário `GET` (funciona sem JavaScript), com rótulo sempre visível. Mantém o
// filtro escolhido num campo escondido; a paginação volta a 10 a cada busca nova.
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";
import { MAX_BUSCA, type FiltroLista } from "@/lib/estudos/validacao";
import type { FiltroConclusao } from "@/lib/progresso/filtro";

export function BuscaEstudos({ base, filtro, busca, conclusao = "todos" }: { base: string; filtro: FiltroLista; busca: string; conclusao?: FiltroConclusao }) {
  const f = filtro.tipo === "igreja" ? "igreja" : filtro.tipo === "ministerio" ? filtro.id : null;
  return (
    <form action={base} method="get" role="search" className="flex flex-col gap-1.5">
      <label htmlFor="busca-estudos" className={CLASSES_ROTULO}>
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
          className={`${CLASSES_CAMPO} min-w-0 flex-1`}
        />
        <button type="submit" className={`${classesBotao("primario", "formulario")} !w-auto shrink-0`}>
          Buscar
        </button>
      </div>
    </form>
  );
}
