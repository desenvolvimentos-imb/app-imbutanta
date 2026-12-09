"use client";
// O cartão "Comece por aqui" na tela inicial (feature 019, RF-022 a RF-024): a trilha marcada pela administração, com o progresso e o botão "Continuar" (um toque
// até a trilha). "Dispensar" é lembrado SÓ neste aparelho (localStorage): nada vai ao servidor, e o cartão volta quando a trilha muda (a assinatura leva a versão).
// O servidor só entrega o cartão a quem ainda não concluiu a trilha. Aparece depois da hidratação, para não piscar em quem já o dispensou.
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { assinaturaDaTrilha, dispensar, foiDispensada } from "@/lib/trilhas/dispensar";
import { textoTrilha } from "@/lib/trilhas/texto";

const EVENTO = "trilha-dispensada";
const inscrever = (aviso: () => void) => {
  window.addEventListener(EVENTO, aviso);
  window.addEventListener("storage", aviso);
  return () => {
    window.removeEventListener(EVENTO, aviso);
    window.removeEventListener("storage", aviso);
  };
};

export function CartaoComecePorAqui({ id, versao, nome, descricao, disponiveis, concluidos }: { id: string; versao: number; nome: string; descricao: string; disponiveis: number; concluidos: number }) {
  const assinatura = assinaturaDaTrilha(id, versao);
  // No servidor e na hidratação, "dispensado" (não mostra); no navegador, o que o aparelho lembra.
  const dispensado = useSyncExternalStore(inscrever, () => foiDispensada(assinatura), () => true);
  if (dispensado) return null;
  const t = textoTrilha({ disponiveis, concluidos });
  return (
    <section aria-labelledby="titulo-comece-por-aqui" className="flex flex-col gap-2 rounded-lg border-2 border-blue-900 bg-blue-50 p-4" data-testid="comece-por-aqui">
      <h2 id="titulo-comece-por-aqui" className="text-lg font-semibold text-blue-950">
        Comece por aqui
      </h2>
      <p className="break-words text-xl font-bold text-blue-950">{nome}</p>
      {descricao && <p className="break-words text-base text-slate-900">{descricao}</p>}
      <p className="text-base font-semibold text-slate-900" data-testid="comece-por-aqui-progresso">
        {t.resumo}
      </p>
      <div
        role="progressbar"
        aria-label="Passos concluídos da trilha"
        aria-valuemin={0}
        aria-valuemax={disponiveis}
        aria-valuenow={Math.min(concluidos, disponiveis)}
        aria-valuetext={t.leitorDeTela}
        className="h-3 w-full overflow-hidden rounded-full border border-slate-500 bg-white"
      >
        <div className="h-full bg-blue-900" style={{ width: `${t.percentual}%` }} />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Link
          href={`/estudos/trilhas/${id}`}
          className="inline-flex min-h-12 items-center justify-center rounded-lg bg-blue-900 px-4 text-base font-semibold text-white hover:bg-blue-950 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
          data-testid="comece-por-aqui-continuar"
        >
          Continuar
        </Link>
        <button
          type="button"
          onClick={() => {
            dispensar(assinatura);
            window.dispatchEvent(new Event(EVENTO));
          }}
          className="inline-flex min-h-12 items-center justify-center rounded-lg border-2 border-blue-900 px-4 text-base font-semibold text-blue-900 hover:bg-white focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
        >
          Dispensar
        </button>
      </div>
    </section>
  );
}
