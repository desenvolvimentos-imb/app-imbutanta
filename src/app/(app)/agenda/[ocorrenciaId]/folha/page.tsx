import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FolhaDoCulto } from "@/components/folha-culto/FolhaDoCulto";
import { catalogoPublicado } from "@/lib/biblia/publicado";
import { lerFolha } from "@/lib/folha-culto/consultas";
import { montarFolha } from "@/lib/folha-culto/visao";

export const metadata: Metadata = { title: "Folha do culto" };

export default async function PaginaDaFolha({ params }: { params: Promise<{ ocorrenciaId: string }> }) {
  const { ocorrenciaId } = await params;
  const leitura = await lerFolha(ocorrenciaId);
  if (!leitura) notFound();

  return <FolhaDoCulto folha={montarFolha(leitura)} catalogo={catalogoPublicado()} />;
}
