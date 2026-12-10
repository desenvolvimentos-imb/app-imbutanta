"use client";
// Filtro de lista por escopo (Todos, Da igreja/Gerais, um por ministério) que NÃO cresce com o número de ministérios (021).
// Com poucas opções, continuam as pílulas de sempre (`LinkDeFiltro`). A partir de `limite` opções, vira UM botão ("Ministério:
// Louvor") que abre uma folha de baixo no celular (igual à do menu da pessoa) e um painel junto ao botão no computador, com a
// lista em linhas grandes, rolagem só dentro dela e, quando é longa, um campo para buscar. Cada opção continua sendo o mesmo
// link com a mesma consulta na URL: nada muda de regra, de endereço ou de nome acessível.
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Icone } from "@/components/base/Icone";
import { LinkDeFiltro } from "@/components/LinkDeFiltro";

export type OpcaoDoFiltro = { rotulo: string; href: string; ativo: boolean };

/** Quantas opções (contando "Todos" e "Da igreja") ainda cabem como pílulas: "Todos", "Da igreja" e 4 ministérios. */
export const LIMITE_DE_PILULAS = 6;
/** A partir de quantas opções a folha ganha o campo de busca. */
export const LIMITE_PARA_BUSCA = 8;

const semAcento = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function FiltroEmFolha({
  nome,
  rotulo,
  opcoes,
  limite = LIMITE_DE_PILULAS,
}: {
  /** Nome acessível do grupo de filtros (ex.: "Filtrar estudos"). */
  nome: string;
  /** Palavra que antecede a opção atual no botão (ex.: "Ministério"). */
  rotulo: string;
  opcoes: OpcaoDoFiltro[];
  limite?: number;
}) {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const raiz = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const campoBusca = useRef<HTMLInputElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const idPainel = useId();
  const comBusca = opcoes.length >= LIMITE_PARA_BUSCA;

  // Fecha ao tocar fora e leva o foco para dentro quando abre (busca, se houver; senão a opção atual).
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => {
      if (raiz.current && !raiz.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener("pointerdown", fora);
    if (campoBusca.current) campoBusca.current.focus();
    else (lista.current?.querySelector("[aria-current]") ?? lista.current?.querySelector("a"))?.closest("a")?.focus();
    return () => document.removeEventListener("pointerdown", fora);
  }, [aberto]);

  if (opcoes.length < limite) {
    return (
      <nav aria-label={nome}>
        <ul className="flex flex-wrap gap-2">
          {opcoes.map((o) => (
            <li key={o.href}>
              <LinkDeFiltro href={o.href} ativo={o.ativo}>
                {o.rotulo}
              </LinkDeFiltro>
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  const atual = opcoes.find((o) => o.ativo)?.rotulo ?? opcoes[0].rotulo;
  const visiveis = busca.trim() ? opcoes.filter((o) => semAcento(o.rotulo).includes(semAcento(busca.trim()))) : opcoes;
  const fechar = () => {
    setAberto(false);
    setBusca("");
  };

  return (
    <nav aria-label={nome}>
      <div
        ref={raiz}
        className="relative"
        onKeyDown={(e) => {
          if (e.key === "Escape" && aberto) {
            e.stopPropagation();
            fechar();
            botao.current?.focus();
          }
        }}
        onBlur={(e) => {
          if (aberto && !raiz.current?.contains(e.relatedTarget as Node | null)) fechar();
        }}
      >
        <button
          ref={botao}
          type="button"
          aria-expanded={aberto}
          aria-controls={idPainel}
          onClick={() => (aberto ? fechar() : setAberto(true))}
          className="flex min-h-13 w-full items-center gap-2 rounded-controle border-2 border-borda-controle bg-superficie px-3.5 text-left text-base text-tinta hover:bg-marca-clara focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca lg:w-auto lg:min-w-72"
        >
          <span className="text-tinta-suave">{rotulo}:</span>
          <strong className="min-w-0 flex-1 truncate">{atual}</strong>
          <Icone nome="seta" tamanho={20} className={`shrink-0 text-tinta-suave transition-transform ${aberto ? "-rotate-90" : "rotate-90"}`} />
        </button>

        {aberto && <div aria-hidden="true" onClick={fechar} className="fixed inset-0 z-40 bg-tinta/50 lg:hidden" />}

        <div
          id={idPainel}
          hidden={!aberto}
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[80dvh] flex-col rounded-t-[28px] bg-superficie px-4 pb-6 pt-3 text-tinta lg:absolute lg:inset-x-auto lg:bottom-auto lg:left-0 lg:top-full lg:mt-2 lg:max-h-96 lg:w-96 lg:rounded-cartao lg:border lg:border-borda lg:pb-3 lg:shadow-flutuante"
        >
          <span aria-hidden="true" className="mx-auto mb-3 block h-1 w-11 shrink-0 rounded-full bg-borda lg:hidden" />
          <div className="flex shrink-0 items-center gap-3 pb-2">
            <p className="flex-1 font-titulo text-lg font-extrabold">{rotulo}</p>
            <button
              type="button"
              onClick={() => {
                fechar();
                botao.current?.focus();
              }}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-fundo text-tinta hover:bg-marca-clara focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca lg:hidden"
            >
              <Icone nome="fechar" tamanho={22} />
              <span className="sr-only">Fechar filtro</span>
            </button>
          </div>
          {comBusca && (
            <input
              ref={campoBusca}
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label={`Buscar ${rotulo.toLowerCase()}`}
              placeholder={`Buscar ${rotulo.toLowerCase()}`}
              className="mb-2 min-h-13 w-full shrink-0 rounded-controle border-2 border-borda-controle bg-superficie px-3.5 text-base text-tinta focus:outline-3 focus:outline-offset-2 focus:outline-marca"
            />
          )}
          <ul ref={lista} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {visiveis.map((o) => (
              <li key={o.href} className="border-t border-linha-suave">
                <Link
                  href={o.href}
                  aria-current={o.ativo ? "true" : undefined}
                  onClick={fechar}
                  className={`flex min-h-14 items-center gap-2 px-1 text-base hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-marca ${o.ativo ? "font-extrabold text-marca" : "font-bold"}`}
                >
                  <span className="min-w-0 flex-1 break-words">{o.rotulo}</span>
                  {o.ativo && <Icone nome="confirmar" tamanho={20} />}
                </Link>
              </li>
            ))}
            {visiveis.length === 0 && <li className="border-t border-linha-suave py-4 text-base text-tinta-suave">Nada encontrado com essa busca.</li>}
          </ul>
        </div>
      </div>
    </nav>
  );
}
