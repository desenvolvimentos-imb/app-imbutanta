import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConjuntoDeRegras } from "@/components/ConjuntoDeRegras";
import { ListaDiferencas } from "@/components/ListaDiferencas";
import { RestaurarVersao } from "@/components/RestaurarVersao";
import { SeloVersaoRegras } from "@/components/SeloVersaoRegras";
import { lerVersaoRegras } from "@/lib/louvor/dados";
import { compararConjuntos } from "@/lib/louvor/diferencas";
import { dataHoraBrasileira } from "@/lib/louvor/formato";
import { carregarRegras } from "../../acesso";

export const metadata: Metadata = { title: "Versão das regras do Louvor" };

// Uma versão publicada (006): o que mudou em relação à anterior, em texto, e o botão de restaurar.
export default async function PaginaVersaoRegras({ params }: { params: Promise<{ id: string; numero: string }> }) {
  const { id, numero } = await params;
  if (!/^[1-9]\d{0,5}$/.test(numero)) notFound();
  const { ministerio, conjunto } = await carregarRegras(id, `/ministerios/${id}/louvor/regras/historico/${numero}`);
  const dados = await lerVersaoRegras(ministerio.id, Number(numero));
  if (!dados) notFound();
  const { versao, anterior } = dados;
  const base = `/ministerios/${ministerio.id}/louvor/regras`;
  const vigente = versao.numero === conjunto.vigente.numero;

  return (
    <>
      <Link href={`${base}/historico`} className="text-base font-medium text-blue-900 underline">← Histórico</Link>
      <h1 className="text-2xl font-bold">Versão {versao.numero}{vigente ? " (vigente)" : ""}</h1>
      <SeloVersaoRegras numero={versao.numero} publicadaEm={versao.publicadaEm} />
      <p className="text-base">
        Publicada em {dataHoraBrasileira(versao.publicadaEm)}{versao.publicadaPorNome ? ` por ${versao.publicadaPorNome}` : ""}.
        {versao.nota ? ` Nota: ${versao.nota}` : ""}
      </p>

      {anterior ? (
        <section aria-labelledby="titulo-mudou" className="flex flex-col gap-3">
          <h2 id="titulo-mudou" className="text-xl font-semibold">O que mudou em relação à versão {anterior.numero}</h2>
          <ListaDiferencas diferencas={compararConjuntos(anterior.regras, versao.regras)} vazio="Nenhuma regra mudou em relação à versão anterior." />
        </section>
      ) : (
        <section aria-labelledby="titulo-inicial" className="flex flex-col gap-3">
          <h2 id="titulo-inicial" className="text-xl font-semibold">Versão inicial</h2>
          <p className="text-base">Esta é a primeira versão: são as regras com que o Louvor começou. Estas são as regras dela:</p>
          <ConjuntoDeRegras regras={versao.regras} />
        </section>
      )}

      {ministerio.ativo && !vigente && (
        <section aria-labelledby="titulo-restaurar" className="flex flex-col gap-2 rounded-lg border border-slate-500 p-4">
          <h2 id="titulo-restaurar" className="text-lg font-semibold">Restaurar esta versão</h2>
          <p className="text-base">
            Cria uma versão em edição igual à versão {versao.numero}, para você testar e publicar de novo. A versão vigente não muda até a publicação.
          </p>
          <RestaurarVersao ministerioId={ministerio.id} numero={versao.numero} />
        </section>
      )}
    </>
  );
}
