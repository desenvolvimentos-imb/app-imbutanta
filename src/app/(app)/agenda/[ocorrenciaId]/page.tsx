import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DetalheDoEvento } from "@/components/DetalheDoEvento";
import { classesBotao } from "@/components/estilos-botao";
import { LeituraComLateral } from "@/components/padroes/LeituraComLateral";
import { exigirAcesso } from "@/lib/auth/sessao";
import { AcoesDoEvento } from "@/components/AcoesDoEvento";
import { MensagemInfo } from "@/components/MensagemErro";
import { BarraDeReacoes } from "@/components/BarraDeReacoes";
import { PresencaDoEvento } from "@/components/PresencaDoEvento";
import { buscarOcorrencia, podeGerirEvento, totaisDePresenca, totaisDeReacoes } from "@/lib/agenda/consultas";
import { contarEscalasDoEvento, lerCulto } from "@/lib/cultos/consultas";
import { hojeEmBrasilia } from "@/lib/agenda/formatar";

const ALERTAS: Record<string, string> = { criado: "Evento criado.", editado: "Evento salvo.", cancelado: "Evento cancelado.", restaurado: "Cancelamento desfeito." };

export const metadata: Metadata = { title: "Evento" };

// Detalhe de uma ocorrência (024). Evento que não existe e evento que a pessoa não pode ver dão a MESMA resposta (404): o banco devolve 0 linhas nos dois casos.
export default async function PaginaEvento({ params, searchParams }: { params: Promise<{ ocorrenciaId: string }>; searchParams: Promise<{ alerta?: string }> }) {
  await exigirAcesso("/agenda");
  const { ocorrenciaId } = await params;
  const { alerta } = await searchParams;
  const o = await buscarOcorrencia(ocorrenciaId);
  // Culto (031): quem pode ver a página do culto vai para ela. Logo depois de criar ou salvar (com `alerta`) fica aqui, com o link.
  const temPagina = (!o || o.tipo === "culto") && (await lerCulto(ocorrenciaId).catch(() => null)) !== null;
  if (temPagina && (!o || !alerta)) redirect(`/cultos/${ocorrenciaId}`);
  if (!o) notFound();
  const [gerencia, reacoes, presencas] = await Promise.all([
    podeGerirEvento(o.ministerio_id),
    o.permite_reacoes ? totaisDeReacoes(o.ocorrencia_id) : Promise.resolve([]),
    o.pede_presenca ? totaisDePresenca(o.ocorrencia_id) : Promise.resolve([]),
  ]);

  const escalas = gerencia && o.tipo === "culto" ? await contarEscalasDoEvento(o.evento_id) : 0;

  return (
    <LeituraComLateral
      lateral={
        <>
          <a href={`/agenda/${o.ocorrencia_id}/evento.ics`} className={classesBotao("secundario")} download>
            Adicionar ao meu calendário
          </a>
          {gerencia && <AcoesDoEvento o={o} escalas={escalas} />}
        </>
      }
    >
      <MensagemInfo texto={alerta ? ALERTAS[alerta] : undefined} />
      <DetalheDoEvento o={o} />
      {temPagina && (
        <Link href={`/cultos/${o.ocorrencia_id}`} className={classesBotao("primario")}>
          Ver página do culto
        </Link>
      )}
      {o.permite_reacoes && !o.cancelada && <BarraDeReacoes ocorrenciaId={o.ocorrencia_id} inicial={reacoes} />}
      {o.pede_presenca && !o.cancelada && <PresencaDoEvento ocorrenciaId={o.ocorrencia_id} inicial={presencas} encerrada={o.data < hojeEmBrasilia()} />}
    </LeituraComLateral>
  );
}
