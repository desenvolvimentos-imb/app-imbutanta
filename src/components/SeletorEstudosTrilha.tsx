"use client";
// Escolher estudos para a trilha (feature 019, RF-002): a lista dos estudos PUBLICADOS que cabem no escopo (o servidor já filtrou), com busca e o botão
// "Adicionar" em cada um. Só mostra o título (nunca o conteúdo). Os já adicionados saem da lista; ao chegar no limite de passos, a lista explica.
import { useId, useState } from "react";
import type { EstudoParaEscolher } from "@/lib/trilhas/consultas";
import { MAX_PASSOS } from "@/lib/trilhas/limites";

export function SeletorEstudosTrilha({ estudos, usados, onAdicionar, totalPassos }: { estudos: EstudoParaEscolher[]; usados: ReadonlySet<string>; onAdicionar: (e: EstudoParaEscolher) => void; totalPassos: number }) {
  const [busca, setBusca] = useState("");
  const idBusca = useId();
  const termo = busca.trim().toLocaleLowerCase("pt-BR");
  const disponiveis = estudos.filter((e) => !usados.has(e.id) && (termo === "" || e.titulo.toLocaleLowerCase("pt-BR").includes(termo)));
  const cheio = totalPassos >= MAX_PASSOS;
  return (
    <section aria-labelledby={`${idBusca}-titulo`} className="flex flex-col gap-2" data-testid="seletor-estudos">
      <h3 id={`${idBusca}-titulo`} className="text-lg font-semibold text-slate-900">
        Escolher estudos
      </h3>
      <p className="text-sm text-slate-700">
        Só aparecem estudos já publicados que cabem neste escopo. Uma trilha tem até {MAX_PASSOS} passos ({totalPassos} agora).
      </p>
      <label htmlFor={idBusca} className="text-base font-medium text-slate-900">
        Buscar estudo
      </label>
      <input
        id={idBusca}
        type="search"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        className="min-h-12 rounded-lg border border-slate-500 bg-white px-3 text-base text-slate-900 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700"
      />
      {cheio && <p role="status" className="rounded-lg border border-amber-800 bg-amber-50 p-3 text-base text-amber-950">A trilha já tem {MAX_PASSOS} passos, que é o limite. Remova um para adicionar outro.</p>}
      {disponiveis.length === 0 ? (
        <p className="rounded-lg bg-slate-100 p-3 text-base text-slate-800">{estudos.length === 0 ? "Não há estudos publicados para este escopo ainda." : "Nenhum estudo encontrado."}</p>
      ) : (
        <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto" aria-label="Estudos que podem ser adicionados">
          {disponiveis.map((e) => (
            <li key={e.id} className="flex flex-col gap-2 rounded-lg border border-slate-300 p-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="min-w-0 break-words text-base text-slate-900">
                {e.titulo}
                {e.ministerio_nome ? <span className="text-sm text-slate-700"> · {e.ministerio_nome}</span> : <span className="text-sm text-slate-700"> · Da igreja</span>}
              </span>
              <button
                type="button"
                disabled={cheio}
                onClick={() => onAdicionar(e)}
                aria-label={`Adicionar: ${e.titulo}`}
                className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-lg border border-slate-500 bg-white px-4 text-base font-semibold text-slate-900 hover:bg-slate-100 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700 disabled:opacity-60"
              >
                Adicionar
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
