"use client";
// Sino do cabeçalho (feature 015, RF-008): elo para a tela "Avisos" com a quantidade de avisos não lidos. Celular e computador usam o mesmo componente.
// A contagem chega junto com as demais pendências, depois do primeiro desenho: o sino aparece de imediato (sem número) e o número entra dentro do
// <Suspense>, como em MenuDaPessoa, para não atrasar a tela. Sem contagem (falha), o sino continua funcionando, só sem número.
import Link from "next/link";
import { Suspense, use } from "react";
import type { Pendencias } from "@/lib/navegacao/definicao";
import { rotuloDoSino, textoDoSino } from "@/lib/avisos/sino";

type Promessa = Promise<Pendencias | null>;

function Sino({ naoLidos }: { naoLidos: number | null }) {
  const texto = textoDoSino(naoLidos);
  return (
    <Link
      href="/avisos"
      className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-blue-800 focus:outline-3 focus:outline-offset-2 focus:outline-white"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
      {/* O nome vem do texto (não de aria-label): o número visível ("9+") é só reforço e fica escondido do leitor de tela, que lê o número exato. */}
      <span className="sr-only">{rotuloDoSino(naoLidos)}</span>
      {texto && (
        <span
          data-testid="sino-numero"
          aria-hidden="true"
          className="absolute -right-0.5 -top-0.5 inline-flex min-w-5 items-center justify-center rounded-full border-2 border-blue-900 bg-red-700 px-1 text-[0.7rem] font-bold leading-4 text-white"
        >
          {texto}
        </span>
      )}
    </Link>
  );
}

function SinoComContagem({ pendencias }: { pendencias: Promessa }) {
  const p = use(pendencias);
  return <Sino naoLidos={p ? p.avisosNaoLidos : null} />;
}

export function SinoDeAvisos({ pendencias }: { pendencias: Promessa }) {
  return (
    <Suspense fallback={<Sino naoLidos={null} />}>
      <SinoComContagem pendencias={pendencias} />
    </Suspense>
  );
}
