"use client";
// Lista de prioridades em caso de conflito (006): "regras obrigatórias" fica sempre em primeiro e fixa;
// os demais itens sobem e descem por botões (funciona sem arrastar, no celular e por teclado).
import { Icone } from "@/components/base/Icone";
import { CLASSES_DICA, CLASSES_ROTULO } from "@/components/estilos-campo";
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
  const botao = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-controle border-2 border-borda-controle bg-superficie text-tinta hover:bg-fundo focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-marca disabled:opacity-40";
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className={CLASSES_ROTULO}>{rotulo}</legend>
      <p className={`${CLASSES_DICA} mb-1`}>{ajuda}</p>
      <ol className="flex flex-col gap-2">
        <li className="flex items-center gap-3 rounded-opcao border border-borda bg-fundo p-3">
          <span aria-hidden="true" className="w-5 font-bold text-tinta-suave">1.</span>
          <span className="flex-1 text-base text-tinta">Regras obrigatórias <span className="text-sm text-tinta-suave">(sempre em primeiro)</span></span>
        </li>
        {termos.map((t, i) => (
          <li key={t} className="flex items-center gap-3 rounded-opcao border border-borda bg-superficie p-3">
            <span aria-hidden="true" className="w-5 font-bold text-tinta-suave">{i + 2}.</span>
            <span className="flex-1 text-base text-tinta">{nomeDoItem(t)}</span>
            <button type="button" onClick={() => mover(i, -1)} disabled={i === 0}
                    aria-label={`Subir: ${nomeDoItem(t)}`} className={botao}>
              <Icone nome="seta" tamanho={20} className="-rotate-90" />
            </button>
            <button type="button" onClick={() => mover(i, 1)} disabled={i === termos.length - 1}
                    aria-label={`Descer: ${nomeDoItem(t)}`} className={botao}>
              <Icone nome="seta" tamanho={20} className="rotate-90" />
            </button>
          </li>
        ))}
      </ol>
    </fieldset>
  );
}
