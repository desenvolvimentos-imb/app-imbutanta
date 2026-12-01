"use client";
// Lista de prioridades em caso de conflito (006): "regras obrigatórias" fica sempre em primeiro e fixa;
// os demais itens sobem e descem por botões (funciona sem arrastar, no celular e por teclado).
import { NOME_DO_TERMO, TERMOS_DA_ORDEM, type TermoDaOrdem } from "@/lib/louvor/tipos-regra";

type Props = {
  rotulo: string;
  ajuda: string;
  /** ["obrigatorias", ...termos]; "obrigatorias" sempre em primeiro. */
  valor: string[];
  onChange: (valor: string[]) => void;
};

const nomeDoItem = (t: string) => (t === "obrigatorias" ? "as regras obrigatórias" : NOME_DO_TERMO[t as TermoDaOrdem] ?? t);

export function CampoOrdemDeTermos({ rotulo, ajuda, valor, onChange }: Props) {
  const termos = valor.filter((t) => (TERMOS_DA_ORDEM as readonly string[]).includes(t));
  const mover = (indice: number, passo: -1 | 1) => {
    const novo = [...termos];
    const destino = indice + passo;
    if (destino < 0 || destino >= novo.length) return;
    [novo[indice], novo[destino]] = [novo[destino], novo[indice]];
    onChange(["obrigatorias", ...novo]);
  };
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-base font-medium text-slate-900">{rotulo}</legend>
      <p className="text-sm text-slate-700">{ajuda}</p>
      <ol className="flex flex-col gap-2">
        <li className="flex items-center gap-2 rounded-lg border border-slate-500 bg-slate-100 p-3">
          <span aria-hidden="true">1.</span>
          <span className="flex-1 text-base">Regras obrigatórias <span className="text-sm text-slate-700">(sempre em primeiro)</span></span>
        </li>
        {termos.map((t, i) => (
          <li key={t} className="flex items-center gap-2 rounded-lg border border-slate-400 p-3">
            <span aria-hidden="true">{i + 2}.</span>
            <span className="flex-1 text-base">{nomeDoItem(t)}</span>
            <button type="button" onClick={() => mover(i, -1)} disabled={i === 0}
                    aria-label={`Subir: ${nomeDoItem(t)}`}
                    className="min-h-11 min-w-11 rounded-lg border border-slate-500 bg-white text-base disabled:opacity-40">
              <span aria-hidden="true">↑</span>
            </button>
            <button type="button" onClick={() => mover(i, 1)} disabled={i === termos.length - 1}
                    aria-label={`Descer: ${nomeDoItem(t)}`}
                    className="min-h-11 min-w-11 rounded-lg border border-slate-500 bg-white text-base disabled:opacity-40">
              <span aria-hidden="true">↓</span>
            </button>
          </li>
        ))}
      </ol>
    </fieldset>
  );
}
