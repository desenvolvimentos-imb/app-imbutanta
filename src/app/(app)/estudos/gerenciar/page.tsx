import type { Metadata } from "next";
import Link from "next/link";
import { AcoesEstudo } from "@/components/AcoesEstudo";
import { FiltroGestao } from "@/components/FiltroGestao";
import { MensagemInfo } from "@/components/MensagemErro";
import { classesBotao } from "@/components/estilos-botao";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarEstudosGestao, listarMinisteriosParaEstudo } from "@/lib/estudos/consultas";
import { AVISOS_ESTUDO } from "@/lib/estudos/avisos";
import { formatarDataEstudo } from "@/lib/estudos/datas";
import { LIMITE_PADRAO, lerFiltrosDaGestao } from "@/lib/estudos/validacao";

export const metadata: Metadata = { title: "Gerenciar estudos" };

const SITUACAO = {
  rascunho: { texto: "Rascunho", classe: "border-slate-700 bg-slate-100 text-slate-900", icone: "✎" },
  publicado: { texto: "Publicado", classe: "border-green-800 bg-green-50 text-green-950", icone: "✔" },
  arquivado: { texto: "Arquivado", classe: "border-amber-800 bg-amber-50 text-amber-950", icone: "▣" },
} as const;
const SELO = "inline-flex items-center gap-1 rounded border px-2 py-0.5 text-sm font-semibold";

// A lista de gestão: o que a pessoa GERE, inclusive rascunhos e arquivados. O banco só devolve o que ela pode gerir
// (administrador: tudo; líder: os dos ministérios que lidera; os demais: nada, e a rota já os leva ao início).
export default async function PaginaGerenciarEstudos({
  searchParams,
}: {
  searchParams: Promise<{ escopo?: string; situacao?: string; limite?: string; aviso?: string }>;
}) {
  const perfil = await exigirAcesso("/estudos/gerenciar");
  const busca = await searchParams;
  const { escopo, situacao, limite } = lerFiltrosDaGestao(busca);
  const [pagina, ministerios] = await Promise.all([listarEstudosGestao({ escopo, situacao, limite }), listarMinisteriosParaEstudo()]);
  const ativos = new Set(ministerios.map((m) => m.id));

  const parametros = [
    escopo.tipo === "geral" ? "escopo=geral" : escopo.tipo === "ministerio" ? `escopo=${escopo.id}` : null,
    situacao ? `situacao=${situacao}` : null,
  ].filter(Boolean);

  return (
    <>
      <h1 className="text-2xl font-bold">Gerenciar estudos</h1>
      <MensagemInfo texto={AVISOS_ESTUDO[busca.aviso ?? ""]} />
      <Link href="/estudos/gerenciar/novo" className={classesBotao("primario")}>
        Novo estudo
      </Link>
      <FiltroGestao
        base="/estudos/gerenciar"
        rotuloGeral="Da igreja"
        escopo={escopo}
        situacao={situacao}
        ministerios={ministerios}
        podeGeral={perfil.papel === "administrador"}
      />

      {pagina.itens.length === 0 ? (
        <p className="rounded-lg bg-slate-100 p-4 text-lg text-slate-800">
          {escopo.tipo === "todos" && !situacao ? "Você ainda não tem estudos para gerenciar." : "Nenhum estudo com estes filtros."}
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {pagina.itens.map((item) => {
            const s = SITUACAO[item.situacao];
            return (
              <li key={item.id} className="flex flex-col gap-3 rounded-lg border border-slate-400 p-4" data-testid="item-gestao">
                <div className="flex flex-col gap-2">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={`${SELO} ${s.classe}`}>
                      <span aria-hidden="true">{s.icone}</span>
                      {s.texto}
                    </span>
                    <span className={`${SELO} border-blue-900 bg-blue-50 text-blue-950`}>{item.ministerio_nome ?? "Da igreja"}</span>
                  </span>
                  <span className="break-words text-lg font-semibold text-blue-950">{item.titulo}</span>
                  <span className="text-sm text-slate-700">
                    {item.publicado_em ? `Publicado em ${formatarDataEstudo(item.publicado_em)}` : "Nunca publicado"}
                    {item.editado_em && <> · Editado em {formatarDataEstudo(item.editado_em)}</>}
                  </span>
                </div>
                <AcoesEstudo
                  id={item.id}
                  titulo={item.titulo}
                  situacao={item.situacao}
                  ministerioAtivo={item.ministerio_id === null || ativos.has(item.ministerio_id)}
                />
              </li>
            );
          })}
        </ul>
      )}

      {pagina.temMais && (
        <Link
          href={`/estudos/gerenciar?${[...parametros, `limite=${limite + LIMITE_PADRAO}`].join("&")}`}
          className="inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-lg font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
        >
          Carregar mais
        </Link>
      )}
    </>
  );
}
