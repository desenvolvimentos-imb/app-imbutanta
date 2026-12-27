// Busca por parte do título: formulário `GET` (funciona sem JavaScript). Mantém o filtro escolhido num campo escondido; a paginação
// volta a 10 a cada busca nova.
import { CampoDeBusca } from "@/components/CampoDeBusca";
import { MAX_BUSCA, type FiltroLista } from "@/lib/estudos/validacao";
import type { FiltroConclusao } from "@/lib/progresso/filtro";

export function BuscaEstudos({ base, filtro, busca, conclusao = "todos" }: { base: string; filtro: FiltroLista; busca: string; conclusao?: FiltroConclusao }) {
  const f = filtro.tipo === "igreja" ? "igreja" : filtro.tipo === "ministerio" ? filtro.id : null;
  return (
    <form action={base} method="get" role="search">
      {f && <input type="hidden" name="f" value={f} />}
      {conclusao !== "todos" && <input type="hidden" name="c" value={conclusao} />}
      <CampoDeBusca id="busca-estudos" nome="q" rotulo="Buscar por título" dica="Buscar estudo" valor={busca} maximo={MAX_BUSCA} />
    </form>
  );
}
