import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { LeituraInformativoPublico } from "@/components/LeituraInformativoPublico";
import { lerPublico } from "@/lib/informativos/publicas";
import { gerarTrecho } from "@/lib/informativos/texto";
import { baseDaRequisicao, caminhoImagemPublica, caminhoInformativoPublico } from "@/lib/informativos/url-publica";

const NOME_DO_SITE = "IM Butantã";

/**
 * Prévia do link (WhatsApp e outros): título, trecho e imagem, SÓ de conteúdo público. Para qualquer informativo
 * não público a prévia é genérica ("Informativo não disponível"), sem trecho nem imagem e com `noindex`, para
 * não revelar nada. NUNCA lança erro: falha do banco também devolve a versão genérica.
 * `lerPublico` é a mesma consulta da página (embrulhada em `cache` do React): uma só ida ao banco por requisição.
 */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const generica: Metadata = { title: "Informativo não disponível", robots: { index: false, follow: false } };
  try {
    const informativo = await lerPublico(id);
    if (!informativo) return generica;

    const base = baseDaRequisicao(await headers());
    const descricao = gerarTrecho(informativo.texto, 160);
    const imagem = informativo.imagem_alt
      ? [{ url: caminhoImagemPublica(id, "leitura", informativo.imagem_versao), alt: informativo.imagem_alt }]
      : undefined;
    return {
      metadataBase: new URL(base),
      title: informativo.titulo,
      description: descricao,
      openGraph: {
        type: "article",
        siteName: NOME_DO_SITE,
        locale: "pt_BR",
        title: informativo.titulo,
        description: descricao,
        url: caminhoInformativoPublico(id),
        publishedTime: informativo.publicado_em,
        images: imagem,
      },
      twitter: {
        card: imagem ? "summary_large_image" : "summary",
        title: informativo.titulo,
        description: descricao,
        images: imagem,
      },
    };
  } catch {
    return generica;
  }
}

// Sem `loading.tsx` nesta rota de propósito: com ele o status HTTP já sairia 200 antes de saber se o
// informativo é público, e a resposta "não disponível" não seria um 404 de verdade.
export default async function PaginaInformativoPublico({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const informativo = await lerPublico(id);
  if (!informativo) notFound();
  return <LeituraInformativoPublico informativo={informativo} />;
}
