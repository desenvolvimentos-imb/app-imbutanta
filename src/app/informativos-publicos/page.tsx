import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { EstadoVazio } from "@/components/base/EstadoVazio";
import { classesBotao } from "@/components/estilos-botao";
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
      <h1 className="text-[28px] leading-tight text-tinta">Informativos</h1>
      {itens.length === 0 ? (
        <EstadoVazio icone="informativos" titulo="Não há informativos no momento." texto="Volte em breve para ver os avisos e comunicados da igreja." />
      ) : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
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
          className={`${classesBotao("secundario")} sm:!w-auto sm:self-center sm:px-8`}
        >
          Carregar mais
        </Link>
      )}
    </>
  );
}
