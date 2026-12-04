// Filtros da tela "Gerenciar informativos": escopo (Todos, Gerais, cada ministério) e situação
// (Todas, Rascunho, Publicado, Arquivado), combináveis, em forma de botões-link (`?escopo=` e `?situacao=`).
// O ativo leva `aria-current` e fundo cheio (não é só uma cor).
import Link from "next/link";
import type { MinisterioDoFiltro } from "@/lib/informativos/consultas";
import type { FiltroEscopoGestao, SituacaoGestao } from "@/lib/informativos/validacao";

const BASE =
  "inline-flex min-h-11 items-center rounded-full border-2 px-4 text-base font-semibold focus:outline-3 focus:outline-offset-2 focus:outline-blue-700";
const ATIVO = "border-blue-900 bg-blue-900 text-white";
const INATIVO = "border-blue-900 bg-white text-blue-900 hover:bg-blue-50";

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
      <nav aria-label="Filtrar por escopo">
        <ul className="flex flex-wrap gap-2">
          {escopos.map((e) => {
            const ativo = e.valor === valorEscopo;
            return (
              <li key={e.rotulo}>
                <Link
                  href={endereco(base, e.valor, situacao)}
                  aria-current={ativo ? "true" : undefined}
                  className={`${BASE} ${ativo ? ATIVO : INATIVO}`}
                >
                  {e.rotulo}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <nav aria-label="Filtrar por situação">
        <ul className="flex flex-wrap gap-2">
          {SITUACOES.map((s) => {
            const ativo = s.valor === situacao;
            return (
              <li key={s.rotulo}>
                <Link
                  href={endereco(base, valorEscopo, s.valor)}
                  aria-current={ativo ? "true" : undefined}
                  className={`${BASE} ${ativo ? ATIVO : INATIVO}`}
                >
                  {s.rotulo}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
