// Filtros das telas de gestão: escopo (Todos, Gerais, cada ministério) e situação (Todas, Rascunho, Publicado, Arquivado),
// combináveis, em duas listas de seleção (028) que vão para o endereço (`?escopo=` e `?situacao=`); uma preserva a outra.
import { SeletorDeFiltro } from "@/components/base/SeletorDeFiltro";
import type { MinisterioDoFiltro } from "@/lib/avisos/consultas";
import type { FiltroEscopoGestao, SituacaoGestao } from "@/lib/avisos/validacao";

const SITUACOES: { valor: SituacaoGestao | null; rotulo: string }[] = [
  { valor: null, rotulo: "Todas" },
  { valor: "rascunho", rotulo: "Rascunho" },
  { valor: "publicado", rotulo: "Publicado" },
  { valor: "arquivado", rotulo: "Arquivado" },
];

function endereco(base: string, escopo: string | null, situacao: SituacaoGestao | null) {
  const partes = [escopo ? `escopo=${escopo}` : null, situacao ? `situacao=${situacao}` : null].filter(Boolean);
  return `${base}${partes.length ? `?${partes.join("&")}` : ""}`;
}

export function FiltroGestao({
  escopo,
  situacao,
  ministerios,
  podeGeral,
  base = "/avisos/gerenciar",
  rotuloGeral = "Gerais",
}: {
  escopo: FiltroEscopoGestao;
  situacao: SituacaoGestao | null;
  ministerios: MinisterioDoFiltro[];
  /** O filtro "Gerais" só faz sentido para o administrador (o líder não gere o geral). */
  podeGeral: boolean;
  /** Rota da lista (os filtros viram `?escopo=` e `?situacao=` nela). Serve também aos estudos. */
  base?: string;
  rotuloGeral?: string;
}) {
  const valorEscopo = escopo.tipo === "geral" ? "geral" : escopo.tipo === "ministerio" ? escopo.id : null;
  const escopos = [
    { rotulo: "Todos", valor: null },
    ...(podeGeral ? [{ rotulo: rotuloGeral, valor: "geral" }] : []),
    ...ministerios.map((m) => ({ rotulo: m.nome, valor: m.id })),
  ];
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <SeletorDeFiltro
        rotulo="Escopo"
        nomeAcessivel="Filtrar por escopo"
        opcoes={escopos.map((e) => ({ rotulo: e.rotulo, href: endereco(base, e.valor, situacao), atual: e.valor === valorEscopo }))}
      />
      <SeletorDeFiltro
        rotulo="Situação"
        nomeAcessivel="Filtrar por situação"
        opcoes={SITUACOES.map((s) => ({ rotulo: s.rotulo, href: endereco(base, valorEscopo, s.valor), atual: s.valor === situacao }))}
      />
    </div>
  );
}
