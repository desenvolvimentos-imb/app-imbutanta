// Filtro da lista de estudos: Todos, Da igreja e um por ministério, numa lista de seleção (028). Mantém a busca e a conclusão ao trocar.
import { SeletorDeFiltro } from "@/components/base/SeletorDeFiltro";
import type { MinisterioDoFiltro } from "@/lib/estudos/consultas";
import type { FiltroLista } from "@/lib/estudos/validacao";
import type { FiltroConclusao } from "@/lib/progresso/filtro";

export function FiltroEstudos({
  base,
  filtro,
  ministerios,
  busca = "",
  conclusao = "todos",
}: {
  /** Rota da lista: "/estudos" ou "/estudos/arquivados". */
  base: string;
  filtro: FiltroLista;
  ministerios: MinisterioDoFiltro[];
  busca?: string;
  /** Mantém o filtro de conclusão (feature 017) ao trocar de escopo. */
  conclusao?: FiltroConclusao;
}) {
  const endereco = (f: string | null) => {
    const parametros = new URLSearchParams();
    if (f) parametros.set("f", f);
    if (busca) parametros.set("q", busca);
    if (conclusao !== "todos") parametros.set("c", conclusao);
    const texto = parametros.toString();
    return texto ? `${base}?${texto}` : base;
  };
  const opcoes = [
    { rotulo: "Todos", href: endereco(null), atual: filtro.tipo === "todos" },
    { rotulo: "Da igreja", href: endereco("igreja"), atual: filtro.tipo === "igreja" },
    ...ministerios.map((m) => ({
      rotulo: m.nome,
      href: endereco(m.id),
      atual: filtro.tipo === "ministerio" && filtro.id === m.id,
    })),
  ];
  return <SeletorDeFiltro rotulo="Ministério" nomeAcessivel="Filtrar estudos por ministério" opcoes={opcoes} />;
}
