"use client";
// Folha de ações (022): painel que abre de baixo no celular (e fica centralizado no computador) com as ações possíveis sobre UMA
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
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-hidden rounded-t-[28px] border-0 bg-superficie p-0 text-tinta backdrop:bg-tinta/50 lg:inset-0 lg:m-auto lg:h-fit lg:max-w-lg lg:rounded-cartao lg:border lg:border-borda lg:shadow-flutuante"
    >
      {aberta && (
        <div className="flex max-h-[85dvh] flex-col px-4 pb-6 pt-3">
          <span aria-hidden="true" className="mx-auto mb-3 block h-1 w-11 shrink-0 rounded-full bg-borda lg:hidden" />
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
