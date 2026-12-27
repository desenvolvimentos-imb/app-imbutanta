"use client";
// Cabeçalho da área logada (021): sem barra colorida. No celular, o título da seção (ou a logo e o nome da igreja no Início) à
// esquerda, e o sino e as iniciais à direita; nas telas internas o lugar do título é do botão Voltar, que diz para onde volta.
// No computador a coluna lateral já traz a identidade e o título da tela fica na própria página, então o cabeçalho tem só o sino,
// as iniciais e, nas telas internas, a trilha (no lugar do Voltar, que diria a mesma coisa duas vezes). Tudo vem do mapa de rotas (`src/lib/navegacao`): nenhuma página monta o próprio "← voltar".
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Icone } from "@/components/base/Icone";
import { LogoIgreja } from "@/components/base/LogoIgreja";
import type { Contexto, Pendencias } from "@/lib/navegacao/definicao";
import { abasDe, casarRota, nomeDaSecao, paiDe, trilhaDe } from "@/lib/navegacao/rotas";
import { enderecoDeVolta } from "@/lib/navegacao/volta";
import { AtalhoBiblia } from "./AtalhoBiblia";
import { MenuDaPessoa } from "./MenuDaPessoa";
import { SinoDeNotificacoes } from "./SinoDeNotificacoes";

export function CabecalhoApp({ nome, contexto, pendencias }: { nome: string; contexto: Contexto; pendencias: Promise<Pendencias | null> }) {
  return (
    <header className="px-4 pb-2 pt-4 lg:px-8 lg:pt-5">
      <div className="flex min-h-11 items-center gap-3">
        {/* `useSearchParams` pede <Suspense>; enquanto isso, vale o caminho do mapa. */}
        <Suspense fallback={<OndeEstou de={null} />}>
          <OndeEstouComVolta />
        </Suspense>
        <AtalhoBiblia />
        <SinoDeNotificacoes pendencias={pendencias} />
        <MenuDaPessoa nome={nome} contexto={contexto} pendencias={pendencias} />
      </div>
    </header>
  );
}

function OndeEstouComVolta() {
  return <OndeEstou de={useSearchParams().get("de")} />;
}

/** Voltar (celular) ou trilha (computador). Quem veio do ministério (`?de=`, 035) volta para ele, e não para o nível acima do mapa. */
function OndeEstou({ de }: { de: string | null }) {
  const caminho = usePathname();
  const volta = enderecoDeVolta(de, caminho);
  const pai = volta ?? paiDe(caminho);
  // Tela "interna" = tem nível acima e não é, ela mesma, uma aba da seção (abas e Início não mostram Voltar).
  const interna = pai !== null && abasDe(caminho) === null;
  const trilha = volta ? [{ rotulo: "Ministério", href: volta }, ...trilhaDe(caminho).slice(-1)] : trilhaDe(caminho);
  const nomeDoPai = pai ? (casarRota(pai)?.rota.rotulo ?? "Início") : "";
  const noInicio = caminho === "/inicio";

  return (
    <div className="min-w-0 flex-1">
      {interna ? (
        <Link
          href={pai}
          className={`inline-flex min-h-11 max-w-full items-center gap-1 rounded-controle pr-3 text-base font-bold text-marca hover:bg-marca-clara focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca ${trilha.length > 1 ? "lg:hidden" : ""}`}
        >
          <Icone nome="voltar" tamanho={22} />
          <span className="sr-only">Voltar para </span>
          <span className="truncate">{nomeDoPai}</span>
        </Link>
      ) : noInicio ? (
        <p className="flex items-center gap-3 lg:hidden">
          <LogoIgreja tamanho={36} comNomeAoLado />
          <span className="font-titulo text-base font-extrabold text-marca">IM Butantã</span>
        </p>
      ) : (
        // O `<h1>` de verdade é o da página (fica na tela); este é o mesmo título, desenhado grande no celular.
        <p aria-hidden="true" className="truncate font-titulo text-[28px] font-extrabold leading-tight text-tinta lg:hidden">
          {nomeDaSecao(caminho)}
        </p>
      )}
      {trilha.length > 1 && (
        <nav aria-label="Trilha" className="hidden text-sm text-tinta-suave lg:block">
          <ol className="flex flex-wrap items-center gap-1">
            {trilha.map((passo, i) => {
              const ultimo = i === trilha.length - 1;
              return (
                <li key={passo.href} className="flex items-center gap-1">
                  {i > 0 && <Icone nome="seta" tamanho={20} className="size-3.5" />}
                  {ultimo ? (
                    <span aria-current="page" className="font-bold text-tinta">
                      {passo.rotulo}
                    </span>
                  ) : (
                    <Link href={passo.href} className="font-semibold text-marca underline hover:bg-marca-clara focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca">
                      {passo.rotulo}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      )}
    </div>
  );
}
