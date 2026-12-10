// Quantos disponíveis há por função em uma data; função sem ninguém fica em destaque (RF-025),
// com ícone + texto, nunca só a cor.
import { Icone } from "@/components/base/Icone";
import type { PorFuncao } from "@/lib/disponibilidade/consultas";

export function ContagemPorFuncao({ itens }: { itens: PorFuncao[] }) {
  if (itens.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Disponíveis por função">
      {itens.map((f) => (
        <li key={f.funcao_id}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-sm ${f.faltando ? "border-erro bg-erro-fundo font-bold text-erro-texto" : "border-borda bg-superficie text-tinta"}`}>
          {f.faltando && <Icone nome="alerta" className="size-4" />}
          {f.funcao}: {f.disponiveis}
          {f.faltando && <span> (sem disponíveis)</span>}
        </li>
      ))}
    </ul>
  );
}
