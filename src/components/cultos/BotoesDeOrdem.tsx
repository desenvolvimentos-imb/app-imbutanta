"use client";
// Subir, descer e remover um item de uma lista ordenada (momentos e músicas do culto). Sem arrastar: funciona por toque e teclado, e o foco
// acompanha o item que mudou de lugar.
import { useEffect, useRef } from "react";
import { Icone } from "@/components/base/Icone";

const BOTAO = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-controle border-2 border-borda-controle bg-superficie text-tinta hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca disabled:opacity-40";
type Acao = "subir" | "descer";

/** Depois de mover, devolve o foco ao botão do mesmo item (ou ao outro, se ele chegou à ponta da lista). */
export function useFocoNaOrdem(lista: unknown) {
  const alvo = useRef<{ chave: string; acao: Acao } | null>(null);
  useEffect(() => {
    const a = alvo.current;
    if (!a) return;
    alvo.current = null;
    const botoes = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-ordem-item]")).filter((b) => b.dataset.ordemItem === a.chave && !b.disabled);
    (botoes.find((b) => b.dataset.acao === a.acao) ?? botoes[0])?.focus();
  }, [lista]);
  return (chave: string, acao: Acao) => {
    alvo.current = { chave, acao };
  };
}

export function BotoesDeOrdem({ chave, nome, primeiro, ultimo, aoMover, aoRemover }: { chave: string; nome: string; primeiro: boolean; ultimo: boolean; aoMover: (passo: -1 | 1) => void; aoRemover: () => void }) {
  return (
    <div className="flex shrink-0 gap-1.5">
      <button type="button" data-ordem-item={chave} data-acao="subir" disabled={primeiro} onClick={() => aoMover(-1)} aria-label={`Subir: ${nome}`} className={BOTAO}>
        <Icone nome="seta" tamanho={20} className="-rotate-90" />
      </button>
      <button type="button" data-ordem-item={chave} data-acao="descer" disabled={ultimo} onClick={() => aoMover(1)} aria-label={`Descer: ${nome}`} className={BOTAO}>
        <Icone nome="seta" tamanho={20} className="rotate-90" />
      </button>
      <button type="button" onClick={aoRemover} aria-label={`Remover: ${nome}`} className={BOTAO}>
        <Icone nome="fechar" tamanho={20} />
      </button>
    </div>
  );
}
