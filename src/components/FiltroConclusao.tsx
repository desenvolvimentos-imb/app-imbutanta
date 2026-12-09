// Filtro "Todos / Não concluídos / Concluídos" da lista de estudos (feature 017, RF-008). Links (funcionam sem JavaScript); o ativo leva
// `aria-current` e fundo cheio (nunca só cor). Mantém o escopo (`f`) e a busca (`q`) ao trocar; a paginação volta ao início.
import Link from "next/link";
import type { FiltroConclusao } from "@/lib/progresso/filtro";

const BASE =
  "inline-flex min-h-11 items-center rounded-full border-2 px-4 text-base font-semibold focus:outline-3 focus:outline-offset-2 focus:outline-blue-700";
const ATIVO = "border-blue-900 bg-blue-900 text-white";
const INATIVO = "border-blue-900 bg-white text-blue-900 hover:bg-blue-50";

const OPCOES: { valor: FiltroConclusao; rotulo: string }[] = [
  { valor: "todos", rotulo: "Todos" },
  { valor: "nao", rotulo: "Não concluídos" },
  { valor: "sim", rotulo: "Concluídos" },
];

export function FiltroConclusaoEstudos({ base, atual, escopo, busca = "" }: { base: string; atual: FiltroConclusao; escopo: string | null; busca?: string }) {
  const endereco = (c: FiltroConclusao) => {
    const parametros = new URLSearchParams();
    if (escopo) parametros.set("f", escopo);
    if (busca) parametros.set("q", busca);
    if (c !== "todos") parametros.set("c", c);
    const texto = parametros.toString();
    return texto ? `${base}?${texto}` : base;
  };
  return (
    <nav aria-label="Filtrar por conclusão">
      <ul className="flex flex-wrap gap-2">
        {OPCOES.map((o) => (
          <li key={o.valor}>
            <Link href={endereco(o.valor)} aria-current={atual === o.valor ? "true" : undefined} className={`${BASE} ${atual === o.valor ? ATIVO : INATIVO}`}>
              {o.rotulo}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
