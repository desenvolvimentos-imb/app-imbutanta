"use client";
// Escolher estudos para a trilha (feature 019, RF-002): a lista dos estudos PUBLICADOS que cabem no escopo (o servidor já filtrou), com busca e o botão
// "Adicionar" em cada um. Só mostra o título (nunca o conteúdo). Os já adicionados saem da lista; ao chegar no limite de passos, a lista explica.
import { useId, useState } from "react";
import { CLASSES_CAMPO, CLASSES_DICA, CLASSES_ROTULO } from "@/components/estilos-campo";
import { classesBotao } from "@/components/estilos-botao";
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
      <h3 id={`${idBusca}-titulo`} className="font-titulo text-lg font-extrabold text-tinta">
        Escolher estudos
      </h3>
      <p className={CLASSES_DICA}>
        Só aparecem estudos já publicados que cabem neste escopo. Uma trilha tem até {MAX_PASSOS} passos ({totalPassos} agora).
      </p>
      <label htmlFor={idBusca} className={CLASSES_ROTULO}>
        Buscar estudo
      </label>
      <input
        id={idBusca}
        type="search"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        className={CLASSES_CAMPO}
      />
      {cheio && <p role="status" className="rounded-controle border-2 border-atencao-texto bg-atencao-fundo p-3 text-base font-medium text-atencao-texto">A trilha já tem {MAX_PASSOS} passos, que é o limite. Remova um para adicionar outro.</p>}
      {disponiveis.length === 0 ? (
        <p className="rounded-controle border border-borda bg-superficie p-3 text-base text-tinta-suave">{estudos.length === 0 ? "Não há estudos publicados para este escopo ainda." : "Nenhum estudo encontrado."}</p>
      ) : (
        <ul className="flex max-h-80 flex-col gap-2 overflow-y-auto" aria-label="Estudos que podem ser adicionados">
          {disponiveis.map((e) => (
            <li key={e.id} className="flex flex-col gap-2 rounded-cartao border border-borda bg-superficie p-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="min-w-0 break-words text-base text-tinta">
                {e.titulo}
                {e.ministerio_nome ? <span className="text-[13px] text-tinta-suave"> · {e.ministerio_nome}</span> : <span className="text-[13px] text-tinta-suave"> · Da igreja</span>}
              </span>
              <button
                type="button"
                disabled={cheio}
                onClick={() => onAdicionar(e)}
                aria-label={`Adicionar: ${e.titulo}`}
                className={`${classesBotao("secundario")} sm:!w-auto sm:shrink-0 sm:px-6`}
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
