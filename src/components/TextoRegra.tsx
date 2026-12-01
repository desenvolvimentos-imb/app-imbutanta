// Uma regra do Louvor em texto: o texto vem de `descreverRegra` (tipo + parâmetros), a classificação
// vai num selo com ícone e texto (nunca só cor). Sem nenhum botão: a edição das regras é futura.
import { descreverRegra } from "@/lib/louvor/regras";
import type { Regra } from "@/lib/louvor/tipos";

export function TextoRegra({ regra }: { regra: Regra }) {
  const obrigatoria = regra.classificacao === "obrigatoria";
  return (
    <li className="flex flex-col gap-2 rounded-lg border border-slate-400 p-4">
      <span className={`inline-flex w-fit items-center gap-1 rounded border px-2 py-0.5 text-sm font-semibold ${obrigatoria ? "border-red-800 bg-red-50 text-red-950" : "border-blue-900 bg-blue-50 text-blue-950"}`}>
        <span aria-hidden="true">{obrigatoria ? "■" : "◇"}</span>
        {obrigatoria ? "Obrigatória" : "Preferência"}
      </span>
      <p className="text-base">{descreverRegra(regra)}</p>
    </li>
  );
}
