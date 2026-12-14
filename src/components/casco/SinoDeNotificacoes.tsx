"use client";
// Sino do cabeçalho (feature 015, RF-008): elo para a tela "Notificações" com a quantidade de notificações não lidos. Celular e computador usam o mesmo componente.
// A contagem chega junto com as demais pendências, depois do primeiro desenho: o sino aparece de imediato (sem número) e o número entra dentro do
// <Suspense>, como em MenuDaPessoa, para não atrasar a tela. Sem contagem (falha), o sino continua funcionando, só sem número.
import Link from "next/link";
import { Suspense, use } from "react";
import { Icone } from "@/components/base/Icone";
import type { Pendencias } from "@/lib/navegacao/definicao";
import { rotuloDoSino, textoDoSino } from "@/lib/notificacoes/sino";

type Promessa = Promise<Pendencias | null>;

function Sino({ naoLidos }: { naoLidos: number | null }) {
  const texto = textoDoSino(naoLidos);
  return (
    <Link
      href="/notificacoes"
      className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-borda bg-superficie text-tinta hover:bg-marca-clara focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca"
    >
      <Icone nome="sino" tamanho={22} />
      {/* O nome vem do texto (não de aria-label): o número visível ("9+") é só reforço e fica escondido do leitor de tela, que lê o número exato. */}
      <span className="sr-only">{rotuloDoSino(naoLidos)}</span>
      {texto && (
        <span
          data-testid="sino-numero"
          aria-hidden="true"
          className="absolute -right-1 -top-1 inline-flex min-w-5 items-center justify-center rounded-full border-2 border-fundo bg-erro px-1 text-[11px] font-bold leading-4 text-na-marca"
        >
          {texto}
        </span>
      )}
    </Link>
  );
}

function SinoComContagem({ pendencias }: { pendencias: Promessa }) {
  const p = use(pendencias);
  return <Sino naoLidos={p ? p.notificacoesNaoLidos : null} />;
}

export function SinoDeNotificacoes({ pendencias }: { pendencias: Promessa }) {
  return (
    <Suspense fallback={<Sino naoLidos={null} />}>
      <SinoComContagem pendencias={pendencias} />
    </Suspense>
  );
}
