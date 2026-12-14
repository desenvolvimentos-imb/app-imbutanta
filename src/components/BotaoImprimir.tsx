"use client";
// O botão da versão para imprimir (feature 020): abre a janela de impressão do navegador, de onde também dá para "salvar em PDF". Some na própria impressão.
export function BotaoImprimir() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-12 items-center justify-center rounded-lg bg-marca px-4 text-base font-semibold text-na-marca hover:bg-marca/90 focus:outline-3 focus:outline-offset-2 focus:outline-marca print:hidden"
    >
      Imprimir / salvar em PDF
    </button>
  );
}
