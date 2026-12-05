"use client";
// Navegação principal: UMA só <nav>, que o CSS reposiciona (barra inferior abaixo de 1024 px, coluna lateral fixa a partir
// daí). Um único conjunto de links no DOM: leitor de tela e testes veem cada destino uma vez, e redimensionar a janela
// não remonta nada (o que foi digitado num formulário não se perde). Pesquisa R-02 da funcionalidade 012.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, use } from "react";
import { DESTINOS, type AreaId, type Pendencias } from "@/lib/navegacao/definicao";
import { contagemDoDestino } from "@/lib/navegacao/painel";
import { areaDe } from "@/lib/navegacao/rotas";
import { Indicador } from "./Indicador";

type Promessa = Promise<Pendencias | null>;

// Lê a promessa das contagens SEM bloquear o resto: enquanto ela não chega, o item aparece sem indicador (Suspense).
function IndicadorDoDestino({ area, pendencias }: { area: AreaId; pendencias: Promessa }) {
  return <Indicador quantidade={contagemDoDestino(use(pendencias), area)} />;
}

export function NavegacaoPrincipal({ pendencias }: { pendencias: Promessa }) {
  const ativa = areaDe(usePathname());
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-20 overflow-x-auto border-t border-slate-300 bg-white lg:sticky lg:top-0 lg:inset-x-auto lg:bottom-auto lg:h-dvh lg:w-56 lg:shrink-0 lg:overflow-y-auto lg:overflow-x-hidden lg:border-r lg:border-t-0"
    >
      <p className="hidden px-5 py-4 text-lg font-bold text-blue-900 lg:block">IM Butantã</p>
      <ul className="flex w-full justify-between lg:flex-col lg:justify-start lg:gap-1 lg:px-3">
        {DESTINOS.map((d) => {
          const atual = d.id === ativa;
          return (
            <li key={d.id} className="flex-auto lg:flex-none">
              <Link
                href={d.href}
                aria-current={atual ? "page" : undefined}
                // Forma além da cor para a tela atual: barra marcadora (em cima na barra inferior, à esquerda na coluna),
                // negrito e fundo. Rótulo sem quebra: os cinco cabem em 360 px com texto de 12 px (`flex-auto`).
                className={`flex min-h-14 items-center justify-center whitespace-nowrap border-t-4 px-1 text-xs font-medium text-blue-950 hover:bg-blue-50 focus:outline-3 focus:outline-offset-[-3px] focus:outline-blue-700 lg:min-h-11 lg:justify-start lg:rounded-md lg:border-l-4 lg:border-t-0 lg:px-3 lg:text-base ${
                  atual ? "border-blue-900 bg-blue-50 font-bold" : "border-transparent"
                }`}
              >
                {d.rotulo}
                <Suspense fallback={null}>
                  <IndicadorDoDestino area={d.id} pendencias={pendencias} />
                </Suspense>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
