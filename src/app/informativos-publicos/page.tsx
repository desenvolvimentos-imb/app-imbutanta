import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { ItemInformativoPublico } from "@/components/ItemInformativoPublico";
import { listarPublicos } from "@/lib/informativos/publicas";
import { baseDaRequisicao, CAMINHO_PUBLICO, lerLimitePublico } from "@/lib/informativos/url-publica";

const DESCRICAO = "Avisos e comunicados da Igreja Metodista no Butantã.";

// Prévia da própria lista (a de cada informativo está em [id]/page.tsx). `metadataBase` vem da requisição.
export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(baseDaRequisicao(await headers())),
    title: "Informativos",
    description: DESCRICAO,
    openGraph: { type: "website", siteName: "IM Butantã", locale: "pt_BR", title: "Informativos", description: DESCRICAO, url: CAMINHO_PUBLICO },
  };
}

// Dinâmica de propósito (lê `searchParams` e o banco a cada abertura): retirar um informativo vale na hora.
export default async function PaginaInformativosPublicos({
  searchParams,
}: {
  searchParams: Promise<{ limite?: string | string[] }>;
}) {
  const { limite: bruto } = await searchParams;
  const limite = lerLimitePublico(bruto);
  const { itens, temMais } = await listarPublicos(limite);

  return (
    <>
      <h1 className="text-2xl font-bold text-blue-950">Informativos</h1>
      {itens.length === 0 ? (
        <p className="text-lg text-slate-800">Não há informativos no momento.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {itens.map((item) => (
            <li key={item.id}>
              <ItemInformativoPublico item={item} />
            </li>
          ))}
        </ul>
      )}
      {temMais && (
        <Link
          href={`${CAMINHO_PUBLICO}?limite=${limite + 10}`}
          scroll={false}
          className="inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-lg font-semibold text-blue-900 hover:bg-blue-50 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
        >
          Carregar mais
        </Link>
      )}
    </>
  );
}
