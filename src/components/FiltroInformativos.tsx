// Filtros da lista em forma de botões (links): Todos, Gerais e um por ministério. O ativo leva
// `aria-current` (e não é só uma cor diferente: fica com fundo cheio e o texto em negrito).
import Link from "next/link";
import type { MinisterioDoFiltro } from "@/lib/informativos/consultas";
import type { FiltroLista } from "@/lib/informativos/validacao";

const BASE =
  "inline-flex min-h-11 items-center rounded-full border-2 px-4 text-base font-semibold focus:outline-3 focus:outline-offset-2 focus:outline-blue-700";
const ATIVO = "border-blue-900 bg-blue-900 text-white";
const INATIVO = "border-blue-900 bg-white text-blue-900 hover:bg-blue-50";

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
  return (
    <nav aria-label="Filtrar informativos">
      <ul className="flex flex-wrap gap-2">
        {opcoes.map((o) => (
          <li key={o.href}>
            <Link href={o.href} aria-current={o.ativo ? "true" : undefined} className={`${BASE} ${o.ativo ? ATIVO : INATIVO}`}>
              {o.rotulo}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
