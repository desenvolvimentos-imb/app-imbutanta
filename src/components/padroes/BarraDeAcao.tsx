// Barra de ação fixa no pé da tela (celular e tablet): o botão principal fica sempre ao alcance do polegar em telas longas
// (leitura, formulários, quiz). Substitui a barra inferior de navegação enquanto existe: o casco a esconde abaixo de 1024 px por
// CSS (`:has([data-barra-de-acao])`), sem JavaScript. A partir de 1024 px ela vira a fileira de botões no fim do formulário.
// O casco reserva `pb-28` no fim do conteúdo quando há uma barra de ação na tela (ver ConteudoDoCasco), para ela não cobrir o último campo.
import type { ReactNode } from "react";

export function BarraDeAcao({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      data-barra-de-acao
      // Celular: a fileira é invertida para o botão principal (primeiro no HTML) ficar à direita e ocupar mais espaço.
      className={`fixed inset-x-0 bottom-0 z-30 flex flex-row-reverse items-center gap-3 border-t border-borda bg-superficie px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 [&>*]:flex-1 [&>:first-child]:flex-[2] lg:static lg:z-auto lg:flex-row lg:justify-start lg:border-0 lg:bg-transparent lg:p-0 lg:[&>*]:!w-auto lg:[&>*]:flex-none lg:[&>:first-child]:flex-none lg:[&>*]:px-8 ${className}`.trim()}
    >
      {children}
    </div>
  );
}
