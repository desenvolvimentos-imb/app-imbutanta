// Filtros da tela "Gerenciar informativos": escopo (Todos, Gerais, cada ministério) e situação
// (Todas, Rascunho, Publicado, Arquivado), combináveis, em forma de botões-link (`?escopo=` e `?situacao=`).
// O ativo leva `aria-current` e fundo cheio (não é só uma cor).
import { FiltroEmFolha } from "@/components/FiltroEmFolha";
import { LinkDeFiltro } from "@/components/LinkDeFiltro";
import type { MinisterioDoFiltro } from "@/lib/informativos/consultas";
import type { FiltroEscopoGestao, SituacaoGestao } from "@/lib/informativos/validacao";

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
  base = "/informativos/gerenciar",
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
    <div className="flex flex-col gap-3">
      <FiltroEmFolha
        nome="Filtrar por escopo"
        rotulo="Ministério"
        opcoes={escopos.map((e) => ({ rotulo: e.rotulo, href: endereco(base, e.valor, situacao), ativo: e.valor === valorEscopo }))}
      />
      <nav aria-label="Filtrar por situação">
        <ul className="flex flex-wrap gap-2">
          {SITUACOES.map((s) => {
            const ativo = s.valor === situacao;
            return (
              <li key={s.rotulo}>
                <LinkDeFiltro href={endereco(base, valorEscopo, s.valor)} ativo={ativo}>
                  {s.rotulo}
                </LinkDeFiltro>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
