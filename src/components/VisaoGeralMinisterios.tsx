"use client";
// A visão geral dos ministérios (feature 020, RF-020 e RF-021), só para a administração. Abre em ORDEM ALFABÉTICA. Quem consulta pode escolher ordenar por um número
// (para ver o que precisa de atenção); nenhum ministério é marcado como "melhor" ou "pior", sem posição e sem cor de destaque. O aviso de que os números não comparam o
// valor dos ministérios fica sempre visível.
import { useState } from "react";
import { TabelaEmpilhavel } from "@/components/TabelaEmpilhavel";
import { TEXTOS } from "@/lib/relatorios/texto";
import { COLUNAS_VISAO_GERAL, linhasDaVisaoGeral, ORDENS, ordenarVisaoGeral, type ChaveOrdem } from "@/lib/relatorios/visao-geral";
import type { LinhaVisaoGeral } from "@/lib/relatorios/tipos";

export function VisaoGeralMinisterios({ linhas }: { linhas: LinhaVisaoGeral[] }) {
  const [ordem, setOrdem] = useState<ChaveOrdem>("alfabetica");
  return (
    <section aria-labelledby="titulo-visao-geral" className="flex flex-col gap-3" data-testid="visao-geral">
      <h2 id="titulo-visao-geral" className="text-xl font-semibold">
        Visão geral dos ministérios
      </h2>
      <p className="max-w-prose rounded-lg border border-slate-400 bg-slate-50 p-3 text-base text-slate-900">
        <span aria-hidden="true">ⓘ </span>
        {TEXTOS.avisoComparacao}
      </p>
      <div className="flex md:w-96 flex-col gap-1">
        <label htmlFor="ordem-visao-geral" className="text-base font-semibold">
          Ordenar por
        </label>
        <select
          id="ordem-visao-geral"
          value={ordem}
          onChange={(e) => setOrdem(e.target.value as ChaveOrdem)}
          className="min-h-12 rounded-lg border-2 border-slate-500 bg-white px-3 text-base focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
        >
          {(Object.keys(ORDENS) as ChaveOrdem[]).map((k) => (
            <option key={k} value={k}>
              {ORDENS[k].rotulo}
            </option>
          ))}
        </select>
      </div>
      <TabelaEmpilhavel
        legenda="Ministérios e seus principais números"
        colunas={COLUNAS_VISAO_GERAL}
        linhas={linhasDaVisaoGeral(ordenarVisaoGeral(linhas, ordem))}
        vazio="Nada neste período: não há ministérios ativos."
      />
    </section>
  );
}
