// Filtro "Todos / Não concluídos / Concluídos" da lista de estudos (feature 017, RF-008). Links (funcionam sem JavaScript); o ativo leva
// `aria-current` e fundo cheio (nunca só cor). Mantém o escopo (`f`) e a busca (`q`) ao trocar; a paginação volta ao início.
import { LinkDeFiltro } from "@/components/LinkDeFiltro";
import type { FiltroConclusao } from "@/lib/progresso/filtro";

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
            <LinkDeFiltro href={endereco(o.valor)} ativo={atual === o.valor}>
              {o.rotulo}
            </LinkDeFiltro>
          </li>
        ))}
      </ul>
    </nav>
  );
}
