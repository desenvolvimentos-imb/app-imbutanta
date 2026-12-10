"use client";
// Navegação principal: UMA só <nav>, que o CSS reposiciona (barra inferior abaixo de 1024 px, coluna lateral fixa a partir
// daí). Um único conjunto de links no DOM: leitor de tela e testes veem cada destino uma vez, e redimensionar a janela
// não remonta nada (o que foi digitado num formulário não se perde). Pesquisa R-02 da funcionalidade 012.
//
// Identidade (021): ícone + rótulo; o destino atual leva uma pílula de marca clara atrás do ícone (celular) ou do item inteiro
// (computador), além de `aria-current` e do texto em negrito: forma, não só cor. Quando a tela tem uma barra fixa de ação
// (`[data-barra-de-acao]`), a barra inferior some por CSS (`group-has-…/casco`), sem JavaScript e sem lista de telas.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, use } from "react";
import { Icone, type NomeDoIcone } from "@/components/base/Icone";
import { LogoIgreja } from "@/components/base/LogoIgreja";
import { DESTINOS, type AreaId, type Pendencias } from "@/lib/navegacao/definicao";
import { contagemDoDestino } from "@/lib/navegacao/painel";
import { areaDe } from "@/lib/navegacao/rotas";
import { Indicador } from "./Indicador";

type Promessa = Promise<Pendencias | null>;

const ICONES: Record<AreaId, NomeDoIcone> = { inicio: "casa", escalas: "calendario", informativos: "informativos", estudos: "livro", ministerios: "pessoas" };

// Lê a promessa das contagens SEM bloquear o resto: enquanto ela não chega, o item aparece sem indicador (Suspense).
function IndicadorDoDestino({ area, pendencias }: { area: AreaId; pendencias: Promessa }) {
  return <Indicador quantidade={contagemDoDestino(use(pendencias), area)} className="" />;
}

export function NavegacaoPrincipal({ pendencias }: { pendencias: Promessa }) {
  const ativa = areaDe(usePathname());
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-borda bg-superficie pb-[env(safe-area-inset-bottom)] group-has-[[data-barra-de-acao]]/casco:max-lg:hidden lg:sticky lg:top-0 lg:h-dvh lg:w-62 lg:shrink-0 lg:overflow-y-auto lg:border-r lg:border-t-0 lg:pb-0"
    >
      <div className="hidden items-center gap-3 px-5 pb-5 pt-6 lg:flex">
        <LogoIgreja tamanho={40} comNomeAoLado />
        <p className="font-titulo text-lg font-extrabold text-marca">IM Butantã</p>
      </div>
      <ul className="flex w-full lg:flex-col lg:gap-1 lg:px-4">
        {DESTINOS.map((d) => {
          const atual = d.id === ativa;
          return (
            <li key={d.id} className="min-w-0 flex-1 lg:flex-none">
              <Link
                href={d.href}
                aria-current={atual ? "page" : undefined}
                className={`relative flex min-h-[72px] flex-col items-center justify-center gap-1 whitespace-nowrap px-0.5 text-[11px] leading-none focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-marca lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-controle lg:px-4 lg:text-base ${
                  atual ? "font-extrabold text-marca lg:bg-marca-clara" : "font-semibold text-tinta lg:hover:bg-fundo"
                }`}
              >
                <span className={`flex h-[30px] w-[52px] items-center justify-center rounded-full lg:h-auto lg:w-auto lg:bg-transparent ${atual ? "bg-marca-clara" : ""}`}>
                  <Icone nome={ICONES[d.id]} tamanho={22} />
                </span>
                {d.rotulo}
                <span className="absolute left-1/2 top-2 ml-2.5 lg:static lg:ml-auto">
                  <Suspense fallback={null}>
                    <IndicadorDoDestino area={d.id} pendencias={pendencias} />
                  </Suspense>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
