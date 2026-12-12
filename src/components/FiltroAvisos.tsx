// Filtros da lista em forma de botões (links): Todos, Gerais e um por ministério. O ativo leva
// `aria-current` (e não é só uma cor diferente: fundo cheio, texto em negrito e um "✓"; ver `LinkDeFiltro`).
import { FiltroEmFolha } from "@/components/FiltroEmFolha";
import type { MinisterioDoFiltro } from "@/lib/avisos/consultas";
import type { FiltroLista } from "@/lib/avisos/validacao";

export function FiltroAvisos({
  base,
  filtro,
  ministerios,
}: {
  /** Rota da lista: "/avisos" ou "/avisos/arquivados". */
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
  return <FiltroEmFolha nome="Filtrar avisos" rotulo="Ministério" opcoes={opcoes} />;
}
