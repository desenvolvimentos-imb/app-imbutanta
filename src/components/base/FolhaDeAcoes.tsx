"use client";
// Folha de ações (022): painel sempre centralizado, com margens iguais em qualquer largura (028), com as ações possíveis sobre UMA
// pessoa, no mesmo padrão do menu da pessoa e do filtro por ministério (021). Usa o <dialog> do navegador: o Esc fecha, o foco fica
// preso dentro e o fundo fica inerte sem código nosso. O que o <dialog> não garante em todo navegador é devolver o foco ao botão que
// abriu, então guardamos esse botão e o refocamos ao fechar. O conteúdo só deve ser montado por quem usa quando `aberta` (assim os
// campos da folha não repetem ids dos da tabela).
import { useEffect, useRef, type ReactNode } from "react";
import { Icone } from "@/components/base/Icone";

type Props = { aberta: boolean; titulo: string; aoFechar: () => void; children: ReactNode };

export function FolhaDeAcoes({ aberta, titulo, aoFechar, children }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const quemAbriu = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (aberta && !d.open) {
      quemAbriu.current = document.activeElement as HTMLElement | null;
      d.showModal();
    } else if (!aberta && d.open) {
      d.close();
    }
    if (!aberta && quemAbriu.current) {
      const botao = quemAbriu.current;
      quemAbriu.current = null;
      if (botao.isConnected) botao.focus();
    }
  }, [aberta]);

  return (
    <dialog
      ref={dialogo}
      aria-label={titulo}
      // `cancel` é o Esc; `close` cobre qualquer outro fechamento nativo. Os dois só avisam o dono do estado.
      onClose={aoFechar}
      // Toque no fundo escurecido (o próprio <dialog>, fora da área do conteúdo) fecha.
      onClick={(e) => {
        if (e.target === dialogo.current) aoFechar();
      }}
      className="fixed inset-0 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[min(calc(100%-2rem),32rem)] overflow-hidden rounded-cartao border border-borda bg-superficie p-0 text-tinta shadow-flutuante backdrop:bg-veu"
    >
      {aberta && (
        <div className="flex max-h-[calc(100dvh-2rem)] flex-col px-4 pb-4 pt-4">
          <div className="flex shrink-0 items-center gap-3 pb-3">
            <p className="min-w-0 flex-1 break-words font-titulo text-lg font-extrabold">{titulo}</p>
            <button
              type="button"
              onClick={aoFechar}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-fundo text-tinta hover:bg-marca-clara focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca"
            >
              <Icone nome="fechar" tamanho={22} />
              <span className="sr-only">Fechar</span>
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        </div>
      )}
    </dialog>
  );
}
