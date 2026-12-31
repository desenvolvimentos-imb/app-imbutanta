import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AcaoComConfirmacao } from "@/components/AcaoComConfirmacao";
import { classesCartao } from "@/components/base/Cartao";
import { ListaDiferencas } from "@/components/ListaDiferencas";
import { ResumoDasRegras } from "@/components/louvor/ResumoDasRegras";
import { lerVersaoRegras } from "@/lib/louvor/dados";
import { compararConjuntos } from "@/lib/louvor/diferencas";
import { dataHoraBrasileira } from "@/lib/louvor/formato";
import { voltarRegras } from "../../acoes";
import { carregarRegras } from "../../acesso";

export const metadata: Metadata = { title: "Mudança nas regras" };

// Uma mudança de regra (006, 037): o que mudou, como as regras ficaram e o botão de voltar a elas.
export default async function PaginaVersaoRegras({ params }: { params: Promise<{ id: string; numero: string }> }) {
  const { id, numero } = await params;
  if (!/^[1-9]\d{0,5}$/.test(numero)) notFound();
  const { ministerio, conjunto } = await carregarRegras(id, `/ministerios/${id}/louvor/regras/historico/${numero}`);
  const dados = await lerVersaoRegras(ministerio.id, Number(numero));
  if (!dados) notFound();
  const { versao, anterior } = dados;
  const valendo = versao.numero === conjunto.vigente.numero;

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="text-[28px] leading-tight">Regras de {dataHoraBrasileira(versao.publicadaEm)}</h1>
        <p className="text-base text-tinta-suave">
          {versao.publicadaPorNome ? `Mudança feita por ${versao.publicadaPorNome}.` : "As regras com que o app começou."}
          {versao.nota ? ` ${versao.nota}.` : ""}{valendo ? " São as que valem hoje." : ""}
        </p>
      </header>
      {anterior && (
        <section aria-labelledby="titulo-mudou" className="flex flex-col gap-3">
          <h2 id="titulo-mudou" className="text-[19px] leading-snug">O que mudou</h2>
          <ListaDiferencas diferencas={compararConjuntos(anterior.regras, versao.regras).filter((d) => d.situacao !== "inalterada")} />
        </section>
      )}
      <section aria-labelledby="titulo-como" className={`${classesCartao("padrao")} flex flex-col gap-3`}>
        <h2 id="titulo-como" className="text-[19px] leading-snug">Como ficaram</h2>
        <ResumoDasRegras regras={versao.regras} />
      </section>
      {ministerio.ativo && !valendo && (
        <AcaoComConfirmacao rotulo="Voltar a estas regras" rotuloConfirmar="Voltar agora" variante="primario"
          alerta="As próximas escalas passam a ser montadas com estas regras. As de hoje continuam no histórico."
          acao={voltarRegras} campos={{ ministerio: ministerio.id, numero: String(versao.numero) }} />
      )}
    </>
  );
}
