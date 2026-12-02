import type { Metadata } from "next";
import Link from "next/link";
import { FiltroInformativos } from "@/components/FiltroInformativos";
import { ItemInformativo } from "@/components/ItemInformativo";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarInformativos, listarMinisteriosDoFiltro } from "@/lib/informativos/consultas";
import { LIMITE_PADRAO, lerFiltrosDaLista } from "@/lib/informativos/validacao";

export const metadata: Metadata = { title: "Informativos" };

// Lista principal (RF-029 a RF-031): publicados e não arquivados que a pessoa pode ler, fixados no topo.
// QUEM pode ler cada um é decidido pelo banco; esta tela só lista o que ele devolve.
export default async function PaginaInformativos({
  searchParams,
}: {
  searchParams: Promise<{ f?: string; limite?: string }>;
}) {
  await exigirAcesso("/informativos");
  const { filtro, limite } = lerFiltrosDaLista(await searchParams);
  const [pagina, ministerios] = await Promise.all([
    listarInformativos({ filtro, limite }),
    listarMinisteriosDoFiltro(),
  ]);

  const vazio =
    filtro.tipo === "gerais"
      ? "Nenhum informativo geral no momento."
      : filtro.tipo === "ministerio"
        ? "Nenhum informativo deste ministério no momento."
        : "Nenhum informativo no momento.";
  const parametroFiltro = filtro.tipo === "gerais" ? "f=gerais&" : filtro.tipo === "ministerio" ? `f=${filtro.id}&` : "";

  return (
    <>
      <h1 className="text-2xl font-bold">Informativos</h1>
      <Link href="/informativos/arquivados" className="text-lg font-semibold text-blue-900 underline">
        Arquivados
      </Link>
      <FiltroInformativos base="/informativos" filtro={filtro} ministerios={ministerios} />
      {pagina.itens.length === 0 ? (
        <p className="rounded-lg bg-slate-100 p-4 text-lg text-slate-800">{vazio}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {pagina.itens.map((item) => (
            <li key={item.id}>
              <ItemInformativo item={item} />
            </li>
          ))}
        </ul>
      )}
      {pagina.temMais && (
        <Link
          href={`/informativos?${parametroFiltro}limite=${limite + LIMITE_PADRAO}`}
          className="inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-lg font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
        >
          Mostrar mais
        </Link>
      )}
    </>
  );
}
