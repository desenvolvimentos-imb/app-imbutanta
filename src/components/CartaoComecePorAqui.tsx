"use client";
// O cartão "Comece por aqui" na tela inicial (feature 019, RF-022 a RF-024): a trilha marcada pela administração, com o progresso e o link "Continuar" (um toque
// até a trilha). "Dispensar" é lembrado SÓ neste aparelho (localStorage): nada vai ao servidor, e o cartão volta quando a trilha muda (a assinatura leva a versão).
// O servidor só entrega o cartão a quem ainda não concluiu a trilha. Aparece depois da hidratação, para não piscar em quem já o dispensou.
import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { BarraDeProgresso } from "@/components/base/BarraDeProgresso";
import { classesCartao } from "@/components/base/Cartao";
import { classesBotao } from "@/components/estilos-botao";
import { assinaturaDaTrilha, dispensar, foiDispensada } from "@/lib/trilhas/dispensar";
import { textoTrilha } from "@/lib/trilhas/texto";

const EVENTO = "trilha-dispensada";
const inscrever = (alerta: () => void) => {
  window.addEventListener(EVENTO, alerta);
  window.addEventListener("storage", alerta);
  return () => {
    window.removeEventListener(EVENTO, alerta);
    window.removeEventListener("storage", alerta);
  };
};

export function CartaoComecePorAqui({ id, versao, nome, descricao, disponiveis, concluidos, senao = null }: { id: string; versao: number; nome: string; descricao: string; disponiveis: number; concluidos: number; /** O que aparece no lugar de quem dispensou a trilha (o resumo dos estudos): o Início mostra um cartão de estudo só. */ senao?: ReactNode }) {
  const assinatura = assinaturaDaTrilha(id, versao);
  // No servidor e na hidratação ainda não se sabe (não mostra nada); no navegador, o que o aparelho lembra.
  const dispensado = useSyncExternalStore<boolean | null>(inscrever, () => foiDispensada(assinatura), () => null);
  if (dispensado === null) return null;
  if (dispensado) return <>{senao}</>;
  const t = textoTrilha({ disponiveis, concluidos });
  return (
    <section aria-labelledby="titulo-comece-por-aqui" className={`${classesCartao("padrao")} flex flex-col gap-2`} data-testid="comece-por-aqui">
      <h2 id="titulo-comece-por-aqui" className="text-xs font-bold uppercase tracking-[0.08em] text-tinta-suave">
        Comece por aqui
      </h2>
      <p className="break-words font-titulo text-lg font-extrabold leading-6 text-tinta">{nome}</p>
      {descricao && <p className="line-clamp-2 break-words text-[15px] text-tinta-suave">{descricao}</p>}
      <p className="text-[15px] font-semibold text-tinta-suave" data-testid="comece-por-aqui-progresso">
        {t.resumo}
      </p>
      <BarraDeProgresso valor={concluidos} total={disponiveis} rotulo="Passos concluídos da trilha" textoDoValor={t.leitorDeTela} mostrarTexto={false} />
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <Link href={`/estudos/trilhas/${id}`} className={`${classesBotao("link")} inline-flex items-center`} data-testid="comece-por-aqui-continuar">
          Continuar
        </Link>
        <button
          type="button"
          onClick={() => {
            dispensar(assinatura);
            window.dispatchEvent(new Event(EVENTO));
          }}
          className={classesBotao("link")}
        >
          Dispensar
        </button>
      </div>
    </section>
  );
}
