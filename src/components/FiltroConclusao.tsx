// Filtro "Todos / Não concluídos / Concluídos" da lista de estudos (feature 017, RF-008), numa lista de seleção (028).
// Mantém o escopo (`f`) e a busca (`q`) ao trocar; a paginação volta ao início.
import { SeletorDeFiltro } from "@/components/base/SeletorDeFiltro";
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
    <SeletorDeFiltro
      rotulo="Conclusão"
      nomeAcessivel="Filtrar por conclusão"
      opcoes={OPCOES.map((o) => ({ rotulo: o.rotulo, href: endereco(o.valor), atual: atual === o.valor }))}
    />
  );
}
