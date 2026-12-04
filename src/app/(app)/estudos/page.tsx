import type { Metadata } from "next";
import Link from "next/link";
import { BuscaEstudos } from "@/components/BuscaEstudos";
import { FiltroEstudos } from "@/components/FiltroEstudos";
import { ItemEstudo } from "@/components/ItemEstudo";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarEstudos, listarMinisteriosDoFiltro } from "@/lib/estudos/consultas";
import { LIMITE_PADRAO, lerFiltrosDaLista } from "@/lib/estudos/validacao";

export const metadata: Metadata = { title: "Estudos" };

// Lista principal (RF-014 a RF-018): estudos publicados que a pessoa pode ler, do mais recente ao mais antigo.
// QUEM pode ler cada um é decidido pelo banco; esta tela só lista o que ele devolve.
export default async function PaginaEstudos({
  searchParams,
}: {
  searchParams: Promise<{ f?: string; q?: string; limite?: string }>;
}) {
  await exigirAcesso("/estudos");
  const { filtro, busca, limite } = lerFiltrosDaLista(await searchParams);
  const [pagina, ministerios] = await Promise.all([
    listarEstudos({ filtro, busca, limite }),
    listarMinisteriosDoFiltro(),
  ]);

  const vazio = busca
    ? "Nenhum estudo encontrado para esta busca."
    : filtro.tipo === "igreja"
      ? "Nenhum estudo da igreja no momento."
      : filtro.tipo === "ministerio"
        ? "Nenhum estudo deste ministério no momento."
        : "Nenhum estudo no momento.";
  const parametros = new URLSearchParams();
  if (filtro.tipo === "igreja") parametros.set("f", "igreja");
  if (filtro.tipo === "ministerio") parametros.set("f", filtro.id);
  if (busca) parametros.set("q", busca);
  parametros.set("limite", String(limite + LIMITE_PADRAO));

  return (
    <>
      <h1 className="text-2xl font-bold">Estudos</h1>
      <Link href="/estudos/arquivados" className="text-lg font-semibold text-blue-900 underline">
        Arquivados
      </Link>
      <BuscaEstudos base="/estudos" filtro={filtro} busca={busca} />
      <FiltroEstudos base="/estudos" filtro={filtro} ministerios={ministerios} busca={busca} />
      {pagina.itens.length === 0 ? (
        <p className="rounded-lg bg-slate-100 p-4 text-lg text-slate-800">{vazio}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {pagina.itens.map((item) => (
            <li key={item.id}>
              <ItemEstudo item={item} />
            </li>
          ))}
        </ul>
      )}
      {pagina.temMais && (
        <Link
          href={`/estudos?${parametros.toString()}`}
          scroll={false}
          className="inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-lg font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
        >
          Carregar mais
        </Link>
      )}
    </>
  );
}
