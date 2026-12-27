"use client";
// Busca e filtros sem empurrar a lista para baixo. No celular os filtros ficam recolhidos atrás de "Filtros", na mesma linha da
// busca, e já abrem quando algum está valendo. A partir de 1024 px estão sempre à vista. A diferença é só de CSS.
import { useId, useState, type ReactNode } from "react";
import { classesBotao } from "@/components/estilos-botao";

export function BuscaComFiltros({ busca, ativos, children }: { busca: ReactNode; /** Quantos filtros não estão no padrão. */ ativos: number; children: ReactNode }) {
  const id = useId();
  const [aberto, setAberto] = useState(ativos > 0);
  return (
    <div className="flex flex-wrap items-end gap-x-2 gap-y-3">
      <div className="min-w-0 flex-1 lg:basis-full">{busca}</div>
      <button type="button" aria-expanded={aberto} aria-controls={id} onClick={() => setAberto((v) => !v)} className={`${classesBotao("secundario", "formulario")} !w-auto shrink-0 lg:hidden`}>
        {ativos > 0 ? `Filtros (${ativos})` : "Filtros"}
      </button>
      <div id={id} className={`${aberto ? "grid" : "hidden"} basis-full grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-3 lg:grid`}>
        {children}
      </div>
    </div>
  );
}
