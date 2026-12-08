"use client";
// Cabeçalho da área logada: nome da seção, botão Voltar nas telas internas, trilha em tela larga e menu da pessoa.
// Tudo vem do mapa de rotas (`src/lib/navegacao`), então nenhuma página precisa montar o próprio "← voltar".
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Contexto, Pendencias } from "@/lib/navegacao/definicao";
import { abasDe, nomeDaSecao, paiDe, trilhaDe } from "@/lib/navegacao/rotas";
import { MenuDaPessoa } from "./MenuDaPessoa";
import { SinoDeAvisos } from "./SinoDeAvisos";

export function CabecalhoApp({ nome, contexto, pendencias }: { nome: string; contexto: Contexto; pendencias: Promise<Pendencias | null> }) {
  const caminho = usePathname();
  const pai = paiDe(caminho);
  // Tela "interna" = tem nível acima e não é, ela mesma, uma aba da seção (abas e Início não mostram Voltar).
  const interna = pai !== null && abasDe(caminho) === null;
  const trilha = trilhaDe(caminho);

  return (
    <header className="bg-blue-900 px-4 py-2 text-white lg:px-8">
      <div className="flex min-h-11 items-center gap-3">
        {interna && (
          <Link
            href={pai}
            className="inline-flex min-h-11 items-center rounded-md px-2 font-medium underline hover:bg-blue-800 focus:outline-3 focus:outline-offset-2 focus:outline-white"
          >
            <span aria-hidden="true">←&nbsp;</span>Voltar
          </Link>
        )}
        <p className="flex-1 truncate text-lg font-semibold">{nomeDaSecao(caminho)}</p>
        <SinoDeAvisos pendencias={pendencias} />
        <MenuDaPessoa nome={nome} contexto={contexto} pendencias={pendencias} />
      </div>
      {trilha.length > 1 && (
        <nav aria-label="Trilha" className="hidden pb-1 text-sm text-blue-100 lg:block">
          <ol className="flex flex-wrap items-center gap-1">
            {trilha.map((passo, i) => {
              const ultimo = i === trilha.length - 1;
              return (
                <li key={passo.href} className="flex items-center gap-1">
                  {i > 0 && <span aria-hidden="true">›</span>}
                  {ultimo ? (
                    <span aria-current="page" className="font-semibold text-white">
                      {passo.rotulo}
                    </span>
                  ) : (
                    <Link href={passo.href} className="underline hover:text-white focus:outline-3 focus:outline-offset-2 focus:outline-white">
                      {passo.rotulo}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      )}
    </header>
  );
}
