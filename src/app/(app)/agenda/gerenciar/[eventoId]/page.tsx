import type { Metadata } from "next";
import { BotaoHistoricoDoItem } from "@/components/historico/BotaoHistoricoDoItem";
import { notFound } from "next/navigation";
import { FormularioEvento } from "@/components/FormularioEvento";
import { buscarOcorrencia, podeGerirEvento, primeiraOcorrenciaDoEvento } from "@/lib/agenda/consultas";
import { contarEscalasDoEvento } from "@/lib/cultos/consultas";
import { MensagemAtencao } from "@/components/MensagemErro";
import { exigirAcesso } from "@/lib/auth/sessao";

export const metadata: Metadata = { title: "Editar evento" };

// Edição de um evento. Quem não vê o evento ou não o gerencia recebe o mesmo 404 de um evento que não existe.
export default async function PaginaEditarEvento({ params, searchParams }: { params: Promise<{ eventoId: string }>; searchParams: Promise<{ ocorrencia?: string }> }) {
  await exigirAcesso("/agenda/gerenciar");
  const { eventoId } = await params;
  const { ocorrencia } = await searchParams;
  const o = (ocorrencia ? await buscarOcorrencia(ocorrencia) : null) ?? (await primeiraOcorrenciaDoEvento(eventoId));
  if (!o || o.evento_id !== eventoId || !(await podeGerirEvento(o.ministerio_id))) notFound();
  const escalas = o.tipo === "culto" ? await contarEscalasDoEvento(eventoId) : 0;
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-[28px] leading-tight">Editar evento</h1>
      <div><BotaoHistoricoDoItem tipo="evento" id={eventoId} /></div>
      {escalas > 0 && (
        <MensagemAtencao texto={`${escalas === 1 ? "Há 1 escala ligada a este culto" : `Há ${escalas} escalas ligadas a este culto`}. Mudar a data ou o horário muda também as escalas e as respostas voltam a pendente; deixar de ser culto as deixa sem culto.`} />
      )}
      <FormularioEvento modo="editar" o={o} />
    </section>
  );
}
