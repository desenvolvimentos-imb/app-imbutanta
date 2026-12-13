import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { LeituraAvisoPublico } from "@/components/LeituraAvisoPublico";
import { lerPublico } from "@/lib/avisos/publicas";
import { gerarTrecho } from "@/lib/avisos/texto";
import { baseDaRequisicao, caminhoImagemPublica, caminhoAvisoPublico } from "@/lib/avisos/url-publica";

const NOME_DO_SITE = "IM Butantã";

/**
 * Prévia do link (WhatsApp e outros): título, trecho e imagem, SÓ de conteúdo público. Para qualquer aviso
 * não público a prévia é genérica ("Aviso não disponível"), sem trecho nem imagem e com `noindex`, para
 * não revelar nada. NUNCA lança erro: falha do banco também devolve a versão genérica.
 * `lerPublico` é a mesma consulta da página (embrulhada em `cache` do React): uma só ida ao banco por requisição.
 */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const generica: Metadata = { title: "Aviso não disponível", robots: { index: false, follow: false } };
  try {
    const aviso = await lerPublico(id);
    if (!aviso) return generica;

    const base = baseDaRequisicao(await headers());
    const descricao = gerarTrecho(aviso.texto, 160);
    const imagem = aviso.imagem_alt
      ? [{ url: caminhoImagemPublica(id, "leitura", aviso.imagem_versao), alt: aviso.imagem_alt }]
      : undefined;
    return {
      metadataBase: new URL(base),
      title: aviso.titulo,
      description: descricao,
      openGraph: {
        type: "article",
        siteName: NOME_DO_SITE,
        locale: "pt_BR",
        title: aviso.titulo,
        description: descricao,
        url: caminhoAvisoPublico(id),
        publishedTime: aviso.publicado_em,
        images: imagem,
      },
      twitter: {
        card: imagem ? "summary_large_image" : "summary",
        title: aviso.titulo,
        description: descricao,
        images: imagem,
      },
    };
  } catch {
    return generica;
  }
}

// Sem `loading.tsx` nesta rota de propósito: com ele o status HTTP já sairia 200 antes de saber se o
// aviso é público, e a resposta "não disponível" não seria um 404 de verdade.
export default async function PaginaAvisoPublico({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const aviso = await lerPublico(id);
  if (!aviso) notFound();
  return <LeituraAvisoPublico aviso={aviso} />;
}
