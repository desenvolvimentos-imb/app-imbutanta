import type { Metadata } from "next";
import Link from "next/link";
import { BuscaEstudos } from "@/components/BuscaEstudos";
import { FiltroEstudos } from "@/components/FiltroEstudos";
import { ItemEstudo } from "@/components/ItemEstudo";
import { exigirAcesso } from "@/lib/auth/sessao";
import { listarEstudos, listarMinisteriosDosArquivados } from "@/lib/estudos/consultas";
import { LIMITE_PADRAO, lerFiltrosDaLista } from "@/lib/estudos/validacao";

export const metadata: Metadata = { title: "Estudos arquivados" };

// Seção "Arquivados": só o que a pessoa leria se estivesse publicado, do mais recente para o mais antigo, com a mesma busca,
// os mesmos filtros e a mesma paginação da lista principal. Um estudo vai para cá ao ser arquivado ou quando o ministério é
// desativado. QUEM pode ler cada um é decidido pelo banco; esta tela só lista o que ele devolve.
export default async function PaginaEstudosArquivados({
  searchParams,
}: {
  searchParams: Promise<{ f?: string; q?: string; limite?: string }>;
}) {
  await exigirAcesso("/estudos");
  const { filtro, busca, limite } = lerFiltrosDaLista(await searchParams);
  const [pagina, ministerios] = await Promise.all([
    listarEstudos({ filtro, busca, limite, arquivados: true }),
    listarMinisteriosDosArquivados(),
  ]);

  const vazio = busca
    ? "Nenhum estudo arquivado encontrado para esta busca."
    : filtro.tipo === "igreja"
      ? "Nenhum estudo da igreja arquivado."
      : filtro.tipo === "ministerio"
        ? "Nenhum estudo arquivado deste ministério."
        : "Nenhum estudo arquivado.";
  const parametros = new URLSearchParams();
  if (filtro.tipo === "igreja") parametros.set("f", "igreja");
  if (filtro.tipo === "ministerio") parametros.set("f", filtro.id);
  if (busca) parametros.set("q", busca);
  parametros.set("limite", String(limite + LIMITE_PADRAO));

  return (
    <>
      <h1 className="text-2xl font-bold">Estudos arquivados</h1>
      <Link href="/estudos" className="text-lg font-semibold text-blue-900 underline">
        Voltar aos estudos
      </Link>
      <BuscaEstudos base="/estudos/arquivados" filtro={filtro} busca={busca} />
      <FiltroEstudos base="/estudos/arquivados" filtro={filtro} ministerios={ministerios} busca={busca} />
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
          href={`/estudos/arquivados?${parametros.toString()}`}
          scroll={false}
          className="inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-lg font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
        >
          Carregar mais
        </Link>
      )}
    </>
  );
}
