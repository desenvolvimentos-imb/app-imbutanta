// Filtros da lista em forma de botões (links): Todos, Da igreja e um por ministério. O ativo leva `aria-current` (e
// não é só uma cor diferente: fica com fundo cheio e o texto em negrito). Mantém a busca ao trocar o filtro.
import Link from "next/link";
import type { MinisterioDoFiltro } from "@/lib/estudos/consultas";
import type { FiltroLista } from "@/lib/estudos/validacao";
import type { FiltroConclusao } from "@/lib/progresso/filtro";

const BASE =
  "inline-flex min-h-11 items-center rounded-full border-2 px-4 text-base font-semibold focus:outline-3 focus:outline-offset-2 focus:outline-blue-700";
const ATIVO = "border-blue-900 bg-blue-900 text-white";
const INATIVO = "border-blue-900 bg-white text-blue-900 hover:bg-blue-50";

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
  return (
    <nav aria-label="Filtrar estudos">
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
