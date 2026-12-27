import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditorMusicasDoCulto } from "@/components/cultos/EditorMusicasDoCulto";
import { textoDaData } from "@/lib/agenda/formatar";
import { exigirAcesso } from "@/lib/auth/sessao";
import { lerCulto, lerFolha } from "@/lib/cultos/consultas";
import { lerMusicasDoCulto, listarMusicas } from "@/lib/musicas/consultas";
import { enderecoDeVolta } from "@/lib/navegacao/volta";

export const metadata: Metadata = { title: "Músicas do culto" };

// Escolher as músicas (033): administradores, líderes do Louvor e quem está escalado neste culto como ministro(a).
export default async function PaginaMusicasDoCulto({ params, searchParams }: { params: Promise<{ ocorrenciaId: string }>; searchParams: Promise<{ de?: string }> }) {
  await exigirAcesso("/agenda");
  const { ocorrenciaId } = await params;
  const depois = enderecoDeVolta((await searchParams).de, `/cultos/${ocorrenciaId}`) ?? `/cultos/${ocorrenciaId}`;
  const [pagina, folha, atuais, biblioteca] = await Promise.all([lerCulto(ocorrenciaId), lerFolha(ocorrenciaId), lerMusicasDoCulto(ocorrenciaId), listarMusicas()]);
  if (!pagina || !folha || !atuais?.escolho || !biblioteca) notFound();
  return (
    <>
      <h1 className="text-[28px] leading-tight">Músicas do culto</h1>
      <p className="text-base text-tinta-suave">{pagina.culto.titulo}, {textoDaData(pagina.culto.data)}</p>
      <EditorMusicasDoCulto depois={depois} key={atuais.versao} culto={pagina.culto.ocorrencia_id} atuais={atuais} biblioteca={biblioteca} momentos={folha.momentos.map(({ id, titulo }) => ({ id, titulo }))} />
    </>
  );
}
