import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FormularioFolha } from "@/components/cultos/FormularioFolha";
import { textoDaData } from "@/lib/agenda/formatar";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerApoioDaFolha, lerCulto, lerFolha } from "@/lib/cultos/consultas";
import { enderecoDeVolta } from "@/lib/navegacao/volta";

export const metadata: Metadata = { title: "Ordem e pregação" };

// Montar a ordem do culto e a pregação (032): só administradores e o ministério responsável; o banco devolve nulo para os demais.
export default async function PaginaMontarFolha({ params, searchParams }: { params: Promise<{ ocorrenciaId: string }>; searchParams: Promise<{ de?: string }> }) {
  await exigirAcesso("/agenda");
  const { ocorrenciaId } = await params;
  const depois = enderecoDeVolta((await searchParams).de, `/cultos/${ocorrenciaId}`) ?? `/cultos/${ocorrenciaId}`;
  const [pagina, folha, apoio] = await Promise.all([lerCulto(ocorrenciaId), lerFolha(ocorrenciaId), lerApoioDaFolha(ocorrenciaId)]);
  if (!pagina || !folha || !apoio) notFound();
  return (
    <>
      <h1 className="text-[28px] leading-tight">Ordem e pregação</h1>
      <p className="text-base text-tinta-suave">{pagina.culto.titulo}, {textoDaData(pagina.culto.data)}</p>
      <FormularioFolha depois={depois} key={folha.versao} culto={pagina.culto.ocorrencia_id} folha={folha} apoio={apoio} />
    </>
  );
}
