import type { Metadata } from "next";
import { BotaoHistoricoDoItem } from "@/components/historico/BotaoHistoricoDoItem";
import { notFound } from "next/navigation";
import { FormularioEvento } from "@/components/FormularioEvento";
import { buscarOcorrencia, podeGerirEvento, primeiraOcorrenciaDoEvento } from "@/lib/agenda/consultas";
import { exigirAcesso } from "@/lib/auth/sessao";

export const metadata: Metadata = { title: "Editar evento" };

// Edição de um evento. Quem não vê o evento ou não o gerencia recebe o mesmo 404 de um evento que não existe.
export default async function PaginaEditarEvento({ params, searchParams }: { params: Promise<{ eventoId: string }>; searchParams: Promise<{ ocorrencia?: string }> }) {
  await exigirAcesso("/agenda/gerenciar");
  const { eventoId } = await params;
  const { ocorrencia } = await searchParams;
  const o = (ocorrencia ? await buscarOcorrencia(ocorrencia) : null) ?? (await primeiraOcorrenciaDoEvento(eventoId));
  if (!o || o.evento_id !== eventoId || !(await podeGerirEvento(o.ministerio_id))) notFound();
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-[28px] leading-tight">Editar evento</h1>
      <div><BotaoHistoricoDoItem tipo="evento" id={eventoId} /></div>
      <FormularioEvento modo="editar" o={o} />
    </section>
  );
}
