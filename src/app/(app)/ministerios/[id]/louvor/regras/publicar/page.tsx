import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListaDiferencas } from "@/components/ListaDiferencas";
import { ListaErrosRegras } from "@/components/ListaErrosRegras";
import { PublicarRegras } from "@/components/PublicarRegras";
import { validarConjunto } from "@/lib/louvor/conjunto-regras";
import { contextoDeValidacao } from "@/lib/louvor/dados";
import { compararConjuntos } from "@/lib/louvor/diferencas";
import { carregarRegras } from "../acesso";

export const metadata: Metadata = { title: "Publicar as regras do Louvor" };

// Publicar a versão em edição (006): mostra os erros (que impedem), o resumo das mudanças em relação à vigente
// e o formulário da nota. A versão publicada vira a vigente com o número seguinte.
export default async function PaginaPublicarRegras({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { ministerio, conjunto } = await carregarRegras(id, `/ministerios/${id}/louvor/regras/publicar`);
  const base = `/ministerios/${ministerio.id}/louvor/regras`;
  const voltar = <Link href={base} className="text-base font-medium text-blue-900 underline">← Regras do Louvor</Link>;

  if (!conjunto.edicao) {
    return (
      <>
        {voltar}
        <h1 className="text-2xl font-bold">Publicar as regras</h1>
        <p role="status" className="rounded-lg border border-slate-500 bg-slate-100 p-3 text-base">
          Não há versão em edição. Para publicar, <Link href={base} className="font-medium text-blue-900 underline">comece uma edição</Link>.
        </p>
      </>
    );
  }
  const contexto = await contextoDeValidacao(ministerio.id);
  if (!contexto || !ministerio.ativo) notFound();
  const erros = validarConjunto(conjunto.edicao.regras, contexto);
  const diferencas = compararConjuntos(conjunto.vigente.regras, conjunto.edicao.regras);

  return (
    <>
      {voltar}
      <h1 className="text-2xl font-bold">Publicar as regras</h1>
      <p className="text-base text-slate-800">
        Ao publicar, a versão em edição vira a <strong>versão {conjunto.vigente.numero + 1}</strong> e passa a valer para a geração e para a
        conferência. A versão {conjunto.vigente.numero} continua guardada no histórico.
      </p>
      {erros.length > 0 ? (
        <>
          <p className="text-base">A versão em edição tem erros e não pode ser publicada. Corrija-os primeiro.</p>
          <ListaErrosRegras erros={erros} />
        </>
      ) : (
        <>
          <section aria-labelledby="titulo-mudancas" className="flex flex-col gap-3">
            <h2 id="titulo-mudancas" className="text-xl font-semibold">O que muda em relação à versão {conjunto.vigente.numero}</h2>
            <ListaDiferencas diferencas={diferencas} vazio="Não há alterações em relação à versão vigente." />
          </section>
          <PublicarRegras ministerioId={ministerio.id} numeroDaVigente={conjunto.vigente.numero} />
        </>
      )}
    </>
  );
}
