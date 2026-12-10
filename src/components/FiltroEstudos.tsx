// Filtros da lista em forma de botões (links): Todos, Da igreja e um por ministério. O ativo leva `aria-current` (e
// não é só uma cor diferente: fundo cheio, texto em negrito e um "✓"; ver `LinkDeFiltro`). Mantém a busca ao trocar o filtro.
import { FiltroEmFolha } from "@/components/FiltroEmFolha";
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
    { rotulo: "Todos", href: endereco(null), ativo: filtro.tipo === "todos" },
    { rotulo: "Da igreja", href: endereco("igreja"), ativo: filtro.tipo === "igreja" },
    ...ministerios.map((m) => ({
      rotulo: m.nome,
      href: endereco(m.id),
      ativo: filtro.tipo === "ministerio" && filtro.id === m.id,
    })),
  ];
  return <FiltroEmFolha nome="Filtrar estudos" rotulo="Ministério" opcoes={opcoes} />;
}
