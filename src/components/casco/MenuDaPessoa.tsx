"use client";
// Menu da pessoa: botão com as iniciais que abre uma lista de links (padrão "disclosure", pesquisa R-04 da 012: é o
// recomendado para menus de NAVEGAÇÃO; o `role="menu"` completo é para menus de aplicativo e exige bem mais código).
// Abre por toque, clique e teclado; fecha por Esc (devolvendo o foco ao botão), clique fora, escolha de item ou Tab que sai.
import Link from "next/link";
import { Suspense, use, useEffect, useId, useRef, useState } from "react";
import { BotaoSairCliente } from "@/components/BotaoSairCliente";
import type { Contexto, Pendencias } from "@/lib/navegacao/definicao";
import { itensDoMenu, pendentesDeDecisao } from "@/lib/navegacao/menu";
import { Ponto } from "./Indicador";

export function iniciaisDe(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  const primeira = partes[0][0];
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : "";
  return (primeira + ultima).toUpperCase();
}

type Promessa = Promise<Pendencias | null>;
type Props = { nome: string; contexto: Contexto; pendencias: Promessa };

// As contagens chegam depois do primeiro desenho. Cada pedaço que depende delas lê a promessa dentro do seu próprio
// <Suspense>, então o menu em si NUNCA é remontado (se fosse, fecharia sozinho quando as contagens chegassem).
function DecisaoNoBotao({ pendencias }: { pendencias: Promessa }) {
  const n = pendentesDeDecisao(use(pendencias));
  return (
    <>
      {n > 0 && <span className="sr-only">{`, ${n === 1 ? "1 pendência" : `${n} pendências`}`}</span>}
      <Ponto quantidade={n} />
    </>
  );
}

function DecisaoNoItem({ pendencias }: { pendencias: Promessa }) {
  const n = pendentesDeDecisao(use(pendencias));
  if (n <= 0) return null;
  return (
    <>
      <span aria-hidden="true" className="rounded-full bg-red-700 px-2 text-sm font-bold text-white">
        {n > 99 ? "99+" : n}
      </span>
      <span className="sr-only">, {n === 1 ? "1 pendência" : `${n} pendências`}</span>
    </>
  );
}

export function MenuDaPessoa({ nome, contexto, pendencias }: Props) {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const idPainel = useId();
  // Sem contagens aqui de propósito: elas entram pelos filhos com Suspense (ver acima).
  const itens = itensDoMenu(contexto, null);

  // Clique ou toque fora do menu fecha (sem tirar o foco de onde a pessoa clicou).
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => {
      if (raiz.current && !raiz.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener("pointerdown", fora);
    return () => document.removeEventListener("pointerdown", fora);
  }, [aberto]);

  return (
    <div
      ref={raiz}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === "Escape" && aberto) {
          e.stopPropagation();
          setAberto(false);
          botao.current?.focus(); // o foco volta ao botão (RF-007)
        }
      }}
      // Tab que sai do menu fecha, para o painel não ficar aberto atrás do foco (sem armadilha de foco).
      onBlur={(e) => {
        if (aberto && !raiz.current?.contains(e.relatedTarget as Node | null)) setAberto(false);
      }}
    >
      <button
        ref={botao}
        type="button"
        aria-expanded={aberto}
        aria-controls={idPainel}
        onClick={() => setAberto((v) => !v)}
        className="relative inline-flex size-11 items-center justify-center rounded-full border-2 border-white bg-blue-800 text-sm font-bold text-white hover:bg-blue-700 focus:outline-3 focus:outline-offset-2 focus:outline-white"
      >
        <span aria-hidden="true">{iniciaisDe(nome)}</span>
        <span className="sr-only">Menu da pessoa, {nome}</span>
        {itens.some((i) => i.id === "aprovacoes") && (
          <Suspense fallback={null}>
            <DecisaoNoBotao pendencias={pendencias} />
          </Suspense>
        )}
      </button>
      <div
        id={idPainel}
        hidden={!aberto}
        className="absolute right-0 top-full z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-slate-300 bg-white p-2 text-slate-900 shadow-lg"
      >
        <p className="px-3 py-2 text-sm text-slate-700">{nome}</p>
        <ul className="flex flex-col">
          {itens.map((i) =>
            i.tipo === "sair" ? (
              <li key={i.id} className="mt-1 border-t border-slate-200 p-1 pt-2">
                <BotaoSairCliente />
              </li>
            ) : (
              <li key={i.id}>
                <Link
                  href={i.href}
                  onClick={() => setAberto(false)}
                  className="flex min-h-11 items-center justify-between rounded-md px-3 text-base font-medium hover:bg-blue-50 focus:outline-3 focus:outline-offset-[-3px] focus:outline-blue-700"
                >
                  {i.rotulo}
                  {i.id === "aprovacoes" && (
                    <Suspense fallback={null}>
                      <DecisaoNoItem pendencias={pendencias} />
                    </Suspense>
                  )}
                </Link>
              </li>
            ),
          )}
        </ul>
      </div>
    </div>
  );
}
