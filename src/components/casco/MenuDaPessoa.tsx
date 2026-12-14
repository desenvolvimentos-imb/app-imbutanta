"use client";
// Menu da pessoa: botão com as iniciais que abre uma FOLHA DE BAIXO no celular (cortina escura, alça, cabeçalho com nome e função,
// itens de 56 px com seta e "Sair" separado) e um painel junto ao botão no computador. Continua sendo o padrão "disclosure" da
// pesquisa R-04 da 012 (recomendado para menus de NAVEGAÇÃO; o `role="menu"` completo é para menus de aplicativo e exige bem mais código).
// Abre por toque, clique e teclado; fecha por Esc (devolvendo o foco ao botão), toque fora (na cortina), escolha de item ou Tab que sai.
import Link from "next/link";
import { Suspense, use, useEffect, useId, useRef, useState } from "react";
import { BotaoSairCliente } from "@/components/BotaoSairCliente";
import { Contador } from "@/components/base/Contador";
import { Icone } from "@/components/base/Icone";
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

const funcaoDe = (c: Contexto): string => (c.papel === "administrador" ? "Administrador" : c.lidera ? "Líder" : "Membro");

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
  return <Contador quantidade={n} singular="pendência" plural="pendências" />;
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
        className="relative inline-flex size-11 items-center justify-center rounded-full bg-marca text-sm font-extrabold text-na-marca hover:bg-marca/90 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca"
      >
        <span aria-hidden="true">{iniciaisDe(nome)}</span>
        <span className="sr-only">Menu da pessoa, {nome}</span>
        {itens.some((i) => i.id === "aprovacoes") && (
          <Suspense fallback={null}>
            <DecisaoNoBotao pendencias={pendencias} />
          </Suspense>
        )}
      </button>

      {aberto && <div aria-hidden="true" onClick={() => setAberto(false)} className="fixed inset-0 z-40 bg-tinta/50 lg:hidden" />}

      <div
        id={idPainel}
        hidden={!aberto}
        className="fixed inset-x-0 bottom-0 z-50 max-h-[88dvh] overflow-y-auto rounded-t-[28px] bg-superficie px-4 pb-6 pt-3 text-tinta lg:absolute lg:inset-x-auto lg:bottom-auto lg:right-0 lg:top-full lg:mt-2 lg:w-80 lg:rounded-cartao lg:border lg:border-borda lg:pb-4 lg:shadow-flutuante"
      >
        <span aria-hidden="true" className="mx-auto mb-3 block h-1 w-11 rounded-full bg-borda lg:hidden" />
        <div className="flex items-center gap-3 pb-3">
          <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded-full bg-marca text-lg font-extrabold text-na-marca">
            {iniciaisDe(nome)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-titulo text-lg font-extrabold">{nome}</p>
            <p className="text-sm text-tinta-suave">{funcaoDe(contexto)}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setAberto(false);
              botao.current?.focus();
            }}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-fundo text-tinta hover:bg-marca-clara focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca lg:hidden"
          >
            <Icone nome="fechar" tamanho={22} />
            <span className="sr-only">Fechar menu</span>
          </button>
        </div>
        <ul className="flex flex-col">
          {itens.map((i) =>
            i.tipo === "sair" ? (
              <li key={i.id} className="pt-3">
                <BotaoSairCliente />
              </li>
            ) : (
              <li key={i.id} className="border-t border-linha-suave">
                <Link
                  href={i.href}
                  onClick={() => setAberto(false)}
                  className="flex min-h-14 items-center gap-2 px-1 text-base font-bold hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-marca"
                >
                  <span className="flex-1">{i.rotulo}</span>
                  {i.id === "aprovacoes" && (
                    <Suspense fallback={null}>
                      <DecisaoNoItem pendencias={pendencias} />
                    </Suspense>
                  )}
                  <Icone nome="seta" tamanho={20} className="text-tinta-suave" />
                </Link>
              </li>
            ),
          )}
        </ul>
      </div>
    </div>
  );
}
