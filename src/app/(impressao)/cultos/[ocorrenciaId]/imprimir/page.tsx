import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ImpressaoFolha } from "@/components/cultos/ImpressaoFolha";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerCulto, lerFolha } from "@/lib/cultos/consultas";
import { lerMusicasDoCulto } from "@/lib/musicas/consultas";

export const metadata: Metadata = { title: "Folha do culto" };

// A folha para imprimir ou salvar em PDF (034). O acesso é o mesmo da página do culto, decidido no banco.
export default async function PaginaImprimirFolha({ params }: { params: Promise<{ ocorrenciaId: string }> }) {
  await exigirAcesso("/agenda");
  const { ocorrenciaId } = await params;
  const [pagina, folha, musicas] = await Promise.all([lerCulto(ocorrenciaId), lerFolha(ocorrenciaId), lerMusicasDoCulto(ocorrenciaId)]);
  if (!pagina || !folha || !musicas) notFound();
  return <ImpressaoFolha pagina={pagina} folha={folha} musicas={musicas.itens} />;
}
