"use client";
// Abas da seção (Escalas, Ministérios, Informativos, Estudos) e as ações de criar/gerenciar da área. Só aparecem nas
// telas que são, elas mesmas, uma aba; nas telas internas quem orienta é o Voltar do cabeçalho. A aba atual leva
// `aria-current="page"` e fica sublinhada/em negrito (forma, não só cor).
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, use } from "react";
import type { Aba, Contexto, Pendencias } from "@/lib/navegacao/definicao";
import { acoesDaArea } from "@/lib/navegacao/menu";
import { contagemDaAba } from "@/lib/navegacao/painel";
import { abasDe, normalizar } from "@/lib/navegacao/rotas";
import { Indicador } from "./Indicador";

function IndicadorDaAba({ aba, pendencias }: { aba: Aba; pendencias: Promise<Pendencias | null> }) {
  return <Indicador quantidade={contagemDaAba(use(pendencias), aba)} />;
}

const ROTULO_DA_AREA = { escalas: "Escalas", ministerios: "Ministérios", informativos: "Informativos", estudos: "Estudos" } as const;

export function AbasDeSecao({ contexto, pendencias }: { contexto: Contexto; pendencias: Promise<Pendencias | null> }) {
  const caminho = normalizar(usePathname());
  const achou = abasDe(caminho);
  if (!achou) return null;
  const acoes = acoesDaArea(achou.area, contexto);

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-slate-300 bg-white px-4 lg:px-8">
      <nav aria-label={`Abas de ${ROTULO_DA_AREA[achou.area]}`} className="-mb-px max-w-full overflow-x-auto">
        <ul className="flex">
          {achou.abas.map((aba) => {
            const atual = aba.href === caminho;
            return (
              <li key={aba.href}>
                <Link
                  href={aba.href}
                  aria-current={atual ? "page" : undefined}
                  className={`flex min-h-12 items-center whitespace-nowrap border-b-4 px-3 text-base hover:bg-blue-50 focus:outline-3 focus:outline-offset-[-3px] focus:outline-blue-700 ${
                    atual ? "border-blue-900 font-bold text-blue-950" : "border-transparent font-medium text-slate-800"
                  }`}
                >
                  {aba.rotulo}
                  <Suspense fallback={null}>
                    <IndicadorDaAba aba={aba} pendencias={pendencias} />
                  </Suspense>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {acoes.length > 0 && (
        <ul className="flex flex-wrap gap-2 py-2" aria-label={`Ações de ${ROTULO_DA_AREA[achou.area]}`}>
          {acoes.map((a, i) => (
            <li key={a.href}>
              <Link
                href={a.href}
                className={`inline-flex min-h-11 items-center rounded-lg border-2 border-blue-900 px-4 text-base font-semibold focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 ${
                  i === 0 ? "bg-blue-900 text-white hover:bg-blue-800" : "text-blue-900 hover:bg-blue-50"
                }`}
              >
                {a.rotulo}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
