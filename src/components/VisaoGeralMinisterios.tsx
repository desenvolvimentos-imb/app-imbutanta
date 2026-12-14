"use client";
// A visão geral dos ministérios (feature 020, RF-020 e RF-021), só para a administração. Abre em ORDEM ALFABÉTICA. Quem consulta pode escolher ordenar por um número
// (para ver o que precisa de atenção); nenhum ministério é marcado como "melhor" ou "pior", sem posição e sem cor de destaque. O aviso de que os números não comparam o
// valor dos ministérios fica sempre visível.
import { useState } from "react";
import { Icone } from "@/components/base/Icone";
import { TabelaEmpilhavel } from "@/components/TabelaEmpilhavel";
import { TEXTOS } from "@/lib/relatorios/texto";
import { COLUNAS_VISAO_GERAL, linhasDaVisaoGeral, ORDENS, ordenarVisaoGeral, type ChaveOrdem } from "@/lib/relatorios/visao-geral";
import type { LinhaVisaoGeral } from "@/lib/relatorios/tipos";

export function VisaoGeralMinisterios({ linhas }: { linhas: LinhaVisaoGeral[] }) {
  const [ordem, setOrdem] = useState<ChaveOrdem>("alfabetica");
  return (
    <TabelaEmpilhavel
      titulo="Visão geral dos ministérios"
      idDoTitulo="titulo-visao-geral"
      testId="visao-geral"
      legenda="Ministérios e seus principais números"
      intro={
        <>
          <p className="flex max-w-prose items-start gap-2 rounded-cartao border border-borda bg-superficie p-3 text-base text-tinta">
            <Icone nome="informacao" tamanho={22} className="mt-px shrink-0" />
            <span>{TEXTOS.alertaComparacao}</span>
          </p>
          <div className="flex md:w-96 flex-col gap-1">
            <label htmlFor="ordem-visao-geral" className="text-sm font-bold">
              Ordenar por
            </label>
            <select
              id="ordem-visao-geral"
              value={ordem}
              onChange={(e) => setOrdem(e.target.value as ChaveOrdem)}
              className="min-h-12 rounded-controle border-2 border-borda-controle bg-superficie px-3 text-base focus:outline-3 focus:outline-offset-2 focus:outline-marca"
            >
              {(Object.keys(ORDENS) as ChaveOrdem[]).map((k) => (
                <option key={k} value={k}>
                  {ORDENS[k].rotulo}
                </option>
              ))}
            </select>
          </div>
        </>
      }
      colunas={COLUNAS_VISAO_GERAL}
      linhas={linhasDaVisaoGeral(ordenarVisaoGeral(linhas, ordem))}
      vazio="Nada neste período: não há ministérios ativos."
    />
  );
}
