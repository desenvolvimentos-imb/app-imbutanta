import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DetalheDoEvento } from "@/components/DetalheDoEvento";
import { classesBotao } from "@/components/estilos-botao";
import { LeituraComLateral } from "@/components/padroes/LeituraComLateral";
import { exigirAcesso } from "@/lib/auth/sessao";
import { buscarOcorrencia } from "@/lib/agenda/consultas";

export const metadata: Metadata = { title: "Evento" };

// Detalhe de uma ocorrência (024). Evento que não existe e evento que a pessoa não pode ver dão a MESMA resposta (404): o banco devolve 0 linhas nos dois casos.
export default async function PaginaEvento({ params }: { params: Promise<{ ocorrenciaId: string }> }) {
  await exigirAcesso("/agenda");
  const { ocorrenciaId } = await params;
  const o = await buscarOcorrencia(ocorrenciaId);
  if (!o) notFound();

  return (
    <LeituraComLateral
      lateral={
        <a href={`/agenda/${o.ocorrencia_id}/evento.ics`} className={classesBotao("secundario")} download>
          Adicionar ao meu calendário
        </a>
      }
    >
      <DetalheDoEvento o={o} />
    </LeituraComLateral>
  );
}
