// Uma regra do Louvor em texto (RF-013): o texto vem do catálogo (tipo + parâmetros + classificação, nunca
// gravado no banco). A classificação e a situação vão em selos com ícone e texto (nunca só cor). Com
// `hrefEditar` aparece o link "Editar" (só com uma versão em edição aberta).
import Link from "next/link";
import { descreverRegra } from "@/lib/louvor/regras";
import type { Regra, RegraDoConjunto } from "@/lib/louvor/tipos";
import { descritorOuNulo } from "@/lib/louvor/tipos-regra";
import { tituloDaRegra } from "@/lib/louvor/diferencas";

type Props = { regra: Regra | RegraDoConjunto; hrefEditar?: string };

const completa = (r: Regra | RegraDoConjunto): r is RegraDoConjunto => "ativa" in r;

export function TextoRegra({ regra, hrefEditar }: Props) {
  const obrigatoria = regra.classificacao === "obrigatoria";
  const conjunto = completa(regra) ? regra : null;
  const desativada = conjunto ? !conjunto.ativa : false;
  const d = descritorOuNulo(regra);
  return (
    <li className={`flex flex-col gap-2 rounded-lg border p-4 ${desativada ? "border-slate-400 bg-slate-50" : "border-slate-400"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`inline-flex w-fit items-center gap-1 rounded border px-2 py-0.5 text-sm font-semibold ${obrigatoria ? "border-red-800 bg-red-50 text-red-950" : "border-blue-900 bg-blue-50 text-blue-950"}`}>
          <span aria-hidden="true">{obrigatoria ? "■" : "◇"}</span>
          {obrigatoria ? "Obrigatória" : "Preferência"}
        </span>
        {conjunto?.essencial && (
          <span className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-100 px-2 py-0.5 text-sm font-semibold text-slate-900">
            <span aria-hidden="true">🔒</span> Essencial
          </span>
        )}
        {desativada && (
          <span className="inline-flex items-center gap-1 rounded border border-slate-600 bg-white px-2 py-0.5 text-sm font-semibold text-slate-900">
            <span aria-hidden="true">⏸</span> Desativada
          </span>
        )}
        {d && <span className="text-sm font-semibold text-slate-800">{tituloDaRegra(regra as RegraDoConjunto)}</span>}
      </div>
      <p className={`text-base ${desativada ? "text-slate-700" : ""}`}>{descreverRegra(regra)}</p>
      {conjunto?.essencial && d?.essencial && <p className="text-sm text-slate-800"><strong>Essencial:</strong> {d.essencial.motivo}</p>}
      {conjunto?.observacao && <p className="text-sm text-slate-800"><strong>Observação:</strong> {conjunto.observacao}</p>}
      {hrefEditar && (
        <Link href={hrefEditar} className="inline-flex min-h-11 w-fit items-center text-base font-medium text-blue-900 underline"
              aria-label={`Editar regra: ${tituloDaRegra(regra as RegraDoConjunto)}`}>
          Editar
        </Link>
      )}
    </li>
  );
}
