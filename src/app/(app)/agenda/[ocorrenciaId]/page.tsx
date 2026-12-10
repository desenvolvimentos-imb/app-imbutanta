import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DetalheDoEvento } from "@/components/DetalheDoEvento";
import { classesBotao } from "@/components/estilos-botao";
import { LeituraComLateral } from "@/components/padroes/LeituraComLateral";
import { exigirAcesso } from "@/lib/auth/sessao";
import { AcoesDoEvento } from "@/components/AcoesDoEvento";
import { MensagemInfo } from "@/components/MensagemErro";
import { buscarOcorrencia, podeGerirEvento } from "@/lib/agenda/consultas";

const AVISOS: Record<string, string> = { criado: "Evento criado.", editado: "Evento salvo.", cancelado: "Evento cancelado.", restaurado: "Cancelamento desfeito." };

export const metadata: Metadata = { title: "Evento" };

// Detalhe de uma ocorrência (024). Evento que não existe e evento que a pessoa não pode ver dão a MESMA resposta (404): o banco devolve 0 linhas nos dois casos.
export default async function PaginaEvento({ params, searchParams }: { params: Promise<{ ocorrenciaId: string }>; searchParams: Promise<{ aviso?: string }> }) {
  await exigirAcesso("/agenda");
  const { ocorrenciaId } = await params;
  const o = await buscarOcorrencia(ocorrenciaId);
  if (!o) notFound();
  const gerencia = await podeGerirEvento(o.ministerio_id);
  const { aviso } = await searchParams;

  return (
    <LeituraComLateral
      lateral={
        <>
          <a href={`/agenda/${o.ocorrencia_id}/evento.ics`} className={classesBotao("secundario")} download>
            Adicionar ao meu calendário
          </a>
          {gerencia && <AcoesDoEvento o={o} />}
        </>
      }
    >
      <MensagemInfo texto={aviso ? AVISOS[aviso] : undefined} />
      <DetalheDoEvento o={o} />
    </LeituraComLateral>
  );
}
