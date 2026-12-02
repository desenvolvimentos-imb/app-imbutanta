"use client";
// Um campo do formulário de uma regra, gerado do CATÁLOGO (006): rótulo e ajuda em português, controle
// acessível por tipo de campo e o erro ligado ao campo. O líder nunca vê o nome técnico do parâmetro.
import { useId } from "react";
import { MODELO_LOUVOR } from "@/lib/louvor/modelo-escala";
import type { CampoDeRegra } from "@/lib/louvor/tipos-regra";
import { CampoOrdemDeTermos } from "./CampoOrdemDeTermos";

type Props = {
  campo: CampoDeRegra;
  valor: unknown;
  onChange: (valor: unknown) => void;
  /** Nomes das funções ativas do ministério. */
  funcoes: string[];
  erro?: string;
};

const VAGAS = MODELO_LOUVOR.map((v) => v.rotulo);
const classeControle = "min-h-12 rounded-lg border border-slate-500 bg-white px-3 text-base text-slate-900 focus:outline-3 focus:outline-offset-2 focus:outline-blue-700";

/** Alterna um item em uma lista (usada pelos grupos de caixas de seleção). */
const alternar = (lista: string[], item: string, marcado: boolean) =>
  marcado ? [...lista.filter((x) => x !== item), item] : lista.filter((x) => x !== item);

export function CampoRegra({ campo, valor, onChange, funcoes, erro }: Props) {
  const id = useId();
  const idAjuda = `${id}-ajuda`;
  const idErro = `${id}-erro`;
  const descricao = [idAjuda, erro ? idErro : null].filter(Boolean).join(" ");
  const mensagemDeErro = erro && <p id={idErro} className="text-sm font-medium text-red-800">{erro}</p>;

  if (campo.tipo === "ordem_de_termos") {
    return (
      <div className="flex flex-col gap-1">
        <CampoOrdemDeTermos rotulo={campo.rotulo} ajuda={campo.ajuda} valor={Array.isArray(valor) ? valor.map(String) : []} onChange={onChange} />
        {mensagemDeErro}
      </div>
    );
  }

  if (campo.tipo === "lista_de_vagas" || campo.tipo === "lista_de_opcoes") {
    const opcoes = campo.tipo === "lista_de_vagas" ? VAGAS.map((v) => ({ valor: v, rotulo: v })) : campo.opcoes ?? [];
    const atual = Array.isArray(valor) ? valor.map(String) : [];
    return (
      <fieldset className="flex flex-col gap-2" aria-describedby={descricao}>
        <legend className="text-base font-medium text-slate-900">{campo.rotulo}</legend>
        <p id={idAjuda} className="text-sm text-slate-700">{campo.ajuda}</p>
        <div className="flex flex-col gap-1">
          {opcoes.map((o) => (
            <label key={o.valor} className="flex min-h-11 items-center gap-3 text-base">
              <input type="checkbox" checked={atual.includes(o.valor)} className="size-5"
                     onChange={(e) => onChange(alternar(atual, o.valor, e.target.checked))} />
              {o.rotulo}
            </label>
          ))}
        </div>
        {mensagemDeErro}
      </fieldset>
    );
  }

  if (campo.tipo === "sim_nao") {
    return (
      <div className="flex flex-col gap-1">
        <label className="flex min-h-11 items-center gap-3 text-base font-medium">
          <input type="checkbox" checked={valor === true} className="size-5" aria-describedby={descricao}
                 onChange={(e) => onChange(e.target.checked)} />
          {campo.rotulo}
        </label>
        <p id={idAjuda} className="text-sm text-slate-700">{campo.ajuda}</p>
        {mensagemDeErro}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-base font-medium text-slate-900">{campo.rotulo}</label>
      {campo.tipo === "funcao" ? (
        <select id={id} value={typeof valor === "string" ? valor : ""} aria-describedby={descricao} aria-invalid={erro ? true : undefined}
                onChange={(e) => onChange(e.target.value)} className={classeControle}>
          {/* Se a função gravada não existe mais, ela continua listada para o erro apontar o problema. */}
          {typeof valor === "string" && valor !== "" && !funcoes.includes(valor) && <option value={valor}>{valor} (não existe mais)</option>}
          {funcoes.map((f) => <option key={f} value={f}>{f}</option>)}
        </select>
      ) : (
        <input id={id} type="number" inputMode="numeric" min={campo.minimo} max={campo.maximo} step={1}
               value={typeof valor === "number" ? valor : ""} aria-describedby={descricao} aria-invalid={erro ? true : undefined}
               onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))} className={classeControle} />
      )}
      <p id={idAjuda} className="text-sm text-slate-700">{campo.ajuda}</p>
      {mensagemDeErro}
    </div>
  );
}
