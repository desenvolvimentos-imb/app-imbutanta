import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditorDaOrdem } from "@/components/folha-culto/EditorDaOrdem";
import { FolhaDoCulto } from "@/components/folha-culto/FolhaDoCulto";
import { catalogoPublicado } from "@/lib/biblia/publicado";
import { lerFolha, listarOrdensParaCopiar } from "@/lib/folha-culto/consultas";
import { montarFolha } from "@/lib/folha-culto/visao";

export const metadata: Metadata = { title: "Folha do culto" };

export default async function PaginaDaFolha({ params }: { params: Promise<{ ocorrenciaId: string }> }) {
  const { ocorrenciaId } = await params;
  const leitura = await lerFolha(ocorrenciaId);
  if (!leitura) notFound();

  const folha = montarFolha(leitura);
  const catalogo = catalogoPublicado();
  if (leitura.papel !== "administrador" || !leitura.edicao) {
    return <FolhaDoCulto folha={folha} catalogo={catalogo} />;
  }

  const { versao, momentos_ids, pessoas, responsaveis } = leitura.edicao;
  const vinculosAnteriores: Record<string, { id: string; nome: string }> = {};
  const porPosicao = new Map(responsaveis.map((vinculo) => [vinculo.posicao, vinculo]));
  const gravados = (leitura.ordem?.momentos ?? []).map((momento, indice) => {
    const id = momentos_ids[indice];
    const vinculo = porPosicao.get(momento.posicao);
    if (vinculo && !vinculo.escalada && momento.responsavel?.tipo === "pessoa") {
      vinculosAnteriores[id] = { id: vinculo.perfil_id, nome: momento.responsavel.nome };
    }
    return {
      id,
      titulo: momento.titulo,
      duracao_minutos: momento.duracao_minutos,
      observacao: momento.observacao ?? "",
      responsavel_perfil_id: vinculo?.perfil_id ?? null,
      responsavel_texto: momento.responsavel?.tipo === "texto" ? momento.responsavel.nome : null,
    };
  });
  const origens = (await listarOrdensParaCopiar()).filter((ordem) => ordem.ocorrencia_id !== ocorrenciaId);

  return (
    <FolhaDoCulto folha={folha} catalogo={catalogo} administracao={
      <EditorDaOrdem ocorrencia={ocorrenciaId} versao={versao} publicada={leitura.ordem_publicada}
        gravados={gravados} pessoas={pessoas} vinculosAnteriores={vinculosAnteriores} origens={origens} />
    } />
  );
}
