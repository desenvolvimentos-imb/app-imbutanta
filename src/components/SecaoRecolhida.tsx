"use client";
// Seção que abre ao tocar (037): o que se usa de vez em quando fica a um toque, sem alongar a tela. Com `ancora`, um link da página para
// `#<ancora>-…` abre a seção sozinho (o conteúdo cuida de rolar até o item).
import { useEffect, useRef, type ReactNode } from "react";
import { Icone } from "@/components/base/Icone";

export function SecaoRecolhida({ titulo, ancora, children }: { titulo: string; ancora?: string; children: ReactNode }) {
  const detalhes = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!ancora) return;
    const abrir = () => {
      if (window.location.hash.startsWith(`#${ancora}-`) && detalhes.current) detalhes.current.open = true;
    };
    abrir();
    window.addEventListener("hashchange", abrir);
    return () => window.removeEventListener("hashchange", abrir);
  }, [ancora]);
  return (
    <details ref={detalhes} className="group/secao rounded-cartao border border-borda bg-superficie">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-cartao px-4 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca [&::-webkit-details-marker]:hidden">
        <h2 className="min-w-0 flex-1 text-[17px] leading-snug">{titulo}</h2>
        <Icone nome="seta" tamanho={20} className="rotate-90 text-tinta-suave group-open/secao:-rotate-90" />
      </summary>
      <div className="flex flex-col gap-3 border-t border-linha-suave p-4">{children}</div>
    </details>
  );
}
