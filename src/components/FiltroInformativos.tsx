// Filtros da lista em forma de botões (links): Todos, Gerais e um por ministério. O ativo leva
// `aria-current` (e não é só uma cor diferente: fundo cheio, texto em negrito e um "✓"; ver `LinkDeFiltro`).
import { FiltroEmFolha } from "@/components/FiltroEmFolha";
import type { MinisterioDoFiltro } from "@/lib/informativos/consultas";
import type { FiltroLista } from "@/lib/informativos/validacao";

export function FiltroInformativos({
  base,
  filtro,
  ministerios,
}: {
  /** Rota da lista: "/informativos" ou "/informativos/arquivados". */
  base: string;
  filtro: FiltroLista;
  ministerios: MinisterioDoFiltro[];
}) {
  const opcoes = [
    { rotulo: "Todos", href: base, ativo: filtro.tipo === "todos" },
    { rotulo: "Gerais", href: `${base}?f=gerais`, ativo: filtro.tipo === "gerais" },
    ...ministerios.map((m) => ({
      rotulo: m.nome,
      href: `${base}?f=${m.id}`,
      ativo: filtro.tipo === "ministerio" && filtro.id === m.id,
    })),
  ];
  return <FiltroEmFolha nome="Filtrar informativos" rotulo="Ministério" opcoes={opcoes} />;
}
